"""Export standalone browser ONNX engines + Dry-Montréal CC BY 4.0 sample images."""
from __future__ import annotations

import json
import math
import shutil
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(APP_DIR))

import numpy as np
import onnx
import onnxruntime as ort
import timm
import torch
from onnxruntime.quantization import QuantType, quantize_dynamic
from PIL import Image

from engine import SoilInferenceNet, _grid_crop, _interp_d
from soilgs.metric import COLUMNS, project

WEB_DIR = APP_DIR / "web"
MODELS_DIR = WEB_DIR / "models"
SAMPLES_DIR = WEB_DIR / "samples"
MTL_DIR = ROOT / "data" / "processed" / "img6_dry" / "montreal"

VIEWS_MM = (18.0, 36.0, 72.0, 130.0)
TARGET_PPM = 6.0
INPUT_SIZE = 224
CHUNK_BYTES = 20 * 1024 * 1024  # < 25 MiB Cloudflare Pages per-file cap
MAX_FILE_BYTES = 24 * 1024 * 1024

SAMPLE_SPECS = [
    ("silty_soil.jpg", "0025_bulk_dry_tray017_01.jpg", "Silty Soil", "Cohesive fines-rich soil"),
    ("clean_sand.jpg", "0038_bulk_dry_tray009_01.jpg", "Clean Fine Sand", "Uniform quartz sand"),
    ("sandy_gravel.jpg", "0027_bulk_dry_tray024_01.jpg", "Sandy Gravel", "Well-graded sand & gravel"),
    ("coarse_gravel.jpg", "0008_artificial_dry_tray041_01.jpg", "Coarse Gravel", "Coarse angular aggregate"),
]


def prepare_samples() -> list[dict]:
    SAMPLES_DIR.mkdir(parents=True, exist_ok=True)
    out = []
    max_side = 960
    for out_name, src_name, label, desc in SAMPLE_SPECS:
        src = MTL_DIR / src_name
        if not src.exists():
            raise FileNotFoundError(f"Montréal sample missing: {src}")
        with Image.open(src) as im:
            rgb = im.convert("RGB")
            ow, oh = rgb.size
            if max(ow, oh) > max_side:
                k = max_side / max(ow, oh)
                nw, nh = int(round(ow * k)), int(round(oh * k))
                rgb = rgb.resize((nw, nh), Image.LANCZOS)
            else:
                nw, nh = ow, oh
            scaled_ppm = round(TARGET_PPM * (nw / ow), 4)
            dst = SAMPLES_DIR / out_name
            rgb.save(dst, format="JPEG", quality=85, optimize=True)
            out.append({
                "id": Path(out_name).stem,
                "file": out_name,
                "label": label,
                "description": desc,
                "ppm": scaled_ppm,
                "url": f"/samples/{out_name}",
                "attribution": "Montréal Soil Dataset (CC BY 4.0)",
            })
    (SAMPLES_DIR / "manifest.json").write_text(json.dumps({"samples": out}, indent=2), encoding="utf-8")
    return out


def preprocess_js_parity(img: Image.Image, ppm: float, crop_roi: bool = True) -> list[np.ndarray]:
    """Match client-side JS preprocessing (resample -> 10% ROI trim -> 2x4 views TTA)."""
    rgb = img.convert("RGB")
    scale = TARGET_PPM / float(ppm)
    if abs(scale - 1.0) > 1e-3:
        nw = max(32, int(round(rgb.width * scale)))
        nh = max(32, int(round(rgb.height * scale)))
        rgb = rgb.resize((nw, nh), Image.BILINEAR)
    if crop_roi and rgb.width >= 300 and rgb.height >= 300:
        dx = int(round(0.10 * rgb.width))
        dy = int(round(0.10 * rgb.height))
        rgb = rgb.crop((dx, dy, rgb.width - dx, rgb.height - dy))

    batches = []
    for slot in range(2):
        views = []
        for v_mm in VIEWS_MM:
            crop = _grid_crop(rgb, TARGET_PPM, v_mm, slot, INPUT_SIZE)
            if slot == 1:
                crop = crop.transpose(Image.FLIP_LEFT_RIGHT)
            arr = np.asarray(crop, dtype=np.float32) / 255.0
            arr = np.transpose(arr, (2, 0, 1))  # (3, H, W)
            views.append(arr)
        batches.append(np.stack(views, axis=0)[None, ...].astype(np.float32))  # (1, 4, 3, H, W)
    return batches


def run_onnx_sample(sess: ort.InferenceSession, img_path: Path, ppm: float) -> tuple[np.ndarray, float, float]:
    with Image.open(img_path) as im:
        batches = preprocess_js_parity(im, ppm=ppm, crop_roi=True)
    inp_name = sess.get_inputs()[0].name
    preds = [sess.run(None, {inp_name: b})[0][0] for b in batches]
    curve = project(np.mean(preds, axis=0, keepdims=True))[0]
    d50 = _interp_d(curve, 50.0)
    f2 = float(curve[COLUMNS.index("2")])
    return curve, d50, f2


def run_torch_sample(model: SoilInferenceNet, img_path: Path, ppm: float) -> np.ndarray:
    with Image.open(img_path) as im:
        batches = preprocess_js_parity(im, ppm=ppm, crop_roi=True)
    with torch.inference_mode():
        preds = [model(torch.from_numpy(b)).numpy()[0] for b in batches]
    return project(np.mean(preds, axis=0, keepdims=True))[0]


def export_single_onnx(model: SoilInferenceNet, out_path: Path) -> None:
    dummy = torch.zeros((1, 4, 3, INPUT_SIZE, INPUT_SIZE), dtype=torch.float32)
    with tempfile.TemporaryDirectory() as tmpd:
        tmp_path = Path(tmpd) / "model.onnx"
        torch.onnx.export(
            model,
            dummy,
            str(tmp_path),
            export_params=True,
            opset_version=17,
            do_constant_folding=True,
            input_names=["views"],
            output_names=["passing_pct"],
            dynamo=False,
        )
        m_proto = onnx.load(str(tmp_path), load_external_data=True)
        onnx.save_model(m_proto, str(out_path), save_as_external_data=False)


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    samples = prepare_samples()
    print(f"Prepared {len(samples)} CC BY 4.0 Montréal samples in {SAMPLES_DIR}")

    manifest_models = []

    # 1. Fast Mobile/Web default: ConvNeXt-Femto 4-View
    femto_ckpt = ROOT / "data" / "processed" / "web_ckpt" / "stage_a_v3_web_cnext_femto.pt"
    if not femto_ckpt.exists():
        raise FileNotFoundError(f"Missing checkpoint: {femto_ckpt}")

    femto_net = SoilInferenceNet("convnext_femto.d1_in1k", n_views=4)
    femto_net.load_state_dict(torch.load(femto_ckpt, map_location="cpu", weights_only=True), strict=True)
    femto_net.eval()

    compact_path = MODELS_DIR / "soil_compact_v1.onnx"
    export_single_onnx(femto_net, compact_path)
    compact_bytes = compact_path.stat().st_size
    print(f"[compact_femto] FP32 ONNX size = {compact_bytes / (1024 * 1024):.2f} MiB")

    if compact_bytes >= MAX_FILE_BYTES:
        with tempfile.TemporaryDirectory() as tmpd:
            q_tmp = Path(tmpd) / "compact_q8.onnx"
            quantize_dynamic(str(compact_path), str(q_tmp), weight_type=QuantType.QUInt8)
            shutil.copy2(q_tmp, compact_path)
        compact_bytes = compact_path.stat().st_size
        print(f"[compact_femto] Quantized QUInt8 size = {compact_bytes / (1024 * 1024):.2f} MiB")
        assert compact_bytes < MAX_FILE_BYTES, f"Compact model too large: {compact_bytes}"

    sess_compact = ort.InferenceSession(str(compact_path), providers=["CPUExecutionProvider"])
    rng = np.random.default_rng(0)
    probe = rng.random((1, 4, 3, INPUT_SIZE, INPUT_SIZE), dtype=np.float32)
    with torch.inference_mode():
        pt_out = femto_net(torch.from_numpy(probe)).numpy()
    ort_out = sess_compact.run(None, {"views": probe})[0]
    max_diff = float(np.abs(pt_out - ort_out).max())
    print(f"[compact_femto] PyTorch vs ONNX max_abs_diff = {max_diff:.6f}")
    if compact_bytes > 18 * 1024 * 1024 and max_diff >= 1e-3:
        raise AssertionError(f"Unexpected compact diff: {max_diff}")

    compact_d50s = {}
    for s in samples:
        curve, d50, f2 = run_onnx_sample(sess_compact, SAMPLES_DIR / s["file"], s["ppm"])
        compact_d50s[s["id"]] = d50
        print(f"  compact | {s['label']:16s} d50={d50:6.2f} mm  F(2)={f2:5.1f}%")
    assert compact_d50s["coarse_gravel"] > compact_d50s["clean_sand"], "Compact sample separation failed!"

    manifest_models.append({
        "id": "compact_femto",
        "name": "Fast Mobile & Web — ConvNeXt-Femto 4-View",
        "short_name": "Fast Mobile & Web (19 MB)",
        "badge": "Recommended · Fast",
        "description": "Same 4-view CutMix architecture trained on Montréal CC BY 4.0 (~19 MB, fast on phones & PCs).",
        "size_mb": round(compact_bytes / (1024 * 1024), 1),
        "parts": [{"url": f"/models/{compact_path.name}", "bytes": compact_bytes}],
        "views_mm": list(VIEWS_MM),
        "input_size": INPUT_SIZE,
        "ppm": TARGET_PPM,
        "tta_passes": 2,
    })

    # 2. High-Accuracy Competition Engine: DINOv2-Base 4-View (quantized + <20 MiB chunks)
    dino_ckpt = ROOT / "data" / "processed" / "zsv3_ckpt" / "stage_a_v3_zsv3_dino_b.pt"
    if dino_ckpt.exists():
        try:
            for old_part in MODELS_DIR.glob("dinov2_zs_q8.part*"):
                old_part.unlink()

            # Keep a reference copy for PyTorch parity verification, and bake static 224x224 pos_embed for ONNX.
            from timm.layers import resample_abs_pos_embed
            dino_pt_ref = SoilInferenceNet("vit_base_patch14_dinov2.lvd142m", n_views=4)
            dino_pt_ref.load_state_dict(torch.load(dino_ckpt, map_location="cpu", weights_only=True), strict=True)
            dino_pt_ref.eval()

            sd = dict(dino_pt_ref.state_dict())
            sd["encoder.pos_embed"] = resample_abs_pos_embed(
                sd["encoder.pos_embed"],
                new_size=[INPUT_SIZE // 14, INPUT_SIZE // 14],
                num_prefix_tokens=getattr(dino_pt_ref.encoder, "num_prefix_tokens", 1),
            )
            dino_net = SoilInferenceNet("vit_base_patch14_dinov2.lvd142m", n_views=4)
            dino_net.encoder = timm.create_model(
                "vit_base_patch14_dinov2.lvd142m",
                pretrained=False,
                num_classes=0,
                img_size=INPUT_SIZE,
                dynamic_img_size=False,
            )
            dino_net.load_state_dict(sd, strict=True)
            dino_net.eval()

            with tempfile.TemporaryDirectory() as tmpd:
                tmp_fp32 = Path(tmpd) / "dino_fp32.onnx"
                tmp_q8 = Path(tmpd) / "dino_q8.onnx"
                export_single_onnx(dino_net, tmp_fp32)
                quantize_dynamic(str(tmp_fp32), str(tmp_q8), weight_type=QuantType.QUInt8)
                tmp_fp32.unlink(missing_ok=True)
                q8_bytes = tmp_q8.stat().st_size
                print(f"\n[dinov2_base_zs] QUInt8 ONNX size = {q8_bytes / (1024 * 1024):.2f} MiB")

                if q8_bytes > 120 * 1024 * 1024:
                    raise RuntimeError(f"Quantized DINOv2 too large for browser: {q8_bytes}")

                sess_dino = ort.InferenceSession(str(tmp_q8), providers=["CPUExecutionProvider"])
                sample_diffs = []
                dino_d50s = {}
                for s in samples:
                    sp = SAMPLES_DIR / s["file"]
                    c_ort, d50, f2 = run_onnx_sample(sess_dino, sp, s["ppm"])
                    c_pt = run_torch_sample(dino_pt_ref, sp, s["ppm"])
                    diff = float(np.abs(c_pt - c_ort).mean())
                    sample_diffs.append(diff)
                    dino_d50s[s["id"]] = d50
                    print(f"  dinov2  | {s['label']:16s} d50={d50:6.2f} mm  F(2)={f2:5.1f}%  q8_mean_diff={diff:.2f}%")

                mean_diff = float(np.mean(sample_diffs))
                print(f"[dinov2_base_zs] Avg QUInt8 vs PyTorch mean_abs_diff = {mean_diff:.2f}%")
                if mean_diff >= 3.5 or dino_d50s["coarse_gravel"] <= dino_d50s["clean_sand"]:
                    raise RuntimeError(f"DINOv2 parity/separation check failed (diff={mean_diff:.2f}%)")

                raw_data = tmp_q8.read_bytes()
                parts = []
                n_parts = math.ceil(len(raw_data) / CHUNK_BYTES)
                for idx in range(n_parts):
                    chunk = raw_data[idx * CHUNK_BYTES : (idx + 1) * CHUNK_BYTES]
                    pname = f"dinov2_zs_q8.part{idx:02d}"
                    (MODELS_DIR / pname).write_bytes(chunk)
                    parts.append({"url": f"/models/{pname}", "bytes": len(chunk)})
                    print(f"  wrote {pname} ({len(chunk) / (1024 * 1024):.2f} MiB)")

                manifest_models.append({
                    "id": "dinov2_base_zs",
                    "name": "High-Accuracy Engine (DINOv2-Base 4-View)",
                    "badge": "Best Accuracy · Large",
                    "description": "Quantized DINOv2-Base 4-View model from our top ensemble (~88 MB download once, cached in browser).",
                    "size_mb": round(q8_bytes / (1024 * 1024), 1),
                    "parts": parts,
                    "views_mm": list(VIEWS_MM),
                    "input_size": INPUT_SIZE,
                    "ppm": TARGET_PPM,
                    "tta_passes": 2,
                })
        except Exception as exc:
            print(f"[WARN] Skipping dinov2_base_zs browser export: {exc}")

    manifest_out = {
        "default_model": "compact_femto",
        "models": manifest_models,
    }
    (MODELS_DIR / "manifest.json").write_text(json.dumps(manifest_out, indent=2), encoding="utf-8")
    print(f"\nWrote {MODELS_DIR / 'manifest.json'} with {len(manifest_models)} browser engine(s).")


if __name__ == "__main__":
    main()

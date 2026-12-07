"""Adaptable Soil Grain-Size Inference Engine backed by declarative app/models.json."""
from __future__ import annotations

import json
import sys
import threading
import time
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT / "src") not in sys.path:
    sys.path.insert(0, str(ROOT / "src"))

import numpy as np
import pandas as pd
import timm
import torch
import torch.nn as nn
from PIL import Image
from torchvision import transforms

from soilgs.images import clean_soil_roi
from soilgs.manifest import PROC
from soilgs.metric import COLUMNS, DIAMETERS, project

CONFIG_PATH = Path(__file__).resolve().parent / "models.json"
DEFAULT_3VIEW = (32.0, 68.0, 125.0)
DEFAULT_4VIEW = (18.0, 36.0, 72.0, 130.0)


def pick_device() -> str:
    if torch.cuda.is_available():
        return "cuda"
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"


class SoilInferenceNet(nn.Module):
    """Architecture-agnostic wrapper matching MultiScaleSoilNet checkpoints (3 or 4 views)."""

    def __init__(self, backbone: str, n_views: int = 4, drop: float = 0.30):
        super().__init__()
        kw = {"dynamic_img_size": True} if ("vit_" in backbone or "eva02_" in backbone) else {}
        self.encoder = timm.create_model(backbone, pretrained=False, num_classes=0, **kw)
        d = self.encoder.num_features
        self.register_buffer("mean", torch.tensor([0.485, 0.456, 0.406]).view(1, 1, 3, 1, 1))
        self.register_buffer("std", torch.tensor([0.229, 0.224, 0.225]).view(1, 1, 3, 1, 1))
        self.view_emb = nn.Parameter(torch.zeros(1, n_views, d))
        self.att = nn.Sequential(nn.Linear(d, 128), nn.Tanh(), nn.Linear(128, 1))
        self.norm = nn.LayerNorm(d)
        self.head = nn.Sequential(
            nn.Dropout(drop),
            nn.Linear(d, 256),
            nn.GELU(),
            nn.Dropout(drop * 0.5),
            nn.Linear(256, 11),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = (x - self.mean) / self.std
        B, S, C, H, W = x.shape
        feat = self.encoder(x.view(B * S, C, H, W)).view(B, S, -1)
        feat = feat + self.view_emb
        w = torch.softmax(self.att(feat), dim=1)
        pooled = self.norm((w * feat).sum(dim=1))
        logits = self.head(pooled)
        probs = torch.softmax(logits, dim=-1)
        return torch.cumsum(probs, dim=-1) * 100.0


def _grid_crop(im: Image.Image, ppm: float, view_mm: float, slot: int, input_size: int) -> Image.Image:
    side = max(16, int(round(view_mm * ppm)))
    w, h = im.size
    if side > w or side > h:
        scale = max(side / w, side / h)
        im = im.resize((max(side, int(round(w * scale))), max(side, int(round(h * scale)))), Image.BILINEAR)
        w, h = im.size
    gx, gy = slot % 2, (slot // 2) % 2
    x0 = (w - side) // 4 + gx * max(0, (w - side) // 2) if (w - side) > 4 else (w - side) // 2
    y0 = (h - side) // 4 + gy * max(0, (h - side) // 2) if (h - side) > 4 else (h - side) // 2
    crop = im.crop((x0, y0, x0 + side, y0 + side))
    if crop.size != (input_size, input_size):
        crop = crop.resize((input_size, input_size), Image.BICUBIC)
    return crop


def _interp_d(curve: np.ndarray, target_pct: float) -> float:
    if curve[0] >= target_pct:
        return float(DIAMETERS[0])
    if curve[-1] <= target_pct:
        return float(DIAMETERS[-1])
    logd = np.log10(DIAMETERS)
    return float(10.0 ** np.interp(target_pct, curve, logd))


def classify_uscs(curve: np.ndarray, cu: float | None, cc: float | None) -> tuple[str, str]:
    """Simple geotechnical soil descriptor from 11-point PSD curve."""
    fines = float(curve[COLUMNS.index("0.063")])
    sand_cum = float(curve[COLUMNS.index("2")])
    gravel = float(curve[COLUMNS.index("63")] - sand_cum)
    sand = float(sand_cum - fines)
    cobble = float(100.0 - curve[COLUMNS.index("63")])

    if cobble >= 25.0:
        return "Cobble / Boulder-Rich Coarse Soil", f"{cobble:.0f}% cobbles (>63 mm)"
    if fines >= 50.0:
        return "Fine-Grained Soil (Silt / Clay)", f"{fines:.0f}% fines (<0.063 mm)"

    is_gravel = gravel >= sand
    prefix = "G" if is_gravel else "S"
    noun = "Gravel" if is_gravel else "Sand"

    if fines < 5.0:
        well_graded = (cu is not None and cc is not None and 1.0 <= cc <= 3.0 and ((is_gravel and cu >= 4.0) or (not is_gravel and cu >= 6.0)))
        code = f"{prefix}W" if well_graded else f"{prefix}P"
        return f"{code} — {'Well' if well_graded else 'Poorly'}-Graded {noun}", "Clean coarse soil (<5% fines)"
    if fines <= 12.0:
        return f"{prefix}W-{prefix}M / {prefix}P-{prefix}M", f"{noun} with slight fines ({fines:.0f}%)"
    return f"{prefix}M / {prefix}C", f"{'Silty/Clayey' if fines >= 20 else 'Fines-bearing'} {noun} ({fines:.0f}% fines)"


@dataclass
class _LoadedMember:
    backbone: str
    checkpoint: Path
    views_mm: tuple[float, ...]
    input_size: int
    ppm: float
    tta: int
    eval_slots: int
    weight: float
    model: SoilInferenceNet


class ModelRegistry:
    """Thread-safe lazy loader backed by declarative app/models.json."""

    def __init__(self, config_path: Path = CONFIG_PATH, device: str | None = None):
        self.config_path = Path(config_path)
        self.device = device or pick_device()
        self._lock = threading.Lock()
        self._loaded: dict[str, _LoadedMember] = {}
        self.config = {}
        self.presets: dict[str, dict] = {}
        self.reload()

    def reload(self) -> list[dict]:
        with self._lock:
            self.config = json.loads(self.config_path.read_text(encoding="utf-8"))
            self.presets = {}
            out = []
            for entry in self.config.get("models", []):
                members = entry.get("members", [])
                available = all((ROOT / m["checkpoint"]).exists() for m in members) and len(members) > 0
                item = {
                    "id": entry["id"],
                    "name": entry.get("name", entry["id"]),
                    "description": entry.get("description", ""),
                    "available": available,
                    "member_count": len(members),
                    "default_ppm": float(members[0].get("ppm", 6.0)) if members else 6.0,
                }
                if available:
                    self.presets[entry["id"]] = entry
                out.append(item)
            return out

    def list_models(self) -> dict:
        items = self.reload()
        default_id = self.config.get("default_model", "")
        if default_id not in self.presets and self.presets:
            default_id = next(iter(self.presets))
        return {"device": self.device, "default_model": default_id, "models": items}

    def _get_member(self, spec: dict) -> _LoadedMember:
        ckpt_path = ROOT / spec["checkpoint"]
        cache_key = f"{spec['backbone']}::{ckpt_path}::{tuple(spec.get('views_mm', []))}"
        with self._lock:
            if cache_key in self._loaded:
                cached = self._loaded[cache_key]
                return _LoadedMember(
                    backbone=cached.backbone,
                    checkpoint=cached.checkpoint,
                    views_mm=cached.views_mm,
                    input_size=int(spec.get("input_size", cached.input_size)),
                    ppm=float(spec.get("ppm", cached.ppm)),
                    tta=int(spec.get("tta", cached.tta)),
                    eval_slots=int(spec.get("eval_slots", cached.eval_slots)),
                    weight=float(spec.get("weight", 1.0)),
                    model=cached.model,
                )

            state = torch.load(ckpt_path, map_location="cpu", weights_only=True)
            n_views_ckpt = int(state["view_emb"].shape[1]) if "view_emb" in state else 4
            views_cfg = spec.get("views_mm")
            if views_cfg:
                views_mm = tuple(float(v) for v in views_cfg)
            else:
                views_mm = DEFAULT_4VIEW if n_views_ckpt == 4 else DEFAULT_3VIEW
            model = SoilInferenceNet(spec["backbone"], n_views=n_views_ckpt)
            model.load_state_dict(state, strict=True)
            model.to(self.device).eval()

            loaded = _LoadedMember(
                backbone=spec["backbone"],
                checkpoint=ckpt_path,
                views_mm=views_mm,
                input_size=int(spec.get("input_size", 224)),
                ppm=float(spec.get("ppm", 6.0)),
                tta=int(spec.get("tta", 4)),
                eval_slots=int(spec.get("eval_slots", 2)),
                weight=float(spec.get("weight", 1.0)),
                model=model,
            )
            self._loaded[cache_key] = loaded
            return loaded

    def predict_pil(self, img: Image.Image, ppm: float, model_id: str | None = None, crop_roi: bool = True) -> dict:
        if ppm <= 0 or not np.isfinite(ppm):
            raise ValueError("Scale (px/mm) must be a positive finite number.")

        t0 = time.perf_counter()
        if not self.presets:
            self.reload()
        chosen_id = model_id or self.config.get("default_model", "")
        if chosen_id not in self.presets:
            if not self.presets:
                raise RuntimeError("No trained checkpoints configured in app/models.json exist on disk.")
            chosen_id = next(iter(self.presets))

        preset = self.presets[chosen_id]
        rgb = img.convert("RGB")
        to_tensor = transforms.ToTensor()

        curves = []
        weights = []
        for m_spec in preset["members"]:
            mem = self._get_member(m_spec)
            scale = mem.ppm / float(ppm)
            if abs(scale - 1.0) > 1e-3:
                nw = max(32, int(round(rgb.width * scale)))
                nh = max(32, int(round(rgb.height * scale)))
                scaled = rgb.resize((nw, nh), Image.LANCZOS)
            else:
                scaled = rgb
            if crop_roi:
                scaled = clean_soil_roi(scaled)

            slot_batches = []
            for slot in range(mem.eval_slots):
                crops = [to_tensor(_grid_crop(scaled, mem.ppm, v, slot, mem.input_size)) for v in mem.views_mm]
                slot_batches.append(torch.stack(crops, dim=0))
            xb = torch.stack(slot_batches, dim=0).to(self.device)  # (slots, views, 3, H, W)

            tta_outs = []
            with torch.inference_mode():
                for idx_t in range(mem.tta):
                    rot_k = idx_t % 4
                    flip = (idx_t // 4) % 2 == 1
                    xv = xb if rot_k == 0 else torch.rot90(xb, rot_k, dims=(-2, -1))
                    if flip:
                        xv = torch.flip(xv, dims=(-1,))
                    tta_outs.append(mem.model(xv).mean(dim=0).cpu().numpy())
            curves.append(np.mean(tta_outs, axis=0))
            weights.append(mem.weight)

        w_arr = np.asarray(weights, dtype=np.float64)
        w_arr = w_arr / max(w_arr.sum(), 1e-12)
        blended = np.sum([w * c for w, c in zip(w_arr, curves)], axis=0)
        curve = project(blended[None, :])[0]

        d10 = _interp_d(curve, 10.0)
        d30 = _interp_d(curve, 30.0)
        d50 = _interp_d(curve, 50.0)
        d60 = _interp_d(curve, 60.0)
        cu = (d60 / d10) if (d10 > 0 and curve[0] < 10.0) else None
        cc = ((d30 * d30) / (d10 * d60)) if (cu is not None and d60 > 0) else None

        f063 = float(curve[COLUMNS.index("0.063")])
        f2 = float(curve[COLUMNS.index("2")])
        f63 = float(curve[COLUMNS.index("63")])
        uscs_label, uscs_note = classify_uscs(curve, cu, cc)

        return {
            "model_id": chosen_id,
            "model_name": preset.get("name", chosen_id),
            "device": self.device,
            "input_ppm": float(ppm),
            "crop_roi": bool(crop_roi),
            "image_size_px": [rgb.width, rgb.height],
            "elapsed_ms": int(round((time.perf_counter() - t0) * 1000.0)),
            "diameters_mm": [float(x) for x in DIAMETERS],
            "sieve_labels": list(COLUMNS),
            "passing_pct": [round(float(v), 2) for v in curve],
            "summary": {
                "d10_mm": round(d10, 4),
                "d30_mm": round(d30, 4),
                "d50_mm": round(d50, 4),
                "d60_mm": round(d60, 4),
                "cu": round(cu, 2) if cu is not None else None,
                "cc": round(cc, 2) if cc is not None else None,
                "fines_pct": round(f063, 1),
                "sand_pct": round(max(0.0, f2 - f063), 1),
                "gravel_pct": round(max(0.0, f63 - f2), 1),
                "cobble_pct": round(max(0.0, 100.0 - f63), 1),
                "uscs_label": uscs_label,
                "uscs_note": uscs_note,
            },
        }


def list_sample_photos(max_items: int = 6) -> list[dict]:
    """Return built-in 6.0 px/mm test soil samples available on disk."""
    manifest_path = PROC / "manifest.csv"
    test_dir = PROC / "img6" / "test"
    if not manifest_path.exists() or not test_dir.exists():
        return []

    df = pd.read_csv(manifest_path)
    te = df[df["split"] == "test"].copy()
    first_per_soil = te.groupby("sample_id", sort=False).first().reset_index()

    preferred = [
        "HPC_Muenster_BS6_9_0-10m",
        "HPC_Testfeld Lidl WHV",
        "HPC_Audorfring",
        "HPC_Kleinkummerfeld 2-2",
        "HPC_Airbus BS6-3",
        "HPC_Airbus BS12-5bis8",
    ]
    rows_by_id = {r["sample_id"]: r for _, r in first_per_soil.iterrows()}
    ordered = [rows_by_id[s] for s in preferred if s in rows_by_id]
    for sid, r in rows_by_id.items():
        if sid not in preferred:
            ordered.append(r)

    samples = []
    for r in ordered:
        fname = f"{Path(r['file']).stem}.jpg"
        fp = test_dir / fname
        if fp.exists():
            samples.append({
                "sample_id": r["sample_id"],
                "label": r["sample_id"].replace("HPC_", ""),
                "file": fname,
                "ppm": 6.0,
                "url": f"/api/sample-image/{fname}",
            })
        if len(samples) >= max_items:
            break
    return samples

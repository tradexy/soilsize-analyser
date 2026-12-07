"""Lightweight stdlib HTTP server for the SoilGS Field PWA (zero extra dependencies)."""
from __future__ import annotations

import argparse
import base64
import io
import json
import mimetypes
import socket
import sys
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

APP_DIR = Path(__file__).resolve().parent
WEB_DIR = APP_DIR / "web"
if str(APP_DIR) not in sys.path:
    sys.path.insert(0, str(APP_DIR))

from PIL import Image

from engine import ModelRegistry, list_sample_photos

mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("application/javascript", ".js")


def lan_ip_hint() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return str(s.getsockname()[0])
    except Exception:
        return "127.0.0.1"


def load_web_samples() -> list[dict]:
    manifest_file = WEB_DIR / "samples" / "manifest.json"
    if manifest_file.exists():
        data = json.loads(manifest_file.read_text(encoding="utf-8"))
        return list(data.get("samples", []))
    return list_sample_photos()


def make_handler(registry: ModelRegistry):
    samples = load_web_samples()
    sample_by_file = {
        s["file"]: (
            (WEB_DIR / "samples" / s["file"])
            if (WEB_DIR / "samples" / s["file"]).exists()
            else (APP_DIR.parent / "data" / "processed" / "img6" / "test" / s["file"])
        )
        for s in samples
    }

    class SoilHandler(BaseHTTPRequestHandler):
        server_version = "SoilGS-PWA/1.0"

        def _send_json(self, payload: dict, status: int = 200) -> None:
            body = json.dumps(payload).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def _send_file(self, path: Path, cache_header: str = "no-cache") -> None:
            if not path.is_file():
                self.send_error(HTTPStatus.NOT_FOUND, "Not Found")
                return
            ctype, _ = mimetypes.guess_type(str(path))
            data = path.read_bytes()
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", ctype or "application/octet-stream")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", cache_header)
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self) -> None:
            parsed = urlparse(self.path)
            path = parsed.path

            if path == "/api/health":
                self._send_json({"ok": True, "device": registry.device})
                return
            if path == "/api/models":
                self._send_json(registry.list_models())
                return
            if path == "/api/samples":
                self._send_json({"samples": samples})
                return
            if path.startswith("/api/sample-image/"):
                fname = unquote(path[len("/api/sample-image/"):])
                fp = sample_by_file.get(fname)
                if fp is None:
                    self.send_error(HTTPStatus.NOT_FOUND, "Sample not found")
                    return
                self._send_file(fp, cache_header="public, max-age=3600")
                return

            rel = "index.html" if path in ("", "/") else path.lstrip("/")
            target = (WEB_DIR / rel).resolve()
            if not str(target).startswith(str(WEB_DIR.resolve())):
                self.send_error(HTTPStatus.FORBIDDEN, "Forbidden")
                return
            self._send_file(target)

        def do_POST(self) -> None:
            parsed = urlparse(self.path)
            length = int(self.headers.get("Content-Length", "0") or 0)
            if length > 25 * 1024 * 1024:
                self._send_json({"error": "Payload too large (max 25 MB)"}, status=413)
                return

            if parsed.path == "/api/reload":
                models = registry.reload()
                self._send_json({"ok": True, "models": models})
                return

            if parsed.path != "/api/predict":
                self.send_error(HTTPStatus.NOT_FOUND, "Not Found")
                return

            try:
                raw = self.rfile.read(length) if length > 0 else b"{}"
                req = json.loads(raw.decode("utf-8"))
                ppm = float(req.get("ppm", 6.0))
                model_id = req.get("model_id") or None
                crop_roi = bool(req.get("crop_roi", True))

                if req.get("sample_file"):
                    sf = str(req["sample_file"])
                    fp = sample_by_file.get(sf)
                    if fp is None or not fp.exists():
                        self._send_json({"error": f"Unknown sample_file: {sf}"}, status=400)
                        return
                    with Image.open(fp) as im:
                        img = im.copy()
                elif req.get("image_b64"):
                    b64_str = str(req["image_b64"])
                    if "," in b64_str:
                        b64_str = b64_str.split(",", 1)[1]
                    img_bytes = base64.b64decode(b64_str)
                    with Image.open(io.BytesIO(img_bytes)) as im:
                        img = im.copy()
                else:
                    self._send_json({"error": "Provide image_b64 or sample_file"}, status=400)
                    return

                result = registry.predict_pil(img, ppm=ppm, model_id=model_id, crop_roi=crop_roi)
                self._send_json(result)
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=400)

        def log_message(self, format: str, *args) -> None:
            sys.stderr.write(f"[SoilGS-PWA] {self.address_string()} - {format % args}\n")

    return SoilHandler


def main() -> None:
    ap = argparse.ArgumentParser(description="Run SoilGS Field PWA server")
    ap.add_argument("--host", default="0.0.0.0")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--config", default=str(APP_DIR / "models.json"))
    args = ap.parse_args()

    registry = ModelRegistry(Path(args.config))
    server = ThreadingHTTPServer((args.host, args.port), make_handler(registry))
    ip = lan_ip_hint()
    print(f"SoilGS Field PWA listening on:", flush=True)
    print(f"  Local:   http://127.0.0.1:{args.port}", flush=True)
    print(f"  Android: http://{ip}:{args.port}", flush=True)
    print(f"  Device:  {registry.device} | Config: {args.config}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down.", flush=True)
        server.server_close()


if __name__ == "__main__":
    main()

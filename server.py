"""Static LAN server. TTS runs only in scripts/generate_audio.py."""
from __future__ import annotations

import argparse
from contextlib import asynccontextmanager
import ipaddress
import json
from pathlib import Path
import socket
import subprocess

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
import uvicorn

from scripts.generate_audio import load_content

ROOT = Path(__file__).resolve().parent
VERSION = "1.0.0"


def lan_addresses() -> list[str]:
    """Read interfaces on macOS, with a hostname fallback (no internet probe)."""
    addresses: set[str] = set()
    try:
        output = subprocess.run(["/sbin/ifconfig"], capture_output=True, text=True, timeout=3).stdout
        for line in output.splitlines():
            parts = line.split()
            if len(parts) > 1 and parts[0] == "inet":
                addresses.add(parts[1])
    except (OSError, subprocess.TimeoutExpired):
        pass
    try:
        addresses.update(socket.gethostbyname_ex(socket.gethostname())[2])
    except OSError:
        pass
    result = []
    for address in addresses:
        ip = ipaddress.ip_address(address)
        if ip.version == 4 and ip.is_private and not ip.is_loopback and not ip.is_link_local:
            result.append(address)
    return sorted(result)


@asynccontextmanager
async def lifespan(application: FastAPI):
    port = application.state.port
    print(f"\nBlack Hole Explorer is running.\n\nThis Mac:\n  http://localhost:{port}", flush=True)
    if application.state.host == "0.0.0.0":
        print("\nOther devices on your Wi-Fi:", flush=True)
        for address in lan_addresses():
            print(f"  http://{address}:{port}", flush=True)
        print("\nListening on all interfaces for your trusted home LAN.\n", flush=True)
    yield


app = FastAPI(title="Black Hole Explorer", version=VERSION, lifespan=lifespan,
              docs_url=None, redoc_url=None, openapi_url=None)
settings = json.loads((ROOT / "config.json").read_text())["server"]
app.state.port = settings["port"]
app.state.host = settings["host"]


@app.middleware("http")
async def local_headers(request, call_next):
    response = await call_next(request)
    # Revalidate edited files, including WAVs: a browser refresh picks up new narration.
    response.headers["Cache-Control"] = "no-cache"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data:; media-src 'self'; connect-src 'self'; "
        "object-src 'none'; frame-ancestors 'none'; base-uri 'self'"
    )
    response.headers["Permissions-Policy"] = "microphone=(), camera=(), geolocation=()"
    return response


@app.get("/health")
def health():
    content = load_content()
    clips = content["narration"]
    missing = [clip["id"] for clip in clips if not (ROOT / "app" / clip["audio"]).is_file()]
    return {"status": "ok", "app": "Black Hole Explorer", "version": VERSION,
            "audio": {"total": len(clips), "ready": len(clips) - len(missing), "missing": missing}}


app.mount("/", StaticFiles(directory=ROOT / "app", html=True), name="app")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Serve Black Hole Explorer on your home Wi-Fi.")
    parser.add_argument("--port", type=int, default=settings["port"])
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("port must be between 1 and 65535")
    app.state.port = args.port
    uvicorn.run(app, host=settings["host"], port=args.port)

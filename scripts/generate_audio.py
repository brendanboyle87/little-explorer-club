"""Generate deterministic, human-named WAVs. No synthesis occurs in the app."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import sys
import wave

ROOT = Path(__file__).resolve().parents[1]
if __package__ in (None, ""):
    sys.path.insert(0, str(ROOT))
APP = ROOT / "app"
MANIFEST = APP / "audio/manifest.json"


def load_content(path: Path = APP / "content.json") -> dict:
    data = json.loads(path.read_text())
    if (path.parent / "catalog.json").exists():
        from scripts.catalog import merge_catalog
        data = merge_catalog(data, path.parent)
    seen = set()
    for clip in data["narration"]:
        identifier = clip["id"]
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", identifier) or identifier in seen:
            raise ValueError(f"Invalid or duplicate narration ID: {identifier}")
        if clip["audio"] != f"audio/{identifier}.wav" or not clip["text"].strip():
            raise ValueError(f"Invalid audio path or empty narration: {identifier}")
        seen.add(identifier)
    for scene in data["scenes"].values():
        for identifier in scene["clips"]:
            if identifier not in seen:
                raise ValueError(f"Unknown narration ID: {identifier}")
    return data


def clip_settings(clip, defaults, voice=None, speed=None):
    selected = {"text": clip["text"], "model": defaults["model"],
                "voice": voice or clip.get("voice") or defaults["voice"],
                "speed": speed if speed is not None else clip.get("speed", defaults["speed"]),
                "sample_rate": defaults["sample_rate"]}
    if not isinstance(selected["speed"], (int, float)) or not math.isfinite(selected["speed"]) or selected["speed"] <= 0:
        raise ValueError("Narration speed must be a positive, finite number")
    return selected


def cache_key(settings: dict) -> str:
    return hashlib.sha256(json.dumps(settings, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def valid_wav(path: Path) -> bool:
    try:
        with wave.open(str(path), "rb") as audio:
            return audio.getnframes() > 0 and audio.getframerate() > 0
    except (OSError, EOFError, wave.Error):
        return False


def save_manifest(manifest: dict):
    temp = MANIFEST.with_suffix(".tmp")
    temp.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    temp.replace(MANIFEST)


def generate(content: dict, defaults: dict, *, force=False, voice=None, speed=None, factory=None) -> int:
    """Factory injection lets tests check caching without loading an ML model."""
    manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {"schema": 1, "clips": {}}
    manifest["clips"] = {k: v for k, v in manifest["clips"].items()
                         if k in {clip["id"] for clip in content["narration"]}}
    pending = []
    for clip in content["narration"]:
        settings = clip_settings(clip, defaults, voice, speed)
        key = cache_key(settings)
        path = APP / clip["audio"]
        if not force and manifest["clips"].get(clip["id"], {}).get("hash") == key and valid_wav(path):
            print(f"  cached  {clip['id']}", flush=True)
        else:
            pending.append((clip, settings, key, path))
    if not pending:
        print("All narration is up to date. No model was loaded.", flush=True)
        return 0
    if factory is None:
        from kokoro_mlx import KokoroTTS
        factory = KokoroTTS.from_pretrained
    print(f"Loading {defaults['model']} once for {len(pending)} clips…", flush=True)
    tts = factory(defaults["model"])
    failures = 0
    try:
        for index, (clip, settings, key, path) in enumerate(pending, 1):
            temp = path.with_suffix(".tmp.wav")
            try:
                path.parent.mkdir(parents=True, exist_ok=True)
                print(f"[{index}/{len(pending)}] {clip['id']}", flush=True)
                result = tts.save(settings["text"], str(temp), voice=settings["voice"],
                                  speed=settings["speed"], sample_rate=settings["sample_rate"])
                if not valid_wav(temp):
                    raise ValueError("The model did not produce a valid, non-empty WAV")
                temp.replace(path)
                manifest["clips"][clip["id"]] = {"hash": key, "audio": clip["audio"],
                    "voice": settings["voice"], "speed": settings["speed"], "model": settings["model"],
                    "sample_rate": settings["sample_rate"], "duration": round(result.duration, 3)}
                save_manifest(manifest)
                print(f"  saved   {result.duration:.1f}s", flush=True)
            except Exception as error:
                failures += 1
                print(f"  FAILED {clip['id']}: {error}", file=sys.stderr, flush=True)
            finally:
                temp.unlink(missing_ok=True)
    finally:
        tts.close()
    print(f"Finished: {len(pending) - failures} generated, {failures} failed.", flush=True)
    return 1 if failures else 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--voice")
    parser.add_argument("--speed", type=float)
    parser.add_argument("--offline", action="store_true", help="Use cached weights and pronunciation data only")
    args = parser.parse_args()
    if args.offline:
        import os
        os.environ["HF_HUB_OFFLINE"] = "1"
    try:
        content = load_content()
        config = json.loads((ROOT / "config.json").read_text())["tts"]
        return generate(content, config, force=args.force, voice=args.voice, speed=args.speed)
    except Exception as error:
        print(f"Audio generation could not start: {error}\nSee README.md → Troubleshooting.", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

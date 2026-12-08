import json
from types import SimpleNamespace
import wave

import pytest

from scripts import generate_audio as generator


def test_hash_covers_all_sound_inputs():
    defaults = {"voice": "af_heart", "speed": .92, "sample_rate": 24000, "model": "test-model"}
    clip = {"text": "Hello", "voice": "af_bella", "speed": 1.1}
    baseline = generator.clip_settings(clip, defaults)
    assert baseline["voice"] == "af_bella"
    assert generator.clip_settings(clip, defaults, "af_heart", .9)["speed"] == .9
    for field, value in [("text", "Goodbye"), ("voice", "af_heart"), ("speed", 1.2), ("model", "another"), ("sample_rate", 48000)]:
        changed = baseline | {field: value}
        assert generator.cache_key(changed) != generator.cache_key(baseline)


@pytest.mark.parametrize("speed", [0, -1, float("nan"), float("inf")])
def test_invalid_speed(speed):
    with pytest.raises(ValueError):
        generator.clip_settings({"text": "Hi"}, {"voice": "af_heart", "model": "test", "sample_rate": 24000, "speed": speed})


def test_generation_caching_changes_force_and_failure(tmp_path, monkeypatch):
    app = tmp_path / "app"
    (app / "audio").mkdir(parents=True)
    monkeypatch.setattr(generator, "APP", app)
    monkeypatch.setattr(generator, "MANIFEST", app / "audio/manifest.json")
    calls, loads = [], []
    class FakeTTS:
        def save(self, text, path, **kwargs):
            calls.append(text)
            if text == "fail":
                raise RuntimeError("fixture failure")
            with wave.open(path, "wb") as wav:
                wav.setnchannels(1); wav.setsampwidth(2); wav.setframerate(24000); wav.writeframes(b"\0\0" * 240)
            return SimpleNamespace(duration=.01)
        def close(self):
            pass
    def factory(model):
        loads.append(model)
        return FakeTTS()
    content = {"narration": [{"id": "one", "text": "One", "audio": "audio/one.wav"}, {"id": "two", "text": "Two", "audio": "audio/two.wav"}]}
    config = {"voice": "af_heart", "model": "test", "speed": .92, "sample_rate": 24000}
    assert generator.generate(content, config, factory=factory) == 0
    assert len(loads) == 1 and calls == ["One", "Two"]
    assert generator.generate(content, config, factory=factory) == 0
    assert len(loads) == 1
    content["narration"][0]["text"] = "Edited"
    assert generator.generate(content, config, factory=factory) == 0
    assert calls[-1] == "Edited" and len(calls) == 3
    assert generator.generate(content, config, force=True, factory=factory) == 0
    assert len(calls) == 5
    (app / "audio/one.wav").write_bytes(b"corrupted")
    assert generator.generate(content, config, factory=factory) == 0
    assert generator.valid_wav(app / "audio/one.wav")
    content["narration"][0]["text"] = "fail"
    content["narration"][1]["text"] = "Continue"
    assert generator.generate(content, config, factory=factory) == 1
    assert calls[-1] == "Continue"
    assert not list(app.glob("audio/*.tmp.wav"))
    manifest = json.loads((app / "audio/manifest.json").read_text())
    assert manifest["clips"]["two"]["hash"] == generator.cache_key(generator.clip_settings(content["narration"][1], config))

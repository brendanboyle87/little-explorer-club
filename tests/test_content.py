import json
from pathlib import Path
import re

from scripts.generate_audio import APP, ROOT, load_content, valid_wav


def test_content_is_valid_and_all_references_exist():
    content = load_content()
    ids = {clip["id"] for clip in content["narration"]}
    assert {"formation", "flight", "distance", "inside", "starbirth", "starcolors", "galaxybirth", "collision", "nursery"} <= set(content["scenes"])
    for world in content["worlds"].values():
        assert world["welcome"] in ids
        assert all(choice["scene"] in content["scenes"] or choice["scene"] in content["worlds"] for choice in world["choices"])
    for scene in content["scenes"].values():
        assert set(scene["clips"]) <= ids
    # JS literal event IDs also resolve.
    javascript = (APP / "app.js").read_text()
    for identifier in re.findall(r"(?:speak\(|lastNarration:)['\"]([^'\"]+)['\"]", javascript):
        assert identifier in ids


def test_audio_filenames_resolve_to_the_expected_local_directory():
    for clip in load_content()["narration"]:
        path = (APP / clip["audio"]).resolve()
        assert path.parent == (APP / "audio").resolve()
        assert path.name == clip["id"] + ".wav"
        assert clip["scene"]


def test_shipped_narration_and_manifest_are_ready():
    manifest = json.loads((APP / "audio/manifest.json").read_text())
    for clip in load_content()["narration"]:
        assert valid_wav(APP / clip["audio"])
        metadata = manifest['clips'][clip['id']]
        assert metadata['audio'] == clip['audio']
        assert metadata['duration'] > 0 and len(metadata['hash']) == 64


def test_child_navigation_contains_no_external_links_or_speech_synthesis():
    html = (APP / "index.html").read_text()
    assert 'href="http' not in html
    for path in [APP / "app.js", APP / "js/audio.js"]:
        text = path.read_text()
        assert "speechSynthesis" not in text
        assert "getUserMedia" not in text
    assert json.loads((ROOT / "config.json").read_text())["tts"]["voice"] == "af_heart"


def test_sources_and_scientific_caveats():
    content = load_content()
    notes = json.loads((ROOT / "docs/science-notes.json").read_text())
    assert content["scenes"]["distance"]["schematic"] is True
    assert "parent" not in content
    assert set(notes["lessons"]) <= set(content["scenes"])
    urls = [item["url"] for item in notes["sources"]]
    assert any("esa.int" in url for url in urls)
    assert any("science.nasa.gov" in url for url in urls)
    assert "theory" in " ".join(notes["caveats"])

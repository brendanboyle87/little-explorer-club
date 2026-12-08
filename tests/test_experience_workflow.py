"""Readiness must detect broken teaching assets before a publication."""
import json
from pathlib import Path
import shutil

import pytest

from scripts.experience import create_brief, create_experience, set_archived, validation_errors
from scripts.generate_audio import load_content, cache_key, clip_settings

ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture
def project(tmp_path):
    shutil.copytree(ROOT / "app", tmp_path / "app")
    shutil.copy(ROOT / "config.json", tmp_path / "config.json")
    return tmp_path


def edit_content(root, change):
    path = root / "app/content.json"
    content = json.loads(path.read_text())
    change(content)
    path.write_text(json.dumps(content))


def test_current_assets_are_ready():
    assert validation_errors() == []


def test_edited_narration_requires_regeneration(project):
    edit_content(project, lambda content: content["narration"][0].update(text="New spoken text."))
    assert "Narration needs generation: welcome" in validation_errors(project)


def test_missing_wav_is_not_ready(project):
    (project / "app/audio/welcome.wav").unlink()
    assert "Missing or invalid WAV: welcome" in validation_errors(project)


def test_unknown_category_and_art_are_reported(project):
    path = project / 'app/catalog.json'
    catalog = json.loads(path.read_text())
    catalog['experiences'][0].update(category='missing-world', art='missing-picture')
    path.write_text(json.dumps(catalog))
    errors = validation_errors(project)
    assert 'Unknown experience category: formation' in errors
    assert 'Unknown menu artwork: formation -> missing-picture' in errors


def test_brief_preserves_question_and_does_not_overwrite(tmp_path):
    question = 'Why does it rain?\nWhat about snow?'
    path = create_brief("why-rain", question, "Weather", tmp_path)
    assert path.parent == tmp_path / "docs/questions"
    assert all(f"> {line}" in path.read_text() for line in question.splitlines())
    previous = path.read_bytes()
    with pytest.raises(FileExistsError):
        create_brief("why-rain", "different", "Space", tmp_path)
    assert path.read_bytes() == previous


@pytest.mark.parametrize("slug", ["../outside", "a/b", "", "Rain"])
def test_brief_rejects_paths_and_invalid_ids(tmp_path, slug):
    with pytest.raises(ValueError):
        create_brief(slug, "Question?", "Weather", tmp_path)
    assert not (tmp_path / "docs").exists()


def test_archive_restore_removes_navigation_and_preserves_files(project):
    before = (project / 'app/audio/massive-star.wav').read_bytes()
    set_archived('formation', True, project)
    content = load_content(project / 'app/content.json')
    assert 'formation' not in {choice['scene'] for choice in content['worlds']['blackholes']['choices']}
    assert (project / 'app/audio/massive-star.wav').read_bytes() == before
    assert 'formation' in content['scenes']
    assert validation_errors(project) == []
    set_archived('formation', False, project)
    assert load_content(project / 'app/content.json')['worlds']['blackholes']['choices'][0]['scene'] == 'formation'


def test_new_module_is_self_contained_and_requires_finished_audio(project):
    shared = {path: path.read_bytes() for path in (project / 'app').glob('*.js')}
    directory = create_experience('test-question', 'A test question?', 'test-category', root=project)
    assert directory.is_dir()
    assert (project / 'docs/questions/test-question.md').is_file()
    assert load_content(project / 'app/content.json')['worlds']['home']['choices'][0]['scene'] == 'space'
    assert 'Experience needs narration: test-question' in validation_errors(project)
    with pytest.raises(ValueError, match='Finish authoring'):
        set_archived('test-question', False, project)
    with pytest.raises(ValueError, match='already exists'):
        create_experience('test-question', 'Another?', 'test-category', root=project)
    # Reuse an existing real clip for a disposable fixture; production questions add their own.
    lesson = {'clips':['fixture-voice'], 'narration':[{'id':'fixture-voice','scene':'test-question','text':'Test voice','audio':'audio/fixture-voice.wav'}]}
    (directory / 'content.json').write_text(json.dumps(lesson))
    shutil.copy(project / 'app/audio/welcome.wav', project / 'app/audio/fixture-voice.wav')
    manifest_path = project / 'app/audio/manifest.json'
    manifest = json.loads(manifest_path.read_text())
    defaults = json.loads((project / 'config.json').read_text())['tts']
    manifest['clips']['fixture-voice'] = {'hash':cache_key(clip_settings(lesson['narration'][0], defaults)), 'audio':'audio/fixture-voice.wav'}
    manifest_path.write_text(json.dumps(manifest))
    assert validation_errors(project) == []
    set_archived('test-question', False, project)
    content = load_content(project / 'app/content.json')
    assert content['worlds']['home']['choices'][-1]['scene'] == 'test-category'
    assert content['worlds']['test-category']['choices'][0]['scene'] == 'test-question'
    assert all(path.read_bytes() == data for path, data in shared.items())


def test_module_paths_and_duplicate_ids_rejected(project):
    path = project / 'app/catalog.json'
    original = json.loads(path.read_text())
    duplicate = json.loads(path.read_text())
    duplicate['categories'].append(duplicate['categories'][0])
    path.write_text(json.dumps(duplicate))
    with pytest.raises(ValueError, match='duplicate catalog ID'):
        validation_errors(project)
    path.write_text(json.dumps(original))
    directory = create_experience('test-question', 'A test question?', 'space', root=project)
    catalog = json.loads(path.read_text())
    catalog['experiences'][-1]['content'] = '../config.json'
    path.write_text(json.dumps(catalog))
    with pytest.raises(ValueError, match='escapes app'):
        validation_errors(project)

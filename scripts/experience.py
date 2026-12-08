"""Fast, local authoring helpers. No model loading, networking or deployment."""
from __future__ import annotations

import argparse
from datetime import date
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
if __package__ in (None, ""):
    sys.path.insert(0, str(ROOT))

from scripts.catalog import ID, load_catalog, local_path
from scripts.generate_audio import cache_key, clip_settings, load_content, valid_wav


def validation_errors(root: Path = ROOT) -> list[str]:
    """Check shipped assets, menu reachability and audio matching current settings."""
    app = root / "app"
    content = load_content(app / "content.json")
    defaults = json.loads((root / "config.json").read_text())["tts"]
    manifest = json.loads((app / "audio/manifest.json").read_text())["clips"]
    worlds, scenes = content["worlds"], content["scenes"]
    clips = {clip["id"]: clip for clip in content["narration"]}
    art_ids = {node.get("id") for node in ET.parse(app / "assets/art.svg").iter()}
    catalog = content["catalog"]
    entries = {entry['id']: entry for entry in catalog['experiences']}
    categories = {category['id'] for category in catalog['categories']}
    collections = {group['id']: group for group in catalog['collections']}
    errors = []
    for item in catalog['categories'] + catalog['collections'] + catalog['experiences']:
        if not isinstance(item.get('title'), str) or not item['title'].strip():
            errors.append(f"Missing title: {item['id']}")
        if item.get('cover') and not local_path(app, item['cover']).is_file():
            errors.append(f"Missing cover artwork: {item['cover']}")
        art = item.get('art', '')
        if '/' in art:
            if not local_path(app, art).is_file(): errors.append(f"Missing card artwork: {art}")
        elif art not in art_ids:
            errors.append(f"Unknown menu artwork: {item['id']} -> {art}")
    for group in catalog['collections']:
        if group['category'] not in categories:
            errors.append(f"Unknown collection category: {group['id']}")
    for identifier, entry in entries.items():
        if entry['category'] not in categories:
            errors.append(f"Unknown experience category: {identifier}")
        group = entry.get('collection')
        if group and (group not in collections or collections[group]['category'] != entry['category']):
            errors.append(f"Invalid collection: {identifier}")
        if not isinstance(entry.get('archived'), bool):
            errors.append(f"Archive flag must be boolean: {identifier}")
        try:
            if date.fromisoformat(entry['published']).isoformat() != entry['published']: raise ValueError()
        except (KeyError, ValueError, TypeError): errors.append(f"Invalid publication date: {identifier}")
        if not isinstance(entry.get('question'), str) or not entry['question'].strip():
            errors.append(f"Missing question: {identifier}")
        if entry['kind'] not in ('legacy', 'module'):
            errors.append(f"Unknown experience kind: {identifier}")
        if entry['kind'] == 'module':
            expected = f'experiences/{identifier}/'
            if entry['content'] != expected + 'content.json' or entry['entry'] != expected + 'index.js':
                errors.append(f"Module files must live in {expected}")
            if not local_path(app, entry['entry']).is_file():
                errors.append(f"Missing experience module: {identifier}")
        if identifier not in scenes:
            errors.append(f"Missing experience content: {identifier}")
        elif not scenes[identifier]['clips']:
            errors.append(f"Experience needs narration: {identifier}")
    for identifier in scenes:
        if identifier not in entries:
            errors.append(f"Scene is missing from catalog: {identifier}")
    for asset in ("index.html", "app.js", "styles.css", "club.css", "assets/club-mark.svg",  "js/audio.js", "js/library.js", "js/experience-host.js"):
        if not (app / asset).is_file():
            errors.append(f"Missing app asset: {asset}")
    if "home" not in worlds:
        errors.append("No home world")
    for world_id, world in worlds.items():
        if world_id in scenes:
            errors.append(f"ID is both a world and scene: {world_id}")
        if world["welcome"] not in clips:
            errors.append(f"Unknown welcome clip: {world_id}")
        for choice in world["choices"]:
            target = choice["scene"]
            if target not in worlds and target not in scenes:
                errors.append(f"Unknown menu target: {world_id} -> {target}")
            if entries.get(target, {}).get("archived"):
                errors.append(f"Archived scene still in a menu: {target}")
    reached, pending = set(), ["home"]
    while pending:
        current = pending.pop()
        if current in reached:
            continue
        reached.add(current)
        pending.extend(choice["scene"] for choice in worlds.get(current, {}).get("choices", []))
    for scene_id, scene in scenes.items():
        if scene["world"] not in worlds:
            errors.append(f"Unknown scene world: {scene_id} -> {scene['world']}")
        if scene_id not in reached and not entries.get(scene_id, {}).get("archived"):
            errors.append(f"Scene cannot be reached from home: {scene_id}")
    for identifier, clip in clips.items():
        if clip["scene"] not in worlds and clip["scene"] not in scenes:
            errors.append(f"Unknown narration scene: {identifier} -> {clip['scene']}")
        if not valid_wav(app / clip["audio"]):
            errors.append(f"Missing or invalid WAV: {identifier}")
        metadata = manifest.get(identifier, {})
        if metadata.get("hash") != cache_key(clip_settings(clip, defaults)):
            errors.append(f"Narration needs generation: {identifier}")
        if metadata.get("audio") != clip["audio"]:
            errors.append(f"Manifest audio path mismatch: {identifier}")
    return errors


def create_brief(slug: str, question: str, category: str, root: Path = ROOT) -> Path:
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
        raise ValueError("Use a lowercase kebab-case slug, such as why-rain")
    if not question.strip() or not category.strip():
        raise ValueError("Question and category must not be empty")
    directory = root / "docs/questions"
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / f"{slug}.md"
    quoted_question = "\n".join(f"> {line}" for line in question.strip().splitlines())
    text = f"""# {slug}

Created: {date.today().isoformat()}
Status: draft
Category: {category.strip()}
World / scene IDs: undecided

## Question

{quoted_question}

## Answer and play

One-sentence answer: not yet written.
Child action and visible consequence: not yet chosen.
Discovery / reset / replay: not yet built.

## Sources and teaching limits

Record primary source URLs, the claims they support, and any simplifications.

## Verification and publication

Checks run and observed result: not yet checked.
Record deployment targets and version IDs in ignored local notes.
Remaining work: build the experience.

## Feedback

Record revisions and their outcomes here. Archive status in this record alone
does not hide an experience in the app; verify the runtime library separately.
"""
    with path.open("x") as output:
        output.write(text)
    return path


def save_catalog(catalog: dict, root: Path):
    path = root / 'app/catalog.json'
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")
    temporary.replace(path)


def set_archived(identifier: str, archived: bool, root: Path = ROOT):
    catalog = load_catalog(root / 'app')
    entry = next((e for e in catalog['experiences'] if e['id'] == identifier), None)
    if entry is None: raise ValueError(f'Unknown experience: {identifier}')
    if not archived:
        errors = validation_errors(root)
        if errors: raise ValueError('Finish authoring before restoring: ' + '; '.join(errors))
    entry['archived'] = archived
    save_catalog(catalog, root)


def create_experience(slug: str, question: str, category: str, *, category_title=None, root: Path = ROOT) -> Path:
    if not ID.fullmatch(slug) or not ID.fullmatch(category):
        raise ValueError('Experience and category IDs must be lowercase kebab-case')
    if not question.strip(): raise ValueError('Question must not be empty')
    catalog = load_catalog(root / 'app')
    used = {item['id'] for item in catalog['categories'] + catalog['collections'] + catalog['experiences']} | {'home'}
    directory = root / f'app/experiences/{slug}'
    record = root / f'docs/questions/{slug}.md'
    if slug in used or directory.exists() or record.exists():
        raise ValueError(f'Experience or record already exists: {slug}; revise it instead')
    if category not in {c['id'] for c in catalog['categories']}:
        if category in used or category == slug: raise ValueError('Category ID collides with another catalog ID')
        catalog['categories'].append(dict(id=category, title=category_title or category.replace('-', ' ').title(),
            subtitle='Follow your curiosity.', art='mystery', color='mint', welcome='welcome'))
    directory.mkdir(parents=True)
    (directory / 'index.js').write_text(SCAFFOLD)
    (directory / 'content.json').write_text(json.dumps(dict(clips=[], narration=[]), indent=2) + "\n")
    catalog['experiences'].append(dict(id=slug, title=question.strip(), question=question.strip(), category=category,
        art='mystery', color='mint', published=date.today().isoformat(), archived=True, kind='module',
        entry=f'experiences/{slug}/index.js', content=f'experiences/{slug}/content.json'))
    record = create_brief(slug, question, category_title or category, root)
    record.write_text(record.read_text().replace('World / scene IDs: undecided', f'Category ID: {category}\nExperience ID: {slug}'))
    save_catalog(catalog, root)
    return directory


SCAFFOLD = '''/** Replace this starter with the child's interaction. No private data or network calls. */
export function mount({root, content, initialState, speak, listen, signal, onCleanup}) {
  let value = initialState?.value || 0;
  const button = document.createElement('button');
  button.setAttribute('aria-label', 'Explore');
  root.append(button);
  const draw = () => { button.textContent = `✦ ${value}`; };
  listen(button, 'click', () => { value += 1; draw(); });
  draw();
  return {
    reset() { value = 0; draw(); },
    getState() { return {value}; },
    // Optional: tick(seconds), pause(), destroy(). Use listen() or signal for listeners.
    // Register timers/observers with onCleanup(). Let the shell advance animations.
  };
}
'''


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("status", help="Show inventory, readiness and handoff paths")
    commands.add_parser("check", help="Validate shipped content and current narration")
    for name in ('brief', 'new'):
        command = commands.add_parser(name, help='Create a durable record' if name == 'brief' else 'Scaffold an archived module and question record')
        command.add_argument('slug')
        command.add_argument('--question', required=True)
        command.add_argument('--category', required=True)
        if name == 'new': command.add_argument('--category-title')
    for name in ('archive', 'restore'):
        command = commands.add_parser(name, help=f'{name.title()} a catalog entry (deploy separately)')
        command.add_argument('slug')
    args = parser.parse_args(argv)
    try:
        if args.command in ('archive', 'restore'):
            set_archived(args.slug, args.command == 'archive')
            print(f"{args.command.title()}d {args.slug} locally. Publish to update the hosted library.")
            return 0
        if args.command == 'new':
            print(create_experience(args.slug, args.question, args.category, category_title=args.category_title).relative_to(ROOT))
            print('Hidden until complete. Add interaction and narration, generate audio, check, then restore and publish.')
            return 0
        if args.command == "brief":
            print(create_brief(args.slug, args.question, args.category).relative_to(ROOT))
            return 0
        if args.command == "status":
            content = load_content()
            print(f"{len(content['scenes'])} activities; {len(content['narration'])} narration clips")
            for entry in content["catalog"]["experiences"]:
                print(f"  {entry['id']}: {entry['category']} / {entry['kind']} / {'archived' if entry['archived'] else 'visible'}")
            for world_id, world in content["worlds"].items():
                choices = ", ".join(choice["scene"] for choice in world["choices"])
                print(f"  {world_id}: {choices}")
            print("Library overview: docs/project-state.md")
            print("Implementation map: docs/authoring.md; deployment: docs/cloudflare.md")
            print("This command does not check Cloudflare authentication or deployment status.")
        errors = validation_errors()
        for error in errors:
            print(f"FAIL: {error}", file=sys.stderr)
        if errors:
            print(f"{len(errors)} readiness issue(s).", file=sys.stderr)
            return 1
        print("Ready: menu/artwork references resolve; all WAVs match current narration settings.")
        return 0
    except (OSError, ValueError, KeyError, TypeError, ET.ParseError) as error:
        print(f"Could not complete {args.command}: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

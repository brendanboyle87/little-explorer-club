"""Catalog loading shared by audio generation, readiness and the LAN server."""
from __future__ import annotations
import json
from pathlib import Path
import re

ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def local_path(app: Path, value: str) -> Path:
    if not isinstance(value, str) or not value or any(c in value for c in ('\\', '?', '#', ':', '%')):
        raise ValueError(f"Invalid local asset path: {value}")
    path = app / value
    if value.startswith('/') or '..' in Path(value).parts or not path.resolve().is_relative_to(app.resolve()):
        raise ValueError(f"Asset path escapes app: {value}")
    return path


def load_catalog(app: Path) -> dict:
    catalog = json.loads((app / 'catalog.json').read_text())
    if catalog['version'] != 1:
        raise ValueError('Unsupported catalog version')
    identifiers = {'home'}
    for item in catalog['categories'] + catalog['collections'] + catalog['experiences']:
        identifier = item['id']
        if not ID.fullmatch(identifier) or identifier in identifiers:
            raise ValueError(f'Invalid or duplicate catalog ID: {identifier}')
        identifiers.add(identifier)
    return catalog


def merge_catalog(data: dict, app: Path) -> dict:
    catalog = load_catalog(app)
    worlds = {}
    active = [entry for entry in catalog['experiences'] if not entry['archived']]
    def choice(entry): return dict(entry, scene=entry['id'])
    for group in catalog['collections']:
        worlds[group['id']] = dict(group, parent=group['category'], choices=[choice(e) for e in active if e.get('collection') == group['id']])
    for category in catalog['categories']:
        groups = [choice(g) for g in catalog['collections'] if g['category'] == category['id'] and worlds[g['id']]['choices']]
        direct = [choice(e) for e in active if e['category'] == category['id'] and not e.get('collection')]
        worlds[category['id']] = dict(category, parent='home', choices=groups + direct)
    worlds['home'] = dict(catalog['home'], choices=[choice(c) for c in catalog['categories'] if worlds[c['id']]['choices']])
    for entry in catalog['experiences']:
        if entry['kind'] == 'module':
            lesson = json.loads(local_path(app, entry['content']).read_text())
            if entry['id'] in data['scenes']:
                raise ValueError(f"Module ID collides with legacy scene: {entry['id']}")
            data['scenes'][entry['id']] = dict(title=entry['title'], world=entry.get('collection') or entry['category'], clips=lesson['clips'])
            data['narration'].extend(lesson['narration'])
    for entry in catalog['experiences']:
        if entry['id'] in data['scenes']:
            data['scenes'][entry['id']]['world'] = entry.get('collection') or entry['category']
    data['worlds'] = worlds
    data['catalog'] = catalog
    return data

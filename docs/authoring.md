# Building an interactive answer

Start with the relationship the child can discover: change and compare, gather
and grow, move and reveal, or cause and effect. Make the first touch interesting,
keep controls large, and use short replayable narration. One small, complete toy
is a good first answer. Keep sources and teaching limits in the question record.

## A fresh chat

Open this repository in Codex and ask:

> Use $create-experience. He asked: “[his question]”. Build a small interactive
> answer and publish it to our private site.

Read `AGENTS.md` and `project-state.md`, then:

```sh
python3 scripts/experience.py status
python3 scripts/experience.py new why-rain --question 'Why does it rain?' --category weather --category-title Weather
```

The rain question is an example, not a queued request. `new` writes:

- `app/experiences/why-rain/index.js`: a minimal module to replace with the toy.
- `app/experiences/why-rain/content.json`: its clip order and narration.
- An **archived** catalog registration, plus a category if needed.
- `docs/questions/why-rain.md`: the durable brief, sources, feedback and checks.

It refuses to overwrite an existing experience or question record. For feedback,
read and revise the existing module and record. `brief` remains available for
research-only records; don't create a brief first if you want `new` to scaffold it.
The starter is hidden and has no voice placeholders. Readiness deliberately fails
until you supply real narration. Complete it before deploying the app.

## Catalog and navigation

`app/catalog.json` is the single source of visible library navigation.

| Field | Meaning |
| --- | --- |
| `id` | Unique kebab ID across categories, collections and experiences; stable for revisions |
| `title` / `question` | Short activity title / child-facing question on the featured card |
| `category` | Existing category ID; new categories appear when they have visible experiences |
| `theme` (category) | `club` by default; `space` selects the night sky for that category and its collections/experiences |
| `collection` | Optional collection within that category (Black Holes, Stars, Galaxies within Space) |
| `cover` | Optional local card illustration; use only artwork representing this saved question/category |
| `art` | Symbol in `assets/art.svg`, or an app-relative picture path, e.g. `experiences/why-rain/card.svg` |
| `color` | `peach`, `blue`, `mint` or `lavender` |
| `published` | ISO date of first publication; newest date wins, later registration breaks same-day ties |
| `archived` | Hides from featured, category and collection navigation; retains files and audio |
| `kind` | `module` for new questions; `legacy` for the existing nine Space activities |
| `entry` / `content` | For modules: `experiences/<id>/index.js` and `experiences/<id>/content.json` |

Set a suitable title, art and publication date before publishing. New category art
starts with the existing mystery picture; choose/create a fitting local image.
The shared home uses Discovery Lab: a flask mark, warm faint graph paper, teal
controls and simple pastel illustrations. `app/club.css` owns this identity. The
parent approved the lab mockup's structure but retained the earlier quiet artwork,
rather than its busy cosmic pictures. Space opts into its dark sky with
`theme: "space"`; other categories use `club`. See `design-assets.md`. Reuse local
artwork or create art for the actual question; never copy unrequested subjects
from mockup examples.

Home shows one large latest-discovery card, then populated broad category cards
under Previous discoveries. Currently that is just Space; Black Holes, Stars and
Galaxies appear after entering it. New categories stack vertically as real
questions arrive. Home and category lists scroll vertically with fixed-size touch
controls; there is no horizontal carousel, extra recent-question tile or filler.
The back arrow walks up one level and the house returns to the library.
Category/collection membership, publication order and archive flags remain
catalog-driven. Archiving the latest question promotes the next saved question.

The existing nine scenes use their original renderer and controls. Their menus
are now derived from the catalog. `app/content.json` holds only legacy scene and
narration data; `app/js/activities.js`, `cosmos.js` and `universe.js` remain the
legacy implementation. A normal new question does **not** edit those dispatchers
or `app/app.js`.

## Module contract

Export a synchronous `mount(context)` from `index.js`. Build the custom Canvas,
SVG or DOM interaction in `context.root`, and return `reset()` and `getState()`.
The latter returns small JSON-serializable state for tests and back/resume.
Restore `context.initialState` when present. `reset()` restores the initial toy.
The shell narrates the first clip on entry/reset and the last clip on replay.

Available context:

- `root`: the module's stage, sized by the responsive shell.
- `content`: this module's parsed content JSON (may include extra local data).
- `speak(id)`: interrupts with one of this module's registered clips.
- `listen(target, type, handler, options)`: event listener automatically removed on exit.
- `signal`: AbortSignal for your own listeners or asynchronous work.
- `onCleanup(callback)`: disconnect observers, cancel timers, or dispose resources.
- `initialState`: saved `getState()` result when returning from the category menu.

Optional returned methods: `tick(seconds)` for shell-driven animation,
`pause()` for visibility changes, `destroy()` for teardown. Prefer `tick` to a
separate animation loop. Root nodes, listeners and registered cleanup are removed
on exit. Late module imports cannot mount after the child has navigated away.
If code loads unsuccessfully, reset retries; home/back still work. Mount is
synchronous; asynchronous assets must respect `signal` and register cleanup.

The legacy canvas default has `pointer-events: none`; listen on the stage or
set `pointer-events: auto` on an interactive module canvas. Resize drawings to the
actual stage bounds and clean up resize observers on exit.

Use scoped classes or a local stylesheet linked from the module root (URL via
`new URL('./style.css', import.meta.url)`). Don't change global shell styles for
an ordinary question. Prefer local Canvas/SVG art to another media dependency.
Use picture controls, replayable voice and a visible consequence. Include useful
state in `getState()`, and support touch and a keyboard equivalent where practical.

Module content shape (replace the example text with the actual explanation):

```json
{
  "clips": ["why-rain-start"],
  "narration": [{
    "id": "why-rain-start",
    "scene": "why-rain",
    "text": "A short spoken explanation.",
    "display": "A short optional caption",
    "audio": "audio/why-rain-start.wav"
  }]
}
```

Clip IDs are globally unique; prefix with the question slug. List every clip the
module may speak in `clips`, putting the introduction first. All narration is
loaded into the same reusable player; no browser speech or runtime model calls.

## Audio, checks and publication

```sh
uv run python scripts/generate_audio.py --offline
python3 scripts/experience.py restore why-rain
python3 scripts/experience.py check
uv run pytest
uv run pytest --browser tests/test_browser.py -k '<relevant test name>'
npm run deploy:dry-run
```

`restore` first checks assets and audio, then makes the entry visible locally.
Test the actual new toy after this step and before publishing. These tools never
call models except the explicit audio generator, which only synthesizes changed
or missing WAVs. It loads narration from both legacy content and every registered
module, including archives. Keep `af_heart` / 0.92 unless the parent asks otherwise;
never use `--force` for routine additions. Save WAVs and the manifest with content.

Kokoro MLX requires Apple Silicon. A Linux cloud task can edit/test/reuse audio but
cannot run this generator unchanged. Report that limitation; don't introduce a
paid API or a bridge to the everyday Mac. Warm dependencies and models once.

Play the interaction at tablet size, inspect a screenshot, verify the actual
consequence, reset and back/resume, and check errors and audio. Add focused WebKit
phone checks for new layout/touch/audio behavior. `render_game_to_text()` includes
library choices or module state; `advanceTime(ms)` advances its `tick`. The browser
suite tests registration with intercepted disposable fixtures; no demo question
ships on the site. Keep test artifacts in ignored `work/`.

For a requested release, use the private target and access checks in [Cloudflare hosting](cloudflare.md). Keep account details and release identifiers in ignored local notes.

## Archive and restore

```sh
python3 scripts/experience.py archive why-rain
python3 scripts/experience.py restore why-rain
```

These change only the local catalog. Check and deploy when the request includes
updating the hosted library. Archive retains module code, saved audio, publication
date and the question record. Restore returns it to its category and original
ordering; it does not pretend to be a newly published question. Archive is
retirement from navigation, not deletion or a separate access restriction. The
site remains private under the existing exact-email Cloudflare policy.

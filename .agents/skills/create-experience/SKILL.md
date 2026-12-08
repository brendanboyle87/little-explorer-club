---
name: create-experience
description: Create or revise a narrated, touch-first answer to a child's question in Little Explorer Club. Use for new learning experiences and feedback on an existing experience in this repository.
---

# Create an experience

Read `AGENTS.md` and `docs/project-state.md`, then run
`python3 scripts/experience.py status`. Read `docs/authoring.md` for the relevant
integration points. Do not reconstruct the project from chat transcripts.

## Choose the smallest delightful answer

Infer reasonable defaults from the parent's question. Ask only when a missing
detail changes the answer materially. State the interaction you are building in
one sentence and begin. Favor a single concept with one or two controls and a
visible consequence: gather and grow, change and compare, move and reveal, or
cause and effect. Those are starting patterns, not restrictions on creativity.

For a routine addition, budget roughly a minute for framing/source verification,
four to six for implementation/narration, and two to three for checks/publication.
Do not promise the target when the question needs more research or new tooling.
Choose a complete small experience before a large multi-scene game.

## Implement and check

1. For a new question use `scripts/experience.py new <slug> --question "..."
   --category <id>` (optionally `--category-title "..."`). It creates an archived
   registration, a module, empty narration content and a question record. For
   feedback, revise the existing module and record. Don't overwrite prior work.
2. Implement in `app/experiences/<slug>/index.js` using the mount/reset/state
   contract in `docs/authoring.md`; put narration in that folder's `content.json`.
   Choose fitting local card art and catalog metadata. Keep new question logic
   out of shared navigation and the legacy activity/drawing dispatchers. Build an
   immediate visible response, replay, reset and a satisfying discovery. Keep
   sources/teaching limits in the question record (legacy notes remain in
   `docs/science-notes.json`). Generate only changed/new WAVs, then run
   `scripts/experience.py restore <slug>` to make it visible for local checks.
   Never replace blocked TTS with silent audio, browser speech or paid APIs.
3. Run `python3 scripts/experience.py check` and the relevant fast tests. Play the
   changed interaction at tablet size and inspect its screenshot. Check the result
   using `render_game_to_text()` where useful. Check phone/WebKit when layout,
   touch or audio behavior changes. Extend focused behavioral coverage if the
   interaction has a new rule; do not write tests that just mirror markup.
4. If publishing is part of the request, follow `docs/cloudflare.md`. Record deployment URLs and versions in ignored local notes, and keep verification results with the question. If hosting or credentials are unavailable, leave
   the playable local result and a precise remaining step; never claim it is live.

Keep records concise and current. End with what the child can do, where to open
it, and any material limitation. Persist implementation decisions in the repo so
a fresh chat can continue from feedback such as “make the rain easier to see.”

For retirement or restoration, use `scripts/experience.py archive <id>` or
`restore <id>`, check the actual library, and publish if requested. Retain sources,
audio and feedback. An archive flag hides the item and empty groups automatically.

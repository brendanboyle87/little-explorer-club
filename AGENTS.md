# Little Explorer Club

Build narrated, touch-first answers in the existing vanilla HTML/CSS/JS library. The child explores with picture controls, replayable audio and reset. A parent or contributor authors each question before publication.

- Use the repo-local `create-experience` skill for a new question or a substantial lesson revision. Read `docs/authoring.md` for the module contract and `docs/project-state.md` for the library overview.
- Use authoritative sources, preserve teaching limits in `docs/questions/`, and keep source notes outside the child-facing site. Retain existing activities and audio.
- Keep stable lesson tests on category routes. Test the changing latest-discovery card separately. Check touch, keyboard, replay, reset, back/resume and reduced motion for changed interactions.
- Run `python3 scripts/experience.py check` and `uv run pytest`. Run `uv run pytest --browser` for browser changes. Check asset packaging with `npm run deploy:dry-run`.
- Deploy only when requested, using the ignored target and configured Access policy in `docs/cloudflare.md`. Keep account details, family identity and release logs outside version control.

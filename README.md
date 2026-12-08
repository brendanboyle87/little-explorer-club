# Little Explorer Club

How does the can on a power pole help light a house? Little Explorer Club turns questions like this into small, narrated activities a child can play before they can read. In the transformer lesson, tap **Peek inside** to see the two coils, then light the window and hear how voltage changes.

[![Watch the transformer lesson. The house window lights up beside the two colored coils.](docs/demo/transformer-preview.png)](docs/demo/power-line-transformer.mp4)

[Watch the narrated transformer walkthrough (MP4)](docs/demo/power-line-transformer.mp4)

The library includes 17 activities across space, weather, prehistoric life, the body and everyday engineering. Each activity uses picture controls, saved narration and a reset. The published site is static and plays without model calls or microphone access.

## Run locally

With Python 3 installed, serve the bundled site directly.

```sh
python3 -m http.server 8000 --directory app --bind 127.0.0.1
```

Open `http://127.0.0.1:8000`. All 92 narration clips are included. For the development server, install Python 3.12 and uv, then run `uv sync --frozen` and `uv run python server.py`.

## Add a question

The [authoring guide](docs/authoring.md) covers the catalog, activity modules and narration. Each [question record](docs/questions/) includes the explanation, sources and limits of the teaching model. Audio regeneration uses Kokoro locally on Apple Silicon.

## Verify and deploy

```sh
python3 scripts/experience.py check
uv run pytest
uv run playwright install chromium webkit
uv run pytest --browser
npm ci
npm run deploy:dry-run
```

For a private instance, follow the [Cloudflare setup](docs/cloudflare.md). Each deployment supplies its own Worker and Access configuration.

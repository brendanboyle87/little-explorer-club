# Hosting a private library

Wrangler serves the contents of `app/`. Source, science notes, the walkthrough video and local configuration sit outside that directory. The site plays its bundled narration without an API key.

## Configure a deployment

1. Run `npm ci`. Use `npm run dev:cloudflare` for local development and `npm run deploy:dry-run` to check the public checkout.
2. Copy `wrangler.jsonc` to `wrangler.private.jsonc`. Set the Worker name, account ID and intended route for your Cloudflare account. For an existing Worker, use its current configuration. Both npm deployment commands below read this ignored file.
3. Protect the hostname with a Cloudflare Access self-hosted application and an allow policy for your chosen accounts. Cover alternate routes, keep preview URLs disabled and enable the production route only after its Access policy is in place. Cloudflare manages the policy independently of this repository.
4. Copy `cloudflare-access.example.json` to `cloudflare-access.json`. Set the production URL and expected Access login hostname. This ignored file configures the verification script.

## Release

```sh
npm run check
npm run deploy:check
npm run deploy
npm run check:deployment
```

The final check requests representative HTML, scripts, art and audio as a signed-out visitor and verifies their redirect destination. Open the protected site with an allowed account to check signed-in playback. Git pushes update source only.

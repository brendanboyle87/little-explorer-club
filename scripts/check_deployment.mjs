/** Check the public deployment's unauthenticated gate. No tokens or browser use. */
import { readFile } from "node:fs/promises";

const config = JSON.parse(await readFile(new URL("../cloudflare-access.json", import.meta.url), "utf8"));
const paths = ["/", "/content.json", "/catalog.json", "/app.js", "/js/library.js", "/js/experience-host.js", "/styles.css", "/club.css", "/assets/club-mark.svg", "/assets/airy/space.png", "/assets/airy/galaxies.png", "/assets/art.svg", "/audio/welcome.wav"];
let failures = 0;

for (const path of paths) {
  try {
    const response = await fetch(new URL(path, config.production_url), {
      redirect: "manual",
      credentials: "omit",
      signal: AbortSignal.timeout(15000),
      ...(path.endsWith(".wav") ? { headers: { Range: "bytes=0-99" } } : {}),
    });
    await response.body?.cancel();
    const location = response.headers.get("location");
    const target = location ? new URL(location, config.production_url) : null;
    const gated = [302, 303, 307, 308].includes(response.status)
      && target?.protocol === "https:"
      && target.hostname === config.auth_domain
      && target.pathname.startsWith("/cdn-cgi/access/login/");
    if (!gated) {
      failures += 1;
      console.error(`FAIL ${path}: HTTP ${response.status}; expected the configured Access login gate.`);
    } else {
      console.log(`PASS ${path}: HTTP ${response.status} → Cloudflare Access`);
    }
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${path}: ${error.message}`);
  }
}

if (failures) {
  console.error(`${failures} unauthenticated deployment check(s) failed.`);
  process.exitCode = 1;
} else {
  console.log("All checked paths require Access. The parent still verifies signed-in play.");
}

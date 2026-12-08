/** One reusable audio element: a new clip interrupts, and replay starts at zero. */
export class Narrator {
  constructor(clips, manifest, onStatus, onEnd) {
    this.clips = new Map(clips.map((clip) => [clip.id, clip]));
    this.manifest = manifest.clips || {};
    this.audio = new Audio();
    this.audio.preload = "auto";
    this.onStatus = onStatus;
    this.onEnd = onEnd;
    this.token = 0;
    this.state = "idle";
    this.id = null;
    this.preloaded = [];
    this.audio.addEventListener("ended", () => {
      this.report("idle");
      this.onEnd?.(this.id);
    });
    this.audio.addEventListener("error", () => {
      if (this.state === "loading" || this.state === "playing")
        this.report("missing");
    });
    this.audio.addEventListener("playing", () => this.report("playing"));
    this.audio.addEventListener("waiting", () => this.report("loading"));
  }

  url(clip) {
    const hash = this.manifest[clip.id]?.hash;
    return clip.audio + (hash ? `?v=${hash.slice(0, 16)}` : "");
  }

  report(state) {
    clearTimeout(this.watchdog);
    this.state = state;
    this.onStatus(state, this.clips.get(this.id));
    if (state === "loading") {
      this.watchdog = setTimeout(() => {
        this.audio.pause();
        this.report("missing");
      }, 10000);
    }
  }

  stop() {
    this.token += 1;
    this.audio.pause();
    this.report("idle");
  }

  play(id) {
    this.stop();
    this.id = id;
    const clip = this.clips.get(id);
    if (!clip) {
      this.report("missing");
      return Promise.resolve(false);
    }
    const token = this.token;
    this.audio.src = this.url(clip);
    this.audio.currentTime = 0;
    this.report("loading");
    // Calling play synchronously preserves the user gesture on Safari.
    return this.audio
      .play()
      .then(() => {
        if (token !== this.token) return false;
        this.report("playing");
        return true;
      })
      .catch((error) => {
        if (token !== this.token) return false;
        this.report(error.name === "NotAllowedError" ? "blocked" : "missing");
        return false;
      });
  }

  preload(ids) {
    this.preloaded = ids
      .slice(0, 2)
      .map((id) => {
        const clip = this.clips.get(id);
        if (!clip) return null;
        const audio = new Audio();
        audio.preload = "auto";
        audio.src = this.url(clip);
        return audio;
      })
      .filter(Boolean);
  }
}

/** Mount one trusted, repository-authored module. The shell owns time and audio. */
export class ExperienceHost {
  constructor(root, speak) { this.root = root; this.speak = speak; this.generation = 0; }

  close() {
    this.generation += 1;
    this.controller?.abort();
    const current = this.current;
    const cleanups = this.cleanups || [];
    this.current = null;
    this.cleanups = [];
    for (const cleanup of [() => current?.destroy?.(), ...cleanups.reverse()]) {
      try { cleanup(); } catch (error) { console.error(error); }
    }
    this.root.replaceChildren();
    this.root.removeAttribute('aria-busy');
  }

  async open(entry, initialState = null) {
    this.close();
    const generation = this.generation;
    this.controller = new AbortController();
    const {signal} = this.controller;
    const cleanups = this.cleanups = [];
    this.root.setAttribute('aria-busy', 'true');
    try {
      const module = await import(new URL(`../${entry.entry}`, import.meta.url));
      if (signal.aborted || generation !== this.generation) return;
      this.current = module.mount({
        root: this.root, content: entry.lesson, initialState, signal,
        speak: id => { if (!signal.aborted && entry.lesson.clips.includes(id)) this.speak(id); },
        listen: (target, type, handler, options = {}) => target.addEventListener(type, handler, {...options, signal}),
        onCleanup: callback => cleanups.push(callback),
      });
      if (!this.current || typeof this.current.reset !== 'function' || typeof this.current.getState !== 'function')
        throw new Error(`Experience ${entry.id} must return reset() and getState()`);
    } catch (error) {
      if (signal.aborted || generation !== this.generation) return;
      this.close();
      this.root.textContent = 'This adventure could not load. Tap reset to try again.';
      console.error(error);
    } finally {
      if (generation === this.generation) this.root.removeAttribute('aria-busy');
    }
  }

  reset() { this.current?.reset(); }
  tick(seconds) { this.current?.tick?.(seconds); }
  pause() { this.current?.pause?.(); }
  getState() { return this.current?.getState() ?? null; }
}

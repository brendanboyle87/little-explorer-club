import { loadLibrary, createCard } from "./js/library.js";
import { ExperienceHost } from "./js/experience-host.js";
import { Narrator } from "./js/audio.js";
import { Universe, horizonGeometry } from "./js/universe.js";

import { Activities, activityScenes } from "./js/activities.js";

const $ = (id) => document.getElementById(id);
const state = {
  scene: "home",
  step: 0,
  time: 0,
  stepTime: 0,
  captured: false,
  near: false,
  nearNarrated: false,
  dragged: false,
  toy: { x: 0.17, y: 0.65 },
  lastNarration: "welcome",
  world: "home",
  activity: null,
};
let content, library, host, narrator, universe, activities, mysteryTimer;
const moduleEntry = () => library?.entries.get(state.scene)?.kind === "module" ? library.entries.get(state.scene) : null;
let narrationQueue = [];
let returnAdventure = null;
const isMenu = () => Boolean(content?.worlds[state.scene]);
const clips = new Map();
const storyScenes = ["formation", "distance", "inside"];
const playfield = $("playfield");
const toy = $("space-toy");

function speak(id) {
  state.lastNarration = id;
  const clip = clips.get(id);
  if (clip) {
    $("narration-transcript").textContent = clip.text;
    if (!isMenu())
      $("scene-caption").textContent = clip.display || "";
  }
  narrator.play(id);
}

function audioStatus(status) {
  for (const id of ["replay-button", "welcome-replay"]) {
    $(id).dataset.audioState = status;
    $(id).setAttribute("aria-busy", String(status === "loading"));
  }
  $("audio-status").textContent =
    status === "loading"
      ? "Getting the voice ready…"
      : status === "missing"
        ? "Voice unavailable. Keep exploring!"
        : status === "blocked"
          ? "Tap the speaker to listen."
          : "";
}

function discovery(id, group = "discovery") {
  if (group === "star-found") {
    const findingStar = state.lastNarration.startsWith("nursery-found") || state.lastNarration === "nursery-complete";
    if (findingStar && ["playing", "loading"].includes(narrator.state)) {
      // Keep every discovery, even when the lens uncovers several stars quickly.
      narrationQueue.push({id, group});
    } else {
      narrationQueue = [];
      speak(id);
    }
    return;
  }
  if (["color", "path", "action"].includes(group)) {
    narrationQueue = [];
    speak(id);
    return;
  }
  if (narrator.state === "playing" || narrator.state === "loading") {
    narrationQueue = narrationQueue.filter(item => item.group !== group || group === "discovery");
    narrationQueue.push({id, group});
    if (narrationQueue.length > 2) narrationQueue.shift();
  } else speak(id);
}

function onAudioEnd(id) {
  if (narrationQueue.length) {
    speak(narrationQueue.shift().id);
    return;
  }
  // The question gets a real pause before the answer. Next and replay remain usable.
  if (
    id === "inside-question" &&
    state.scene === "inside" &&
    state.step === 3
  ) {
    mysteryTimer = setTimeout(() => {
      if (state.scene === "inside" && state.step === 3)
        setStep(4);
    }, 1400);
  }
}

function activeClip() {
  return content.worlds[state.scene]?.welcome || content.scenes[state.scene]?.clips[state.step] || "welcome";
}

function renderMenu() {
  const world = content.worlds[state.scene];
  if (!world) return;
  $("home-title").textContent = state.scene === "home" && library.newest ? "Latest discovery" : world.title;
  $("home-subtitle").textContent = world.subtitle || "Tap a picture. Follow your curiosity.";
  $("home-screen").dataset.world = state.scene;
  $("menu-home").hidden = state.scene === "home";
  $("menu-home").setAttribute("aria-label", `Back to ${content.worlds[world.parent || "home"].title}`);
  $("adventures").dataset.count = world.choices.length;
  $("adventures").setAttribute("aria-label", state.scene === "home" ? "Explore by category" : world.title);
  $("adventures").replaceChildren(...world.choices.map(choice => createCard(choice, returnAdventure?.state.scene === choice.scene)));
  $("category-heading").hidden = state.scene !== "home" || !world.choices.length;
  $("featured").hidden = state.scene !== "home" || !library.newest;
  $("featured-card").replaceChildren();
  if (!$("featured").hidden) {
    const category = library.catalog.categories.find(item => item.id === library.newest.category);
    const card = createCard({...library.newest, categoryTitle: category?.title});
    $("featured-card").append(card);
  }
  $("empty-library").hidden = world.choices.length > 0;
  $("library-scroll").scrollLeft = 0;
  $("library-scroll").scrollTop = 0;
}

function updateChrome() {
  const world = content.worlds[state.scene];
  const categoryId = library.entries.get(state.scene)?.category || world?.category || state.scene;
  const category = library.catalog.categories.find(item => item.id === categoryId);
  const theme = category?.theme === "space" ? "space" : "club";
  document.body.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === "space" ? "#101725" : "#fffcf6";
  const story = storyScenes.includes(state.scene);
  const activity = activityScenes.includes(state.scene);
  const modular = Boolean(moduleEntry());
  const interactive = state.scene === "flight" || activity || modular;
  const menu = isMenu();
  $("home-screen").hidden = !menu;
  $("scene-screen").hidden = menu;
  $("scene-screen").dataset.scene = state.scene;
  $("playfield").hidden = modular;
  $("module-stage").hidden = !modular;
  if (menu) return;
  $("scene-title").textContent = content.scenes[state.scene].title;
  $("activity-back").setAttribute("aria-label", `Back to ${content.worlds[state.world].title} activities`);
  $("scene-kicker").textContent =
    state.scene === "flight"
      ? "YOU ARE THE PILOT"
      : activity ? "PLAY. WONDER. DISCOVER." : "A LITTLE JOURNEY OF DISCOVERY";
  $("previous-button").hidden = !story;
  $("next-button").hidden = !story;
  $("reset-button").hidden = !interactive;
  $("step-dots").hidden = !story;
  $("flight-status").hidden = state.scene !== "flight";
  $("activity-ui").hidden = !activity;
  $("activity-controls").hidden = !activity;
  $("journey-badge").hidden = state.scene !== "distance";
  toy.hidden = state.scene !== "flight";
  $("drag-cue").hidden = state.scene !== "flight" || state.dragged || state.captured;
  $("horizon-label").hidden = !(
    state.scene === "flight" ||
    (state.scene === "formation" && state.step === 3)
  );
  $("mystery-mark").hidden = state.scene !== "inside" || state.step < 3;
  if (story) {
    const total = content.scenes[state.scene].clips.length;
    $("step-dots").replaceChildren(
      ...Array.from({ length: total }, (_, i) => {
        const dot = document.createElement("span");
        dot.className = i === state.step ? "active" : "";
        return dot;
      }),
    );
    $("step-dots").setAttribute(
      "aria-label",
      `Part ${state.step + 1} of ${total}`,
    );
    $("previous-button").disabled = state.step === 0;
    $("next-button").setAttribute(
      "aria-label",
      state.step === total - 1 ? "Start story again" : "Next part",
    );
    $("next-button")
      .querySelector("use")
      .setAttribute("href", `#${state.step === total - 1 ? "reset" : "next"}`);
  }
  if (state.scene === "flight") {
    toy.classList.toggle("captured", state.captured);
    toy.setAttribute("aria-disabled", String(state.captured));
    toy.setAttribute(
      "aria-label",
      `Spaceship. ${state.captured ? "Inside the horizon. Reset for a fresh adventure." : "Drag to explore; arrow keys move, Home resets."}`,
    );
    $("flight-status").classList.toggle("inside", state.captured);
    $("flight-status").replaceChildren(
      Object.assign(document.createElement("span"), {}),
      document.createTextNode(
        state.captured
          ? "Inside the horizon"
          : state.near
            ? "Close, but still outside"
            : "Outside the horizon",
      ),
    );
  }
  positionElements();
  if (!modular) activities?.sync();
}

function positionElements() {
  const box = playfield.getBoundingClientRect();
  const g = horizonGeometry(box.width, box.height);
  toy.style.left = `${state.toy.x * 100}%`;
  toy.style.top = `${state.toy.y * 100}%`;
  const dx = state.toy.x * box.width - g.x,
    dy = state.toy.y * box.height - g.y;
  const near = Math.max(0, 1 - Math.hypot(dx, dy) / (g.r * 2));
  toy.querySelector("svg").style.transform = state.captured
    ? "scale(.65)"
    : `rotate(${(Math.atan2(dy, dx) * 180) / Math.PI + 90 - 30}deg) scale(1,${1 + near * 0.24})`;
  $("drag-cue").style.left = `${state.toy.x * 100 + 7}%`;
  $("drag-cue").style.top = `${state.toy.y * 100 + 9}%`;
  $("horizon-label").style.left = `${g.x}px`;
  $("horizon-label").style.top = `${g.y + g.r + 18}px`;
  $("horizon-label").style.transform = "translateX(-50%)";
  if (state.scene === "formation") {
    $("horizon-label").style.left = "50%";
    $("horizon-label").style.top =
      `${box.height * 0.48 + Math.min(box.width * 0.19, box.height * 0.24) + 18}px`;
  }
}

function navigate(scene) {
  if (!content || !(content.scenes[scene] || content.worlds[scene]) || library.entries.get(scene)?.archived) return;
  host.close();
  clearTimeout(mysteryTimer);
  narrationQueue = [];
  narrator.stop();
  const resume = !content.worlds[scene] && returnAdventure?.state.scene === scene ? returnAdventure : null;
  if (!content.worlds[scene]) returnAdventure = null;
  if (content.worlds[scene]) state.world = scene;
  else state.world = content.scenes[scene].world;
  state.scene = scene;
  state.step = 0;
  state.stepTime = 0;
  state.captured = false;
  state.near = false;
  state.nearNarrated = false;
  state.dragged = false;
  state.toy = { x: 0.17, y: 0.65 };
  if (resume) Object.assign(state, resume.state);
  activities.start(moduleEntry() ? "home" : scene, resume?.state.activity, resume?.events);
  renderMenu();
  updateChrome();
  if (!moduleEntry()) universe.resize();
  if (isMenu()) {
    state.lastNarration = activeClip();
    $("narration-transcript").textContent = "";
    if (scene !== "home") speak(activeClip());
    $("menu-home").focus({ preventScroll: true });
    return;
  }
  speak(resume ? resume.state.lastNarration : activeClip());
  if (moduleEntry()) host.open(moduleEntry(), resume?.moduleState);
  if (resume) narrationQueue = resume.queue;
  narrator.preload(content.scenes[scene].clips.slice(1, 3));
  $("home-button").focus({ preventScroll: true });
}

function setStep(step) {
  clearTimeout(mysteryTimer);
  const ids = content.scenes[state.scene].clips;
  state.step = (step + ids.length) % ids.length;
  state.stepTime = 0;
  updateChrome();
  speak(ids[state.step]);
  narrator.preload(ids.slice(state.step + 1, state.step + 3));
  universe.draw();
}

function resetTrip(narrate = true) {
  narrationQueue = [];
  if (moduleEntry()) {
    if (host.current) host.reset();
    else host.open(moduleEntry());
    if (narrate) speak(activeClip());
    return;
  }
  if (activityScenes.includes(state.scene)) {
    activities.start(state.scene);
    universe.draw();
    if (narrate) speak(activeClip());
    return;
  }
  state.captured = false;
  state.near = false;
  state.nearNarrated = false;
  state.dragged = false;
  state.toy = { x: 0.17, y: 0.65 };
  updateChrome();
  universe.draw();
  if (narrate) speak("flight-start");
}

function moveToy(x, y) {
  if (state.captured) return;
  const box = playfield.getBoundingClientRect();
  const g = horizonGeometry(box.width, box.height);
  const margin = Math.min(45, box.height * 0.2);
  const previous = { x: state.toy.x * box.width, y: state.toy.y * box.height };
  const target = {
    x: Math.max(margin, Math.min(box.width - margin, x)),
    y: Math.max(margin, Math.min(box.height - margin, y)),
  };
  state.toy = { x: target.x / box.width, y: target.y / box.height };
  state.dragged = true;
  const distance = Math.hypot(
    state.toy.x * box.width - g.x,
    state.toy.y * box.height - g.y,
  );
  // Check the entire drag segment so a quick swipe cannot jump through the horizon.
  const dx = target.x - previous.x,
    dy = target.y - previous.y;
  const fx = previous.x - g.x,
    fy = previous.y - g.y;
  const a = dx * dx + dy * dy,
    b = 2 * (fx * dx + fy * dy),
    c = fx * fx + fy * fy - g.r * g.r;
  const discriminant = b * b - 4 * a * c;
  const intersection =
    a > 0 && discriminant >= 0 ? (-b - Math.sqrt(discriminant)) / (2 * a) : -1;
  if (distance <= g.r || (intersection >= 0 && intersection <= 1)) {
    if (intersection >= 0 && intersection <= 1)
      state.toy = {
        x: (previous.x + dx * intersection) / box.width,
        y: (previous.y + dy * intersection) / box.height,
      };
    state.captured = true;
    state.captureTime = state.time;
    speak("flight-crossed");
  } else {
    state.near = distance < g.r * 1.7;
    if (state.near && !state.nearNarrated) {
      state.nearNarrated = true;
      if (state.scene === "flight") speak("flight-near");
    }
  }
  updateChrome();
  universe.draw();
}

let dragPointer = null;
toy.addEventListener("pointerdown", (event) => {
  if (state.captured || event.button > 0) return;
  event.preventDefault();
  dragPointer = event.pointerId;
  toy.setPointerCapture(event.pointerId);
  state.dragged = true;
  $("drag-cue").hidden = true;
});
toy.addEventListener("pointermove", (event) => {
  if (event.pointerId !== dragPointer) return;
  event.preventDefault();
  const box = playfield.getBoundingClientRect();
  moveToy(event.clientX - box.left, event.clientY - box.top);
});
function releaseDrag(event) {
  if (event.pointerId === dragPointer) dragPointer = null;
}
toy.addEventListener("pointerup", releaseDrag);
toy.addEventListener("pointercancel", releaseDrag);
toy.addEventListener("lostpointercapture", releaseDrag);
toy.addEventListener("keydown", (event) => {
  const delta = {
    ArrowLeft: [-22, 0],
    ArrowRight: [22, 0],
    ArrowUp: [0, -22],
    ArrowDown: [0, 22],
  }[event.key];
  if (event.key === "Home") {
    event.preventDefault();
    resetTrip();
    return;
  }
  if (delta) {
    event.preventDefault();
    const box = playfield.getBoundingClientRect();
    moveToy(
      state.toy.x * box.width + delta[0],
      state.toy.y * box.height + delta[1],
    );
  }
});

$("home-screen").addEventListener("click", event => {
  const button = event.target.closest("[data-scene]");
  if (button) navigate(button.dataset.scene);
});
$("menu-home").addEventListener("click", () => navigate(content.worlds[state.scene]?.parent || "home"));
$("activity-back").addEventListener("click", () => {
  const saved = JSON.parse(JSON.stringify(state));
  if (saved.activity) saved.activity.playing = false;
  returnAdventure = {state:saved, events:[...activities.events], queue:[...narrationQueue], moduleState: host.getState()};
  navigate(state.world);
});
$("home-button").addEventListener("click", () => navigate("home"));
$("next-button").addEventListener("click", () => setStep(state.step + 1));
$("previous-button").addEventListener("click", () => setStep(state.step - 1));
$("reset-button").addEventListener("click", () => resetTrip());
$("replay-button").addEventListener("click", () => {
  clearTimeout(mysteryTimer);
  narrationQueue = [];
  speak(state.lastNarration);
});
$("welcome-replay").addEventListener("click", () => {
  if (narrator) { narrationQueue = []; speak(activeClip()); }
});
function updateFullscreenButton() {
  const active = Boolean(
    document.fullscreenElement || document.webkitFullscreenElement,
  );
  $("fullscreen-button").setAttribute("aria-pressed", String(active));
  $("fullscreen-button").setAttribute(
    "aria-label",
    active ? "Leave fullscreen" : "Enter fullscreen",
  );
  $("fullscreen-button").title = active ? "Leave full screen" : "Full screen";
  $("fullscreen-button")
    .querySelector("use")
    .setAttribute("href", active ? "#fullscreen-exit" : "#fullscreen");
}

function toggleFullscreen() {
  const active = document.fullscreenElement || document.webkitFullscreenElement;
  const root = document.documentElement;
  const unavailable = () => {
    $("audio-status").textContent = "This browser isn't allowing full screen.";
  };
  try {
    let result;
    if (active) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (!exit) return unavailable();
      result = exit.call(document);
    } else if (root.requestFullscreen) {
      // Invoke directly from the tap; fullscreen requires a user gesture.
      result = root.requestFullscreen({ navigationUI: "hide" });
    } else if (root.webkitRequestFullscreen) {
      result = root.webkitRequestFullscreen();
    } else {
      return unavailable();
    }
    Promise.resolve(result).then(updateFullscreenButton).catch(unavailable);
  } catch {
    unavailable();
  }
}

$("fullscreen-button").addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", updateFullscreenButton);
document.addEventListener("webkitfullscreenchange", updateFullscreenButton);
document.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "f" && !event.ctrlKey && !event.metaKey)
    toggleFullscreen();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    narrator?.stop();
    clearTimeout(mysteryTimer);
    narrationQueue = [];
    if (state.activity) state.activity.playing = false;
    host?.pause();
    activities?.sync();
  }
});
window.addEventListener("resize", () => {
  if (universe) {
    universe.resize();
    positionElements();
    activities?.sync();
  }
});

function advance(ms) {
  if (isMenu()) return;
  const seconds = Math.max(0, Math.min(ms, 60000)) / 1000;
  if (moduleEntry()) { host?.tick(seconds); return; }
  state.time += seconds;
  state.stepTime += seconds;
  activities?.tick(seconds);
  if (state.captured && state.scene === "flight") {
    const box = playfield.getBoundingClientRect();
    const g = horizonGeometry(box.width, box.height);
    const factor = universe.motion ? 1 - Math.exp(-seconds * 0.8) : 1;
    state.toy.x += (g.x / box.width - state.toy.x) * factor;
    state.toy.y += (g.y / box.height - state.toy.y) * factor;
    positionElements();
  }
  universe?.draw();
}
window.advanceTime = advance;
window.render_game_to_text = () => {
  const box = playfield.getBoundingClientRect();
  const g = horizonGeometry(box.width, box.height);
  return JSON.stringify({
    scene: state.scene,
    world: state.world,
    activity: moduleEntry() ? host?.getState() : state.activity,
    library: isMenu() ? { choices: content.worlds[state.scene].choices.map(choice => choice.scene), newest: library.newest?.id || null } : undefined,
    step: state.step,
    coordinates:
      "Playfield pixels: origin top left, x right, y down. Activity positions are normalized 0–1 within the playfield. Drawings schematic, not to scale.",
    playfield: { width: box.width, height: box.height },
    horizon: g,
    toy: {
      object: "rocket",
      x: state.toy.x * box.width,
      y: state.toy.y * box.height,
    },
    captured: state.captured,
    near: state.near,
    narration: state.lastNarration,
    audio: narrator?.state || "idle",
    resetAvailable: Boolean(moduleEntry()) || state.scene === "flight" || activityScenes.includes(state.scene),
  });
};

async function init() {
  try {
    // Inline our local symbol library: Safari paints gradients inconsistently in external <use>.
    const artwork = await fetch("assets/art.svg");
    if (!artwork.ok) throw new Error("Artwork unavailable");
    const svg = new DOMParser().parseFromString(
      await artwork.text(),
      "image/svg+xml",
    ).documentElement;
    const symbols = document.importNode(svg, true);
    symbols.classList.add("art-library");
    symbols.setAttribute("aria-hidden", "true");
    document.body.append(symbols);
    library = await loadLibrary();
    content = library.content;
    content.narration.forEach((clip) => clips.set(clip.id, clip));
    let manifest = { clips: {} };
    try {
      const r = await fetch("audio/manifest.json");
      if (r.ok) manifest = await r.json();
    } catch {
      /* Missing metadata does not stop the toy. */
    }
    narrator = new Narrator(
      content.narration,
      manifest,
      audioStatus,
      onAudioEnd,
    );
    host = new ExperienceHost($("module-stage"), speak);
    universe = new Universe($("space-canvas"), () => state);
    activities = new Activities(() => state, discovery, () => universe.draw(), navigate);
    renderMenu();
    updateChrome();
    let last = performance.now();
    const frame = (now) => {
      const ms = Math.min(now - last, 50);
      last = now;
      if (!document.hidden && !isMenu())
        advance(ms);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    document.body.dataset.ready = "true";
  } catch (error) {
    $("audio-status").textContent =
      "The explorer could not load. Ask a grown-up to reload the page.";
    console.error(error);
  }
}
init();

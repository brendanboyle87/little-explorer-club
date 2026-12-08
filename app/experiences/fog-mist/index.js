// A damp meadow teaching model, with enlarged liquid drops in the close-up.
export function mount({root, initialState, speak, listen}) {
  let cooling = Math.max(0, Math.min(2, Math.round(Number(initialState?.cooling) || 0)));
  let discovered = Boolean(initialState?.discovered);
  let time = 0;
  const moon = '<path d="M36 6A19 19 0 1 0 43 34 17 17 0 0 1 36 6Z" fill="#d3d8f3" stroke="currentColor" stroke-width="2"/><path d="M10 5v8m-4-4h8" stroke="currentColor" stroke-width="2"/>';
  const sun = '<circle cx="24" cy="24" r="11" fill="#f5cc79"/><path d="M24 2v7m0 30v7M2 24h7m30 0h7M8 8l5 5m22 22 5 5M8 40l5-5m22-22 5-5" stroke="#e7ac49" stroke-width="3" stroke-linecap="round"/>';
  const drops = Array.from({length: 24}, (_, i) => {
    const a = i * 2.39996, r = 13 + Math.sqrt(i / 24) * 49;
    const x = 643 + Math.cos(a) * r, y = 274 + Math.sin(a) * r;
    return `<g class="fm-drop" data-drop="${i}"><circle cx="${x}" cy="${y}" r="${5 + i % 3}" fill="#d3edf4" stroke="#73a9bd" stroke-width="1.8"/><circle cx="${x - 2}" cy="${y - 2}" r="1.8" fill="white"/></g>`;
  }).join('');
  root.innerHTML = `
    <link rel="stylesheet" href="${new URL('./style.css', import.meta.url).href}">
    <div class="fm-meadow">
      <p class="fm-prompt" aria-live="polite"></p>
      <svg class="fm-picture" viewBox="0 0 800 430" role="img" aria-label="A clear meadow with a rabbit, a pond, and a close-up of the air">
        <defs>
          <linearGradient id="fm-sky" x2="0" y2="1"><stop stop-color="#e8eff5"/><stop offset="1" stop-color="#fff6df"/></linearGradient>
          <linearGradient id="fm-mist" x2="0" y2="1"><stop stop-color="#f5faf9" stop-opacity="0"/><stop offset=".4" stop-color="#f5faf9" stop-opacity=".9"/><stop offset="1" stop-color="#f5faf9"/></linearGradient>
          <clipPath id="fm-window"><rect x="22" y="18" width="756" height="375" rx="42"/></clipPath>
        </defs>
        <g clip-path="url(#fm-window)">
          <rect x="22" y="18" width="756" height="375" fill="url(#fm-sky)"/>
          <rect class="fm-night" x="22" y="18" width="756" height="375" fill="#9ba8cc" opacity="0"/>
          <g class="fm-sun" transform="translate(108 53) scale(1.9)">${sun}</g>
          <g class="fm-moon" transform="translate(108 53) scale(1.9)" opacity="0">${moon}</g>
          <path d="M0 240Q160 94 327 215Q490 70 800 234V410H0Z" fill="#c2d7ce"/>
          <path d="M0 285Q200 162 423 273Q630 150 800 240V410H0Z" fill="#a4c5ad"/>
          <g fill="#6d9a87" stroke="#618b7c" stroke-width="5" stroke-linecap="round">
            <path d="M235 270v-73m-42 47 42-91 42 91Z"/><path d="M494 277v-92m-49 54 49-109 49 109Z"/>
            <path d="M688 269v-60m-30 31 30-71 30 71Z"/>
          </g>
          <path d="M0 350Q190 249 399 323Q600 262 800 320V420H0Z" fill="#d5dfb4"/>
          <ellipse cx="180" cy="350" rx="98" ry="24" fill="#add4d9"/>
          <path d="M113 348h44m20 12h57m-41-22h38" stroke="#e6f3ee" stroke-width="4" stroke-linecap="round"/>
          <g class="fm-rabbit">
            <ellipse cx="388" cy="336" rx="45" ry="9" fill="#a6bd91" opacity=".6"/>
            <ellipse cx="388" cy="305" rx="30" ry="32" fill="#fff6e5"/>
            <circle cx="365" cy="318" r="13" fill="#fffdf4"/>
            <ellipse cx="406" cy="281" rx="24" ry="23" fill="#fff6e5"/>
            <ellipse cx="396" cy="249" rx="8" ry="27" fill="#fff6e5" transform="rotate(-13 396 249)"/>
            <ellipse cx="415" cy="247" rx="8" ry="30" fill="#fff6e5" transform="rotate(8 415 247)"/>
            <path d="m396 257-3-21m22 18 2-21" stroke="#e9b9a8" stroke-width="5" stroke-linecap="round"/>
            <circle cx="412" cy="277" r="3.5" fill="#3c6563"/><circle cx="426" cy="287" r="3" fill="#d59e92"/>
            <ellipse cx="408" cy="330" rx="17" ry="7" fill="#fff6e5"/>
          </g>
          <g stroke="#7ea17f" stroke-width="3" fill="none" stroke-linecap="round"><path d="m62 354 3-12 7 12m222-13 4-13 7 13m169 28 5-14 7 14m-46-63 4-10 5 10"/></g>
          <g class="fm-fog" opacity="0">
            <rect x="22" y="140" width="756" height="253" fill="url(#fm-mist)"/>
            <g class="fm-drift" fill="none" stroke="#fbfdfb" stroke-linecap="round">
              <path d="M-100 245Q80 211 240 248T600 245T950 245" stroke-width="33" opacity=".6"/>
              <path d="M-160 303Q60 270 240 301T590 301T960 301" stroke-width="43" opacity=".7"/>
              <path d="M-80 355Q130 330 330 355T760 354" stroke-width="27" opacity=".8"/>
            </g>
          </g>
        </g>
        <rect x="22" y="18" width="756" height="375" rx="42" fill="none" stroke="#d4d9cb" stroke-width="3"/>
        <path d="M503 292h36l27-13" fill="none" stroke="#6f9293" stroke-width="3" stroke-dasharray="5 8"/>
        <path d="m699 334 27 30" stroke="#5b8b8b" stroke-width="17" stroke-linecap="round"/>
        <circle cx="643" cy="274" r="82" fill="#f9fcf8" stroke="#5b8b8b" stroke-width="8"/>
        <g class="fm-drops">${drops}</g>
        <g class="fm-clear-air" fill="none" stroke="#bbd4d1" stroke-width="2.5" stroke-linecap="round"><path d="M607 264h58m-43 20h49"/><path d="m660 260 7 4-7 4m6 12 7 4-7 4"/></g>
        <text class="fm-lens-label" x="643" y="413" text-anchor="middle" fill="#476f70" font-size="20" font-family="system-ui, sans-serif"></text>
      </svg>
      <div class="fm-weather" aria-label="Change the meadow temperature">
        <button class="fm-cool" type="button" aria-label="Cool the damp air"><svg viewBox="0 0 48 48" aria-hidden="true">${moon}</svg><span>Cool</span><b aria-hidden="true">↓</b></button>
        <div class="fm-stages" aria-hidden="true"><i></i><i></i><i></i></div>
        <button class="fm-warm" type="button" aria-label="Warm the damp air"><svg viewBox="0 0 48 48" aria-hidden="true">${sun}</svg><span>Warm</span><b aria-hidden="true">↑</b></button>
      </div>
    </div>`;
  const $ = selector => root.querySelector(selector);
  const names = ['clear', 'mist', 'fog'];
  function draw() {
    $('.fm-prompt').textContent = ['Cool the air. Make a little cloud!', 'Misty! Can you still see the rabbit?', 'Fog! A cloud near the ground.'][cooling];
    $('.fm-fog').setAttribute('opacity', [0, .38, .92][cooling]);
    $('.fm-night').setAttribute('opacity', cooling * .12);
    $('.fm-sun').setAttribute('opacity', cooling === 0 ? 1 : 0);
    $('.fm-moon').setAttribute('opacity', cooling > 0 ? 1 : 0);
    $('.fm-clear-air').setAttribute('visibility', cooling === 0 ? 'visible' : 'hidden');
    root.querySelectorAll('.fm-drop').forEach((el, i) => el.setAttribute('visibility', i < [0, 8, 24][cooling] ? 'visible' : 'hidden'));
    $('.fm-lens-label').textContent = cooling === 0 ? 'Invisible water vapor' : 'Water drops, enlarged';
    $('.fm-cool').disabled = cooling === 2;
    $('.fm-warm').disabled = cooling === 0;
    root.querySelectorAll('.fm-stages i').forEach((el, i) => el.dataset.active = String(i === cooling));
    $('.fm-picture').setAttribute('aria-label', cooling === 0
      ? 'Clear damp air. The rabbit is easy to see. Water vapor is invisible.'
      : `${names[cooling]}. The rabbit is ${cooling === 1 ? 'slightly' : 'mostly'} hidden by floating water drops. The close-up shows ${[0, 8, 24][cooling]} enlarged round liquid drops.`);
  }
  listen($('.fm-cool'), 'click', () => {
    if (cooling >= 2) return;
    cooling += 1;
    if (cooling === 2) discovered = true;
    draw(); speak(`fog-mist-${names[cooling]}`);
  });
  listen($('.fm-warm'), 'click', () => {
    if (cooling <= 0) return;
    cooling -= 1;
    draw(); speak(`fog-mist-${cooling === 0 ? 'clear' : 'warming'}`);
  });
  draw();
  return {
    reset() { cooling = 0; discovered = false; time = 0; $('.fm-drift').removeAttribute('transform'); draw(); },
    tick(seconds) {
      if (!cooling || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      time += seconds;
      $('.fm-drift').setAttribute('transform', `translate(${Math.sin(time * .35) * 20} 0)`);
    },
    getState() { return {cooling, weather: names[cooling], dropletsInCloseup: [0, 8, 24][cooling], vaporVisible: false, rabbitVisibility: ['clear', 'hazy', 'mostly hidden'][cooling], discovered, coordinates: 'SVG origin top left; x right, y down. Close-up drops enlarged; no physical scale.'}; }
  };
}

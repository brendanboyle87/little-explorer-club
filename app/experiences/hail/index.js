// An enlarged teaching cutaway: rising air supports ice while drops freeze onto it.
export function mount({root, initialState, speak, listen}) {
  let size = Math.max(0, Math.min(3, Math.round(Number(initialState?.size) || 0)));
  let phase = ['seed', 'cloud', 'falling', 'ground'].includes(initialState?.phase) ? initialState.phase : 'seed';
  if (size === 0) phase = 'seed';
  let fall = Math.max(0, Math.min(1, Number(initialState?.fallProgress) || 0));
  let discoveries = {...{small: false, big: false}, ...initialState?.discoveries};
  let pulse = 0;
  const arrow = '<path d="M24 42V7m-13 13L24 7l13 13" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
  const drop = '<path d="M0-13C-4-6-10-1-10 5a10 10 0 0 0 20 0C10-1 4-6 0-13Z" fill="#83c8e0" stroke="#4b8aa8" stroke-width="2"/>';
  const snow = '<path d="M0-19v38m-16-28 32 18m-32 0L16-9m-16-4-5-5m5 5 5-5m9 13 2-7m-2 7 7 1M14 8l7-1m-7 1 2 7M0 13l-5 5m5-5 5 5m-19-10-2 7m2-7-7-1m7-13-7 1m7-1-2-7" fill="none" stroke="#6b90a5" stroke-width="2.5" stroke-linecap="round"/>';
  root.innerHTML = `
    <link rel="stylesheet" href="${new URL('./style.css', import.meta.url).href}">
    <div class="hail-lab">
      <p class="hail-prompt" aria-live="polite"></p>
      <svg class="hail-picture" viewBox="0 0 800 420" role="img" aria-label="Look inside a storm cloud to grow a hailstone">
        <defs>
          <linearGradient id="hail-sky" x2="0" y2="1"><stop stop-color="#e6eff4"/><stop offset="1" stop-color="#fff3d9"/></linearGradient>
          <clipPath id="hail-frame"><rect x="16" y="12" width="768" height="390" rx="38"/></clipPath>
          <clipPath id="hail-cloud-clip"><path d="M150 270C74 270 65 181 120 157C100 102 163 63 217 85C235 17 339 9 377 57C429 19 513 44 526 95C584 57 656 87 654 142C738 136 755 235 687 263Q420 291 150 270Z"/></clipPath>
        </defs>
        <g clip-path="url(#hail-frame)">
          <rect x="16" y="12" width="768" height="390" fill="url(#hail-sky)"/>
          <path d="M150 270C74 270 65 181 120 157C100 102 163 63 217 85C235 17 339 9 377 57C429 19 513 44 526 95C584 57 656 87 654 142C738 136 755 235 687 263Q420 291 150 270Z" fill="#c9d5e2" stroke="#91a8b8" stroke-width="3"/>
          <g clip-path="url(#hail-cloud-clip)">
            <path d="M55 167Q215 105 408 153T760 147V0H55Z" fill="#e1e4f2"/>
            <g transform="translate(302 96)">${snow}</g><g transform="translate(548 128) scale(.7)">${snow}</g>
            <g class="hail-water">${[[340,150],[480,117],[497,217],[344,226],[447,78]].map(([x,y]) => `<g transform="translate(${x} ${y}) scale(.62)">${drop}</g>`).join('')}</g>
            <path d="M191 266C168 211 202 181 208 128" fill="none" stroke="#72b5b0" stroke-width="17" stroke-linecap="round" opacity=".28"/>
            <path class="hail-wind" d="M208 260V134m-22 24 22-25 22 25" fill="none" stroke="#338b85" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M600 208h36m-28 13h44" fill="none" stroke="#9cabbc" stroke-width="3" stroke-linecap="round"/>
          </g>
          <path d="M0 365Q173 329 359 356T800 352V430H0Z" fill="#ceddbb"/>
          <path d="M0 395Q187 354 405 390T800 374V430H0Z" fill="#b6cda7"/>
          <g transform="translate(626 300)">
            <rect x="0" y="16" width="88" height="62" rx="7" fill="#fff3d4" stroke="#b99b77" stroke-width="2"/>
            <path d="m-12 23 56-43 56 43Z" fill="#dba996" stroke="#b78274" stroke-width="3" stroke-linejoin="round"/>
            <rect x="16" y="34" width="30" height="28" rx="4" fill="#93c7ce" stroke="#648c91" stroke-width="2"/>
            <path d="M31 34v28m-15-14h30" stroke="#fff6df" stroke-width="3"/>
            <path d="M61 78V45h17v33" fill="#b6c5a2"/>
          </g>
          <ellipse class="hail-shadow" cx="410" cy="373" rx="16" ry="5" fill="#839b88" opacity=".35"/>
          <g class="hail-seed" transform="translate(410 236) scale(1.5)">${drop}</g>
          <g class="hail-stone">
            <circle class="hail-outer" r="18" fill="#f9ffff" stroke="#7fa9bc" stroke-width="3"/>
            <circle class="hail-layer" r="26" fill="none" stroke="#c2dce8" stroke-width="6"/>
            <circle class="hail-core" r="13" fill="#e5f2f8" stroke="#b7d5e3" stroke-width="3"/>
            <ellipse class="hail-shine" cx="-5" cy="-6" rx="4" ry="3" fill="white"/>
          </g>
          <g class="hail-twinkles" fill="#fffdf1" stroke="#87abb2" stroke-width="2"><path d="m352 334 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/><path d="m475 323 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/></g>
        </g>
        <rect x="16" y="12" width="768" height="390" rx="38" fill="none" stroke="#d1d8cb" stroke-width="3"/>
      </svg>
      <div class="hail-controls" aria-label="Grow and drop hail">
        <button class="hail-lift" type="button" aria-label="Lift and grow the hailstone"><svg viewBox="0 0 48 48" aria-hidden="true">${arrow}</svg><span>Lift & grow</span></button>
        <div class="hail-discoveries" aria-label="Hail discoveries"><i class="hail-small" aria-label="Small hail"><b></b><em>✓</em></i><i class="hail-big" aria-label="Big hail"><b></b><em>✓</em></i></div>
        <button class="hail-fall" type="button" aria-label="Let the hailstone fall"><svg viewBox="0 0 48 48" aria-hidden="true" style="transform:rotate(180deg)">${arrow}</svg><span>Let it fall</span></button>
      </div>
    </div>`;
  const $ = selector => root.querySelector(selector);
  function draw() {
    const r = [0,18,31,44][size];
    const y = phase === 'ground' ? 370-r : phase === 'falling' ? 148 + (370-r-148)*fall*fall : 148;
    $('.hail-prompt').textContent = phase === 'seed' ? 'Lift a drop into the icy cloud!' : phase === 'falling' ? 'Down comes the ice. Hail!' : phase === 'ground' ? 'Hail is ice from a storm cloud!' : size === 1 ? 'A tiny ice ball! Help it grow.' : 'More drops freeze onto our ice ball!';
    $('.hail-seed').setAttribute('visibility', phase === 'seed' ? 'visible' : 'hidden');
    $('.hail-stone').setAttribute('visibility', size ? 'visible' : 'hidden');
    $('.hail-stone').setAttribute('transform', `translate(410 ${y})`);
    $('.hail-outer').setAttribute('r', r);
    $('.hail-layer').setAttribute('visibility', size >= 3 ? 'visible' : 'hidden');
    $('.hail-core').setAttribute('visibility', size >= 2 ? 'visible' : 'hidden');
    $('.hail-shine').setAttribute('cx', -r*.35);
    $('.hail-shine').setAttribute('cy', -r*.4);
    $('.hail-twinkles').setAttribute('visibility', phase === 'ground' ? 'visible' : 'hidden');
    $('.hail-shadow').setAttribute('rx', Math.max(12,r*.85));
    $('.hail-lift').disabled = phase === 'falling';
    $('.hail-lift').setAttribute('aria-label', phase === 'ground' ? 'Make another hailstone' : 'Lift and grow the hailstone');
    $('.hail-lift span').textContent = phase === 'ground' ? 'Again!' : 'Lift & grow';
    $('.hail-lift svg').innerHTML = phase === 'ground' ? '<path d="M36 15A16 16 0 1 0 40 31M36 5v11H25" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' : arrow;
    $('.hail-fall').disabled = phase !== 'cloud';
    for (const key of ['small','big']) {
      $(`.hail-${key}`).dataset.found = String(Boolean(discoveries[key]));
      $(`.hail-${key}`).setAttribute('aria-label', `${key === 'small' ? 'Small' : 'Big'} hail${discoveries[key] ? ' discovered' : ''}`);
    }
    $('.hail-picture').setAttribute('aria-label', phase === 'seed' ? 'A water drop beneath the icy part of a storm cloud. An arrow shows rising air.' : `${size === 3 ? 'Big' : 'Small'} layered ice ball ${phase === 'cloud' ? 'held up inside a cold storm cloud' : phase === 'falling' ? 'falling from the cloud' : 'on the ground near a house'}. Picture enlarged, with no physical scale.`);
  }
  function land() { phase = 'ground'; fall = 1; discoveries[size === 3 ? 'big' : 'small'] = true; draw(); }
  function dropStone(clip) {
    phase = 'falling'; fall = 0; pulse = 0; draw(); speak(clip);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) land();
  }
  function restart(clearDiscoveries = false) {
    size = 0; phase = 'seed'; fall = 0; pulse = 0;
    if (clearDiscoveries) discoveries = {small:false,big:false};
    $('.hail-water').removeAttribute('transform'); draw();
  }
  listen($('.hail-lift'), 'click', () => {
    if (phase === 'falling') return;
    if (phase === 'ground') { restart(); speak('hail-start'); return; }
    size += 1; phase = 'cloud'; pulse = 1; draw();
    if (size === 3) dropStone('hail-heavy');
    else speak(size === 1 ? 'hail-ice' : 'hail-grow');
  });
  listen($('.hail-fall'), 'click', () => { if (phase === 'cloud') dropStone('hail-fall'); });
  draw();
  return {
    reset() { restart(true); },
    tick(seconds) {
      if (phase === 'falling') { fall = Math.min(1,fall+seconds/1.1); if (fall === 1) land(); else draw(); }
      if (pulse > 0) {
        pulse = Math.max(0,pulse-seconds*1.8);
        const scale = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : .85+.15*pulse;
        $('.hail-water').setAttribute('transform', `translate(${410*(1-scale)} ${148*(1-scale)}) scale(${scale})`);
      }
    },
    getState() { return {size,phase,fallProgress:fall,material:size ? 'ice' : 'liquid water',iceLayers:size,hailOnGround:phase === 'ground',discoveries:{...discoveries},coordinates:'SVG origin top left; x right, y down. Ice enlarged; size/time and three taps are a teaching model, not a weather forecast.'}; }
  };
}

// Spaced-out teaching cutaway, not an anatomical scale drawing.
export function mount({root, initialState, speak, listen}) {
  let route = ['air', 'food'].includes(initialState?.route) ? initialState.route : null;
  let progress = Math.max(0, Math.min(1, Number(initialState?.progress) || 0));
  let found = {air: Boolean(initialState?.found?.air), food: Boolean(initialState?.found?.food)};
  const wind = '<path d="M5 18h28c15 0 15-19 3-19M3 29h40c17 0 17 20 3 20M11 39h14" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>';
  const apple = '<path d="M28 15c-24-12-31 12-22 29 6 12 13 6 20 6s14 6 20-6c9-17 2-41-18-29Z" fill="#f1b58f" stroke="currentColor" stroke-width="3"/><path d="M27 14V5m2 3c2-7 10-8 15-6-2 7-9 9-15 6Z" fill="#b2cfaa" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>';
  root.innerHTML = `
    <link rel="stylesheet" href="${new URL('./style.css', import.meta.url).href}">
    <div class="tubes-lab">
      <p class="tubes-prompt" aria-live="polite"></p>
      <svg class="tubes-picture" viewBox="0 0 680 470" role="img" aria-label="A simple body cutaway: a shared throat leads to an air tube and a food tube">
        <rect x="8" y="7" width="664" height="455" rx="36" fill="#fff8e9" stroke="#dbdfcf" stroke-width="2"/>
        <circle cx="557" cy="78" r="34" fill="#e7edde"/><path d="M545 78h24m-12-12v24" stroke="#c0d2bb" stroke-width="3"/>
        <path d="M291 191v33c-74 9-103 61-107 116l-4 101h341l-5-101c-4-58-40-106-104-116v-49" fill="#f6e2c9" stroke="#d5bda3" stroke-width="3"/>
        <path d="M318 38c-49 0-72 34-69 72l-21 24 18 8v24c0 24 20 38 50 35h63c44-5 60-40 57-83-3-55-39-80-98-80Z" fill="#f9e8cf" stroke="#d5bda3" stroke-width="3"/>
        <path d="M249 97c-6-48 46-80 95-64 39 2 70 30 72 73-35-10-64-27-83-48-15 25-42 38-84 39Z" fill="#bdab91"/>
        <circle cx="265" cy="113" r="4" fill="#59655b"/>
        <path d="M245 151h28" stroke="#b98575" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="275" cy="136" rx="9" ry="5" fill="#eabcb0" opacity=".7"/>
        <path d="M247 151H322Q343 151 343 177V196" fill="none" stroke="#dfc6b1" stroke-width="29" stroke-linecap="round"/>
        <path d="M247 151H322Q343 151 343 177V196" fill="none" stroke="#fff6e8" stroke-width="19" stroke-linecap="round"/>
        <g class="tubes-lungs" fill="#b6dce7" stroke="#70aabd" stroke-width="3">
          <path d="M279 297c-15-22-48 4-64 30-18 31-23 69-7 78 18 11 66-3 76-19 5-20 2-61-5-89Z"/>
          <path d="M321 297c15-22 48 4 64 30 18 31 23 69 7 78-18 11-66-3-76-19-5-20-2-61 5-89Z"/>
        </g>
        <path class="tubes-stomach" d="M407 354c0 23 8 34 23 31 9-36 61-31 66 3 6 49-32 65-67 51-29-12-33-35-33-63v-22Z" fill="#f1c09e" stroke="#c48f70" stroke-width="3"/>
        <path class="tubes-food-tube" d="M343 196Q343 217 405 232V367" fill="none" stroke="#c58f72" stroke-width="27" stroke-linecap="round"/>
        <path d="M343 196Q343 217 405 232V367" fill="none" stroke="#f8dbb8" stroke-width="17" stroke-linecap="round"/>
        <path class="tubes-air-tube" d="M343 196Q343 218 300 234V304M300 304 250 349M300 304 353 349" fill="none" stroke="#70aabd" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M343 196Q343 218 300 234V304M300 304 250 349M300 304 353 349" fill="none" stroke="#ddf1f5" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/>
        <g stroke="#9ac3cf" stroke-width="3" opacity=".8"><path d="M288 254h24m-24 14h24m-24 14h24"/></g>
        <circle class="tubes-gate-glow" cx="312" cy="224" r="35" fill="#f0d36c" opacity="0"/>
        <path class="tubes-gate" d="M335 215Q316 202 286 219Q304 234 335 223Z" fill="#c6ce92" stroke="#7d956c" stroke-width="3"/>
        <g class="tubes-air-dots" fill="#459fc2" stroke="#fff" stroke-width="2"><circle r="8"/><circle r="6"/><circle r="5"/><circle r="8"/><circle r="6"/><circle r="5"/></g>
        <g class="tubes-food-bits" fill="#d99451" stroke="#9e6b3d" stroke-width="1.5"><circle r="9"/><circle cx="10" cy="4" r="5"/><circle cx="-7" cy="7" r="5"/></g>
        <g class="tubes-labels" fill="#43675f" font-family="system-ui,sans-serif" font-size="21" font-weight="600">
          <text x="460" y="180">Throat</text><path d="M447 176H366" stroke="#b1ba9e" stroke-width="2"/>
          <text x="166" y="254" text-anchor="middle">Air tube</text><path d="M210 257h62" stroke="#70aabd" stroke-width="2"/>
          <text x="506" y="268" text-anchor="middle">Food tube</text><path d="M450 272h-29" stroke="#c58f72" stroke-width="2"/>
          <text x="300" y="438" text-anchor="middle">Lungs</text><text x="537" y="423" text-anchor="middle">Stomach</text>
        </g>
        <g class="tubes-sparkles" fill="#d6b353" stroke="#d6b353" stroke-width="2"><path d="m565 327 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"/><path d="m135 343 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/></g>
      </svg>
      <div class="tubes-controls" aria-label="Explore the two tubes">
        <button type="button" data-route="air" aria-label="Send air to the lungs"><svg viewBox="0 0 60 55" aria-hidden="true">${wind}</svg><span>Air</span><b aria-hidden="true">✓</b></button>
        <button type="button" data-route="food" aria-label="Swallow food to the stomach"><svg viewBox="0 0 60 55" aria-hidden="true">${apple}</svg><span>Food</span><b aria-hidden="true">✓</b></button>
      </div>
    </div>`;
  const $ = selector => root.querySelector(selector);
  // SVG paths are reused for visible motion and deterministic test state.
  const makePath = d => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); return p; };
  const paths = {
    air: makePath('M247 151H322Q343 151 343 177V196Q343 218 300 234V304L250 349'),
    airRight: makePath('M247 151H322Q343 151 343 177V196Q343 218 300 234V304L353 349'),
    food: makePath('M247 151H322Q343 151 343 177V196Q343 217 405 232V367Q405 415 450 408')
  };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const moving = () => Boolean(route && progress < 1);
  const gateClosed = () => route === 'food' && progress >= .16 && progress < .7;
  function draw() {
    const active = moving(), closed = gateClosed();
    const complete = found.air && found.food;
    const prompt = !route ? 'Two tubes. Where will each one go?' : active ? route === 'air' ? 'Air → air tube → lungs' : closed ? 'The flap covers the airway!' : progress < .16 ? 'A little mouthful, ready to swallow…' : 'Food → food tube → stomach' : complete ? 'Two tubes. Two different jobs!' : route === 'air' ? 'Air reaches your lungs!' : 'Food reaches your stomach!';
    // Avoid repeatedly announcing unchanged text on every animation frame.
    if ($('.tubes-prompt').textContent !== prompt) $('.tubes-prompt').textContent = prompt;
    $('.tubes-gate').setAttribute('transform', `rotate(${closed ? 0 : 72} 335 219)`);
    $('.tubes-gate-glow').setAttribute('opacity', closed ? '.45' : '0');
    $('.tubes-sparkles').setAttribute('visibility', complete ? 'visible' : 'hidden');
    $('.tubes-lungs').setAttribute('transform', route === 'air' && progress > .35 && progress < .8 ? 'translate(-9 -10) scale(1.03)' : '');
    $('.tubes-stomach').setAttribute('fill', route === 'food' && progress > .9 ? '#efad78' : '#f1c09e');
    for (const key of ['air','food']) {
      const button = $(`[data-route="${key}"]`);
      button.disabled = active;
      button.dataset.found = String(found[key]);
      button.setAttribute('aria-label', `${key === 'air' ? 'Send air to the lungs' : 'Swallow food to the stomach'}${found[key] ? ', discovered' : ''}`);
      button.setAttribute('aria-pressed', String(route === key));
    }
    $('.tubes-air-dots').setAttribute('visibility', route === 'air' ? 'visible' : 'hidden');
    $('.tubes-food-bits').setAttribute('visibility', route === 'food' ? 'visible' : 'hidden');
    if (route) {
      const path = paths[route], length = path.getTotalLength();
      if (route === 'food') {
        const p = path.getPointAtLength(length * progress);
        $('.tubes-food-bits').setAttribute('transform', `translate(${p.x} ${p.y})`);
      } else {
        [...$('.tubes-air-dots').children].forEach((dot, i) => {
          const travel = progress < .55 ? progress / .55 : (1 - progress) / .45;
          const branch = i < 3 ? path : paths.airRight;
          const p = branch.getPointAtLength(branch.getTotalLength() * Math.max(0, travel - (i % 3) * .055));
          dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
        });
      }
    }
    $('.tubes-picture').setAttribute('aria-label', `${prompt} ${closed ? 'A green flap covers the top of the blue air tube while food enters the peach food tube.' : 'The blue air tube branches to two lungs. The peach food tube leads to the stomach.'}`);
  }
  function finish() { progress = 1; found[route] = true; }
  for (const button of root.querySelectorAll('[data-route]')) listen(button, 'click', () => {
    if (moving()) return;
    route = button.dataset.route; progress = 0;
    speak(`air-food-${route}`);
    if (reduced()) finish();
    draw();
  });
  draw();
  return {
    tick(seconds) { if (!moving()) return; progress = Math.min(1, progress + seconds / (route === 'food' ? 9 : 7)); if (progress === 1) finish(); draw(); },
    reset() { route = null; progress = 0; found = {air: false, food: false}; draw(); },
    getState() { return {route, progress, moving: moving(), gate: gateClosed() ? 'covering airway' : 'open for air', breathingPaused: gateClosed(), airDirection: route === 'air' && progress < 1 ? progress < .55 ? 'in' : 'out' : null, destination: route && progress === 1 ? route === 'air' ? 'lungs' : 'stomach' : null, found: {...found}, complete: found.air && found.food, model: 'spaced-out body cutaway; mouth and throat shared, then separate tubes'}; }
  };
}

// The barrel curve and bubble are enlarged for a child's teaching model.
export function mount({root, initialState, speak, listen, signal, onCleanup}) {
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  let stage = clamp(Math.round(Number(initialState?.stage) || 0), 0, 3);
  let tilt = clamp(Number(initialState?.tilt) || 0, -10, 10);
  let discovered = Boolean(initialState?.discovered);
  let dose = clamp(Math.round(Number(initialState?.dose) || 0), -1, 1);
  let filling = 1;
  let motion = 'off';
  let motionTimer;
  let motionRequest = 0;
  const icons = {
    fill: '<path d="M24 4C18 13 10 21 10 29a14 14 0 0 0 28 0C38 21 30 13 24 4Z" fill="#b5e36e"/><path d="M17 29q0 8 7 8" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>',
    seal: '<rect x="10" y="21" width="28" height="23" rx="6" fill="#f9d79b"/><path d="M16 21v-8a8 8 0 0 1 16 0v8" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="24" cy="31" r="3" fill="currentColor"/>',
    fit: '<rect x="3" y="15" width="42" height="20" rx="5" fill="#f9d79b" stroke="currentColor" stroke-width="3"/><rect x="17" y="19" width="14" height="12" rx="4" fill="#b5e36e"/><path d="M20 19v12m8-12v12" stroke="currentColor" stroke-width="2"/>',
    bottle: '<path d="M18 5h12v12l9 12v13H9V29l9-12Z" fill="#c9e49a" stroke="currentColor" stroke-width="3"/><path d="M18 5h12M10 30h28" stroke="currentColor" stroke-width="4"/><path d="M24 17v7m0 4v3" stroke="currentColor" stroke-width="3"/>',
    phone: '<rect x="13" y="3" width="24" height="42" rx="5" fill="#e4f2df" stroke="currentColor" stroke-width="3" transform="rotate(15 24 24)"/><path d="m2 17 6-6 5 5m22 16 5 5 6-6" fill="none" stroke="currentColor" stroke-width="3"/>'
  };
  root.innerHTML = `
    <link rel="stylesheet" href="${new URL('./style.css', import.meta.url).href}">
    <div class="bl-workshop">
      <div class="bl-steps" aria-label="Fill, seal, fit">
        ${['fill', 'seal', 'fit'].map((key, i) => `<span data-step="${i}"><svg viewBox="0 0 48 48" aria-hidden="true">${icons[key]}</svg><span>${i + 1}</span></span>`).join('')}
      </div>
      <p class="bl-prompt" aria-live="polite"></p>
      <svg class="bl-picture" viewBox="0 0 800 370" role="img" aria-label="A clear empty tube on a workbench">
        <defs><clipPath id="bl-cavity"><path d="M220 179 Q400 138 580 179 L580 241 Q400 282 220 241Z"/></clipPath></defs>
        <path d="M78 328H722" stroke="#d6c6ab" stroke-width="4" stroke-linecap="round"/>
        <path d="M400 301l-23 27h46Z" fill="#b7a4cb"/>
        <g class="bl-tool">
          <g class="bl-frame">
            <rect x="75" y="123" width="650" height="180" rx="28" fill="#f6d28d" stroke="#b18748" stroke-width="5"/>
            <path d="M105 292H695" stroke="#fff1cb" stroke-width="8"/>
            <rect x="65" y="123" width="44" height="180" rx="15" fill="#436d72"/>
            <rect x="691" y="123" width="44" height="180" rx="15" fill="#436d72"/>
            <rect x="133" y="174" width="39" height="77" rx="18" fill="#fff7e8"/>
            <rect x="628" y="174" width="39" height="77" rx="18" fill="#fff7e8"/>
          </g>
          <rect x="195" y="130" width="410" height="160" rx="34" fill="#e7f1ed" stroke="#618e91" stroke-width="5"/>
          <path d="M220 179 Q400 138 580 179 L580 241 Q400 282 220 241Z" fill="#fffdf6" stroke="#88aaa1" stroke-width="3"/>
          <g clip-path="url(#bl-cavity)">
            <rect class="bl-liquid bl-fill-area" x="215" y="138" width="370" height="145" fill="#bfde78"/>
            <path class="bl-liquid" d="M220 241 Q400 282 580 241" stroke="#94c45f" stroke-width="12" fill="none"/>
            <g class="bl-bubble"><ellipse rx="37" ry="21" fill="#fffef5" stroke="#568879" stroke-width="3"/><ellipse cx="-10" cy="-6" rx="12" ry="5" fill="white"/></g>
          </g>
          <line x1="352" y1="151" x2="352" y2="268" stroke="#315f64" stroke-width="5"/>
          <line x1="448" y1="151" x2="448" y2="268" stroke="#315f64" stroke-width="5"/>
          <path d="M218 145H310" stroke="white" stroke-width="6" stroke-linecap="round" opacity=".8"/>
          <rect class="bl-cap" x="591" y="164" width="20" height="91" rx="7" fill="#edab88" stroke="#ad725d" stroke-width="3"/>
          <g class="bl-pour" fill="#bfde78" stroke="#6d9d75" stroke-width="3"><path d="M570 40v105" fill="none" stroke-width="9" stroke-dasharray="13 12"/><path d="M546 14h48v31h-48Z" fill="#e7f1ed"/></g>
        </g>
        <g class="bl-success" fill="#dcaa51" stroke="#dcaa51" stroke-width="4" stroke-linecap="round">
          <path d="M138 67v22m-11-11h22 M663 66v22m-11-11h22 M614 32v14m-7-7h14"/>
          <circle cx="400" cy="66" r="30" fill="#d8eacc" stroke="none"/><path d="m384 66 11 11 23-24" fill="none" stroke="#34766b" stroke-width="6"/>
        </g>
      </svg>
      <div class="bl-actions">
        <div class="bl-fill-tools" hidden>
          <button type="button" class="bl-less" aria-label="Use less liquid"><b aria-hidden="true">−</b><svg viewBox="0 0 48 48" aria-hidden="true">${icons.fill}</svg></button>
          <button type="button" class="bl-liquid-info" aria-label="What is the liquid?"><svg viewBox="0 0 48 48" aria-hidden="true">${icons.bottle}</svg><b aria-hidden="true">?</b></button>
          <button type="button" class="bl-more" aria-label="Add more liquid"><b aria-hidden="true">+</b><svg viewBox="0 0 48 48" aria-hidden="true">${icons.fill}</svg></button>
        </div>
        <button class="bl-build" type="button"><svg viewBox="0 0 48 48" aria-hidden="true"></svg><span></span><b aria-hidden="true">→</b></button>
      </div>
      <div class="bl-tilt" hidden>
        <div class="bl-slider-row"><svg viewBox="0 0 60 50" aria-hidden="true"><path d="m8 39 44-25" stroke="#c99d57" stroke-width="12" stroke-linecap="round"/></svg><input type="range" min="-10" max="10" step="1" value="0" aria-label="Tilt the level"><svg viewBox="0 0 60 50" aria-hidden="true"><path d="m8 14 44 25" stroke="#c99d57" stroke-width="12" stroke-linecap="round"/></svg></div>
        <p class="bl-result" aria-live="polite"></p>
        <button class="bl-motion" type="button" aria-pressed="false"><svg viewBox="0 0 48 48" aria-hidden="true">${icons.phone}</svg><span>Tilt phone</span></button>
        <p class="bl-motion-status" role="status"></p>
      </div>
    </div>`;
  const $ = selector => root.querySelector(selector);
  const prompts = ['Let’s make a bubble level!', 'More liquid. Less room for air!', 'Keep the liquid and bubble inside.', 'Can you bring the bubble between the lines?'];
  const labels = ['Add liquid', 'Seal the tube', 'Fit the frame'];
  const keys = ['fill', 'seal', 'fit'];
  const picture = $('.bl-picture');
  const input = $('input');
  const build = $('.bl-build');
  function draw() {
    $('.bl-prompt').textContent = prompts[stage];
    root.querySelectorAll('[data-step]').forEach((el, i) => el.dataset.done = String(stage > i));
    $('.bl-frame').setAttribute('visibility', stage === 3 ? 'visible' : 'hidden');
    $('.bl-cap').setAttribute('visibility', stage >= 2 ? 'visible' : 'hidden');
    $('.bl-pour').setAttribute('visibility', stage === 1 && filling < 1 ? 'visible' : 'hidden');
    root.querySelectorAll('.bl-liquid, .bl-bubble').forEach(el => el.setAttribute('visibility', stage >= 1 ? 'visible' : 'hidden'));
    $('.bl-fill-area').setAttribute('y', 280 - 142 * filling);
    $('.bl-bubble').setAttribute('visibility', stage >= 1 && filling === 1 ? 'visible' : 'hidden');
    $('.bl-bubble ellipse').setAttribute('rx', 37 - dose * 14);
    const angle = stage === 3 ? tilt : 0;
    const dx = -angle * 11;
    $('.bl-tool').setAttribute('transform', `rotate(${angle} 400 300)`);
    $('.bl-bubble').setAttribute('transform', `translate(${400 + dx} ${182 + 20 * (dx / 180) ** 2})`);
    $('.bl-success').setAttribute('visibility', stage === 3 && tilt === 0 ? 'visible' : 'hidden');
    build.hidden = stage === 3;
    $('.bl-actions').hidden = stage === 3;
    $('.bl-fill-tools').hidden = stage !== 1;
    $('.bl-less').disabled = dose === -1;
    $('.bl-more').disabled = dose === 1;
    $('.bl-tilt').hidden = stage !== 3;
    if (stage < 3) {
      build.querySelector('svg').innerHTML = icons[keys[stage]];
      build.querySelector('span').textContent = labels[stage];
      build.setAttribute('aria-label', labels[stage]);
    }
    input.value = String(tilt);
    input.setAttribute('aria-valuetext', tilt === 0 ? 'Level. Bubble in the middle.' : `${tilt < 0 ? 'Right' : 'Left'} end high. Bubble floats ${tilt < 0 ? 'right' : 'left'}.`);
    $('.bl-result').textContent = tilt === 0 ? '✓ In the middle. It’s level!' : 'The bubble floats to the high end.';
    const motionActive = ['requesting', 'waiting', 'on'].includes(motion);
    $('.bl-motion').setAttribute('aria-pressed', String(motionActive));
    $('.bl-motion span').textContent = motionActive ? 'Use slider' : 'Tilt phone';
    $('.bl-motion-status').textContent = motion === 'on' ? 'Hold it like a tray. Lift either end.' : ['denied', 'unavailable'].includes(motion) ? 'Use the slider to keep playing.' : motion === 'waiting' ? 'Hold the screen facing up.' : '';
    picture.setAttribute('aria-label', stage === 0 ? 'An empty clear tube with a gently curved inside and two marks' : stage < 3 ? `Green liquid with a ${dose < 0 ? 'larger' : dose > 0 ? 'smaller' : 'small'} air pocket left inside` : input.getAttribute('aria-valuetext'));
  }
  listen(build, 'click', () => {
    if (stage >= 3) return;
    stage += 1;
    if (stage === 1) filling = 0;
    if (stage === 2) { dose = 0; filling = 1; }
    if (stage === 3) tilt = -8;
    draw();
    speak(`bubble-level-${['start', 'filled', 'sealed', 'ready'][stage]}`);
  });
  function setTilt(value) {
    const wasLevel = tilt === 0;
    tilt = value;
    draw();
    if (tilt === 0 && !wasLevel && !discovered) {
      discovered = true;
      speak('bubble-level-balanced');
    }
  }
  listen(input, 'input', () => { const value = Number(input.value); stopMotion(); setTilt(value); });
  for (const [selector, change, clip] of [['.bl-less', -1, 'less'], ['.bl-more', 1, 'more']]) {
    listen($(selector), 'click', () => {
      if (stage !== 1) return;
      dose = clamp(dose + change, -1, 1); filling = 1; draw();
      speak(`bubble-level-${clip}`);
    });
  }
  listen($('.bl-liquid-info'), 'click', () => speak('bubble-level-liquid'));

  // Sensor access is opt-in for each visit. No motion readings are stored or sent.
  function stopMotion(next = 'off') {
    motionRequest += 1;
    clearTimeout(motionTimer);
    window.removeEventListener('deviceorientation', orient);
    motion = next;
    if (!signal.aborted) draw();
  }
  function fallback(reason = 'unavailable') {
    stopMotion(reason);
    speak('bubble-level-motion-fallback');
  }
  function watchdog() {
    clearTimeout(motionTimer);
    motionTimer = setTimeout(() => fallback(), 4000);
  }
  function orient(event) {
    if (stage !== 3 || document.hidden || !['waiting', 'on'].includes(motion)) return;
    if (!Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return;
    const rad = Math.PI / 180;
    const angle = (screen.orientation?.angle ?? window.orientation ?? 0) * rad;
    const beta = event.beta * rad, gamma = event.gamma * rad;
    // Project gravity onto screen-right, including portrait/landscape rotation.
    const downhill = Math.cos(beta) * Math.sin(gamma) * Math.cos(angle) - Math.sin(beta) * Math.sin(angle);
    const degrees = Math.asin(clamp(downhill, -1, 1)) / rad;
    const value = Math.abs(degrees) <= 1 ? 0 : Math.round(clamp(degrees, -10, 10));
    motion = 'on'; watchdog();
    setTilt(value);
  }
  listen($('.bl-motion'), 'click', async () => {
    if (stage !== 3) return;
    if (['requesting', 'waiting', 'on'].includes(motion)) { stopMotion(); return; }
    if (!window.isSecureContext || !window.DeviceOrientationEvent) { fallback(); return; }
    const request = ++motionRequest;
    motion = 'requesting'; draw();
    try {
      // Must be called directly from this tap for iOS's native permission sheet.
      const permission = typeof DeviceOrientationEvent.requestPermission === 'function'
        ? await DeviceOrientationEvent.requestPermission() : 'granted';
      if (signal.aborted || request !== motionRequest || stage !== 3 || document.hidden) return;
      if (permission !== 'granted') { fallback('denied'); return; }
      motion = 'waiting';
      listen(window, 'deviceorientation', orient);
      watchdog(); draw();
      speak('bubble-level-motion-start');
    } catch {
      if (!signal.aborted && request === motionRequest) fallback();
    }
  });
  onCleanup(() => stopMotion());
  draw();
  return {
    reset() { stopMotion(); stage = 0; tilt = 0; dose = 0; filling = 1; discovered = false; draw(); },
    pause() { stopMotion(); },
    tick(seconds) { if (stage === 1 && filling < 1) { filling = Math.min(1, filling + seconds / 1.2); draw(); } },
    getState() { return {stage, tilt, dose, filling, motion, filled: stage >= 1, sealed: stage >= 2, framed: stage === 3, bubble: stage ? {x: 400 - (stage === 3 ? tilt * 11 : 0), radius: 37 - dose * 14, side: stage !== 3 || tilt === 0 ? 'middle' : tilt < 0 ? 'right' : 'left'} : null, level: stage === 3 && tilt === 0, discovered, coordinates: 'SVG: origin top left; x right; positive tilt lowers right end'}; }
  };
}

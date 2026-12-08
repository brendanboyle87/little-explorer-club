// An enlarged teaching model of the mucus lining, not anatomical scale.
export function mount({root, initialState, speak, listen}) {
  let phase = ['ready', 'incoming', 'caught', 'sweeping'].includes(initialState?.phase) ? initialState.phase : 'ready';
  let progress = Math.max(0, Math.min(1, Number(initialState?.progress) || 0));
  let found = {trap: Boolean(initialState?.found?.trap), sweep: Boolean(initialState?.found?.sweep)};
  const puff = '<path d="M4 16h29c14 0 14-16 3-16M3 28h37c15 0 15 18 3 18M10 39h13" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="47" cy="12" r="3" fill="#efd2a0"/><circle cx="52" cy="29" r="4" fill="#efd2a0"/>';
  const sweep = '<path d="M6 40q3-22 14-19M20 40q3-22 14-19M34 40q3-22 14-19M7 8h40m-8-7 9 7-9 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
  const drop = '<path d="M0-11C-3-6-10 1-10 7a10 10 0 0020 0C10 1 3-6 0-11Z" fill="#afdbe7" stroke="#70acbd" stroke-width="1.5"/>';
  root.innerHTML = `
    <link rel="stylesheet" href="${new URL('./style.css', import.meta.url).href}">
    <div class="mucus-lab">
      <p class="mucus-prompt" aria-live="polite"></p>
      <svg class="mucus-picture" viewBox="0 0 700 440" role="img" aria-label="An enlarged view of the nose lining">
        <defs><clipPath id="mucus-window"><rect x="36" y="217" width="628" height="142" rx="20"/></clipPath></defs>
        <rect x="8" y="6" width="684" height="426" rx="32" fill="#fff9ec" stroke="#d7dfcf" stroke-width="2"/>
        <g transform="translate(38 20)">
          <path d="M92 12C51 10 37 33 41 64L20 97q-5 13 16 15v19q2 23 39 22h56c30-6 42-30 38-69-4-47-27-71-77-72Z" fill="#f4dfc7" stroke="#cfb294" stroke-width="3"/>
          <path d="M41 54c-1-34 40-55 80-42 27 1 47 24 48 52-27-7-46-20-63-39-12 18-34 28-65 29Z" fill="#af9e88"/>
          <circle cx="52" cy="75" r="4" fill="#4d645b"/>
          <path d="M39 127h22" stroke="#ba8b7c" stroke-width="3" stroke-linecap="round"/>
          <path d="M38 106q28-26 69-13" fill="none" stroke="#9dc9b3" stroke-width="12" stroke-linecap="round"/>
          <circle cx="50" cy="101" r="20" fill="none" stroke="#388984" stroke-width="3"/>
          <path d="M50 123 12 190M70 117l126 73" stroke="#98bdb0" stroke-width="2" stroke-dasharray="5 5"/>
        </g>
        <g font-family="system-ui,sans-serif" fill="#365e5f" text-anchor="middle">
          <text x="452" y="44" font-size="20" font-weight="600">What is mucus made of?</text>
          <rect x="258" y="60" width="387" height="108" rx="22" fill="#edf3e5"/>
          <g transform="translate(298 86) scale(.65)">${drop}</g><g transform="translate(322 99) scale(.85)">${drop}</g><g transform="translate(346 84) scale(.65)">${drop}</g>
          <text x="321" y="145" font-size="18">Mostly water</text>
          <path d="M397 86c20-22 40 24 15 22s-12-35 9-22 34 27 41 9" fill="none" stroke="#aa89bd" stroke-width="5" stroke-linecap="round"/>
          <text x="434" y="145" font-size="18">Proteins</text>
          <g fill="#b1a28b"><circle cx="555" cy="87" r="3"/><circle cx="573" cy="101" r="3"/><circle cx="584" cy="84" r="3"/><circle cx="550" cy="108" r="2"/></g>
          <text x="567" y="145" font-size="18">Salts</text>
          <text x="350" y="199" font-size="19" font-weight="600">A big peek inside your nose</text>
        </g>
        <g clip-path="url(#mucus-window)">
          <rect x="36" y="217" width="628" height="142" fill="#eaf3ed"/>
          <path d="M36 287q25-9 50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0v72H36Z" fill="#bbdcc8"/>
          <g fill="none" stroke="#aa89bd" stroke-width="3" opacity=".7"><path d="M112 310q20-24 35 0t35 0m75 3q15-25 30 0t30 0m70-2q20-24 35 0t35 0m65 0q17-24 34 0t34 0"/></g>
          <g class="mucus-cilia" stroke="#4d998d" stroke-width="4" stroke-linecap="round" fill="none">
            ${Array.from({length:23}, (_,i)=>`<path data-base="${56+i*26}" d="M${56+i*26} 355q0-22 10-28"/>`).join('')}
          </g>
          <g class="mucus-air" stroke="#6bb7d0" stroke-width="4" fill="none" stroke-linecap="round"><path d="M70 245h155m-12-8 12 8-12 8M292 245h145m-12-8 12 8-12 8M502 245h120m-12-8 12 8-12 8"/></g>
          <g class="mucus-bits" fill="#c19a62" stroke="#8e734c" stroke-width="1.5">
            ${Array.from({length:6},(_,i)=>`<g><circle r="${7+i%3}"/><circle cx="5" cy="-6" r="3"/><circle cx="-5" cy="3" r="2"/></g>`).join('')}
          </g>
        </g>
        <rect x="36" y="217" width="628" height="142" rx="20" fill="none" stroke="#b5cbbb" stroke-width="2"/>
        <g font-family="system-ui,sans-serif" fill="#365e5f" font-size="18">
          <text x="63" y="395">Tiny sweeping hairs</text><path d="M218 382 230 347" fill="none" stroke="#7ba89b" stroke-width="2"/>
          <text x="422" y="395">Toward your throat →</text>
        </g>
        <g class="mucus-success" fill="#d7ad51"><path d="m655 44 3 11 11 3-11 3-3 11-3-11-11-3 11-3Z"/><path d="m31 184 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/></g>
      </svg>
      <div class="mucus-controls" aria-label="Explore mucus">
        <button type="button" data-mucus="puff" aria-label="Send a dusty puff into the nose"><svg viewBox="0 0 60 52" aria-hidden="true">${puff}</svg><span>Dusty puff</span><b aria-hidden="true">✓</b></button>
        <button type="button" data-mucus="sweep" aria-label="Sweep the trapped dust toward the throat"><svg viewBox="0 0 60 52" aria-hidden="true">${sweep}</svg><span>Sweep</span><b aria-hidden="true">✓</b></button>
      </div>
    </div>`;
  const $ = s => root.querySelector(s);
  const moving = () => phase === 'incoming' || phase === 'sweeping';
  function finish() {
    if (phase === 'incoming') {phase = 'caught'; found.trap = true;}
    else if (phase === 'sweeping') {phase = 'ready'; found.sweep = true;}
    progress = 0;
  }
  function draw() {
    const prompt = phase === 'incoming' ? 'Air goes past. Dust gets stuck!' : phase === 'caught' ? 'Sticky mucus caught the dust!' : phase === 'sweeping' ? 'Tiny hairs carry mucus and dust along…' : found.sweep ? 'Catch and carry. Your nose has helpers!' : 'Mucus: your nose’s sticky helper!';
    if ($('.mucus-prompt').textContent !== prompt) $('.mucus-prompt').textContent = prompt;
    $('[data-mucus="puff"]').disabled = phase !== 'ready';
    $('[data-mucus="sweep"]').disabled = phase !== 'caught';
    $('[data-mucus="puff"]').dataset.found = String(found.trap);
    $('[data-mucus="sweep"]').dataset.found = String(found.sweep);
    $('.mucus-bits').setAttribute('visibility', phase === 'ready' ? 'hidden' : 'visible');
    $('.mucus-air').setAttribute('opacity', phase === 'incoming' ? '1' : '.28');
    $('.mucus-success').setAttribute('visibility', found.trap && found.sweep ? 'visible' : 'hidden');
    [...$('.mucus-bits').children].forEach((bit,i) => {
      const targetX = 125 + i*84, targetY = 300 + i%2*10;
      const t = phase === 'incoming' ? Math.min(1, progress*1.3-i*.055) : 1;
      const travel = Math.max(0,t);
      const x = phase === 'sweeping' ? targetX + progress*560 : 53 + (targetX-53)*travel;
      const y = phase === 'incoming' ? 234+(targetY-234)*travel : targetY;
      bit.setAttribute('transform', `translate(${x} ${y}) rotate(${i*25})`);
    });
    for (const hair of $('.mucus-cilia').children) {
      const base = Number(hair.dataset.base);
      const bend = phase === 'sweeping' ? 12 + 9*Math.sin(progress*30 + base*.04) : 6;
      hair.setAttribute('d', `M${base} 355q${bend} -16 ${bend+3} -28`);
    }
    $('.mucus-picture').setAttribute('aria-label', `${prompt} Mucus is mostly water, with proteins and salts. Enlarged purple curls represent mucin proteins. ${phase === 'ready' ? 'The mucus lining stays in place, ready to catch more dust.' : 'Brown dust specks sit in the pale green mucus above tiny hairs.'}`);
  }
  listen($('[data-mucus="puff"]'), 'click', () => {
    if (phase !== 'ready') return;
    phase = 'incoming'; progress = 0; speak('nose-mucus-trap');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
    draw();
  });
  listen($('[data-mucus="sweep"]'), 'click', () => {
    if (phase !== 'caught') return;
    phase = 'sweeping'; progress = 0; speak('nose-mucus-sweep');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
    draw();
  });
  draw();
  return {
    tick(seconds) {if (!moving()) return; progress = Math.min(1,progress+seconds/(phase === 'incoming' ? 2.4 : 3.6)); if (progress === 1) finish(); draw();},
    reset() {phase = 'ready'; progress = 0; found = {trap:false,sweep:false}; draw();},
    getState() {return {phase,progress,moving:moving(),trapped:phase === 'caught' || phase === 'sweeping' ? 6 : 0,found:{...found},complete:found.trap && found.sweep,mucusPresent:true,ingredients:['mostly water','mucin proteins','salts'],coordinates:'SVG 700×440; origin top left; x right, y down; dust in mucus y=300–310; sweeping toward throat at right'};}
  };
}

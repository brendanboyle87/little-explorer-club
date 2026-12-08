const slug = 'power-line-transformer';
const views = {
  street: 'A transformer can on a wooden utility pole connects the neighborhood power line to a house.',
  inside: 'An orange coil with eight loops and a green coil with three loops wrap around the same iron frame. Purple arrows show the changing magnetic field. The green side has lower voltage.',
  home: 'The green coil has fewer loops and lower voltage. A lamp in the house window is lit.',
};

const lensIcon = '<circle cx="22" cy="21" r="12" fill="#bde5dc" stroke="currentColor" stroke-width="3"/><path d="m31 30 12 13M17 19q1-4 5-4" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>';
const houseIcon = '<path d="M9 23 24 10l15 13v17H9Z" fill="#f7c597" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="m5 25 19-17 19 17" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="19" y="23" width="10" height="10" rx="2" fill="#fff0a2" stroke="#524a47" stroke-width="2"/>';

function house() {
  return `<path d="M84 26V10h13v31" fill="#c98c79" stroke="#915d64" stroke-width="3"/>
    <path d="M18 47h93v78H18Z" fill="#f7dfb6" stroke="#bd9472" stroke-width="3"/>
    <path d="M18 96h93m-93 13h93" stroke="#e5c298" stroke-width="2"/>
    <path d="M7 53 63 9l59 44Z" fill="#cc7e70" stroke="#9f5e60" stroke-width="4" stroke-linejoin="round"/>
    <path d="M28 45 63 18l37 27" fill="none" stroke="#e9a08a" stroke-width="2" stroke-linecap="round"/>
    <rect x="31" y="65" width="66" height="31" rx="3" fill="#7a8c92" stroke="#a57560" stroke-width="3"/>
    <g class="transformer-lamp" fill="#ffda7d">
      <rect x="33" y="67" width="62" height="27" rx="2"/>
      <path d="M56 83h14l-3-10h-8Z" fill="#ac6a45"/><path d="M63 83v9" stroke="#ac6a45" stroke-width="2"/>
    </g>
    <path d="M47 66v29m33-29v29" stroke="#fff4de" stroke-width="3"/>
    <path d="M18 125h93" stroke="#a17b65" stroke-width="3" stroke-linecap="round"/>`;
}

function street() {
  return `<rect width="720" height="400" rx="24" fill="#f9edcf"/>
    <circle cx="576" cy="73" r="37" fill="#f8d58e"/>
    <path d="M444 96q6-23 28-16 15-24 37-7 15-3 25 12 13 0 15 11Zm-383 8q6-18 23-17 19-24 41-4 16-7 29 10 12 0 17 11Z" fill="#fffae9"/>
    <path d="M0 261q102-95 254-34 115-69 232 5 119-69 234 18v126H0Z" fill="#cbdcc1"/>
    <path d="M0 295q113-42 253-19 111 25 218 2 128-20 249 29v69q0 24-24 24H24Q0 400 0 376Z" fill="#b6d3b7"/>
    <path d="M0 343q153-32 292-2 120 28 226 3 110-26 202 4v28q0 24-24 24H24Q0 400 0 376Z" fill="#a6c8a9"/>
    <path d="M617 335q-13 28-49 65h49q20-48 18-65Z" fill="#e4d3a6"/>
    <ellipse cx="559" cy="337" rx="122" ry="15" fill="#91b898"/>
    <ellipse cx="245" cy="346" rx="65" ry="10" fill="#91b898"/>
    <path d="M238 345h22l-4-255h-16Z" fill="#a88970" stroke="#816d60" stroke-width="3"/>
    <path d="M243 334V116m8 118 2 82" fill="none" stroke="#c4a38a" stroke-width="2" stroke-linecap="round"/>
    <path d="M199 101h94" stroke="#816d60" stroke-width="9" stroke-linecap="round"/>
    <path d="M213 100V83m35 18V83m32 18V83" fill="none" stroke="#69868a" stroke-width="7" stroke-linecap="round"/>
    <path d="M0 99Q118 140 248 82T478 17M0 122Q140 156 280 82T541 9M0 76Q115 125 213 83t185-65" fill="none" stroke="#53676b" stroke-width="3" stroke-linecap="round"/>
    <path d="M213 84q1 38 57 38v26M298 179q93 62 249 33" fill="none" stroke="#53676b" stroke-width="4"/>
    <path d="M263 168h-13v36h19" fill="none" stroke="#746a60" stroke-width="8"/>
    <rect x="261" y="145" width="54" height="75" rx="12" fill="#83abac" stroke="#486f76" stroke-width="3"/>
    <ellipse cx="288" cy="149" rx="27" ry="8" fill="#c2d9cf" stroke="#486f76" stroke-width="3"/>
    <path d="M273 165v39m9-38v39m9-39v39m9-39v39" stroke="#a7cfca" stroke-width="3" stroke-linecap="round"/>
    <path d="m289 167-9 16h8l-3 14 13-19h-9l4-11Z" fill="#ffda83"/>
    <path d="M333 206a52 52 0 1 0-38 27l21 30" fill="none" stroke="#fff9e8" stroke-width="4" stroke-linecap="round"/>
    <path d="M144 330v-45m-12 11 12 12 15-16m513 48v-52" stroke="#829e79" stroke-width="4" fill="none"/>
    <path d="M113 278q-4-24 22-25 20-17 36 5 23 0 21 23-1 23-40 17-35 8-39-20Zm531 0q8-24 25-14 19-20 35 4 17 26-16 32-39 6-44-22Z" fill="#8eb79a"/>
    <g transform="translate(464 142) scale(1.55)">${house()}</g>
    <g fill="#f9e7a8">
      <path d="m353 155 4 11 11 4-11 4-4 11-4-11-11-4 11-4Zm-14 71 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>
    </g>`;
}

// A turn emerges on the front of the iron leg, then curls around behind it.
function winding(x, top, turns) {
  let path = `M${x - 34} ${top}`;
  for (let turn = 0; turn < turns; turn += 1) {
    path += 'c0 -7 68 0 68 6s-68 0-68 10';
  }
  return path;
}

function cutaway() {
  const lineCoil = winding(255, 128, 8);
  const houseCoil = winding(450, 169, 3);
  return `<rect width="720" height="400" rx="24" fill="#f8f3e4"/>
    <rect x="12" y="12" width="696" height="376" rx="17" fill="url(#transformer-paper)"/>
    <path d="M0 290h720v86q0 24-24 24H24Q0 400 0 376Z" fill="#e5eddf"/>
    <ellipse cx="626" cy="288" rx="61" ry="9" fill="#c0d5c2"/>
    <path d="M87 296V91m-39 10h82" fill="none" stroke="#927f6c" stroke-width="10" stroke-linecap="round"/>
    <path d="M60 98V84m26 14V80m30 18V83" fill="none" stroke="#6a898b" stroke-width="6" stroke-linecap="round"/>
    <path d="M0 95Q29 100 60 84M0 108q48 0 86-28M0 120q72-2 116-37" fill="none" stroke="#667c80" stroke-width="3"/>
    <path d="M60 85q8 43 161 43m-105-45q14 146 105 173" fill="none" stroke="#a96844" stroke-width="4"/>
    <path d="M484 169q66 0 99 31m-99 17q43 0 99 18" fill="none" stroke="#39796e" stroke-width="4"/>
    <g class="transformer-rays" fill="none" stroke="#c7832e" stroke-width="4" stroke-linecap="round">
      <path d="m555 238-13-5m12 25-14 6m143-26 13-5m-12 25 14 6"/>
    </g>
    <g transform="translate(554 145) scale(1.15)">${house()}</g>
    <rect x="255" y="83" width="195" height="199" rx="35" fill="none" stroke="#6d8589" stroke-width="27"/>
    <rect x="255" y="83" width="195" height="199" rx="35" fill="none" stroke="#acc1bf" stroke-width="19"/>
    <rect x="255" y="83" width="195" height="199" rx="35" fill="none" stroke="#c9d8d2" stroke-width="3"/>
    <g stroke="#90542e" fill="none" stroke-linecap="round">
      <path d="${lineCoil}" stroke-width="11"/>
      <path d="${lineCoil}" stroke="#e69453" stroke-width="6"/>
      <path class="transformer-ac" d="${lineCoil}" stroke="#ffe0a1" stroke-width="3" stroke-dasharray="10 38"/>
    </g>
    <g stroke="#295f55" fill="none" stroke-linecap="round" transform="translate(900 0) scale(-1 1)">
      <path d="${houseCoil}" stroke-width="11"/>
      <path d="${houseCoil}" stroke="#63b39e" stroke-width="6"/>
      <path class="transformer-ac" d="${houseCoil}" stroke="#c6f3dc" stroke-width="3" stroke-dasharray="10 38"/>
    </g>
    <g class="transformer-field" stroke="#734e96" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M318 83h66m-12-9 12 9-12 9"/>
      <path d="M384 282h-66m12-9-12 9 12 9"/>
    </g>
    <g class="transformer-field-still" stroke="#734e96" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M318 83h66m-12-8 12 8-12 8m-42-16-12 8 12 8"/>
      <path d="M318 282h66m-12-8 12 8-12 8m-42-16-12 8 12 8"/>
    </g>
    <g font-family="system-ui,sans-serif" font-size="20" font-weight="650" text-anchor="middle" fill="#654383">
      <text x="351" y="46">Changing magnetic field</text>
      <path d="M351 53v16" stroke="#9477ae" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g font-family="system-ui,sans-serif" font-size="22" font-weight="650" text-anchor="middle">
      <rect x="25" y="309" width="322" height="74" rx="16" fill="#fff3dc"/>
      <rect x="373" y="309" width="322" height="74" rx="16" fill="#eff8ec"/>
      <g stroke="#9b836e" stroke-width="1.5" opacity=".45"><path d="M137 367h98m250 0h98"/></g>
      <path d="M138 367q12-26 24 0t24 0t24 0t24 0" fill="none" stroke="#a45932" stroke-width="3"/>
      <path d="M486 367q12-10 24 0t24 0t24 0t24 0" fill="none" stroke="#39796e" stroke-width="3"/>
      <text x="186" y="341" fill="#864822">Higher voltage</text>
      <text x="534" y="341" fill="#2e665e">Lower voltage</text>
    </g>`;
}

export function mount({root, initialState, speak, listen}) {
  let view = Object.hasOwn(views, initialState?.view) ? initialState.view : 'street';
  let time = 0;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  root.innerHTML = `
    <link rel="stylesheet" href="${new URL('./style.css', import.meta.url).href}">
    <div class="transformer-lab">
      <svg class="transformer-picture" viewBox="0 0 720 400" width="720" height="400" role="img">
        <defs>
          <pattern id="transformer-paper" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="#d6dbcb"/>
          </pattern>
        </defs>
        <g class="transformer-street">${street()}</g>
        <g class="transformer-cutaway">${cutaway()}</g>
      </svg>
      <div class="transformer-controls" aria-label="Explore the transformer">
        <button type="button" data-transformer-action="inside">
          <svg viewBox="0 0 48 48" aria-hidden="true">${lensIcon}</svg><span>Peek inside</span>
        </button>
        <button type="button" data-transformer-action="home">
          <svg viewBox="0 0 48 48" aria-hidden="true">${houseIcon}</svg><span>Light the house</span>
        </button>
      </div>
    </div>`;
  const lab = root.querySelector('.transformer-lab');
  const picture = root.querySelector('.transformer-picture');
  const inside = root.querySelector('[data-transformer-action="inside"]');
  const home = root.querySelector('[data-transformer-action="home"]');
  const arrows = root.querySelector('.transformer-field');
  const currents = root.querySelectorAll('.transformer-ac');

  function draw() {
    lab.dataset.view = view;
    picture.setAttribute('aria-label', views[view]);
    inside.setAttribute('aria-pressed', String(view === 'inside'));
    home.setAttribute('aria-pressed', String(view === 'home'));
  }

  for (const button of [inside, home]) {
    listen(button, 'click', () => {
      view = button.dataset.transformerAction;
      draw();
      speak(`${slug}-${view}`);
    });
  }

  draw();
  return {
    tick(seconds) {
      if (view === 'street' || reducedMotion.matches) return;
      time = (time + seconds) % 3.2;
      const motion = Math.sin(time * Math.PI / 1.6);
      // Both windings alternate. The magnetic arrows reverse around the core.
      for (const coil of currents) coil.setAttribute('stroke-dashoffset', 18 * motion);
      const direction = Math.cos(time * Math.PI / 1.6);
      arrows.setAttribute('transform', `translate(351 0) scale(${direction < 0 ? -1 : 1} 1) translate(-351 0)`);
      arrows.setAttribute('opacity', .2 + .8 * Math.abs(direction));
    },
    reset() { view = 'street'; time = 0; draw(); },
    getState() {
      return {
        view,
        lampLit: view === 'home',
        insideVisible: view !== 'street',
        turns: {powerLine: 8, house: 3},
        magneticFieldMoving: view !== 'street' && !reducedMotion.matches,
      };
    },
  };
}

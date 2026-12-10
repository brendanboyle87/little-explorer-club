const stages = [
  {id: 'start', description: 'A knee and a magnified view of a tiny blood vessel under intact skin.'},
  {id: 'bump', description: 'A purple mark appears on the knee. In the close-up, blood leaks through a tiny gap in the vessel wall and collects under the intact skin.'},
  {id: 'fade', description: 'The mark on the knee is smaller and golden brown. The leak has stopped and there is less blood outside the vessel.'},
  {id: 'clear', description: 'The mark on the knee has faded away. The skin and blood vessel are intact, and the leaked blood has cleared.'},
];

const bumpIcon = '<path d="m25 4 4 13 13-2-8 10 6 11-13-3-9 10-1-13-13-6 13-5Z" fill="#ffdb85" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>';
const sunIcon = '<circle cx="24" cy="24" r="10" fill="#ffd482" stroke="currentColor" stroke-width="2.5"/><path d="M24 4v5m0 30v5M4 24h5m30 0h5M10 10l4 4m20 20 4 4m0-28-4 4M14 34l-4 4" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>';

const specks = [[475, 184, 8], [512, 162, 7], [543, 183, 9], [489, 145, 6],
  [565, 153, 6], [518, 194, 7], [451, 159, 5], [573, 194, 6], [550, 139, 5]];

function illustration() {
  return `<svg class="bruise-picture" viewBox="0 0 724 378" width="724" height="378" role="img">
    <defs>
      <pattern id="bruise-paper" width="16" height="16" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.1" fill="#c8bcd6"/>
      </pattern>
      <clipPath id="bruise-zoom"><circle cx="522" cy="167" r="132"/></clipPath>
      <radialGradient id="bruise-soft-edge">
        <stop offset="0" stop-color="#fff"/>
        <stop offset=".56" stop-color="#fff"/>
        <stop offset="1" stop-color="#000"/>
      </radialGradient>
      <mask id="bruise-spot-mask">
        <ellipse cx="0" cy="0" rx="50" ry="35" fill="url(#bruise-soft-edge)"/>
      </mask>
    </defs>

    <rect x="2" y="2" width="720" height="374" rx="24" fill="#f4ecf7" stroke="#dfd3e5" stroke-width="2"/>
    <rect x="13" y="13" width="698" height="352" rx="16" fill="url(#bruise-paper)" opacity=".75"/>
    <rect x="18" y="18" width="295" height="302" rx="18" fill="#e5ece4"/>
    <path d="M18 281q61-23 130-10 76 17 165-12v43q0 18-18 18H36q-18 0-18-18Z" fill="#cbded0"/>
    <ellipse cx="158" cy="300" rx="90" ry="10" fill="#aac8b7"/>
    <path d="M237 133 427 68M238 215l192 41" fill="none" stroke="#8aaea3" stroke-width="3" stroke-dasharray="5 8" stroke-linecap="round"/>

    <g transform="translate(1 -11)">
      <path d="M72 61l55 2q18 27 66 53c40 19 47 57 25 83l-62 89-44-17 44-88Q98 173 56 137Z" fill="#bf7e64" stroke="#945e51" stroke-width="3" stroke-linejoin="round"/>
      <path d="M105 134q25 17 69 27m-6 44-34 58" fill="none" stroke="#dda185" stroke-width="5" stroke-linecap="round" opacity=".8"/>
      <path d="M36 31h113l17 68-23 5-61 35-28-38-20-42Z" fill="#a4a1cf" stroke="#7676aa" stroke-width="3" stroke-linejoin="round"/>
      <path d="m72 124 70-42 17-3m-88-36q16 29 44 19" fill="none" stroke="#d1c8ec" stroke-width="3" stroke-linecap="round"/>
      <path d="m121 253 46 19-18 27-44-16Z" fill="#f5e4bd" stroke="#a48869" stroke-width="3" stroke-linejoin="round"/>
      <path d="m116 261 45 18" stroke="#77a79a" stroke-width="4"/>
      <path d="M108 277q24 13 42 12l24 8q21 2 20 19h-91q-13-10 5-39Z" fill="#438f84" stroke="#346b65" stroke-width="3" stroke-linejoin="round"/>
      <path d="M103 317h91l-2 8h-85Z" fill="#f8f1df" stroke="#66877f" stroke-width="3" stroke-linejoin="round"/>
      <path d="m147 298 11-7m-3 13 12-9" stroke="#e4f3e7" stroke-width="3" stroke-linecap="round"/>
      <g transform="translate(194 167) rotate(-28)">
        <ellipse class="bruise-spot bruise-dark" rx="50" ry="35" fill="#5e426f" mask="url(#bruise-spot-mask)"/>
        <g class="bruise-spot bruise-gold" transform="scale(.72)">
          <ellipse rx="50" ry="35" fill="#e0bf76" mask="url(#bruise-spot-mask)"/>
        </g>
      </g>
    </g>
    <circle cx="193" cy="158" r="52" fill="none" stroke="#f8f7ef" stroke-width="4"/>
    <circle cx="193" cy="158" r="55" fill="none" stroke="#6e9e90" stroke-width="2"/>
    <g class="bruise-burst bruise-fresh-art" transform="translate(243 105)">
      <path d="m0-19 5 13 13 3-11 8-1 14-10-9-14 3 7-13-7-12 14 4Z" fill="#ffde82" stroke="#94713e" stroke-width="2" stroke-linejoin="round"/>
      <path d="m21-16 6-6m-3 31 9 4" stroke="#94713e" stroke-width="3" stroke-linecap="round"/>
    </g>
    <g class="bruise-healed-art" fill="#d6a64c">
      <path d="m252 100 4 11 11 4-11 4-4 11-4-11-11-4 11-4Zm-9 102 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>
    </g>

    <circle cx="522" cy="167" r="142" fill="#f7fff1" stroke="#478c80" stroke-width="4"/>
    <g clip-path="url(#bruise-zoom)">
      <rect x="376" y="34" width="292" height="274" fill="#f2ddf0"/>
      <path d="M378 129q62-17 135-3 71 13 151-5v182H378Z" fill="#f6c3b0"/>
      <path d="M379 158q56-17 114-5 97 16 170-6M375 269q62-17 120-5 100 17 172-8" fill="none" stroke="#e6a38f" stroke-width="3" opacity=".6"/>
      <path d="M377 128q65-17 136-3 73 13 151-5v15q-78 18-151 5-71-14-136 3Z" fill="#c6866f"/>
      <path d="M377 128q65-17 136-3 73 13 151-5" fill="none" stroke="#995e53" stroke-width="3" stroke-linecap="round"/>
      <path d="M402 238q62-31 126-8 80 26 133-18" fill="none" stroke="#ad5268" stroke-width="34" stroke-linecap="round"/>
      <path d="M402 238q62-31 126-8 80 26 133-18" fill="none" stroke="#e9979c" stroke-width="24" stroke-linecap="round"/>
      <g fill="#b74e62" stroke="#a8465a" stroke-width="1.2">
        <ellipse cx="420" cy="232" rx="8" ry="4.5" transform="rotate(-20 420 232)"/>
        <ellipse cx="465" cy="224" rx="9" ry="5"/>
        <ellipse cx="508" cy="225" rx="8" ry="4.5" transform="rotate(15 508 225)"/>
        <ellipse cx="554" cy="238" rx="8" ry="4.5" transform="rotate(15 554 238)"/>
        <ellipse cx="598" cy="238" rx="9" ry="5" transform="rotate(-12 598 238)"/>
        <ellipse cx="633" cy="228" rx="8" ry="4.5" transform="rotate(-19 633 228)"/>
      </g>
      <g class="bruise-fresh-art">
        <path d="m493 206 5 7 5-6 7 9 4-5-5-11-17-3Z" fill="#f6c3b0"/>
        <ellipse cx="521" cy="169" rx="88" ry="42" fill="#a04e79" opacity=".23"/>
        <path d="M498 214q1-11 10-24" fill="none" stroke="#a8435f" stroke-width="6" stroke-linecap="round"/>
        <g class="bruise-leak" fill="#a8435f">
          ${specks.map(([x, y, size]) => `<ellipse cx="${x}" cy="${y}" rx="${size}" ry="${size * .65}"/>`).join('')}
        </g>
      </g>
      <g class="bruise-fading-art">
        <ellipse cx="523" cy="163" rx="58" ry="26" fill="#d9ae62" opacity=".42"/>
        <g fill="#b36560" opacity=".8">
          <ellipse cx="489" cy="158" rx="5" ry="3.5"/>
          <ellipse cx="521" cy="172" rx="6" ry="4"/>
          <ellipse cx="550" cy="151" rx="4" ry="3"/>
        </g>
      </g>
    </g>
    <circle cx="522" cy="167" r="132" fill="none" stroke="#afd1bc" stroke-width="3"/>
    <g font-family="system-ui,sans-serif" font-size="23" font-weight="650" text-anchor="middle" fill="#315e58">
      <text x="165" y="352">On the knee</text>
      <text x="522" y="352">Under the skin</text>
    </g>
  </svg>`;
}

export function mount({root, initialState, speak, listen}) {
  const first = 0;
  const last = stages.length - 1;
  const saved = stages.findIndex(stage => stage.id === initialState?.stage);
  let index = Math.max(first, saved);

  root.innerHTML = `
    <link rel="stylesheet" href="${new URL('./style.css', import.meta.url).href}">
    <div class="bruise-lab">
      ${illustration()}
      <div class="bruise-controls" role="group" aria-label="Explore a bruise">
        <button type="button" data-bruise="bump">
          <svg viewBox="0 0 48 48" aria-hidden="true">${bumpIcon}</svg><span>Pretend bump</span>
        </button>
        <button type="button" data-bruise="time">
          <svg viewBox="0 0 48 48" aria-hidden="true">${sunIcon}</svg><span>Time passes</span>
        </button>
      </div>
    </div>`;
  const lab = root.querySelector('.bruise-lab');
  const picture = root.querySelector('.bruise-picture');
  const bump = root.querySelector('[data-bruise="bump"]');
  const time = root.querySelector('[data-bruise="time"]');

  function draw() {
    const stage = stages[index];
    const canBump = index === first || index === last;
    lab.dataset.stage = stage.id;
    picture.setAttribute('aria-label', stage.description);
    bump.disabled = !canBump;
    time.disabled = canBump;
  }

  function goTo(next) {
    index = next;
    draw();
    speak(`bruise-${stages[index].id}`);
  }

  listen(bump, 'click', () => goTo(1));
  listen(time, 'click', () => goTo(index + 1));
  draw();

  return {
    reset() {
      index = first;
      draw();
    },
    getState() {
      return {
        stage: stages[index].id,
        vesselLeaking: index === 1,
        mark: ['none', 'purple', 'gold-brown', 'none'][index],
        skinIntact: true,
      };
    },
  };
}

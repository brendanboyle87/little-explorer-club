// A pretend collection station. Real handling belongs to adults and trained staff.
const items = {
  oil: {name: 'Used oil', color: '#a8cbdc', symbol: '<path d="M30 19c0 0-10 12-10 18a10 10 0 0 0 20 0c0-6-10-18-10-18Z" fill="#467b91"/>'},
  garden: {name: 'Garden chemical', color: '#d5c4e5', symbol: '<path d="M30 43V26m0 9c-14 0-15-13-15-13 14-1 15 13 15 13Zm0-5c13 0 15-13 15-13-14-1-15 13-15 13Z" fill="#78618f"/>'},
};
function jug(type, x = 0, y = 0, scale = 1) {
  const item = items[type];
  return `<g transform="translate(${x} ${y}) scale(${scale})" stroke="#416d70" stroke-width="2.5" stroke-linejoin="round"><path d="M16 10h26l8 14v32a7 7 0 0 1-7 7H15a7 7 0 0 1-7-7V22Z" fill="${item.color}"/><rect x="16" y="3" width="22" height="9" rx="2" fill="#416d70"/><path d="M40 20h4v12h-4Z" fill="#fffaf0"/><rect x="14" y="17" width="25" height="34" rx="4" fill="#fffcf2" stroke="none"/>${item.symbol}</g>`;
}
const arrow = '<path d="M10 24h27m-10-11 12 11-12 11" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>';
const check = '<path d="m12 24 9 9 17-20" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>';
const recycle = '<path d="m20 12 9-8 9 16m-4-1 7 1 2-7M44 27l3 12H28m3-5-5 6 5 6M18 41 7 35l9-16m1 6 1-8-8 1" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>';
const shield = '<path d="m24 4 17 7v14c0 11-17 20-17 20S7 36 7 25V11Z" fill="#d5e4d5" stroke="currentColor" stroke-width="3"/><path d="m15 25 7 7 12-15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>';

export function mount({root, initialState, speak, listen}) {
  let selected = Object.hasOwn(items, initialState?.selected) ? initialState.selected : null;
  let step = selected ? Math.max(1, Math.min(3, Math.round(Number(initialState?.step) || 1))) : 0;
  let visited = new Set((initialState?.visited || []).filter(id => Object.hasOwn(items, id)));
  root.innerHTML = `
    <link rel="stylesheet" href="${new URL('./style.css', import.meta.url).href}">
    <div class="hw-station">
      <p class="hw-prompt" aria-live="polite"></p>
      <div class="hw-progress" aria-hidden="true"><span>1 · Check</span><i>→</i><span>2 · Sort</span><i>→</i><span>3 · Next stop</span></div>
      <svg class="hw-picture" viewBox="0 0 800 390" role="img"></svg>
      <div class="hw-choices" aria-label="Choose a pretend container">
        ${Object.entries(items).map(([id, item]) => `<button type="button" data-item="${id}" aria-label="Follow the ${item.name.toLowerCase()}"><svg viewBox="0 0 64 68" aria-hidden="true">${jug(id, 3)}</svg><span>${item.name}</span><b aria-hidden="true"></b></button>`).join('')}
      </div>
      <div class="hw-actions" hidden>
        <button type="button" class="hw-again" aria-label="Choose another container"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 18a15 15 0 1 1-1 16M12 6v14H0" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg><span>Choose</span></button>
        <button type="button" class="hw-next"><span></span><svg viewBox="0 0 48 48" aria-hidden="true">${arrow}</svg></button>
      </div>
    </div>`;
  const $ = selector => root.querySelector(selector);
  const text = (x, y, label, size = 20) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${size}" font-weight="600" fill="#416d70">${label}</text>`;
  const worker = `<g transform="translate(335 90)"><path d="m31 115-5 76m38-76 9 76" stroke="#527d87" stroke-width="22" stroke-linecap="round"/><path d="M26 76Q47 64 68 76l13 67H13Z" fill="#eebc80" stroke="#416d70" stroke-width="3"/><path d="M32 78v63m29-63v63" stroke="#fff2b1" stroke-width="9"/><circle cx="47" cy="44" r="30" fill="#ebc2a5" stroke="#416d70" stroke-width="3"/><path d="M15 27Q47-8 79 27" fill="#497f7b"/><rect x="16" y="32" width="62" height="21" rx="8" fill="#e2f3f0" stroke="#416d70" stroke-width="3"/><circle cx="34" cy="42" r="3" fill="#416d70"/><circle cx="60" cy="42" r="3" fill="#416d70"/><path d="M39 62q8 7 16 0" stroke="#9e6d59" stroke-width="3" fill="none"/><path d="m24 88-34 30-39-10m117-20 23 31 28-11" fill="none" stroke="#eebc80" stroke-width="18" stroke-linecap="round"/><path d="m-45 108-10-2m169 2 9-3" stroke="#5d9e9a" stroke-width="23" stroke-linecap="round"/></g>`;
  const crate = (type, x, active) => `<g opacity="${active ? 1 : .56}"><rect x="${x}" y="211" width="128" height="100" rx="13" fill="${items[type].color}" stroke="#416d70" stroke-width="${active ? 5 : 2}"/>${text(x + 64, 302, type === 'oil' ? 'Oil' : 'Garden')}${active ? '' : jug(type, x + 46, 230, .62)}${active ? `<circle cx="${x + 113}" cy="211" r="19" fill="#287a76"/><g transform="translate(${x + 96} 194) scale(.7)" color="#fffaf0">${check}</g>` : ''}</g>`;
  function picture() {
    const background = `<rect x="12" y="8" width="776" height="368" rx="35" fill="#edf2e7"/><path d="M12 170Q165 115 310 170T610 155T788 180V375H12Z" fill="#d7e4d0"/><path d="M12 329Q180 286 350 338T788 318v23Q576 381 349 357T12 350Z" fill="#b6dbe1"/><path d="m683 333 12 7-12 7v-14m0 0c-20-18-39-11-39 0s19 17 39 0" fill="#6d9ead"/><g fill="#9bbb9d"><circle cx="58" cy="183" r="31"/><circle cx="741" cy="178" r="35"/></g><path d="M58 189v58m683-63v60" stroke="#829c7b" stroke-width="7"/>`;
    let foreground;
    if (step < 3) {
      foreground = `<path d="M90 96H711V307H90Z" fill="#fff7e6"/><path d="M65 101 105 46h588l42 55Z" fill="#8abcb2" stroke="#416d70" stroke-width="3"/>${text(400, 82, 'DROP-OFF STATION', 23)}<path d="M103 105v200m596-200v200" stroke="#7d9c8b" stroke-width="8"/>${worker}`;
      if (step === 0) {
        foreground += `<path d="M114 246h161l-8 53H122Z" fill="#d4d4c4" stroke="#416d70" stroke-width="3"/>${jug('oil', 139, 164, 1.15)}${jug('garden', 208, 164, 1.15)}<path d="M125 299h139" stroke="#416d70" stroke-width="4"/>${crate('oil', 468, false)}${crate('garden', 614, false)}`;
      } else if (step === 1) {
        foreground += `<rect x="138" y="278" width="174" height="18" rx="8" fill="#b7c6bd"/><path d="M159 296v24m133-24v24" stroke="#416d70" stroke-width="7"/><g class="hw-parcel">${jug(selected, 178, 162, 1.8)}</g><path d="m288 186 24 29" stroke="#416d70" stroke-width="10" stroke-linecap="round"/><circle cx="266" cy="162" r="31" fill="#fffdf3" fill-opacity=".8" stroke="#416d70" stroke-width="6"/>${text(266, 173, '✓', 30)}${text(581, 198, 'Label + lid', 24)}${text(581, 234, 'Grown-ups handle it', 18)}`;
      } else {
        foreground += `${crate('oil', 468, selected === 'oil')}${crate('garden', 614, selected === 'garden')}<g class="hw-parcel">${jug(selected, selected === 'oil' ? 503 : 649, 223, 1)}</g><path d="M142 236h120m-13-11 14 11-14 11" stroke="#96afa2" stroke-width="4" fill="none"/>${text(218, 280, 'Kept apart', 21)}`;
      }
    } else {
      const oil = selected === 'oil';
      foreground = `<path d="M30 289h708" stroke="#cfcebb" stroke-width="66" stroke-linecap="round"/><path d="M30 289h708" stroke="#fff9e9" stroke-width="4" stroke-dasharray="18 17"/><g class="hw-truck"><rect x="107" y="189" width="167" height="80" rx="12" fill="${items[selected].color}" stroke="#416d70" stroke-width="3"/><path d="M274 215h48l34 29v25h-82Z" fill="#79afa6" stroke="#416d70" stroke-width="3"/><path d="M286 223h31l20 19h-51Z" fill="#eff9f0"/><circle cx="151" cy="274" r="22" fill="#476b70"/><circle cx="314" cy="274" r="22" fill="#476b70"/><g transform="translate(178 200) scale(.65)" color="#416d70">${oil ? recycle : shield}</g></g><path d="M397 216h48m-14-12 15 12-15 12" stroke="#5e948c" stroke-width="5" stroke-linecap="round" fill="none"/><rect x="477" y="125" width="256" height="143" rx="17" fill="${oil ? '#c4ddd2' : '#d8d1e7'}" stroke="#416d70" stroke-width="3"/><path d="m463 131 30-45h225l30 45Z" fill="${oil ? '#8abcb2' : '#b2a4c8'}" stroke="#416d70" stroke-width="3"/>${text(605, 117, oil ? 'OIL RECYCLING' : 'SPECIAL CARE', 20)}<g transform="translate(498 157) scale(1.5)" color="#416d70">${oil ? recycle : shield}</g>${oil ? jug('oil', 622, 163, 1.3) : '<rect x="625" y="165" width="72" height="75" rx="9" fill="#faf7ec" stroke="#416d70" stroke-width="3"/><path d="m642 205 12 12 24-30" fill="none" stroke="#648d78" stroke-width="6"/>'}${text(605, 315, oil ? 'Oil can be used again' : 'Careful treatment', 21)}<g class="hw-sparkles" fill="#e3b66d"><path d="m436 66 5 13 13 5-13 5-5 13-5-13-13-5 13-5Z"/><path d="m756 46 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/></g>`;
    }
    $('.hw-picture').innerHTML = `${background}${foreground}`;
    $('.hw-picture').setAttribute('aria-label', step === 0 ? 'A worker with goggles and gloves waits at a drop-off station. Two sealed containers are ready for a pretend visit.' : step === 1 ? `A trained worker checks the label and closed lid of the ${items[selected].name.toLowerCase()}.` : step === 2 ? `The sealed ${items[selected].name.toLowerCase()} is kept in its own group, separate from other waste.` : selected === 'oil' ? 'A truck brings used oil to a recycling facility, where it can become usable oil again.' : 'A truck brings garden chemicals to a special facility for careful treatment.');
  }
  function draw() {
    $('.hw-prompt').textContent = step === 0 ? (visited.size === 2 ? 'Two paths to help protect our world!' : 'Pick a pretend container. Follow its journey!') : ['','First, the worker checks it.','Different wastes stay apart.', selected === 'oil' ? 'Old oil can become useful oil again!' : 'Some waste needs special treatment.'][step];
    $('.hw-choices').hidden = step !== 0;
    $('.hw-actions').hidden = step === 0;
    $('.hw-next span').textContent = step === 1 ? 'Sort it' : step === 2 ? 'Next stop' : 'Another trip';
    $('.hw-next').setAttribute('aria-label', step === 1 ? 'Watch the worker sort it' : step === 2 ? 'Follow the truck' : 'Try another trip');
    root.querySelectorAll('.hw-progress span').forEach((el, i) => el.dataset.active = String(step === i + 1));
    root.querySelectorAll('[data-item]').forEach(button => button.querySelector('b').textContent = visited.has(button.dataset.item) ? '✓' : '');
    picture();
  }
  function chooseAgain() { selected = null; step = 0; draw(); speak('hazardous-waste-start'); $('[data-item="oil"]').focus({preventScroll: true}); }
  root.querySelectorAll('[data-item]').forEach(button => listen(button, 'click', () => {
    selected = button.dataset.item; step = 1; draw(); speak('hazardous-waste-check');
    $('.hw-next').focus({preventScroll: true});
  }));
  listen($('.hw-again'), 'click', chooseAgain);
  listen($('.hw-next'), 'click', () => {
    if (step === 3) { chooseAgain(); return; }
    step += 1;
    if (step === 3) visited.add(selected);
    draw(); speak(step === 2 ? 'hazardous-waste-sort' : `hazardous-waste-${selected}`);
  });
  draw();
  return {
    reset() { selected = null; step = 0; visited.clear(); draw(); },
    getState() { return {selected, step, phase: ['choose','check','sort','destination'][step], visited: [...visited], containersSealed: true, handledBy: 'trained worker', destination: step === 3 ? (selected === 'oil' ? 'oil recycling facility' : 'special treatment facility') : null, coordinates: 'SVG origin top left; x right, y down. Pretend station; journeys shortened.'}; },
  };
}

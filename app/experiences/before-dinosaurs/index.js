// Four widely separated snapshots, not a continuous or evenly spaced timeline.
const stops = [
  {id:'microbes', title:'Tiny life in the sea', age:'About 3.5 billion years ago', clip:'before-dinosaurs-microbes', life:'Microscopic ocean life, enlarged inside a pretend magnifier'},
  {id:'sea', title:'A sea full of life', age:'About 520 million years ago', clip:'before-dinosaurs-sea', life:'A trilobite crawling on the seafloor beside sponges'},
  {id:'forest', title:'Giant swamp forests', age:'About 310 million years ago', clip:'before-dinosaurs-forest', life:'Tall swamp trees and a large dragonfly-like insect over open water'},
  {id:'sail', title:'Meet Dimetrodon', age:'About 280 million years ago', clip:'before-dinosaurs-sail', life:'Dimetrodon, a four-legged land animal with a tall sail on its back'}
];
export function mount({root, initialState, speak, listen}) {
  let stop = Number.isInteger(initialState?.stop) ? Math.max(0,Math.min(3,initialState.stop)) : 3;
  let visited = stops.map((_,i) => Boolean(initialState?.visited?.[i]) || i === stop);
  let play = 0;
  const trilobite = `<g fill="#b49bc9" stroke="#746486" stroke-width="3"><path d="M-48 13Q-75-17-45-37Q0-62 45-37Q75-17 48 13L37 62Q0 87-37 62Z"/><path d="M-44-12Q0-35 44-12L34 56Q0 71-34 56Z" fill="#c7b3d6"/><path d="M-13-30Q0-44 13-30V58Q0 75-13 58Z" fill="#a18ab9"/>${[-6,7,20,33,46].map(y=>`<path d="M-43 ${y}Q0 ${y+13} 43 ${y}" fill="none"/>`).join('')}<path d="M-50-23q-18 5-24 30m124-30q18 5 24 30" fill="none"/><circle cx="-30" cy="-29" r="5" fill="#3e4954"/><circle cx="30" cy="-29" r="5" fill="#3e4954"/></g>`;
  const fern = `<path d="M0 0Q-8-48 0-94" stroke="#538f78" stroke-width="5" fill="none"/><g fill="#79a98b">${[20,38,56,74].map(y=>`<path d="M -2 ${-y} Q -42 ${-y-30} -36 ${-y-5} Q -22 ${-y+3} -2 ${-y} M 0 ${-y} Q 40 ${-y-27} 34 ${-y-3} Q 19 ${-y+4} 0 ${-y}"/>`).join('')}</g>`;
  const insect = `<g stroke="#537e7b" stroke-width="2"><g fill="#e9f1cf" fill-opacity=".85"><ellipse cx="-52" cy="-17" rx="64" ry="17" transform="rotate(15 -52 -17)"/><ellipse cx="52" cy="-17" rx="64" ry="17" transform="rotate(-15 52 -17)"/><ellipse cx="-49" cy="15" rx="59" ry="16" transform="rotate(-17 -49 15)"/><ellipse cx="49" cy="15" rx="59" ry="16" transform="rotate(17 49 15)"/></g><path d="M0-15v84" stroke="#5b9392" stroke-width="13" stroke-linecap="round"/><path d="m-5 4-16 10m16 0-16 10m26-20 16 10m-16 0 16 10" fill="none"/><circle cy="-24" r="14" fill="#7aa8a0"/><circle cx="-7" cy="-29" r="5" fill="#344e57"/><circle cx="7" cy="-29" r="5" fill="#344e57"/></g>`;
  const sail = `<g stroke="#886e62" stroke-width="3.5" stroke-linejoin="round"><path d="M-135 29Q-177 33-231 4Q-194 53-119 57" fill="#a7b78e"/><path d="M-93 20Q-88-97-23-143Q23-177 82 14Z" fill="#d8a38d"/><path d="m-83 13 11-91m9 91 26-138m-1 137 18-150M7 15 9-128M36 16 36-92M63 20 57-45" fill="none" stroke="#bd8c79"/><path d="m-76 41-11 34-29 15 41 2 28-37m81-9 21 35 29 8-44 4-35-37" fill="#8eaa85"/><path d="M-136 34Q-124-3-59-3L50 3Q87-19 121-15L151 2 150 31 113 39 84 35Q45 67-43 62Z" fill="#acc29b"/><path d="m-94 42-6 37-27 15 40 2 24-42m100-6 6 32 27 11-41 2-22-38" fill="#b8cba4"/><path d="M118 23h30" fill="none"/><circle cx="128" cy="2" r="5" fill="#3e4f4a" stroke="none"/></g>`;
  root.innerHTML = `
    <link rel="stylesheet" href="${new URL('./style.css',import.meta.url).href}">
    <div class="before-lab">
      <div class="before-heading"><p class="before-title" aria-live="polite"></p><p class="before-age"></p></div>
      <button type="button" class="before-scene" aria-label="Meet the ancient life">
        <svg viewBox="0 0 800 420" aria-hidden="true">
          <defs>
            <clipPath id="before-frame"><rect x="12" y="10" width="776" height="398" rx="40"/></clipPath>
            <linearGradient id="before-water" x2="0" y2="1"><stop stop-color="#c8e5e6"/><stop offset="1" stop-color="#94c4cc"/></linearGradient>
            <linearGradient id="before-sky" x2="0" y2="1"><stop stop-color="#e9efda"/><stop offset="1" stop-color="#fff0d1"/></linearGradient>
          </defs>
          <g clip-path="url(#before-frame)">
            <g class="before-world" data-world="microbes">
              <rect width="800" height="420" fill="url(#before-water)"/>
              <path d="M0 345Q120 286 270 336T800 330V430H0Z" fill="#b3b7aa"/>
              <path d="M30 185q30-10 60 0m540-64q40-12 80 0M80 240q50-14 95 0" stroke="#e4f3ea" stroke-width="5" fill="none" stroke-linecap="round"/>
              <path d="m510 300 85 85" stroke="#698a88" stroke-width="30" stroke-linecap="round"/>
              <circle cx="383" cy="196" r="154" fill="#e4f2db" stroke="#7aaba5" stroke-width="11"/>
              <g class="before-actor before-microbes" fill="#80b3a0" stroke="#528e84" stroke-width="3">
                <rect x="298" y="106" width="46" height="93" rx="23" transform="rotate(-28 321 152)"/>
                <rect x="407" y="157" width="48" height="101" rx="24" transform="rotate(35 431 207)" fill="#a2b5cb"/>
                <rect x="316" y="232" width="79" height="40" rx="20" fill="#d7bd87"/>
                <circle cx="425" cy="104" r="17"/><circle cx="276" cy="220" r="13"/>
                <g fill="#dbe7ca" stroke="none"><circle cx="316" cy="140" r="5"/><circle cx="326" cy="165" r="5"/><circle cx="431" cy="190" r="5"/><circle cx="420" cy="215" r="5"/></g>
              </g>
              <g fill="#7ba69b"><circle cx="148" cy="335" r="3"/><circle cx="158" cy="340" r="3"/><circle cx="163" cy="332" r="3"/></g>
              <path d="m173 330 51-36" stroke="#729c93" stroke-width="3" stroke-dasharray="5 6"/>
            </g>
            <g class="before-world" data-world="sea">
              <rect width="800" height="420" fill="url(#before-water)"/>
              <path d="m180 0 80 354h85L300 0M490 0l-25 354h65L625 0" fill="#ebf5db" opacity=".3"/>
              <path d="M0 344Q220 297 433 344T800 321V430H0Z" fill="#dfcfab"/>
              <g fill="#deb69e" stroke="#bc9684" stroke-width="3"><path d="M110 350 91 251q18-30 35 0l-1 46 19-73q21-25 35 3l-16 127Z"/><ellipse cx="108" cy="251" rx="14" ry="7" fill="#a98b80"/><ellipse cx="160" cy="229" rx="15" ry="7" fill="#a98b80"/></g>
              <g fill="#c3b1cf" stroke="#a58eb4" stroke-width="3"><path d="m644 349-5-100q20-24 37 0l6 102Z"/><ellipse cx="658" cy="249" rx="19" ry="8" fill="#9b88ad"/></g>
              <g class="before-actor before-trilobite" transform="translate(403 281) rotate(76)">${trilobite}</g>
              <g fill="#c0b89c"><ellipse cx="244" cy="377" rx="17" ry="7"/><ellipse cx="568" cy="365" rx="12" ry="5"/></g>
              <g fill="none" stroke="#eff7e8" stroke-width="3"><circle cx="530" cy="117" r="9"/><circle cx="550" cy="87" r="5"/><circle cx="221" cy="187" r="7"/></g>
            </g>
            <g class="before-world" data-world="forest">
              <rect width="800" height="420" fill="url(#before-sky)"/>
              <g fill="#bdcfad"><path d="M80 360V30h22v330M235 350V0h27v350M643 354V0h26v354M733 350V55h17v295"/><path d="M20 75Q93-22 164 75Q86 40 20 75M167 46Q250-39 327 46Q248 11 167 46M571 46Q659-29 727 46Q652 14 571 46"/></g>
              <path d="M0 328Q240 284 420 333T800 306V430H0Z" fill="#9fbd94"/>
              <path d="M286 314q114-19 243 10l124 96H134Z" fill="#a7ccd0"/>
              <g transform="translate(135 372) scale(1.7)">${fern}</g><g transform="translate(686 371) scale(1.5)">${fern}</g>
              <g class="before-actor before-insect" transform="translate(413 188) rotate(-20)">${insect}</g>
              <g fill="none" stroke="#d7e8d2" stroke-width="3"><path d="M349 360q36-10 75 0m-80 20q48-10 99 0"/></g>
            </g>
            <g class="before-world" data-world="sail">
              <rect width="800" height="420" fill="url(#before-sky)"/>
              <circle cx="644" cy="95" r="42" fill="#f3dba2"/>
              <path d="M0 282Q151 196 306 269T800 249V430H0Z" fill="#c8d4b1"/>
              <path d="M0 351Q201 298 412 348T800 316V430H0Z" fill="#d9c7a5"/>
              <g transform="translate(145 331) scale(1.2)">${fern}</g><g transform="translate(697 343) scale(.9)">${fern}</g>
              <ellipse cx="423" cy="365" rx="174" ry="15" fill="#a99f87" opacity=".23"/>
              <g class="before-actor before-sail" transform="translate(435 276) scale(1.1)">${sail}</g>
            </g>
          </g>
          <rect x="12" y="10" width="776" height="398" rx="40" fill="none" stroke="#c4d0b9" stroke-width="3"/>
        </svg>
        <span class="before-tap" aria-hidden="true">☝ Tap the life!</span>
      </button>
      <div class="before-controls" aria-label="Time wheel">
        <button type="button" class="before-older" aria-label="Travel further back in time"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M39 24H9m13-13L9 24l13 13"/></svg><span>Older</span></button>
        <div class="before-wheel" aria-label="Four ancient worlds">
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#f9edd1" stroke="#b8bd9c" stroke-width="3"/><g class="before-dial"><path d="M50 9v12M91 50H79M50 91V79M9 50h12" stroke="#d1b57e" stroke-width="6" stroke-linecap="round"/><path d="m50 18 10 22H40Z" fill="#287a76"/><circle cx="50" cy="50" r="9" fill="#76a69a"/></g></svg>
          <div class="before-marks">${stops.map(s=>`<i data-mark="${s.id}" aria-label="${s.title}"></i>`).join('')}</div>
        </div>
        <button type="button" class="before-newer" aria-label="Travel forward in time"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 24h30M26 11l13 13-13 13"/></svg><span>Newer</span></button>
      </div>
      <p class="before-discovery" aria-live="polite"></p>
    </div>`;
  const $ = selector => root.querySelector(selector);
  const actorBases = new Map([...root.querySelectorAll('.before-actor')].map(actor => [actor, actor.getAttribute('transform') || '']));
  function draw() {
    const current = stops[stop];
    $('.before-title').textContent = current.title;
    $('.before-age').textContent = current.age;
    $('.before-scene').setAttribute('aria-label',`${current.life}. Tap to watch it move and hear about it.`);
    root.querySelectorAll('.before-world').forEach(world => { world.style.display = world.dataset.world === current.id ? '' : 'none'; });
    $('.before-older').disabled = stop === 0;
    $('.before-newer').disabled = stop === 3;
    $('.before-dial').setAttribute('transform',`rotate(${stop*90} 50 50)`);
    root.querySelectorAll('[data-mark]').forEach((mark,i)=>{
      mark.dataset.found = String(visited[i]); mark.dataset.current = String(i === stop);
      mark.textContent = visited[i] ? '✓' : '·';
      mark.setAttribute('aria-label',`${stops[i].title}${visited[i] ? ' discovered' : ''}${i===stop ? ', here now' : ''}`);
    });
    $('.before-discovery').textContent = visited.every(Boolean) ? 'Four discoveries. All before dinosaurs!' : 'All before dinosaurs!';
    $('.before-lab').dataset.complete = String(visited.every(Boolean));
  }
  function animate() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const x = reduced ? 0 : Math.sin(play*Math.PI*2)*play*20;
    const y = reduced || stop !== 2 ? 0 : Math.sin(play*Math.PI*3)*play*28;
    const actor = $(`[data-world="${stops[stop].id}"] .before-actor`);
    actor.setAttribute('transform', `${actorBases.get(actor)} translate(${x} ${y})`);
  }
  function visit(next) {
    if (next < 0 || next > 3) return;
    play = 0; animate(); stop = next; visited[stop] = true; play = 1;
    draw(); animate(); speak(stops[stop].clip);
  }
  listen($('.before-older'),'click',()=>visit(stop-1));
  listen($('.before-newer'),'click',()=>visit(stop+1));
  listen($('.before-scene'),'click',()=>{play=1; animate(); speak(stops[stop].clip);});
  draw();
  return {
    reset() { play=0; animate(); stop=3; visited=[false,false,false,true]; draw(); },
    tick(seconds) { if (play>0) {play=Math.max(0,play-seconds*.7); animate();} },
    getState() {return {stop,world:stops[stop].id,age:stops[stop].age,visibleLife:stops[stop].life,visited:[...visited],complete:visited.every(Boolean),beforeDinosaurs:true,canTravelOlder:stop>0,canTravelNewer:stop<3,animating:play>0,coordinates:'SVG origin top left; x right, y down. Four snapshots are not evenly spaced in time; microbes enlarged, colors and movements imagined.'};}
  };
}

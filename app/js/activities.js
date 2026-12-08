/** Touch-first teaching toys. Narration is fixed and pre-recorded. */
export const activityScenes = ['starbirth', 'starcolors', 'galaxybirth', 'collision', 'nursery'];
const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
export const nurseryStars = [{x:.31,y:.32}, {x:.60,y:.26}, {x:.70,y:.65}, {x:.40,y:.73}];
const colorPairs = [[5,95],[12,53],[42,85],[20,68],[5,45],[38,95],[50,100],[18,82],[0,72],[30,60]];
const hotterSides = ['right','left','right','right','left','left','right','left','left','right'];
export function colorPair(round) {
  const index = Math.max(0, round - 1) % colorPairs.length;
  const [cooler, hotter] = colorPairs[index];
  const flipped = Math.floor(Math.max(0, round - 1) / colorPairs.length) % 2 === 1;
  const hotSide = flipped ? (hotterSides[index] === 'left' ? 'right' : 'left') : hotterSides[index];
  return {left:hotSide === 'left' ? hotter : cooler, right:hotSide === 'right' ? hotter : cooler, hotSide};
}
export function lensRadius(w, h) { return Math.max(38, Math.min(76, Math.min(w, h) * .17)); }
export function encounterCenters(a) {
  const p = a.progress;
  const start = a.start;
  if (a.path === 'miss') return [
    {x:.34 + .08 * Math.sin(p * Math.PI), y:.52 + .10 * p},
    {x:start.x + (.86 - start.x) * p, y:start.y + (.18 - start.y) * p},
  ];
  const spread = p < .38 ? 1 - p / .38 : p < .67 ? Math.sin((p - .38) / .29 * Math.PI) * .52 : (1 - p) / .33 * .30;
  return [
    {x:.5 - .20 * spread, y:.5 + (a.path === 'graze' ? .10 * spread : -.03 * spread)},
    {x:.5 + (start.x - .5) * spread, y:.5 + (start.y - .5) * spread},
  ];
}

export class Activities {
  constructor(getState, speak, draw, navigate) {
    this.getState = getState;
    this.say = speak;
    this.draw = draw;
    this.navigate = navigate;
    this.field = document.getElementById('playfield');
    this.ui = document.getElementById('activity-ui');
    this.controls = document.getElementById('activity-controls');
    this.events = new Set();
  }
  get state() { return this.getState(); }
  get a() { return this.state.activity; }
  start(scene, saved=null, events=[]) {
    this.events = new Set(events);
    this.timeWheel=null; this.playButton=null;
    this.ui.replaceChildren();
    this.controls.replaceChildren();
    if (!activityScenes.includes(scene)) { this.state.activity = null; return; }
    this.state.activity = saved || {
      progress:0, playing:false, gas:0, joined:false, temperature:35,
      challenge:false, round:0, answered:false, correct:false,
      path:'direct', started:false, start:{x:.78,y:.35},
      zoomed:false, found:[], lens:{x:.18,y:.70},
      clouds:[{x:.16,y:.28},{x:.83,y:.26},{x:.17,y:.76},{x:.82,y:.76}].map((p,id)=>({...p,id,collected:false})),
    };
    this.ui.hidden = false;
    this.controls.hidden = false;
    if (scene === 'starbirth' || scene === 'galaxybirth') this.buildBirth();
    if (scene === 'starcolors') this.buildColors();
    if (scene === 'collision') this.buildCollision();
    if (scene === 'nursery') this.buildNursery();
    this.sync();
  }
  discover(id, group) {
    if (this.events.has(id)) return;
    this.events.add(id);
    this.say(id, group);
  }
  iconButton(id, art, label, container=this.ui, className='activity-object') {
    const b = document.createElement('button');
    b.id=id; b.className=className; b.setAttribute('aria-label',label);
    b.innerHTML=`<svg aria-hidden="true"><use href="#${art}"></use></svg>`;
    container.append(b); return b;
  }
  range(id, label, value, callback) {
    const input=document.createElement('input');
    input.id=id; input.type='range'; input.min='0'; input.max='100'; input.step='1'; input.value=value;
    input.setAttribute('aria-label',label);
    input.addEventListener('input',()=>callback(Number(input.value)/100));
    return input;
  }
  timeControls() {
    this.playButton=this.iconButton('time-play','time-forward','Speed up time',this.controls,'round-control time-play');
    this.playButton.addEventListener('click',()=> {
      if (this.a.progress >= 1) this.setProgress(0);
      this.a.playing=!this.a.playing;
      this.a.started=true;
      this.sync();
    });
    const wrap=document.createElement('label'); wrap.className='wheel-wrap';
    const clock=document.createElement('span'); clock.className='wheel-clock'; clock.textContent='◷'; clock.setAttribute('aria-hidden','true');
    this.timeWheel=this.range('time-wheel','Time wheel. Explore the activity over time.',0,value=>{
      this.a.playing=false; this.a.started=true; this.setProgress(value);
    });
    wrap.append(clock,this.timeWheel); this.controls.append(wrap);
  }
  drag(button, position, onMove, onDrop=()=>{}) {
    let pointer=null;
    const update=(x,y)=>{
      const box=this.field.getBoundingClientRect();
      const marginX=Math.min(.20,42/box.width), marginY=Math.min(.20,42/box.height);
      position.x=clamp(x,marginX,1-marginX); position.y=clamp(y,marginY,1-marginY);
      onMove?.(); this.sync(); this.draw();
    };
    button.addEventListener('pointerdown',e=>{
      if(e.button>0) return;
      e.preventDefault(); pointer=e.pointerId; button.setPointerCapture(pointer); button.classList.add('is-dragging');
    });
    button.addEventListener('pointermove',e=>{
      if(e.pointerId!==pointer) return;
      e.preventDefault(); const r=this.field.getBoundingClientRect(); update((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
    });
    const release=e=>{
      if(e.pointerId!==pointer) return;
      pointer=null; button.classList.remove('is-dragging');
      if(e.type!=='pointercancel') onDrop();
      this.sync(); this.draw();
    };
    button.addEventListener('pointerup',release); button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',()=>{pointer=null; button.classList.remove('is-dragging');});
    button.addEventListener('keydown',e=>{
      const delta={ArrowLeft:[-.035,0],ArrowRight:[.035,0],ArrowUp:[0,-.035],ArrowDown:[0,.035]}[e.key];
      if(delta){e.preventDefault();update(position.x+delta[0],position.y+delta[1]);onDrop();}
    });
  }
  buildBirth() {
    const galaxy=this.state.scene==='galaxybirth';
    for(const cloud of this.a.clouds){
      const b=this.iconButton(`gas-${cloud.id}`,'gas-cloud',`Gas cloud ${cloud.id+1}. Drag into the dotted circle; Enter gathers it.`);
      const collect=()=>{
        const box=this.field.getBoundingClientRect();
        const distance=Math.hypot((cloud.x-.5)*box.width,(cloud.y-.47)*box.height);
        if(cloud.collected || distance>Math.min(box.width,box.height)*.25+15)return;
        cloud.collected=true; this.a.gas++;
        if(this.a.gas===1)this.discover(galaxy?'grow-gather':'birth-gather');
        if(this.a.gas===4 && !galaxy)this.discover('birth-ready');
        this.sync();
      };
      this.drag(b,cloud,null,collect);
      b.addEventListener('click',e=>{if(e.detail===0){cloud.x=.5;cloud.y=.47;collect();}});
    }
    this.timeControls();
    if(galaxy){
      const small=this.iconButton('small-galaxy','galaxy','Small galaxy. Drag into the large galaxy; Enter joins the families.');
      this.a.small ??= {x:.83,y:.72};
      const join=()=>{
        const r=this.field.getBoundingClientRect();
        if(Math.hypot((this.a.small.x-.5)*r.width,(this.a.small.y-.47)*r.height)<Math.min(r.width,r.height)*.28){
          this.a.joined=true; this.discover('grow-join'); this.sync();
        }
      };
      this.drag(small,this.a.small,null,join);
      small.addEventListener('click',e=>{if(e.detail===0){this.a.small.x=.5;this.a.small.y=.47;join();}});
    }
  }
  buildColors(){
    const wrap=document.createElement('div'); wrap.className='color-wheel';
    const red=document.createElement('span'); red.className='temperature-end red-end'; red.setAttribute('aria-hidden','true');
    const blue=document.createElement('span'); blue.className='temperature-end blue-end'; blue.setAttribute('aria-hidden','true');
    const range=this.range('color-wheel','Model star surface temperature. Red is cooler, blue-white is hotter.',this.a.temperature,v=>{
      this.a.temperature=v*100;this.a.challenge=false;this.sync();this.draw();
    });
    range.addEventListener('change',()=>this.discover(this.a.temperature<33?'colors-red':this.a.temperature<70?'colors-white':'colors-blue','color'));
    wrap.append(red,range,blue); this.controls.append(wrap);
    const challenge=this.iconButton('color-challenge','color-stars','Find the hotter star',this.controls,'round-control challenge-button');
    challenge.addEventListener('click',()=>{
      this.a.challenge=true;this.a.round++;this.a.answered=false;this.a.correct=false;
      this.a.pair=colorPair(this.a.round);
      this.events.delete('colors-challenge');this.events.delete('colors-found');this.events.delete('colors-try');
      this.discover('colors-challenge','color');this.sync();this.draw();
    });
    for(const side of ['left','right']){
      const b=this.iconButton(`choose-${side}`,'star',`Choose the ${side} star`);
      b.classList.add('star-choice');
      b.addEventListener('click',()=>{
        if(this.a.correct)return;
        const hot=colorPair(this.a.round).hotSide;
        this.a.answered=true;this.a.correct=side===hot;
        this.discover(this.a.correct?'colors-found':'colors-try','color');this.sync();this.draw();
      });
    }
  }
  buildCollision(){
    const group=document.createElement('div'); group.className='path-choices'; group.setAttribute('role','group');group.setAttribute('aria-label','Choose a galaxy encounter');
    for(const [path,label] of [['direct','Direct encounter'],['graze','Grazing encounter'],['miss','Passing encounter']]){
      const b=this.iconButton(`choose-path-${path}`,`path-${path}`,label,group,'path-button');b.dataset.path=path;
      b.addEventListener('click',()=>{
        this.a.path=path;this.a.progress=0;this.a.playing=false;this.a.started=false;
        for(const id of ['dance-pass','dance-gas','dance-tails','dance-merged','dance-flyby'])this.events.delete(id);
        this.events.delete(`dance-${path==='direct'?'direct':path==='graze'?'graze':'miss'}`);
        this.discover(`dance-${path==='direct'?'direct':path==='graze'?'graze':'miss'}`,'path');this.sync();this.draw();
      });
    }
    this.ui.append(group);
    const position=this.iconButton('encounter-position','galaxy','Move the starting galaxy. Drag it, or use arrow keys.');
    this.drag(position,this.a.start);
    this.timeControls();
    this.makeLens();
  }
  makeLens(){
    const b=this.iconButton('telescope-lens','lens','Move the telescope lens. Drag it, or use arrow keys.');
    b.classList.add('lens-object');
    this.drag(b,this.a.lens,()=>{
      if(this.state.scene!=='nursery')return;
      const r=this.field.getBoundingClientRect(), radius=lensRadius(r.width,r.height);
      for(let i=0;i<nurseryStars.length;i++){
        const star=nurseryStars[i];
        if(!this.a.found.includes(i)&&Math.hypot((star.x-this.a.lens.x)*r.width,(star.y-this.a.lens.y)*r.height)<radius*.78){
          this.a.found.push(i);
          const clips=['nursery-found','nursery-found-two','nursery-found-three','nursery-complete'];
          this.discover(clips[this.a.found.length-1],'star-found');
        }
      }
    });
  }
  buildNursery(){
    const enter=this.iconButton('nursery-enter','cloud-star','Visit NGC 346, the glowing star nursery.');
    enter.addEventListener('click',()=>{
      this.a.zoomed=true;this.discover('nursery-zoom','action');this.sync();this.draw();
    });
    this.makeLens();
    const birth=this.iconButton('nursery-make-star','cloud-star','Explore how a baby star forms',this.controls,'round-control nursery-birth');
    birth.addEventListener('click',()=>this.navigate('starbirth'));
    const progress=document.createElement('div');progress.id='nursery-progress';progress.className='nursery-progress';progress.setAttribute('role','img');this.controls.append(progress);
  }
  setProgress(value, redraw=true){
    const a=this.a;
    a.progress=clamp(value);
    if(this.state.scene==='starbirth'){
      if(a.progress>.35)this.discover('birth-heat');
      if(a.progress>.92)this.discover('birth-fusion');
    }
    if(this.state.scene==='galaxybirth'){
      if(a.progress>.30)this.discover('grow-stars');
      if(a.progress>.90)this.discover('grow-grown');
    }
    if(this.state.scene==='collision'){
      if(a.path!=='miss' && a.progress>.33)this.discover('dance-pass');
      if(a.path!=='miss' && a.progress>.48)this.discover('dance-gas');
      if(a.progress>.62)this.discover('dance-tails');
      if(a.progress>.96)this.discover(a.path==='miss'?'dance-flyby':'dance-merged');
    }
    if(a.progress>=1)a.playing=false;
    this.sync();if(redraw)this.draw();
  }
  tick(seconds){
    if(!this.a?.playing)return;
    this.setProgress(this.a.progress+seconds*(this.state.scene==='collision'?.035:.075),false);
  }
  sync(){
    if(!this.a)return;
    const a=this.a, scene=this.state.scene;
    const at=(id,p)=>{const e=document.getElementById(id);if(e){e.style.left=`${p.x*100}%`;e.style.top=`${p.y*100}%`;}};
    if(scene==='starbirth'||scene==='galaxybirth'){
      for(const cloud of a.clouds){const b=document.getElementById(`gas-${cloud.id}`);b.hidden=cloud.collected;at(b.id,cloud);}
      this.playButton.disabled=a.gas<4;this.timeWheel.disabled=a.gas<4;
      if(scene==='galaxybirth'){
        document.getElementById('small-galaxy').hidden=a.progress<.90 || a.joined;
        at('small-galaxy',a.small);
      }
    }
    if(this.timeWheel){
      this.timeWheel.value=Math.round(a.progress*100);
      this.playButton.querySelector('use').setAttribute('href',a.playing?'#pause':'#time-forward');
      this.playButton.setAttribute('aria-label',a.playing?'Pause time':a.progress>=1?'Replay the time journey':'Speed up time');
      this.playButton.setAttribute('aria-pressed',String(a.playing));
    }
    if(scene==='starcolors'){
      for(const side of ['left','right']){
        const b=document.getElementById(`choose-${side}`);b.hidden=!a.challenge;
        b.style.left=side==='left'?'27%':'73%';b.style.top='48%';
        // Canvas paints the temperature colors; transparent semantic buttons provide touch targets.
        b.querySelector('svg').style.visibility='hidden';
      }
    }
    if(scene==='collision'){
      const position=document.getElementById('encounter-position');position.hidden=a.started;at(position.id,a.start);
      for(const b of this.ui.querySelectorAll('[data-path]'))b.setAttribute('aria-pressed',String(b.dataset.path===a.path));
      document.getElementById('telescope-lens').hidden=!a.started||a.progress<.30;
    }
    if(scene==='nursery'){
      document.getElementById('nursery-enter').hidden=a.zoomed;at('nursery-enter',{x:.64,y:.43});
      document.getElementById('telescope-lens').hidden=!a.zoomed;
      const progress=document.getElementById('nursery-progress');
      progress.setAttribute('aria-label',`${a.found.length} of 4 young stars discovered`);
      progress.replaceChildren(...Array.from({length:4},(_,i)=>{const dot=document.createElement('span');dot.textContent='✦';dot.className=i<a.found.length?'found':'';return dot;}));
      document.getElementById('nursery-make-star').hidden=a.found.length<4;
    }
    if(scene==='nursery'||scene==='collision'){
      at('telescope-lens',a.lens);
      const r=this.field.getBoundingClientRect();const size=lensRadius(r.width,r.height)*2;
      const lens=document.getElementById('telescope-lens');lens.style.width=`${size}px`;lens.style.height=`${size}px`;
    }
  }
}

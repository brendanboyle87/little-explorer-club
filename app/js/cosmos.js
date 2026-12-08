import { nurseryStars, lensRadius, encounterCenters, colorPair } from './activities.js';
const TAU=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const points=Array.from({length:380},(_,i)=>({t:(i+.5)/380, phase:i*2.399963, jitter:Math.sin(i*73.17), size:.8+(i%5)*.24}));
export function starColor(value){
  const colors=[[255,145,110],[255,218,173],[255,246,228],[194,217,255],[150,193,255]];
  const p=Math.max(0,Math.min(100,value))/100*4, i=Math.min(3,Math.floor(p)), t=p-i;
  return `rgb(${colors[i].map((v,j)=>Math.round(mix(v,colors[i+1][j],t))).join(',')})`;
}
function coloredStar(u,x,y,r,value,time=0){
  const color=starColor(value), c=u.ctx;
  u.glow(x,y,r*2.4,color.replace('rgb(','rgba(').replace(')',',.14)'));
  const g=c.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r);
  g.addColorStop(0,'#fff9ee');g.addColorStop(.55,color);g.addColorStop(1,color);
  u.circle(x,y,r,g);
  for(let i=0;i<6;i++){
    const angle=i*TAU/6+time*.012;
    u.circle(x+Math.cos(angle)*r*.66,y+Math.sin(angle)*r*.66,r*.075,'#ffffff28');
  }
  u.circle(x,y,r,null,'#fff4dc55',1.3);
}
function nebula(u,x,y,r,time=0,color='mint'){
  const colors=color==='peach'?['#e99b6438','#bd719637','#f3bd8f24']:color==='blue'?['#809ed13a','#8a76b435','#a1d5d828']:['#81c9c23b','#83a8be34','#b397cf30'];
  for(let i=0;i<14;i++){
    const a=i*2.39, d=(.15+(i%5)*.14)*r;
    u.glow(x+Math.cos(a)*d,y+Math.sin(a)*d*.62, r*(.34+(i%3)*.12),colors[i%3]);
  }
  const c=u.ctx;c.save();c.strokeStyle='#bbdbd42a';c.lineWidth=2;
  for(let i=0;i<5;i++){
    c.beginPath();c.moveTo(x-r,y-r*.35+i*r*.17);
    c.bezierCurveTo(x-r*.35,y+r*.6,x+r*.1,y-r*.8,x+r,y+r*.23+i*r*.09);c.stroke();
  }
  c.restore();
}
function galaxy(u,x,y,r,{spin=0,color='lavender',amount=1,irregular=false,elliptical=false}={}){
  const c=u.ctx;
  u.glow(x,y,r*1.3,color==='peach'?'#d7a88724':'#a4a5d831');
  c.save();c.translate(x,y);c.rotate(spin);c.scale(1,elliptical?.67:irregular?.82:.64);
  const stars=points.slice(0,Math.round(points.length*amount));
  for(const p of stars){
    const d=Math.sqrt(p.t)*r;
    const angle=elliptical||irregular?p.phase:p.t*7+(Math.floor(p.t*380)%3)*TAU/3;
    const j=irregular?.40:elliptical?.05:.055;
    const px=Math.cos(angle)*d + p.jitter*r*j;
    const py=Math.sin(angle)*d + Math.cos(p.phase*3)*r*j;
    u.circle(px,py,p.size, color==='peach' ? (p.t<.3?'#ffedbbcc':'#f2c89b9c') : (p.t<.3?'#f5ebd9cc':'#bdc4efb0'));
  }
  c.restore();u.glow(x,y,r*.27,'#ffe8bc56');
}
function gravityRing(u,x,y,r,time){
  const c=u.ctx;c.save();c.setLineDash([4,10]);u.circle(x,y,r,null,'#a9d7cf77',2);c.restore();
  u.glow(x,y,r*1.18,'#739cbc15');
  for(let i=0;i<4;i++){
    const a=i*TAU/4+Math.PI/4;
    const d=r*(1.08+.06*Math.sin(time*.7));
    const px=x+Math.cos(a)*d, py=y+Math.sin(a)*d;
    c.save();c.translate(px,py);c.rotate(a+Math.PI);c.strokeStyle='#b0d4c766';c.lineWidth=2;c.beginPath();c.moveTo(-5,-4);c.lineTo(0,0);c.lineTo(-5,4);c.stroke();c.restore();
  }
}
function birth(u,s,time,galaxyMode=false){
  const {width:w,height:h}=u,a=s.activity,x=w*.5,y=h*.47;
  const r=Math.min(w*.25,h*.28), p=a.progress;
  if(!galaxyMode){
    if(p<.95)gravityRing(u,x,y,r*1.10,time);
    nebula(u,x,y,r*(1.05-p*.5),time,'peach');
    const starR=r*(.12+a.gas*.037+p*.34);
    if(a.gas>0)coloredStar(u,x,y,starR,15+p*35,time);
    if(p>.92){
      u.glow(x,y,starR*.66,'#fff4cf66');
      const c=u.ctx;c.save();c.strokeStyle='#fff0ca66';c.lineWidth=2;
      for(let i=0;i<8;i++){
        const angle=i*TAU/8; c.beginPath();c.moveTo(x+Math.cos(angle)*starR*1.15,y+Math.sin(angle)*starR*1.15);c.lineTo(x+Math.cos(angle)*starR*1.4,y+Math.sin(angle)*starR*1.4);c.stroke();
      }c.restore();
    }
  }else{
    if(p<.85)gravityRing(u,x,y,r*1.12,time);
    nebula(u,x,y,r*(1.03-p*.3),time,'blue');
    if(p>.05)galaxy(u,x,y,r*(.55+p*.55),{spin:-.25+time*.015,amount:p,elliptical:a.joined});
    // Gas clumps become young stellar groups within the larger gravitational framework.
    if(p>.20&&p<.75)for(let i=0;i<4;i++){
      const ang=i*2.39;u.glow(x+Math.cos(ang)*r*.45,y+Math.sin(ang)*r*.36,r*.10,'#c1edee55');
    }
  }
  for(let i=0;i<4;i++)u.circle(w*.5+(i-1.5)*19,h*.9,5,i<a.gas?'#bddfce':'#53617a');
}
function colors(u,s,time){
  const a=s.activity,{width:w,height:h}=u;
  const r=Math.min(w*.20,h*.28);
  if(!a.challenge){
    coloredStar(u,w*.5,h*.47,r,a.temperature,time);
    const stops=[3000,5000,7500,15000,30000], fraction=a.temperature/25, segment=Math.min(3,Math.floor(fraction));
    const temp=Math.round(mix(stops[segment],stops[segment+1],fraction-segment));
    u.label(`≈ ${temp.toLocaleString()} K`,w*.5,h*.83,'#b7c6df',Math.min(16,w*.04));
  }else{
    const pair=colorPair(a.round);
    const hotOnRight=pair.hotSide==='right';
    coloredStar(u,w*.27,h*.48,r*.72,pair.left,time);
    coloredStar(u,w*.73,h*.48,r*.72,pair.right,time);
    if(a.answered&&a.correct){
      const x=w*(hotOnRight?.73:.27);u.orbit(x,h*.48,r*.88,r*.88,0,'#c2e9c0',false);
      u.label('✦',w*.5,h*.82,'#c2e9c0',32);
    }
  }
}
function tails(u,a,time){
  const {width:w,height:h}=u, c=u.ctx;
  const strength=Math.max(0,Math.min(1,(a.progress-.30)*3));
  if(!strength)return;
  for(let tail=0;tail<2;tail++){
    const side=tail?1:-1;
    c.save();c.globalAlpha=strength;
    for(let i=0;i<95;i++){
      const t=i/95, x=w*.5+side*(t*w*.37), y=h*.5+Math.sin(t*2.3+tail*.7)*h*.29*side;
      u.circle(x,y,1.1+(i%3)*.35,tail?'#aabdeba8':'#ecc7a29c');
      if(i%16===0)u.glow(x,y,10,'#a6c8e21f');
    }c.restore();
  }
  if(a.path!=='miss'&&a.progress>.48){
    const alpha=Math.min(1,(a.progress-.48)*7);c.save();c.globalAlpha=alpha;
    for(let i=0;i<4;i++){
      const x=w*(.32+i*.115), y=h*(.50+Math.sin(i*2.4)*.16);
      u.glow(x,y,21,'#91d9d94d');
      for(let j=0;j<6;j++)u.circle(x+Math.cos(j*2.4)*8,y+Math.sin(j*2.4)*8,1.7,'#d7efff');
    }c.restore();
  }
}
function encounter(u,s,time,detail=false){
  const a=s.activity,{width:w,height:h}=u,p=a.progress;
  tails(u,a,time);
  const centers=encounterCenters(a), size=Math.min(w*.16,h*.22);
  if(a.path!=='miss'&&p>.86){
    galaxy(u,w*.5,h*.50,size*1.38,{spin:-.13,elliptical:true});
  }else{
    const deform=Math.max(0,Math.sin(p*Math.PI))*.15;
    galaxy(u,centers[0].x*w,centers[0].y*h,size*(1+deform),{spin:-.26+time*.008,color:'peach'});
    if(a.started)galaxy(u,centers[1].x*w,centers[1].y*h,size*.78,{spin:.4-p*1.1,color:'lavender'});
    else{
      // The second galaxy is the draggable SVG object before starting.
      u.orbit(centers[0].x*w,centers[0].y*h,size*1.25,size*.87,-.3,'#ebc4a02a',true);
    }
  }
  if(!a.started){
    const c=u.ctx;c.save();c.setLineDash([4,9]);c.strokeStyle='#b4cbe644';c.lineWidth=1.5;
    c.beginPath();c.moveTo(a.start.x*w,a.start.y*h);
    c.quadraticCurveTo(w*.62,h*(a.path==='miss'?.16:a.path==='graze'?.76:.50),w*(a.path==='miss'?.86:.40),h*(a.path==='miss'?.18:.50));c.stroke();c.restore();
  }
  if(!detail&&a.started&&p>.30)magnify(u,a.lens,()=>encounter(u,s,time,true));
}
function magnify(u,position,paint){
  const x=position.x*u.width,y=position.y*u.height,r=lensRadius(u.width,u.height),c=u.ctx;
  c.save();c.beginPath();c.arc(x,y,r*.89,0,TAU);c.clip();
  c.fillStyle='#111c2c';c.fillRect(x-r,y-r,r*2,r*2);
  c.translate(x,y);c.scale(1.7,1.7);c.translate(-x,-y);paint();c.restore();
}
function nursery(u,s,time){
  const a=s.activity,{width:w,height:h}=u;
  if(!a.zoomed){
    galaxy(u,w*.46,h*.48,Math.min(w*.31,h*.38),{spin:.16,irregular:true});
    u.glow(w*.64,h*.43,Math.min(w,h)*.16,'#a5e3d559');
    u.label('Small Magellanic Cloud',w*.5,h*.90,'#b7cad8',Math.min(15,w*.035));
    return;
  }
  nebula(u,w*.5,h*.5,Math.min(w*.50,h*.60),time);
  const c=u.ctx;
  // Dense dusty ribbons are painted over the stars in visible-light mode.
  for(let i=0;i<6;i++){
    c.strokeStyle=i%2?'#55445b66':'#22394788';c.lineWidth=Math.min(w,h)*(.012+(i%2)*.015);c.lineCap='round';
    c.beginPath();c.moveTo(w*.06,h*(.15+i*.105));c.bezierCurveTo(w*.40,h*(.05+i*.105),w*.52,h*(.83-i*.04),w*.96,h*(.30+i*.095));c.stroke();
  }
  const showStars=()=>{
    nebula(u,w*.5,h*.5,Math.min(w*.50,h*.60),time,'blue');
    for(const star of nurseryStars){
      const x=star.x*w,y=star.y*h;
      u.glow(x,y,28,'#c2e5ff66');u.circle(x,y,5,'#f0f6ff');
      c.strokeStyle='#e4f3ff';c.lineWidth=1.5;c.beginPath();c.moveTo(x-9,y);c.lineTo(x+9,y);c.moveTo(x,y-9);c.lineTo(x,y+9);c.stroke();
    }
  };
  magnify(u,a.lens,showStars);
  for(const index of a.found){const star=nurseryStars[index];u.circle(star.x*w,star.y*h,8,null,'#b3dfca',1.8);u.circle(star.x*w,star.y*h,2.5,'#e7f3e7');}
  u.label('NGC 346',w*.5,h*.94,'#bbd4d7',Math.min(13,w*.035));
}
export function drawCosmos(u,state,time){
  if(!state.activity)return;
  if(state.scene==='starbirth')birth(u,state,time);
  if(state.scene==='galaxybirth')birth(u,state,time,true);
  if(state.scene==='starcolors')colors(u,state,time);
  if(state.scene==='collision')encounter(u,state,time);
  if(state.scene==='nursery')nursery(u,state,time);
}

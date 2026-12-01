'use strict';
/* ===== Swivel GP — core: data, helpers, audio, music, models ===== */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function angd(a,b){let d=a-b;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d}
function rng(s){return function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function fmt(t){if(!isFinite(t)||t<=0)return'--:--.--';const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(2)}
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const ord=n=>n===1?'st':n===2?'nd':n===3?'rd':'th';
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}

let SAVE={best:{},lap:{},cups:{},nick:'',opt:{music:.5,sfx:.8,gfx:1,laps:3}};
try{const s=JSON.parse(localStorage.getItem('swivelgp2')||'null');if(s){const o=Object.assign({},SAVE.opt,s.opt||{});Object.assign(SAVE,s);SAVE.opt=o}}catch(e){}
function save(){try{localStorage.setItem('swivelgp2',JSON.stringify(SAVE))}catch(e){}}

const DRIVERS=[
 {name:'Dana',role:'Accounting',perk:'Lucky Streak',desc:'Better odds on the strong items',shirt:0x2f7dd1,hair:0x4a2c17,skin:0xe8b48a,style:'pony',glasses:1},
 {name:'Kev',role:'Intern',perk:'Caffeinated',desc:'Every boost lasts 30% longer',shirt:0xf2a516,hair:0xd9622b,skin:0xf3cfa8,style:'spiky',lanyard:1},
 {name:'Sam',role:'IT',perk:'Firewall',desc:'Starts shielded, shakes off spins fast',shirt:0x27a567,hair:0x15171c,skin:0xb98058,style:'short',headset:1},
 {name:'Margo',role:'CEO',perk:'Corner Office',desc:'Drift charges 25% faster',shirt:0xc0344d,hair:0xe9e2d2,skin:0xdba87e,style:'bob',tie:1},
 {name:'Lou',role:'Facilities',perk:'Heavy Duty',desc:'Ploughs through obstacles and walls',shirt:0x7a5cc4,hair:0x6b6f78,skin:0x8d5a3b,style:'hardhat',beard:1},
 {name:'Tess',role:'Design',perk:'Showboat',desc:'Jumps and boost pads hit 50% harder',shirt:0xe86aa6,hair:0x3a1f5c,skin:0xf0c39b,style:'bun'}
];
const CHAIRS=[
 {name:'Task Chair',desc:'Zippy and forgiving',top:.95,acc:1.3,turn:1.14,drift:1,color:0x3d6fd6,color2:0x24459a,back:.42,w:.9,arms:0,head:0,stripe:0},
 {name:'The Executive',desc:'Slow to wind up, fastest flat out',top:1.07,acc:.8,turn:.9,drift:.95,color:0x5a3a22,color2:0x3a2414,back:.74,w:1.12,arms:1,head:0,stripe:0,tuft:1},
 {name:'Ergo 9000',desc:'Balanced at everything',top:1,acc:1,turn:1,drift:1,color:0x8a94a6,color2:0x2b3140,back:.6,w:1,arms:1,head:1,stripe:0},
 {name:'Gamer Throne',desc:'Built to go sideways',top:1.02,acc:.92,turn:1.02,drift:1.25,color:0x1b1d24,color2:0xe2452f,back:.82,w:1,arms:1,head:0,stripe:1},
 {name:'Golden Throne',desc:'Win any Grand Prix to unlock',top:1.05,acc:1.08,turn:1.06,drift:1.12,color:0xf2c230,color2:0x8a1c2b,back:.86,w:1.1,arms:1,head:0,stripe:1,gold:1,lock:1}
];
const TRACKS=[
 {name:'Cubicle Circuit',desc:'Open-plan office. Mind the plants.',theme:'office',song:'office',sc:1.55,hw:6.5,g:24,
  pts:[[0,0],[70,0],[100,25],[95,70],[60,85],[35,55],[5,60],[-10,95],[-50,100],[-75,65],[-60,25],[-35,5]],
  short:{from:[5,60],to:[-75,65],mid:[[-35,56]],hw:3.3},ramps:[.07,.63],boxes:[.14,.36,.58,.84],pads:[.27,.76]},
 {name:'Downtown Dash',desc:'Lunch-hour traffic. Cut through the alley.',theme:'city',song:'city',sc:1.5,hw:7,g:24,
  pts:[[0,0],[70,0],[110,10],[125,50],[95,75],[100,115],[60,135],[20,115],[25,75],[-15,60],[-60,80],[-95,55],[-85,10],[-45,-5]],
  short:{from:[20,115],to:[-60,80],mid:[[-22,100]],hw:3.4},ramps:[.08,.6],boxes:[.14,.36,.56,.83],pads:[.21,.5,.9]},
 {name:'Server Farm',desc:'Dark, neon and twisty.',theme:'server',song:'server',sc:1.5,hw:6.2,g:24,
  pts:[[0,0],[50,0],[80,-30],[120,-20],[130,30],[100,60],[60,40],[30,70],[50,110],[10,130],[-40,110],[-30,60],[-70,40],[-60,0]],
  short:{from:[50,110],to:[-40,110],mid:[[5,106]],hw:3.2},ramps:[.04,.47],boxes:[.11,.3,.52,.72,.9],pads:[.2,.62]},
 {name:'Lunar Lunchbreak',desc:'Low gravity. Huge air.',theme:'moon',song:'moon',sc:1.6,hw:7,g:11,
  pts:[[0,0],[80,0],[130,40],[110,100],[50,90],[20,130],[-40,140],[-90,100],[-60,50],[-100,10],[-60,-30]],
  short:{from:[-90,100],to:[-100,10],mid:[[-104,55]],hw:3.4},ramps:[.05,.4,.93],boxes:[.13,.33,.55,.8],pads:[.24,.68]}
];
const CLASSES=[{name:'Intern',desc:'Easy. Slower chairs, gentle rivals.',sp:.86,ai:.9},{name:'Manager',desc:'Normal speed, a fair fight.',sp:1,ai:.95},{name:'Executive',desc:'Fast, and they want your job.',sp:1.13,ai:1.0}];
const ITEMS={coffee:{ic:'☕',name:'Espresso Shot'},staple:{ic:'📎',name:'Staple Shot'},plane:{ic:'✈️',name:'Paper Plane'},puddle:{ic:'⚠️',name:'Wet Floor'},shield:{ic:'🛡️',name:'Bubble Wrap'},storm:{ic:'📧',name:'Reply-All'}};
const POINTS=[10,7,5,3,2,1];
const NR=6,BASE=30,ACC=17,TURN=2.0;

/* ---------- audio ---------- */
let AC=null,mG=null,sG=null,roll=null,rollG=null,rollF=null,sq=null,sqG=null,noiseBuf=null;
function initAudio(){if(AC){if(AC.state==='suspended')AC.resume();return}
  try{AC=new (window.AudioContext||window.webkitAudioContext)();
    const comp=AC.createDynamicsCompressor();comp.connect(AC.destination);
    mG=AC.createGain();sG=AC.createGain();mG.connect(comp);sG.connect(comp);setVol();
    noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    roll=AC.createBufferSource();roll.buffer=noiseBuf;roll.loop=true;rollF=AC.createBiquadFilter();rollF.type='lowpass';rollF.frequency.value=300;rollG=AC.createGain();rollG.gain.value=0;roll.connect(rollF);rollF.connect(rollG);rollG.connect(sG);roll.start();
    sq=AC.createBufferSource();sq.buffer=noiseBuf;sq.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=6;sqG=AC.createGain();sqG.gain.value=0;sq.connect(f);f.connect(sqG);sqG.connect(sG);sq.start();
  }catch(e){AC=null}}
function setVol(){if(!AC)return;mG.gain.value=SAVE.opt.music*.5;sG.gain.value=SAVE.opt.sfx}
function tone(f,d,type,v,slide,t0,dest){if(!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=t0||AC.currentTime;o.type=type||'square';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v||.07,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(dest||sG);o.start(t);o.stop(t+d+.03)}catch(e){}}
function noise(d,v,type,freq,t0,dest){if(!AC)return;try{const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=t0||AC.currentTime;s.buffer=noiseBuf;f.type=type||'highpass';f.frequency.value=freq||6000;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(dest||sG);s.start(t,Math.random()*.5);s.stop(t+d+.02)}catch(e){}}
const sfx={pick:()=>{tone(660,.08);tone(990,.14,'square',.07,0,AC&&AC.currentTime+.08)},boost:()=>{tone(200,.5,'sawtooth',.09,3.4);noise(.4,.12,'bandpass',1200)},hit:()=>{tone(320,.5,'sawtooth',.1,.22);noise(.25,.15,'lowpass',900)},bump:()=>{tone(110,.12,'square',.09,.6);noise(.08,.12,'lowpass',500)},use:()=>tone(520,.15,'triangle',.12,1.8),shield:()=>tone(880,.25,'sine',.12,.5),tick:()=>tone(440,.16,'square',.09),go:()=>tone(880,.55,'square',.09),
  sel:()=>tone(700,.06,'square',.05),ok:()=>{tone(520,.07,'square',.06);tone(780,.1,'square',.06,0,AC&&AC.currentTime+.07)},back:()=>tone(300,.08,'square',.05,.7),lap:()=>{tone(784,.1);tone(1047,.2,'square',.07,0,AC&&AC.currentTime+.1)},pad:()=>tone(300,.3,'sawtooth',.08,3),
  fin:()=>{[523,659,784,1047,1319].forEach((f,i)=>tone(f,.25,'square',.08,0,AC.currentTime+i*.12))}};

/* ---------- music: small step sequencer, tunes generated from seeds ---------- */
const MAJ=[0,2,4,5,7,9,11],MIN=[0,2,3,5,7,8,10],DOR=[0,2,3,5,7,9,10],MIX=[0,2,4,5,7,9,10];
const SONGS={
 menu:{bpm:108,root:57,scale:MAJ,prog:[0,5,3,4],seed:11,lead:'triangle',arp:1,hat16:0},
 office:{bpm:138,root:60,scale:MAJ,prog:[0,4,5,3],seed:23,lead:'square',arp:0,hat16:0},
 city:{bpm:146,root:62,scale:MIX,prog:[0,6,3,0],seed:41,lead:'sawtooth',arp:0,hat16:1},
 server:{bpm:132,root:57,scale:MIN,prog:[0,5,2,6],seed:57,lead:'square',arp:1,hat16:1},
 moon:{bpm:120,root:64,scale:DOR,prog:[0,3,6,4],seed:73,lead:'triangle',arp:1,hat16:0},
 win:{bpm:126,root:60,scale:MAJ,prog:[0,3,4,0],seed:91,lead:'square',arp:1,hat16:0}
};
const MUS={song:null,name:'',step:0,next:0,rate:1,pat:null};
function buildSong(s){const R=rng(s.seed),rh=[[1,0,1,1,0,1,1,0],[1,1,0,1,1,0,1,0],[1,0,0,1,1,1,0,1],[1,0,1,0,1,1,0,1],[1,1,1,0,1,0,1,1]];
  const motif=oct=>{const r=rh[Math.floor(R()*rh.length)],o=[];let d=[0,2,4][Math.floor(R()*3)];for(let i=0;i<8;i++){if(!r[i]){o.push(null);continue}if(i===0||i===4)d=[0,2,4,7][Math.floor(R()*4)];else d+=[-2,-1,-1,1,1,2][Math.floor(R()*6)];d=clamp(d,-2,9);o.push(d+oct*7)}return o};
  const A1=motif(0),A2=motif(0),B1=motif(1),B2=motif(0),C=[4,null,2,null,0,null,null,null],C2=[2,null,4,null,7,null,null,null];
  return{bars:[A1,A2,A1,C,A1,A2,A1,C2,B1,B2,B1,C,A1,A2,A1,C2],bass:[1,0,1,1,0,1,1,0]}}
function deg(s,ch,d){const n=s.scale.length,i=ch+d,o=Math.floor(i/n);return s.root+s.scale[((i%n)+n)%n]+o*12}
const mf=m=>440*Math.pow(2,(m-69)/12);
function playMusic(name){if(MUS.name===name)return;MUS.name=name;MUS.song=SONGS[name]||null;MUS.rate=1;if(MUS.song){MUS.pat=buildSong(MUS.song);MUS.step=0;MUS.next=AC?AC.currentTime+.08:0}}
function stopMusic(){MUS.name='';MUS.song=null}
function musicTick(){if(!AC||!MUS.song||AC.state!=='running')return;const s=MUS.song,sd=60/(s.bpm*MUS.rate)/2;if(MUS.next<AC.currentTime-.3)MUS.next=AC.currentTime+.05;
  while(MUS.next<AC.currentTime+.18){const st=MUS.step,t=MUS.next,bar=Math.floor(st/8)%16,i=st%8,ch=s.prog[bar%4];
    const L=MUS.pat.bars[bar][i];if(L!=null){let len=1;while(i+len<8&&MUS.pat.bars[bar][i+len]==null)len++;tone(mf(deg(s,ch,L)+12),sd*Math.min(len,3)*.92,s.lead,.05,0,t,mG)}
    if(MUS.pat.bass[i])tone(mf(deg(s,ch,i===3||i===6?4:0)-24),sd*.9,'triangle',.13,0,t,mG);
    if(s.arp){tone(mf(deg(s,ch,[0,2,4,2][i%4])),sd*.45,'square',.018,0,t,mG);tone(mf(deg(s,ch,[4,7,2,4][i%4])),sd*.4,'square',.014,0,t+sd/2,mG)}
    if(i===0||i===4||(i===7&&bar%2))tone(120,.16,'sine',.3,.35,t,mG);
    if(i===2||i===6)noise(.13,.11,'bandpass',1800,t,mG);
    noise(.03,.035,'highpass',7500,t,mG);if(s.hat16)noise(.02,.02,'highpass',8000,t+sd/2,mG);
    MUS.step++;MUS.next+=sd}}
setInterval(musicTick,60);

/* ---------- three helpers ---------- */
const lin=h=>new THREE.Color(h).convertSRGBToLinear();
const _mc={};
function M(c,o){if(o)return new THREE.MeshLambertMaterial(Object.assign({color:lin(c)},o));return _mc[c]||(_mc[c]=new THREE.MeshLambertMaterial({color:lin(c)}))}
function MP(c,sh,o){return new THREE.MeshPhongMaterial(Object.assign({color:lin(c),shininess:sh||60,specular:lin(0x666666)},o||{}))}
function MB(c,o){return new THREE.MeshBasicMaterial(Object.assign({color:lin(c)},o||{}))}
function ctex(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rx)t.repeat.set(rx,ry||rx);t.anisotropy=4;return t}
const _gc={};
function rbox(w,h,d,r){const k=[w,h,d,r].join();if(_gc[k])return _gc[k];r=Math.min(r,w/2-.001,h/2-.001);const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const b=Math.min(r*.6,d*.3),g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:4});g.center();return _gc[k]=g}
function geo(k,f){return _gc[k]||(_gc[k]=f())}
function add(par,g,mat,x,y,z){const m=new THREE.Mesh(g,mat);m.position.set(x||0,y||0,z||0);par.add(m);return m}
const gSph=r=>geo('s'+r,()=>new THREE.SphereGeometry(r,16,12));
const gCyl=(a,b,h,s)=>geo('c'+[a,b,h,s].join(),()=>new THREE.CylinderGeometry(a,b,h,s||14));
const gBox=(w,h,d)=>geo('b'+[w,h,d].join(),()=>new THREE.BoxGeometry(w,h,d));

/* ---------- racer model: chair + driver, with animation handles ---------- */
function makeRacer(dr,ch){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.body=b;g.wheels=[];
  const dark=M(0x23262d),chrome=MP(0xb8bec9,90),cm=ch.gold?MP(ch.color,110):M(ch.color),cm2=M(ch.color2),pants=M(0x2b3140),shirt=M(dr.shirt),skin=M(dr.skin),hair=M(dr.hair),white=M(0xffffff),black=M(0x15171c);
  // base
  add(b,gCyl(.075,.085,.09,12),dark,0,.17,0);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5+.3,sp=add(b,rbox(.07,.05,.4,.02),ch.gold?cm:dark,Math.sin(a)*.2,.14,Math.cos(a)*.2);sp.rotation.y=a;
    const w=add(b,gCyl(.065,.065,.05,12),black,Math.sin(a)*.4,.065,Math.cos(a)*.4);w.rotation.z=Math.PI/2;g.wheels.push(w)}
  add(b,gCyl(.035,.035,.3,10),chrome,0,.35,0);
  add(b,rbox(.62*ch.w,.12,.6,.05),cm,0,.54,0);
  const back=new THREE.Group();back.position.set(0,.6,-.3);back.rotation.x=-.12;b.add(back);
  add(back,rbox(.58*ch.w,ch.back,.11,.05),cm,0,ch.back/2,0);
  if(ch.stripe){add(back,rbox(.16,ch.back*.9,.12,.03),cm2,0,ch.back/2,.012);add(back,rbox(.6*ch.w,.1,.12,.03),cm2,0,ch.back-.03,.005)}
  if(ch.tuft)for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)add(back,gSph(.022),cm2,i*.16,ch.back*(.35+j*.35),.06);
  if(ch.head)add(back,rbox(.3,.16,.1,.04),cm2,0,ch.back+.13,.02);
  if(ch.arms)for(const s of[-1,1]){add(b,rbox(.08,.05,.36,.02),ch.gold?cm:dark,s*.34*ch.w,.78,.02);add(b,gCyl(.022,.022,.2,8),chrome,s*.34*ch.w,.68,.04)}
  // driver
  for(const s of[-1,1]){const th=add(b,gCyl(.085,.08,.42,10),pants,s*.12,.67,.1);th.rotation.x=Math.PI/2}
  g.legs=[];for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.12,.67,.3);b.add(p);add(p,gSph(.085),pants,0,0,0);add(p,gCyl(.075,.06,.4,10),pants,0,-.2,0);add(p,rbox(.13,.09,.27,.035),dark,0,-.43,.06);g.legs.push(p)}
  add(b,gCyl(.21,.17,.48,14),shirt,0,.94,-.08);add(b,gSph(.205),shirt,0,1.14,-.08).scale.set(1.12,.5,.9);
  g.arms=[];for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.27,1.12,-.08);b.add(p);add(p,gSph(.075),shirt,0,0,0);add(p,gCyl(.058,.05,.4,10),shirt,0,-.2,0);add(p,gSph(.065),skin,0,-.43,0);g.arms.push(p)}
  if(dr.tie){add(b,gBox(.07,.3,.02),M(0x15171c),0,1.0,.115);add(b,gBox(.26,.08,.03),white,0,1.17,.09)}
  if(dr.lanyard){add(b,gBox(.02,.3,.01),M(0xe2452f),-.06,1.02,.12).rotation.z=.2;add(b,gBox(.02,.3,.01),M(0xe2452f),.06,1.02,.12).rotation.z=-.2;add(b,gBox(.1,.13,.01),white,0,.88,.13)}
  add(b,gCyl(.06,.07,.1,8),skin,0,1.22,-.07);
  const H=new THREE.Group();H.position.set(0,1.44,-.06);b.add(H);g.head=H;
  add(H,gSph(.21),skin).scale.set(1,1.04,1);
  for(const s of[-1,1]){add(H,gSph(.05),white,s*.078,.03,.165);add(H,gSph(.026),black,s*.078,.03,.205);add(H,gBox(.08,.016,.02),hair,s*.078,.105,.185).rotation.z=-s*.15;add(H,gSph(.04),skin,s*.205,0,0)}
  const mouth=add(H,geo('mouth',()=>new THREE.TorusGeometry(.055,.012,6,12,Math.PI)),black,0,-.065,.185);mouth.rotation.z=Math.PI;mouth.rotation.x=-.2;
  add(H,gSph(.03),skin,0,-.01,.21);
  if(dr.glasses)for(const s of[-1,1]){add(H,geo('gl',()=>new THREE.TorusGeometry(.06,.01,6,16)),black,s*.078,.03,.2);}
  if(dr.beard)add(H,gSph(.2),hair,0,-.06,.02).scale.set(1.02,.8,1);
  const cap=(r,ang,mat,y)=>add(H,geo('cap'+r+ang,()=>new THREE.SphereGeometry(r,16,10,0,Math.PI*2,0,ang)),mat,0,y||.01,-.015);
  if(dr.style==='short')cap(.222,Math.PI*.5,hair);
  else if(dr.style==='spiky'){cap(.22,Math.PI*.45,hair);for(let i=0;i<7;i++){const a=i/7*Math.PI*2,c=add(H,geo('spk',()=>new THREE.ConeGeometry(.055,.16,6)),hair,Math.sin(a)*.1,.22,Math.cos(a)*.1-.02);c.rotation.set(Math.cos(a)*.5,0,-Math.sin(a)*.5)}add(H,geo('spk'),hair,0,.26,-.02)}
  else if(dr.style==='pony'){cap(.224,Math.PI*.55,hair);add(H,gSph(.09),hair,0,.08,-.24);add(H,gSph(.07),hair,0,-.04,-.3)}
  else if(dr.style==='bob'){cap(.226,Math.PI*.55,hair);add(H,gSph(.225),hair,0,-.04,-.05).scale.set(1.04,.95,.8)}
  else if(dr.style==='bun'){cap(.224,Math.PI*.52,hair);add(H,gSph(.1),hair,0,.25,-.06)}
  else if(dr.style==='hardhat'){cap(.235,Math.PI*.48,MP(0xffd23f,80),.03);add(H,gCyl(.27,.27,.025,18),MP(0xffd23f,80),0,.07,.03)}
  if(dr.headset){const hb=add(H,geo('hs',()=>new THREE.TorusGeometry(.225,.02,6,16,Math.PI)),black,0,.02,0);for(const s of[-1,1])add(H,gCyl(.06,.06,.05,10),black,s*.22,0,0).rotation.z=Math.PI/2;add(H,gBox(.015,.015,.16),black,.2,-.07,.08)}
  b.scale.setScalar(1.4);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true}});
  return g;
}
/* animate limbs: t phase, mode 0 scoot, 1 boost, 2 spin, 3 drift(dir) */
function poseRacer(g,dt,ph,speedN,mode,dir){
  const L=g.legs,A=g.arms,k=Math.min(1,dt*10);let l0,l1,a0,a1,az0=0,az1=0;
  if(mode===1){l0=l1=-1.45;a0=a1=-2.9+Math.sin(ph*3)*.15;az0=-.35;az1=.35}
  else if(mode===2){l0=-1.2+Math.sin(ph*4);l1=-1.2-Math.sin(ph*4);a0=-2.2+Math.sin(ph*5);a1=-2.2-Math.sin(ph*5);az0=-.8;az1=.8}
  else if(mode===3){l0=l1=-1.0;a0=a1=-1.1;az0=dir*.6-.1;az1=dir*.6+.1}
  else{const s=speedN;l0=-.55+Math.sin(ph)*.6*s;l1=-.55-Math.sin(ph)*.6*s;a0=a1=-1.15;az0=-.12;az1=.12}
  L[0].rotation.x+=(l0-L[0].rotation.x)*k;L[1].rotation.x+=(l1-L[1].rotation.x)*k;
  A[0].rotation.x+=(a0-A[0].rotation.x)*k;A[1].rotation.x+=(a1-A[1].rotation.x)*k;A[0].rotation.z+=(az0-A[0].rotation.z)*k;A[1].rotation.z+=(az1-A[1].rotation.z)*k;
  for(const w of g.wheels)w.rotation.x+=speedN*dt*30;
}

/* ---------- static scenery batcher: everything merges into one mesh per material ---------- */
const UG={get box(){return geo('ub',()=>new THREE.BoxGeometry(1,1,1))},get cyl(){return geo('uc',()=>new THREE.CylinderGeometry(1,1,1,10))},get cone(){return geo('uco',()=>new THREE.CylinderGeometry(.55,1,1,10))},get sph(){return geo('us',()=>new THREE.IcosahedronGeometry(1,1))},get rock(){return geo('ur',()=>new THREE.DodecahedronGeometry(1,0))},get dome(){return geo('ud',()=>new THREE.SphereGeometry(1,14,7,0,Math.PI*2,0,Math.PI/2))}};
class Batch{
  constructor(){this.p=[];this.n=[];this.c=[];this.i=[];this.base=new THREE.Matrix4();this.m=new THREE.Matrix4();this.nm=new THREE.Matrix3();this.v=new THREE.Vector3();this.q=new THREE.Quaternion();this.e=new THREE.Euler();this.s=new THREE.Vector3();this.t=new THREE.Vector3()}
  at(x,y,z,ry){this.base.makeRotationY(ry||0);this.base.setPosition(x,y,z);return this}
  add(g,color,x,y,z,sx,sy,sz,ry,rx,rz){this.e.set(rx||0,ry||0,rz||0,'YXZ');this.q.setFromEuler(this.e);this.m.compose(this.t.set(x,y,z),this.q,this.s.set(sx,sy,sz)).premultiply(this.base);this.nm.getNormalMatrix(this.m);
    const pa=g.attributes.position,na=g.attributes.normal,off=this.p.length/3,c=lin(color),v=this.v;
    for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(this.m);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(na,i).applyMatrix3(this.nm).normalize();this.n.push(v.x,v.y,v.z);this.c.push(c.r,c.g,c.b)}
    if(g.index){const a=g.index.array;for(let i=0;i<a.length;i++)this.i.push(a[i]+off)}else for(let i=0;i<pa.count;i++)this.i.push(off+i);return this}
  box(w,h,d,c,x,y,z,ry,rx,rz){return this.add(UG.box,c,x,y,z,w,h,d,ry,rx,rz)}
  cyl(r,h,c,x,y,z,rx,rz){return this.add(UG.cyl,c,x,y,z,r,h,r,0,rx,rz)}
  cone(r,h,c,x,y,z){return this.add(UG.cone,c,x,y,z,r,h,r)}
  sph(r,c,x,y,z,sy){return this.add(UG.sph,c,x,y,z,r,r*(sy||1),r)}
  rock(r,c,x,y,z,ry){return this.add(UG.rock,c,x,y,z,r,r*.7,r,ry,ry*2)}
  dome(r,c,x,y,z,sy){return this.add(UG.dome,c,x,y,z,r,r*(sy||1),r)}
  mesh(basic){if(!this.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i);
    const m=new THREE.Mesh(g,basic?new THREE.MeshBasicMaterial({vertexColors:true}):new THREE.MeshLambertMaterial({vertexColors:true}));if(!basic){m.castShadow=true;m.receiveShadow=true}return m}
}

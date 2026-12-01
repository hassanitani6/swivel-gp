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
 {name:'Task Chair',fab:1,desc:'Zippy and forgiving',top:.95,acc:1.3,turn:1.14,drift:1,color:0x3d6fd6,color2:0x24459a,back:.42,w:.9,arms:0,head:0,stripe:0},
 {name:'The Executive',desc:'Slow to wind up, fastest flat out',top:1.07,acc:.8,turn:.9,drift:.95,color:0x5a3a22,color2:0x3a2414,back:.74,w:1.12,arms:1,head:0,stripe:0,tuft:1},
 {name:'Ergo 9000',fab:1,desc:'Balanced at everything',top:1,acc:1,turn:1,drift:1,color:0x8a94a6,color2:0x2b3140,back:.6,w:1,arms:1,head:1,stripe:0},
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
/* Standard PBR materials everywhere (IBL comes from scene.environment when High graphics + HDR loaded) */
function M(c,o){if(o)return new THREE.MeshStandardMaterial(Object.assign({color:lin(c),roughness:.8,metalness:0},o));return _mc[c]||(_mc[c]=new THREE.MeshStandardMaterial({color:lin(c),roughness:.8,metalness:0}))}
function MP(c,sh,o){return new THREE.MeshStandardMaterial(Object.assign({color:lin(c),roughness:clamp(1.12-(sh||60)/100,.14,.9),metalness:(sh||60)>=100?.5:.1},o||{}))}
function MB(c,o){return new THREE.MeshBasicMaterial(Object.assign({color:lin(c)},o||{}))}
/* merged vertex-colour material: Standard on High, Lambert on Low (cheaper, no IBL) */
function VM(rough,metal,o){return SAVE.opt.gfx?new THREE.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:rough,metalness:metal||0},o||{})):new THREE.MeshLambertMaterial(Object.assign({vertexColors:true},o||{}))}
function ctex(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rx)t.repeat.set(rx,ry||rx);t.anisotropy=4;return t}
const _gc={};
function rbox(w,h,d,r){const k=[w,h,d,r].join();if(_gc[k])return _gc[k];r=Math.min(r,w/2-.001,h/2-.001);const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const b=Math.min(r*.6,d*.3),g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:3});g.center();return _gc[k]=g}
function geo(k,f){return _gc[k]||(_gc[k]=f())}
function add(par,g,mat,x,y,z){const m=new THREE.Mesh(g,mat);m.position.set(x||0,y||0,z||0);par.add(m);return m}
const gSph=r=>geo('s'+r,()=>new THREE.SphereGeometry(r,16,12));
const gCyl=(a,b,h,s)=>geo('c'+[a,b,h,s].join(),()=>new THREE.CylinderGeometry(a,b,h,s||14));
const gBox=(w,h,d)=>geo('b'+[w,h,d].join(),()=>new THREE.BoxGeometry(w,h,d));

/* ---------- static scenery / part batcher: merges unit shapes and GLB models into one vertex-coloured geometry ---------- */
const UG={get box(){return geo('ub',()=>new THREE.BoxGeometry(1,1,1))},get cyl(){return geo('uc',()=>new THREE.CylinderGeometry(1,1,1,10))},get cyl2(){return geo('uc2',()=>new THREE.CylinderGeometry(1,1,1,14,1))},get cone(){return geo('uco',()=>new THREE.CylinderGeometry(.55,1,1,10))},get sph(){return geo('us',()=>new THREE.IcosahedronGeometry(1,1))},get sph2(){return geo('us2',()=>new THREE.SphereGeometry(1,16,10))},get sphS(){return geo('usS',()=>new THREE.SphereGeometry(1,10,7))},get sphT(){return geo('usT',()=>new THREE.SphereGeometry(1,6,4))},get sph3(){return geo('us3',()=>new THREE.SphereGeometry(1,26,16))},get rock(){return geo('ur',()=>new THREE.DodecahedronGeometry(1,0))},get dome(){return geo('ud',()=>new THREE.SphereGeometry(1,14,7,0,Math.PI*2,0,Math.PI/2))},
  tcyl(rt,rb,seg){return geo('utc'+rt+','+rb+','+seg,()=>new THREE.CylinderGeometry(rt,rb,1,Math.min(12,seg||12),1))}};
const _W=new THREE.Color(1,1,1);
class Batch{
  constructor(cell){this.cell=cell||0;this.cs=new Map();this.base=new THREE.Matrix4();this.m=new THREE.Matrix4();this.nm=new THREE.Matrix3();this.v=new THREE.Vector3();this.q=new THREE.Quaternion();this.e=new THREE.Euler();this.s=new THREE.Vector3();this.t=new THREE.Vector3()}
  at(x,y,z,ry){this.base.makeRotationY(ry||0);this.base.setPosition(x,y,z);return this}
  atE(x,y,z,rx,ry,rz){this.e.set(rx||0,ry||0,rz||0,'XYZ');this.base.makeRotationFromEuler(this.e);this.base.setPosition(x,y,z);return this}
  _tg(){const k=this.cell?Math.floor(this.m.elements[12]/this.cell)+','+Math.floor(this.m.elements[14]/this.cell):'0';let t=this.cs.get(k);if(!t){t={p:[],n:[],c:[],i:[]};this.cs.set(k,t)}return t}
  _put(P,Nn,C,I,col,tint){const T=this._tg(),off=T.p.length/3,v=this.v,m=this.m,nm=this.nm,n=P.length/3,tp=T.p,tn=T.n,tc=T.c;
    for(let i=0;i<n;i++){v.set(P[i*3],P[i*3+1],P[i*3+2]).applyMatrix4(m);tp.push(v.x,v.y,v.z);v.set(Nn[i*3],Nn[i*3+1],Nn[i*3+2]).applyMatrix3(nm).normalize();tn.push(v.x,v.y,v.z);
      if(C)tc.push(C[i*3]*tint.r,C[i*3+1]*tint.g,C[i*3+2]*tint.b);else tc.push(col.r,col.g,col.b)}
    const ti=T.i;if(I){for(let i=0;i<I.length;i++)ti.push(I[i]+off)}else for(let i=0;i<n;i++)ti.push(off+i)}
  add(g,color,x,y,z,sx,sy,sz,ry,rx,rz){this.e.set(rx||0,ry||0,rz||0,'YXZ');this.q.setFromEuler(this.e);this.m.compose(this.t.set(x,y,z),this.q,this.s.set(sx,sy,sz)).premultiply(this.base);this.nm.getNormalMatrix(this.m);
    this._put(g.attributes.position.array,g.attributes.normal.array,null,g.index?g.index.array:null,lin(color),null);return this}
  /* a prop from the GLB library (colours baked in); returns false if the library/prop is missing so callers can fall back */
  model(name,x,y,z,sx,sy,sz,ry,tint,rx,rz){const L=GFX.lib(name);if(!L)return false;this.e.set(rx||0,ry||0,rz||0,'YXZ');this.q.setFromEuler(this.e);this.m.compose(this.t.set(x,y,z),this.q,this.s.set(sx,sy==null?sx:sy,sz==null?sx:sz)).premultiply(this.base);this.nm.getNormalMatrix(this.m);
    this._put(L.p,L.n,L.c,L.i,null,!tint?_W:tint.isColor?tint:tint<=2?new THREE.Color(tint,tint,tint):lin(tint));return this}
  box(w,h,d,c,x,y,z,ry,rx,rz){return this.add(UG.box,c,x,y,z,w,h,d,ry,rx,rz)}
  cyl(r,h,c,x,y,z,rx,rz){return this.add(UG.cyl,c,x,y,z,r,h,r,0,rx,rz)}
  cyl2(r,h,c,x,y,z,rx,rz){return this.add(UG.cyl2,c,x,y,z,r,h,r,0,rx,rz)}
  cone(r,h,c,x,y,z){return this.add(UG.cone,c,x,y,z,r,h,r)}
  sph(r,c,x,y,z,sy){return this.add(UG.sph,c,x,y,z,r,r*(sy||1),r)}
  rock(r,c,x,y,z,ry){return this.add(UG.rock,c,x,y,z,r,r*.7,r,ry,ry*2)}
  dome(r,c,x,y,z,sy){return this.add(UG.dome,c,x,y,z,r,r*(sy||1),r)}
  get empty(){return this.cs.size===0}
  _geo(T){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(T.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(T.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(T.c,3));g.setIndex(T.i);return g}
  geometry(){const T=this.cs.get('0');return T?this._geo(T):null}
  /* one Mesh (or a Group of spatial chunks, so culling works) */
  mesh(basic,rough,metal){if(!this.cs.size)return null;const mat=basic?new THREE.MeshBasicMaterial({vertexColors:true}):VM(rough==null?.78:rough,metal||0),out=[];
    for(const T of this.cs.values()){const m=new THREE.Mesh(this._geo(T),mat);if(!basic){m.castShadow=true;m.receiveShadow=true}out.push(m)}
    if(out.length===1)return out[0];const G=new THREE.Group();for(const m of out)G.add(m);return G}
}

/* ---------- racer model: chair + driver, merged into ~15 vertex-coloured PBR meshes, with animation handles ---------- */
const RMATS={};
const RCLS={matte:[.78,0,0],fabric:[.94,0,0],leather:[.4,.04,.04],gloss:[.27,.12,.1],rubber:[.6,0,0],chrome:[.17,1,.55],gold:[.24,1,.6]};
function rmat(k){if(RMATS[k])return RMATS[k];const P=RCLS[k],m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:P[0],metalness:P[2]});m.userData={keep:1,r:P[0],mEnv:P[1],mNo:P[2]};return RMATS[k]=m}
/* called when the scene's environment map is (un)available */
function applyEnv(root,env,I){root.traverse(o=>{if(!o.material)return;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if(!m.isMeshStandardMaterial)continue;const u=m.userData;m.envMapIntensity=I*((u&&u.envK)||1);if(u&&u.mEnv!=null)m.metalness=env?u.mEnv:u.mNo}})}
function makeRacer(dr,ch){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.body=b;g.wheels=[];g.legs=[];g.arms=[];
  const gold=!!ch.gold,CHR=gold?0xf1c960:0xd9dee7,DK=0x23262d,BLK=0x15171c,PANTS=0x2b3140,WH=0xffffff;
  const bC=new Batch(),bU=new Batch(),bG=new Batch(),bT=new Batch();
  const U=UG,rb=(w,h,d,r)=>rbox(w,h,d,r),W1=1;
  const mk=(B,key,par,x,y,z)=>{const gm=B.geometry();if(!gm)return null;const m=new THREE.Mesh(gm,rmat(key));m.position.set(x||0,y||0,z||0);m.castShadow=true;par.add(m);return m};
  /* --- chair base --- */
  bG.at(0,0,0,0).cyl2(.085,.09,DK,0,.175,0).add(U.tcyl(.04,.085,16),DK,0,.235,0,1,.07,1);
  bC.at(0,0,0,0).add(U.tcyl(.034,.034,14),CHR,0,.37,0,1,.3,1).add(U.tcyl(.05,.05,14),DK,0,.27,0,1,.1,1);
  bG.add(U.box,DK,0,.485,0,.34,.05,.3).add(U.box,DK,0,.46,.05,.12,.06,.18);
  bC.add(U.tcyl(.012,.012,8),CHR,.2,.46,.12,1,.18,1,0,Math.PI/2,0);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5+.3,sx=Math.sin(a),sz=Math.cos(a);
    (gold?bC:bG).atE(sx*.2,.15,sz*.2,0,a,0).add(U.tcyl(.028,.042,10),gold?CHR:DK,0,0,0,1,.42,1,0,Math.PI/2,0).add(U.sphS,gold?CHR:DK,0,0,.21,.04,.032,.04);
    bG.at(sx*.4,0,sz*.4,a).add(U.box,DK,0,.115,0,.05,.075,.075).cyl2(.016,.09,CHR,0,.12,0).add(U.box,DK,0,.075,0,.03,.03,.1);
    const w=new THREE.Group();w.position.set(sx*.4,.065,sz*.4);w.rotation.z=Math.PI/2;b.add(w);
    const wb=new Batch();wb.at(0,0,0,0).cyl2(.065,.05,0x15171c,0,0,0).cyl2(.04,.056,0x9aa0aa,0,0,0);const wm=new THREE.Mesh(wb.geometry(),rmat('rubber'));wm.castShadow=true;w.add(wm);g.wheels.push(w)}
  /* --- seat --- */
  bG.at(0,0,0,0).add(rb(.64*ch.w,.045,.6,.02),DK,0,.505,0,1,1,1);
  bU.at(0,0,0,0).add(rb(.62*ch.w,.12,.6,.05),ch.color,0,.555,.005,1,1,1).add(rb(.4*ch.w,.03,.34,.02),ch.color,0,.62,.02,1,1,1);
  if(ch.stripe)bU.add(rb(.12,.015,.5,.006),ch.color2,0,.618,.015,1,1,1);
  /* --- back (tilted) --- */
  const bk=ch.back;bU.atE(0,.6,-.3,-.12,0,0);
  bU.add(rb(.58*ch.w,bk,.11,.05),ch.color,0,bk/2,0,1,1,1).add(rb(.5*ch.w,bk*.96,.03,.02),ch.color2,0,bk/2,-.07,1,1,1);
  bU.add(rb(.4*ch.w,.15,.05,.03),ch.color,0,bk*.3,.07,1,1,1);
  bC.atE(0,.6,-.3,-.12,0,0).add(U.box,CHR,0,-.05,-.03,.05,.24,.045);
  if(ch.stripe){bU.add(rb(.16,bk*.9,.12,.03),ch.color2,0,bk/2,.012,1,1,1).add(rb(.6*ch.w,.1,.12,.03),ch.color2,0,bk-.03,.005,1,1,1)}
  if(ch.tuft)for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)bU.add(U.sphT,ch.color2,i*.16,bk*(.35+j*.35),.062,.026,.026,.026);
  if(ch.head){bU.add(rb(.3,.16,.1,.04),ch.color2,0,bk+.13,.02,1,1,1);bC.add(U.box,CHR,-.07,bk+.02,-.01,.015,.1,.015).add(U.box,CHR,.07,bk+.02,-.01,.015,.1,.015)}
  if(ch.arms)for(const s of[-1,1]){bG.at(0,0,0,0).add(rb(.085,.05,.36,.02),DK,s*.34*ch.w,.78,.02,1,1,1);bC.at(0,0,0,0).add(U.tcyl(.022,.022,10),CHR,s*.34*ch.w,.68,.04,1,.2,1);bG.add(U.box,DK,s*.3*ch.w,.62,.03,.1,.04,.05)}
  /* --- driver body --- */
  const SH=dr.shirt;
  bT.at(0,0,0,0);
  for(const s of[-1,1])bT.add(U.tcyl(.07,.09,16),PANTS,s*.12,.67,.1,1,.42,1,0,Math.PI/2,0);
  bT.add(U.sphS,PANTS,0,.67,-.1,.2,.115,.19);
  bT.add(U.tcyl(.215,.18,22),SH,0,.94,-.08,1.1,.5,.84).add(U.sph2,SH,0,1.13,-.08,.235,.1,.185).add(U.cyl2,0x15171c,0,.725,-.08,.19,.035,.15);
  bT.add(U.tcyl(.07,.075,14),dr.skin,0,1.23,-.075,1,.1,1).add(U.tcyl(.082,.082,14),WH,0,1.19,-.075,1,.03,.95);
  if(dr.tie){bT.add(U.box,0x15171c,0,1.0,.1,.07,.3,.02).add(U.box,WH,0,1.165,.085,.26,.08,.03)}
  if(dr.lanyard){bT.add(U.box,0xe2452f,-.06,1.02,.105,.02,.3,.01,0,0,.2).add(U.box,0xe2452f,.06,1.02,.105,.02,.3,.01,0,0,-.2).add(rb(.1,.13,.01,.01),WH,0,.88,.115,1,1,1)}
  /* --- head --- */
  const hM=new Batch(),hG=new Batch();hM.at(0,0,0,0);hG.at(0,0,0,0);
  hM.add(U.sph3,dr.skin,0,0,0,.21,.218,.21).add(U.sphS,dr.skin,0,-.1,.085,.15,.115,.13);
  const hc=dr.hair;
  for(const s of[-1,1]){
    hM.add(U.sphS,WH,s*.078,.03,.172,.047,.05,.03).add(U.sphT,0x3a2a1e,s*.078,.03,.198,.03,.032,.012).add(U.sphT,0x0b0b0e,s*.078,.03,.206,.016,.017,.008);
    hM.add(U.box,hc,s*.078,.108,.188,.085,.017,.02,0,0,-s*.14);
    hM.add(U.sphS,dr.skin,s*.205,0,0,.036,.05,.03)}
  hM.add(U.sphS,dr.skin,0,-.012,.205,.03,.032,.035);
  hM.add(geo('mouth',()=>new THREE.TorusGeometry(.055,.012,8,16,Math.PI)),0x7a2f35,0,-.07,.185,1,1,1,0,-.2,Math.PI);
  if(dr.glasses)for(const s of[-1,1])hG.add(geo('gl',()=>new THREE.TorusGeometry(.06,.01,6,16)),BLK,s*.078,.03,.2,1,1,1);
  if(dr.glasses)hG.add(U.box,BLK,0,.04,.205,.04,.01,.01);
  if(dr.beard)hM.add(U.sph2,hc,0,-.07,.025,.2,.17,.2);
  const cap=(r,ang,B,col,y)=>B.add(geo('cap'+r+ang,()=>new THREE.SphereGeometry(r,20,10,0,Math.PI*2,0,ang)),col,0,y||.01,-.015,1,1,1);
  if(dr.style==='short')cap(.222,Math.PI*.5,hM,hc);
  else if(dr.style==='spiky'){cap(.22,Math.PI*.45,hM,hc);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;hM.add(geo('spk',()=>new THREE.ConeGeometry(.055,.16,8)),hc,Math.sin(a)*.11,.215,Math.cos(a)*.11-.02,1,1,1,0,Math.cos(a)*.5,-Math.sin(a)*.5)}hM.add(geo('spk'),hc,0,.26,-.02,1,1,1)}
  else if(dr.style==='pony'){cap(.224,Math.PI*.55,hM,hc);hM.add(U.sph2,hc,0,.08,-.24,.09,.09,.09).add(U.sph2,hc,0,-.04,-.3,.065,.11,.065)}
  else if(dr.style==='bob'){cap(.226,Math.PI*.55,hM,hc);hM.add(U.sph2,hc,0,-.04,-.05,.235,.2,.19)}
  else if(dr.style==='bun'){cap(.224,Math.PI*.52,hM,hc);hM.add(U.sph2,hc,0,.25,-.06,.1,.1,.1)}
  else if(dr.style==='hardhat'){const HH=0xffd23f;hG.add(geo('cap.235'+Math.PI*.48,()=>new THREE.SphereGeometry(.235,24,12,0,Math.PI*2,0,Math.PI*.48)),HH,0,.03,-.015,1,1,1).cyl2(.27,.025,HH,0,.07,.03).box(.06,.02,.3,0xe5b92b,0,.255,-.01)}
  if(dr.headset){hG.add(geo('hs',()=>new THREE.TorusGeometry(.225,.02,8,24,Math.PI)),BLK,0,.02,0,1,1,1);for(const s of[-1,1])hG.cyl2(.06,.05,BLK,s*.22,0,0,0,Math.PI/2);hG.add(U.box,BLK,.2,-.07,.08,.015,.015,.16)}
  /* --- build meshes --- */
  mk(bC,gold?'gold':'chrome',b);mk(bU,gold?'gold':ch.fab?'fabric':'leather',b);mk(bG,'gloss',b);mk(bT,'matte',b);
  for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.12,.67,.3);b.add(p);const lb=new Batch();lb.at(0,0,0,0).add(U.sphS,PANTS,0,0,0,.085,.085,.085).add(U.tcyl(.078,.06,16),PANTS,0,-.2,0,1,.4,1).add(rb(.13,.09,.27,.04),0x2a2d35,0,-.43,.06,1,1,1).add(rb(.136,.03,.275,.014),0xf1f1f1,0,-.475,.06,1,1,1);mk(lb,'matte',p);g.legs.push(p)}
  for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.27,1.12,-.08);b.add(p);const ab=new Batch();ab.at(0,0,0,0).add(U.sphS,SH,0,0,0,.078,.078,.078).add(U.tcyl(.06,.05,16),SH,0,-.2,0,1,.4,1).add(U.tcyl(.052,.052,14),dr.skin,0,-.405,0,1,.03,1).add(U.sphS,dr.skin,0,-.45,.005,.062,.07,.055).add(U.sphT,dr.skin,s*-.05,-.43,.04,.026,.04,.026);mk(ab,'matte',p);g.arms.push(p)}
  const H=new THREE.Group();H.position.set(0,1.44,-.06);b.add(H);g.head=H;mk(hM,'matte',H);mk(hG,'gloss',H);
  b.scale.setScalar(1.4);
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


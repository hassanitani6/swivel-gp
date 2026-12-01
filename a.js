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
 {name:'Dana',role:'Accounting',perk:'Lucky Streak',desc:'Better odds on the strong items',shirt:0x4a6fa5,pants:0x2d3140,hair:0x4a2c17,skin:0xd9a47e,style:'pony',glasses:1},
 {name:'Kev',role:'Intern',perk:'Caffeinated',desc:'Every boost lasts 30% longer',shirt:0xb98a3a,pants:0x4a4f58,hair:0x9a4a22,skin:0xf3d0b8,style:'spiky',lanyard:1},
 {name:'Sam',role:'IT',perk:'Firewall',desc:'Starts shielded, shakes off spins fast',shirt:0x3f7f64,pants:0x23262d,hair:0x15171c,skin:0xa5704c,style:'short',headset:1},
 {name:'Margo',role:'CEO',perk:'Corner Office',desc:'Drift charges 25% faster',shirt:0x8a3446,pants:0x2a2d36,hair:0xd5cfc2,skin:0xe4b996,style:'bob',tie:1},
 {name:'Lou',role:'Facilities',perk:'Heavy Duty',desc:'Ploughs through obstacles and walls',shirt:0x5c4e8c,pants:0x3a3f4a,hair:0x3a3532,skin:0x7a4a30,style:'hardhat',beard:1},
 {name:'Tess',role:'Design',perk:'Showboat',desc:'Jumps and boost pads hit 50% harder',shirt:0xb4587a,pants:0x1f2128,hair:0x2f2440,skin:0xe3bd96,style:'bun'}
];
/* Chairs: stats are multipliers; mass decides shoving; ab = unique ability key (see c.js) */
const CHAIRS=[
 {name:'Task Chair',model:'office',fab:1,desc:'Zippy and forgiving',top:0.9712,acc:1.22,turn:1.14,drift:1,mass:1,ab:'recover',abn:'Quick Recovery',abd:'Springs back to speed after a hit or wall bump.',color:0x39465e,color2:0x252c3c,back:.46,w:.9,arms:0,head:0,stripe:0},
 {name:'The Executive',model:'office',desc:'Slow to wind up, strong flat out',top:1.0055,acc:0.85,turn:.9,drift:.95,mass:1.5,ab:'heavy',abn:'Heavyweight',abd:'Wins shoving matches; lighter chairs bounce off.',color:0x4a2e1c,color2:0x2f1d10,back:.74,w:1.12,arms:1,head:0,stripe:0,tuft:1},
 {name:'Ergo 9000',model:'office',fab:1,desc:'Balanced at everything',top:0.9913,acc:1,turn:1,drift:1,mass:1,ab:'lumbar',abn:'Lumbar Support',abd:'A drift cut short still pays out its boost.',color:0x5d6573,color2:0x2b3140,back:.62,w:1,arms:1,head:1,stripe:0},
 {name:'Gamer Throne',model:'office',desc:'Built to go sideways',top:0.9881,acc:.92,turn:1.02,drift:1.18,mass:1,ab:'rgb',abn:'RGB Overdrive',abd:'Drift boosts last 20% longer.',color:0x17181d,color2:0x8a2c2c,back:.84,w:1,arms:1,head:0,stripe:1},
 {name:'Golden Throne',model:'office',desc:'Win any Grand Prix to unlock',top:0.9854,acc:1.0,turn:1.03,drift:1.08,mass:1.15,ab:'gold',abn:'Royal Gift',abd:'Starts every race holding a free item.',color:0xb8913a,color2:0x6a1a26,back:.86,w:1.1,arms:1,head:0,stripe:1,gold:1,lock:1},
 {name:'Bar Stool',model:'stool',desc:'Tiny, light and twitchy',top:0.9786,acc:1.12,turn:1.16,drift:1,mass:.7,ab:'spinmaster',abn:'Spin Master',abd:'Spin-outs are over a quarter faster.',color:0x2a2a2e,color2:0x9aa0aa,w:.8},
 {name:'Bean Bag Dolly',model:'bean',desc:'Heavy, soft and slow to turn',top:0.9905,acc:.93,turn:0.88,drift:.85,mass:1.4,ab:'cushion',abn:'Cushioned',abd:'Obstacles and wall hits barely slow it, but it turns like a sofa.',color:0x56657a,color2:0x6b7b92,w:1.2},
 {name:'Exercise Ball',model:'ball',desc:'Bouncy and a little unpredictable',top:0.9797,acc:1.05,turn:1.05,drift:1,mass:.9,ab:'bounce',abn:'Big Bounce',abd:'Higher jumps, bigger landing and pad boosts.',color:0x3d6b78,color2:0x2b3140,w:1},
 {name:'Recliner',model:'recliner',desc:'Relaxed. Mid speed, lazy start',top:1.0046,acc:.78,turn:.88,drift:.9,mass:1.2,ab:'feetup',abn:'Feet Up',abd:'A 7 s one-hit shield about every 30 s, but 5% slower while it is up. The bar shows when it is ready.',color:0x5b3a28,color2:0x3a2418,w:1.15},
 {name:'Drafting Stool',model:'draft',desc:'Tall and slim, good top speed',top:0.977,acc:0.9,turn:.95,drift:.95,mass:.85,ab:'slip',abn:'Slipstream',abd:'Builds up to +6% speed while tucked right behind another racer (white streaks).',color:0x3b3f46,color2:0xb5bcc6,w:.85},
 {name:'Bdog',model:'bdog',desc:'A porcelain classic on casters',top:0.9561,acc:1.05,turn:.95,drift:1,mass:1.1,ab:'flush',abn:'Royal Flush',abd:'Flushes a speed burst every 16 s. The burst leaves a slippery trail that wears off in 3 s.',color:0xeeeeea,color2:0xc9c9c2,w:1.05},
 {name:'Jordan',model:'jordan',desc:'The life of the office party: a drinks trolley',top:0.9918,acc:.98,turn:.92,drift:.95,mass:1.2,ab:'openbar',abn:'Open Bar',abd:'Drops a spilled-drink puddle about every 17 s, and when an opponent hits it. Puddles last 5 s.',color:0x7a2a35,color2:0x3a3f46,w:1.1},
 {name:"Captain's Chair",model:'captain',desc:'Weathered oak, brass and a little ship\'s wheel',top:0.9888,acc:.95,turn:.9,drift:1,mass:1.3,ab:'broadside',abn:'Broadside',abd:'Fires a cannonball ahead every 18 s (a smoke puff warns first) or on a full drift.',color:0x4a3220,color2:0xb08a3a,w:1.1},
 {name:'Shopping Trolley',model:'trolley',desc:'Two baskets, wobbly wheels',top:0.9975,acc:.95,turn:.9,drift:.9,mass:1.1,ab:'dual',abn:'Two Baskets',abd:'Carries two items at once.',color:0x9a2f2a,color2:0xb5bcc6,w:1.1},
 {name:'Barber Chair',model:'barber',desc:'Plush, heavy and hydraulic',top:0.9954,acc:.95,turn:.95,drift:.95,mass:1.3,ab:'pump',abn:'Hydraulic Pump',abd:'Higher jumps and a small stomp shockwave after a big jump.',color:0x6e1e26,color2:0xb5bcc6,w:1.15},
 {name:'Lawn Chair',model:'lawn',desc:'Folding, floaty, and tied to balloons',top:1.0094,acc:1.1,turn:1.1,drift:.95,mass:.6,ab:'float',abn:'Balloon Lift',abd:'Long, floaty glides off ramps.',color:0x4f7a5a,color2:0xe6e2d6,w:1}
];
const AIC=CHAIRS.map((c,i)=>i).filter(i=>!CHAIRS[i].lock);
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
TRACKS.push({name:'Cloud Nine Skyway',desc:'Night above the clouds. Few guard rails: stay on the deck.',theme:'sky',song:'sky',sc:1.3,hw:7.4,g:30,open:1,
  pts:[[0,0],[60,-5],[120,-30],[175,-35],[215,0],[210,50],[165,75],[120,60],[72,95],[85,140],[140,152],[150,195],[105,225],[40,215],[0,180],[-45,195],[-95,170],[-100,115],[-60,85],[-70,35],[-40,10]],
  short:{from:[120,60],to:[140,152],mid:[[130,106]],hw:3.4},ramps:[.09,.57],gaps:[.09,.57],gapLen:12,rails:[[.295,.355],[.425,.455],[.465,.535],[.665,.735],[.825,.895],[.915,.935]],
  boxes:[.15,.27,.5,.68,.9],pads:[.03,.05,.05,.07,.115,.535,.535,.545,.545,.555,.555,.745,.765,.785,.805,.96]});
const CLASSES=[{name:'Intern',desc:'Easy. Slower chairs, gentle rivals.',sp:.86,ai:.94,sk:0},{name:'Manager',desc:'Normal speed, a fair fight.',sp:1,ai:.995,sk:.5},{name:'Executive',desc:'Fast, and they want your job.',sp:1.13,ai:1.045,sk:1}];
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
const LYD=[0,2,4,6,7,9,11],MAJ=[0,2,4,5,7,9,11],MIN=[0,2,3,5,7,8,10],DOR=[0,2,3,5,7,9,10],MIX=[0,2,4,5,7,9,10];
const SONGS={
 menu:{bpm:108,root:57,scale:MAJ,prog:[0,5,3,4],seed:11,lead:'triangle',arp:1,hat16:0},
 office:{bpm:138,root:60,scale:MAJ,prog:[0,4,5,3],seed:23,lead:'square',arp:0,hat16:0},
 city:{bpm:146,root:62,scale:MIX,prog:[0,6,3,0],seed:41,lead:'sawtooth',arp:0,hat16:1},
 server:{bpm:132,root:57,scale:MIN,prog:[0,5,2,6],seed:57,lead:'square',arp:1,hat16:1},
 moon:{bpm:120,root:64,scale:DOR,prog:[0,3,6,4],seed:73,lead:'triangle',arp:1,hat16:0},
 sky:{bpm:112,root:62,scale:LYD,prog:[0,4,5,3],seed:131,lead:'triangle',arp:1,hat16:0},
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
  constructor(cell){this.cell=cell||0;this.cs=new Map();this.base=new THREE.Matrix4();this.m=new THREE.Matrix4();this.nm=new THREE.Matrix3();this.v=new THREE.Vector3();this.q=new THREE.Quaternion();this.e=new THREE.Euler();this.s=new THREE.Vector3();this.t=new THREE.Vector3();this.ut=0;this.ao=0;this.jit=0;this.sat=1;this.glow=1}
  /* options: ut = metres per texture tile for box-projected UVs, ao = bake ground-contact darkening, jit = per-instance brightness variation, sat = colour saturation (<1 mutes toy colours), glow = colour multiplier (HDR emissive for bloom) */
  opt(o){Object.assign(this,o);return this}
  at(x,y,z,ry){this.base.makeRotationY(ry||0);this.base.setPosition(x,y,z);return this}
  atE(x,y,z,rx,ry,rz){this.e.set(rx||0,ry||0,rz||0,'XYZ');this.base.makeRotationFromEuler(this.e);this.base.setPosition(x,y,z);return this}
  _tg(){const k=this.cell?Math.floor(this.m.elements[12]/this.cell)+','+Math.floor(this.m.elements[14]/this.cell):'0';let t=this.cs.get(k);if(!t){t={p:[],n:[],c:[],i:[],u:[]};this.cs.set(k,t)}return t}
  _put(P,Nn,C,I,col,tint){const T=this._tg(),off=T.p.length/3,v=this.v,m=this.m,nm=this.nm,n=P.length/3,tp=T.p,tn=T.n,tc=T.c,tu=T.u,ut=this.ut,ao=this.ao,sat=this.sat,gl=this.glow,e=m.elements;
    let jt=1;if(this.jit){const h=Math.sin(e[12]*12.9898+e[14]*78.233)*43758.5453;jt=1+((h-Math.floor(h))-.5)*this.jit}
    for(let i=0;i<n;i++){v.set(P[i*3],P[i*3+1],P[i*3+2]).applyMatrix4(m);const px=v.x,py=v.y,pz=v.z;tp.push(px,py,pz);v.set(Nn[i*3],Nn[i*3+1],Nn[i*3+2]).applyMatrix3(nm).normalize();tn.push(v.x,v.y,v.z);
      let r,g,b;if(C){r=C[i*3]*tint.r;g=C[i*3+1]*tint.g;b=C[i*3+2]*tint.b}else{r=col.r;g=col.g;b=col.b}
      if(sat!==1){const l=r*.2126+g*.7152+b*.0722;r=l+(r-l)*sat;g=l+(g-l)*sat;b=l+(b-l)*sat}
      let f=jt*gl;if(ao){const h=clamp(py/1.6,0,1);f*=ao+(1-ao)*h*h*(3-2*h)}
      tc.push(r*f,g*f,b*f);
      if(ut){const ax=Math.abs(v.x),ay=Math.abs(v.y),az=Math.abs(v.z);if(ay>=ax&&ay>=az)tu.push(px/ut,pz/ut);else if(ax>=az)tu.push(pz/ut,py/ut);else tu.push(px/ut,py/ut)}}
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
  _geo(T){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(T.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(T.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(T.c,3));if(T.u.length){g.setAttribute('uv',new THREE.Float32BufferAttribute(T.u,2));g.setAttribute('uv2',new THREE.Float32BufferAttribute(T.u,2))}g.setIndex(T.i);return g}
  geometry(){const T=this.cs.get('0');return T?this._geo(T):null}
  /* one Mesh (or a Group of spatial chunks, so culling works) */
  mesh(basic,rough,metal,cmat){if(!this.cs.size)return null;const mat=cmat||(basic?new THREE.MeshBasicMaterial({vertexColors:true}):VM(rough==null?.78:rough,metal||0)),out=[];
    for(const T of this.cs.values()){const m=new THREE.Mesh(this._geo(T),mat);if(!basic){m.castShadow=true;m.receiveShadow=true}out.push(m)}
    if(out.length===1)return out[0];const G=new THREE.Group();for(const m of out)G.add(m);return G}
}

/* ---------- racer model: chair + driver, merged into a few PBR meshes with realistic materials, with animation handles ---------- */
const RMATS={};
const RCLS={matte:[.92,0,0,'cloth'],fabric:[.95,0,0,'mesh'],leather:[.42,.04,.04,'leather'],gloss:[.3,.12,.1],rubber:[.65,0,0],chrome:[.2,1,.55,'metal'],gold:[.28,1,.6,'metal'],brass:[.32,.9,.5,'metal'],skin:[.62,0,0],hair:[.5,0,0],ceramic:[.1,.06,.06],wood:[.55,0,0],glass:[.08,.1,.1]};
function rmat(k){if(RMATS[k])return RMATS[k];const P=RCLS[k],m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:P[0],metalness:P[2]});m.userData={keep:1,r:P[0],mEnv:P[1],mNo:P[2],tex:P[3]||null};if(k==='glass'){m.transparent=true;m.opacity=.55}RMATS[k]=m;racerTex(m);return m}
/* detail maps (normal+roughness) on the racer materials, High graphics only */
function racerTex(m){const u=m.userData,rc=GFX.rc,set=SAVE.opt.gfx&&rc&&u.tex?rc[u.tex]:null,n=set&&set.n||null,r=set&&set.r||null;if(m.normalMap!==n||m.roughnessMap!==r){m.normalMap=n;m.roughnessMap=r;if(n){const q=u.tex==='cloth'?.4:u.tex==='metal'?.4:.65;m.normalScale.set(q,q)}m.roughness=r?1:u.r;m.needsUpdate=true}}
function refreshRacerMats(){for(const k in RMATS)racerTex(RMATS[k])}
/* called when the scene's environment map is (un)available */
function applyEnv(root,env,I){root.traverse(o=>{if(!o.material)return;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if(!m.isMeshStandardMaterial)continue;const u=m.userData;m.envMapIntensity=I*((u&&u.envK)||1);if(u&&u.mEnv!=null)m.metalness=env?u.mEnv:u.mNo}})}
function makeRacer(dr,ch){
  refreshRacerMats();
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.body=b;g.wheels=[];g.legs=[];g.arms=[];g.jig=[];g.float=[];
  const gold=!!ch.gold,CHR=gold?0xd9b45a:0xc9ced6,DK=0x20232a,BLK=0x14161b,U=UG,rb=(w,h,d,r)=>rbox(w,h,d,r);
  const nb=()=>new Batch().opt({ut:.13});
  const bank={};const get=k=>bank[k]||(bank[k]=nb());
  const mk=(B,key,par,x,y,z)=>{const gm=B.geometry();if(!gm)return null;const m=new THREE.Mesh(gm,rmat(key));m.position.set(x||0,y||0,z||0);m.castShadow=true;par.add(m);return m};
  const flush=(par)=>{for(const k in bank)mk(bank[k],k,par)};
  /* ---- shared caster base: five-star legs with twin-wheel hoods ---- */
  const star=(n,R,leg,hub,col)=>{const G=get('gloss'),C=get('chrome');G.at(0,0,0,0).cyl2(.07,.08,leg,0,.17,0).add(U.tcyl(.035,.07,16),leg,0,.23,0,1,.07,1);
    for(let i=0;i<n;i++){const a=i*Math.PI*2/n+.3,sx=Math.sin(a),sz=Math.cos(a);
      G.atE(sx*R*.5,.15,sz*R*.5,0,a,0).add(U.tcyl(.024,.036,10),leg,0,0,0,1,R*1.05,1,0,Math.PI/2,0).add(U.sphS,leg,0,0,R*.52,.04,.03,.04);
      G.at(sx*R,0,sz*R,a).add(U.box,leg,0,.112,0,.045,.07,.07);C.at(sx*R,0,sz*R,a).cyl2(.014,.09,col||CHR,0,.12,0);G.at(sx*R,0,sz*R,a).add(U.box,leg,0,.074,0,.03,.03,.1);
      const w=new THREE.Group();w.position.set(sx*R,.062,sz*R);w.rotation.z=Math.PI/2;b.add(w);const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).cyl2(.062,.046,0x15171c,0,0,0).cyl2(.04,.052,0x8d939d,0,0,0);const wm=new THREE.Mesh(wb.geometry(),rmat('rubber'));wm.castShadow=true;w.add(wm);g.wheels.push(w)}};
  let dy=0,dz=0;const drvSeat=.6;
  const M=ch.model,col=ch.color,c2=ch.color2;
  if(M==='office'){
    const mat=gold?'gold':ch.fab?'fabric':'leather',Cu=get(mat),G=get('gloss'),C=get('chrome');
    star(5,.4,DK,0,gold?CHR:null);
    C.at(0,0,0,0).add(U.tcyl(.032,.032,14),CHR,0,.37,0,1,.3,1).add(U.tcyl(.05,.05,14),DK,0,.27,0,1,.1,1);
    G.add(U.box,DK,0,.485,0,.34,.05,.3).add(U.box,DK,0,.46,.05,.12,.06,.18);C.add(U.tcyl(.011,.011,8),CHR,.2,.46,.12,1,.18,1,0,Math.PI/2,0);
    G.at(0,0,0,0).add(rb(.64*ch.w,.04,.58,.02),DK,0,.505,0,1,1,1);
    Cu.at(0,0,0,0).add(rb(.62*ch.w,.1,.58,.045),col,0,.55,.005,1,1,1).add(rb(.5*ch.w,.035,.42,.02),col,0,.607,.015,1,1,1);
    if(ch.stripe)Cu.add(rb(.1,.012,.5,.005),c2,0,.62,.015,1,1,1);
    const bk=ch.back;Cu.atE(0,.6,-.3,-.12,0,0);Cu.add(rb(.56*ch.w,bk,.07,.04),col,0,bk/2,0,1,1,1);Cu.add(rb(.46*ch.w,bk*.94,.025,.02),c2,0,bk/2,-.05,1,1,1);
    if(ch.back<.7&&!ch.tuft){G.atE(0,.6,-.3,-.12,0,0).add(rb(.5*ch.w,.05,.04,.015),DK,0,bk*.92,.045,1,1,1)}
    C.atE(0,.6,-.3,-.12,0,0).add(U.box,CHR,0,-.06,-.03,.04,.22,.035);
    if(ch.stripe){Cu.add(rb(.14,bk*.9,.075,.03),c2,0,bk/2,.012,1,1,1);Cu.add(rb(.58*ch.w,.09,.08,.03),c2,0,bk-.03,.004,1,1,1)}
    if(ch.tuft)for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)Cu.add(U.sphT,c2,i*.15,bk*(.35+j*.35),.04,.022,.022,.022);
    if(ch.head){Cu.add(rb(.28,.15,.07,.04),c2,0,bk+.12,.02,1,1,1);C.add(U.box,CHR,-.07,bk+.02,-.01,.012,.1,.012).add(U.box,CHR,.07,bk+.02,-.01,.012,.1,.012)}
    if(ch.arms)for(const s of[-1,1]){G.at(0,0,0,0).add(rb(.07,.04,.34,.018),DK,s*.34*ch.w,.77,.02,1,1,1);C.at(0,0,0,0).add(U.tcyl(.018,.018,10),CHR,s*.34*ch.w,.68,.04,1,.2,1);G.add(U.box,DK,s*.3*ch.w,.63,.03,.1,.035,.05)}
  }else if(M==='stool'){
    star(5,.33,DK,0,null);const C=get('chrome'),L=get('leather');C.at(0,0,0,0).add(U.tcyl(.03,.03,14),CHR,0,.62,0,1,.9,1).add(U.tcyl(.055,.055,14),DK,0,.3,0,1,.1,1);
    for(let i=0;i<4;i++)C.atE(0,.42,0,Math.PI/2,0,0).add(geo('ring',()=>new THREE.TorusGeometry(.26,.012,6,28)),CHR,0,0,0,1,1,1);
    L.at(0,0,0,0).add(U.tcyl(.27,.25,24),col,0,.97,0,1,.1,1).add(U.tcyl(.255,.255,24),0x1c1c1f,0,1.02,0,1,.02,1);get('gloss').at(0,0,0,0).add(U.tcyl(.22,.22,18),DK,0,.9,0,1,.03,1);dy=.4}
  else if(M==='bean'){
    const W=get('wood'),F=get('fabric'),C=get('chrome');for(const sx of[-1,1])for(const sz of[-1,1]){const w=new THREE.Group();w.position.set(sx*.34,.06,sz*.3);b.add(w);const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).cyl2(.06,.05,0x15171c,0,0,0).cyl2(.035,.056,0x8d939d,0,0,0);w.rotation.z=Math.PI/2;const wm=new THREE.Mesh(wb.geometry(),rmat('rubber'));w.add(wm);g.wheels.push(w);C.at(sx*.34,0,sz*.3,0).cyl2(.014,.1,CHR,0,.11,0)}
    W.at(0,0,0,0).add(rb(.86,.06,.78,.02),0x8a6a46,0,.2,0,1,1,1).add(rb(.9,.03,.82,.012),0x6e5336,0,.17,0,1,1,1);
    F.at(0,0,0,0).add(U.sph3,col,0,.4,.04,.5,.2,.46).add(U.sph3,c2,0,.56,-.26,.36,.3,.22).add(U.sph3,col,0,.52,.0,.3,.17,.3);dy=-.12}
  else if(M==='ball'){
    star(4,.34,DK,0,null);const R=get('rubber'),C=get('chrome');C.at(0,0,0,0).add(U.tcyl(.03,.03,14),CHR,0,.25,0,1,.3,1);
    R.at(0,0,0,0).add(U.sph3,col,0,.55,0,.3,.29,.3);get('gloss').at(0,0,0,0).add(U.tcyl(.3,.3,24),c2,0,.3,0,1,.012,1).add(U.tcyl(.2,.2,18),DK,0,.34,0,1,.03,1);
    R.add(geo('seam',()=>new THREE.TorusGeometry(.3,.006,6,32)),0x2a5560,0,.55,0,1,1,1);dy=-.04}
  else if(M==='recliner'){
    const L=get('leather'),G=get('gloss'),C=get('chrome');star(4,.4,DK,0,null);C.at(0,0,0,0).add(U.tcyl(.035,.035,14),CHR,0,.3,0,1,.2,1);
    G.at(0,0,0,0).add(rb(.7,.05,.62,.02),DK,0,.43,0,1,1,1);L.at(0,0,0,0).add(rb(.76,.16,.68,.06),col,0,.52,.0,1,1,1).add(rb(.52,.06,.5,.03),c2,0,.62,.02,1,1,1);
    L.atE(0,.58,-.34,-.34,0,0).add(rb(.72,.86,.15,.07),col,0,.4,0,1,1,1).add(rb(.5,.5,.06,.04),c2,0,.45,.07,1,1,1);L.add(rb(.4,.24,.13,.06),col,0,.88,0,1,1,1);
    for(const s of[-1,1])L.at(0,0,0,0).add(rb(.14,.2,.7,.06),col,s*.43,.68,-.0,1,1,1).add(rb(.17,.04,.4,.02),c2,s*.43,.8,.0,1,1,1);
    L.atE(0,.45,.42,.3,0,0).add(rb(.5,.07,.34,.03),col,0,0,0,1,1,1);C.atE(0,.4,.32,.3,0,0).add(U.box,CHR,.18,0,0,.02,.02,.2).add(U.box,CHR,-.18,0,0,.02,.02,.2);dy=-.03}
  else if(M==='draft'){
    star(5,.34,DK,0,null);const C=get('chrome'),L=get('leather');C.at(0,0,0,0).add(U.tcyl(.025,.025,14),CHR,0,.65,0,1,1.0,1).add(U.tcyl(.05,.05,14),DK,0,.3,0,1,.1,1);
    C.atE(0,.5,0,Math.PI/2,0,0).add(geo('ring2',()=>new THREE.TorusGeometry(.24,.011,6,28)),CHR,0,0,0,1,1,1);for(const a of[0,2.1,4.2])C.at(0,.5,0,a).add(U.box,CHR,0,0,.12,.012,.012,.24);
    L.at(0,0,0,0).add(U.tcyl(.2,.19,20),col,0,1.06,0,1,.07,1);C.at(0,0,0,0).add(U.tcyl(.012,.012,8),CHR,0,1.2,-.22,1,.3,1);L.add(rb(.22,.12,.04,.02),col,0,1.36,-.24,1,1,1);dy=.5}
  else if(M==='bdog'){
    star(5,.38,DK,0,null);const Ce=get('ceramic'),C=get('chrome');C.at(0,0,0,0).add(U.tcyl(.03,.03,14),CHR,0,.33,0,1,.3,1);
    Ce.at(0,0,0,0).add(U.tcyl(.19,.13,22),0xf2f2ee,0,.43,.02,1,.34,1.15).add(U.sph3,0xf4f4f0,0,.57,.06,.27,.17,.33).add(U.tcyl(.08,.1,16),0xe8e8e4,0,.38,-.1,1,.2,1);
    get('gloss').at(0,0,0,0).add(geo('tseat',()=>{const t=new THREE.TorusGeometry(.2,.05,10,28);t.scale(1,1.22,1);return t}),0xe6e6e0,0,.67,.07,1,1,1).add(U.tcyl(.2,.2,22),0xcfeaf5,0,.655,.07,.7,.01,.9);
    Ce.atE(0,.7,-.2,-.9,0,0).add(rb(.42,.02,.38,.02),0xf2f2ee,0,.19,0,1,1,1);   // lid up
    Ce.at(0,0,0,0).add(rb(.5,.52,.2,.05),0xf4f4f0,0,.88,-.32,1,1,1).add(rb(.54,.05,.24,.025),0xe8e8e4,0,1.16,-.32,1,1,1);
    C.at(0,0,0,0).add(U.box,CHR,-.2,1.02,-.19,.035,.035,.06).add(U.tcyl(.02,.02,10),CHR,-.2,1.02,-.14,1,.07,1,Math.PI/2,0,0);dy=.04}
  else if(M==='jordan'){
    const C=get('chrome'),G=get('gloss'),L=get('leather'),GL=get('glass');
    for(const sx of[-1,1])for(const sz of[-1,1]){const w=new THREE.Group();w.position.set(sx*.4,.06,sz*.32);w.rotation.z=Math.PI/2;b.add(w);const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).cyl2(.06,.05,0x15171c,0,0,0).cyl2(.035,.056,0x8d939d,0,0,0);w.add(new THREE.Mesh(wb.geometry(),rmat('rubber')));g.wheels.push(w);C.at(sx*.4,0,sz*.32,0).cyl2(.014,.1,CHR,0,.11,0);
      C.at(0,0,0,0).add(U.tcyl(.014,.014,8),CHR,sx*.4,.5,sz*.32,1,.75,1)}
    G.at(0,0,0,0).add(rb(.92,.04,.74,.015),c2,0,.2,0,1,1,1).add(rb(.92,.04,.74,.015),c2,0,.62,0,1,1,1);C.add(U.box,CHR,0,.64,-.37,.92,.02,.02).add(U.box,CHR,0,.64,.37,.92,.02,.02);
    C.add(U.box,CHR,-.46,.64,0,.02,.02,.74).add(U.box,CHR,.46,.64,0,.02,.02,.74);C.atE(0,.45,-.38,-.2,0,0).add(U.tcyl(.012,.012,8),CHR,-.4,.2,0,1,.7,1).add(U.tcyl(.012,.012,8),CHR,.4,.2,0,1,.7,1).add(U.box,CHR,0,.52,0,.82,.02,.02);
    const bc=[0x2f6b3f,0x9a6a22,0xcfd8d6,0x3a4a7a,0x7a2a2a];for(let i=0;i<9;i++){const x=-.36+i*.09,k=bc[i%5];GL.at(0,0,0,0).add(U.tcyl(.03,.03,10),k,x,.36,-.2+(i&1)*.12,1,.2,1).add(U.tcyl(.012,.014,8),k,x,.5,-.2+(i&1)*.12,1,.12,1);g.jig.push(0)}
    for(let i=0;i<5;i++)GL.add(U.tcyl(.028,.022,8),0xdfeff2,-.34+i*.17,.7,.3,1,.1,1);
    L.at(0,0,0,0).add(U.tcyl(.24,.23,22),col,0,.7,0,1,.12,1).add(U.tcyl(.235,.235,22),0x1c1c1f,0,.77,0,1,.02,1);dy=.12;dz=0}
  else if(M==='captain'){
    star(5,.38,0x2a1d12,0,null);const W=get('wood'),Br=get('brass'),C=get('chrome'),F=get('fabric');
    W.at(0,0,0,0).add(U.tcyl(.05,.07,12),0x33241a,0,.3,0,1,.3,1).add(rb(.62,.08,.58,.02),col,0,.53,0,1,1,1);F.at(0,0,0,0).add(rb(.5,.05,.46,.02),c2===0xb08a3a?0x6b2a2a:c2,0,.595,.01,1,1,1);
    W.atE(0,.58,-.3,-.1,0,0);for(const s of[-1,1])W.add(U.box,0x3a281a,s*.28,.5,0,.05,1.0,.05);W.add(rb(.62,.12,.07,.03),col,0,1.03,0,1,1,1).add(U.box,0x3a281a,0,.9,0,.5,.03,.03).add(U.box,0x3a281a,0,.8,0,.5,.03,.03);
    for(let i=-2;i<=2;i++)W.add(U.box,0x4a3220,i*.1,.45,0,.04,.7,.03);
    for(const s of[-1,1]){W.at(0,0,0,0).add(rb(.07,.05,.5,.02),col,s*.33,.76,.03,1,1,1).add(U.box,0x3a281a,s*.33,.65,.24,.045,.22,.045);Br.add(U.sphS,0xb08a3a,s*.33,.79,.28,.04,.04,.04)}
    Br.atE(0,1.28,-.34,-.1,0,0).add(geo('wheel',()=>new THREE.TorusGeometry(.16,.015,6,24)),0xb08a3a,0,0,0,1,1,1).add(U.sphS,0xb08a3a,0,0,0,.035,.035,.035);for(let i=0;i<8;i++){const a=i*Math.PI/4;Br.add(U.box,0xb08a3a,Math.cos(a)*.1,Math.sin(a)*.1,0,.012,.012,.012);Br.add(U.cyl,0xb08a3a,Math.cos(a)*.1,Math.sin(a)*.1,0,.01,.16,.01,0,0,a+Math.PI/2)}
    C.at(0,0,0,0).add(U.tcyl(.008,.008,6),0x8a8f98,.3,1.3,-.3,1,.5,1);F.at(0,0,0,0).add(U.box,0x8a2a2a,.3,1.45,-.3,.16,.1,.01);
    dy=0}
  else if(M==='trolley'){
    const C=get('chrome'),G=get('gloss'),P=get('rubber');
    for(const sx of[-1,1])for(const sz of[-1,1]){const w=new THREE.Group();w.position.set(sx*.3,.06,sz*.36);w.rotation.z=Math.PI/2;b.add(w);const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).cyl2(.06,.05,0x15171c,0,0,0).cyl2(.035,.056,0x8d939d,0,0,0);w.add(new THREE.Mesh(wb.geometry(),rmat('rubber')));g.wheels.push(w);C.at(sx*.3,0,sz*.36,0).cyl2(.014,.1,CHR,0,.11,0)}
    G.at(0,0,0,0).add(rb(.7,.04,.82,.015),0x5a5f68,0,.2,0,1,1,1);
    for(const sx of[-1,1]){C.at(0,0,0,0).add(U.box,CHR,sx*.34,.62,0,.02,.02,.8).add(U.box,CHR,sx*.34,.42,0,.02,.02,.8).add(U.box,CHR,sx*.34,.52,-.4,.02,.22,.02).add(U.box,CHR,sx*.34,.52,.4,.02,.22,.02)}
    for(let i=-4;i<=4;i++)C.add(U.box,CHR,0,.2,i*.09,.68,.012,.012);for(let i=-3;i<=3;i++)C.add(U.box,CHR,i*.11,.2,0,.012,.012,.8);
    C.add(U.box,CHR,-.34,.9,-.42,.02,.02,.02).add(U.cyl,CHR,0,1.04,-.42,.012,.7,.012,0,0,Math.PI/2);for(const sx of[-1,1])C.add(U.box,CHR,sx*.34,.82,-.42,.02,.45,.02);
    P.at(0,0,0,0).add(rb(.58,.07,.5,.03),col,0,.5,.0,1,1,1);P.add(rb(.56,.4,.07,.03),col,0,.74,-.26,1,1,1);dy=-.08}
  else if(M==='barber'){
    const L=get('leather'),C=get('chrome'),G=get('gloss'),Pn=get('chrome');
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,sx=Math.sin(a)*.34,sz=Math.cos(a)*.34;const w=new THREE.Group();w.position.set(sx,.06,sz);w.rotation.z=Math.PI/2;b.add(w);const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).cyl2(.06,.05,0x15171c,0,0,0).cyl2(.035,.056,0x8d939d,0,0,0);w.add(new THREE.Mesh(wb.geometry(),rmat('rubber')));g.wheels.push(w);C.at(sx,0,sz,0).cyl2(.014,.1,CHR,0,.11,0)}
    C.at(0,0,0,0).add(U.tcyl(.4,.42,26),0xd7dbe2,0,.16,0,1,.06,1).add(U.tcyl(.12,.14,18),CHR,0,.28,0,1,.2,1).add(U.tcyl(.07,.07,16),CHR,0,.42,0,1,.18,1);G.add(U.tcyl(.15,.12,18),DK,0,.5,0,1,.06,1);
    L.at(0,0,0,0).add(rb(.76,.15,.7,.06),col,0,.57,.0,1,1,1).add(rb(.55,.06,.5,.03),0x8a2a32,0,.66,.02,1,1,1);L.atE(0,.58,-.34,-.18,0,0).add(rb(.74,.78,.16,.08),col,0,.4,0,1,1,1).add(rb(.5,.5,.06,.04),0x8a2a32,0,.42,.07,1,1,1).add(rb(.34,.2,.12,.06),col,0,.88,.0,1,1,1);
    for(const s of[-1,1]){C.at(0,0,0,0).add(rb(.12,.05,.56,.02),0xd7dbe2,s*.42,.76,.03,1,1,1).add(U.box,0xd7dbe2,s*.42,.66,.26,.05,.22,.05);L.add(rb(.1,.035,.4,.016),col,s*.42,.8,.0,1,1,1)}
    C.atE(0,.5,.36,.5,0,0).add(rb(.5,.04,.3,.02),0xd7dbe2,0,0,0,1,1,1);dy=-.0}
  else if(M==='lawn'){
    const C=get('chrome'),F=get('fabric'),R=get('gloss');star(4,.34,0x383c44,0,null);C.at(0,0,0,0).add(U.tcyl(.03,.03,14),CHR,0,.3,0,1,.25,1);
    C.at(0,0,0,0);for(const s of[-1,1]){C.add(U.cyl,CHR,s*.28,.46,0,.014,.62,.014);C.atE(s*.28,.56,-.04,.28,0,0).add(U.cyl,CHR,0,.4,0,.014,.82,.014);C.at(0,0,0,0).add(U.box,CHR,s*.28,.6,.2,.02,.02,.5).add(U.box,CHR,s*.28,.62,.0,.02,.02,.02)}
    C.add(U.box,CHR,0,.45,-.2,.6,.02,.02).add(U.box,CHR,0,.45,.2,.6,.02,.02);
    for(let i=0;i<8;i++)F.at(0,0,0,0).add(U.box,i&1?c2:col,-.21+i*.06,.575,.0,.05,.012,.5);F.atE(0,.58,-.34,-.2,0,0);for(let i=0;i<8;i++)F.add(U.box,i&1?c2:col,-.21+i*.06,.38,0,.05,.78,.012);
    const bal=[[0xa8453a,-.3,0],[0x3f6aa5,.05,.1],[0xc9a23a,.32,-.05]];for(let i=0;i<3;i++){const[c,x,zz]=bal[i],gr=new THREE.Group();gr.position.set(x,1.1,-.35+zz);b.add(gr);const bb=get('gloss');const bt=new Batch().opt({ut:.4});bt.at(0,0,0,0).add(U.sph3,c,0,.55+i*.08,0,.15,.19,.15).add(U.cyl,0xcccccc,0,.25,0,.003,.55,.003);gr.add(new THREE.Mesh(bt.geometry(),rmat('gloss')));g.float.push(gr)}dy=-.02}
  else{star(5,.4,DK)}
  /* ---- driver: skinned human (CC0 MakeHuman base mesh) when loaded, procedural mannequin otherwise ---- */
  if(typeof HUM!=='undefined'&&HUM.ok()){try{const H=HUM.build(dr,ch),S=H.S;H.root.scale.setScalar(H.s);H.root.position.set(0,S.hy-H.s*H.rw[0].y,S.hz-H.s*H.rw[0].z);b.add(H.root);g.human=H;g.drv=H.root;g.head=new THREE.Object3D();flush(b);b.scale.setScalar(1.4);return g}catch(e){console.warn('human driver failed',e);if(g.human){b.remove(g.human.root);g.human=null}}}
  /* ---- procedural driver ---- */
  const D=new THREE.Group();D.position.set(0,dy,dz);b.add(D);g.drv=D;
  const SH=dr.shirt,PANTS=dr.pants||0x2b3140,SK=dr.skin,WH=0xe8e6e0,SHOE=0x1d1a18;
  const bT=nb(),bS=nb(),bH=nb();const bk={matte:bT,skin:bS,hair:bH};
  bT.at(0,0,0,0);
  for(const s of[-1,1])bT.add(U.tcyl(.075,.092,16),PANTS,s*.115,.665,.1,1,.43,1,0,Math.PI/2,0);
  bT.add(U.sph2,PANTS,0,.66,-.1,.18,.095,.15);
  bT.add(U.tcyl(.165,.15,22),SH,0,.82,-.1,1,.3,.74).add(U.tcyl(.2,.165,22),SH,0,1.03,-.1,1,.3,.7).add(U.sphS,SH,-.2,1.15,-.1,.07,.065,.07).add(U.sphS,SH,.2,1.15,-.1,.07,.065,.07).add(U.cyl2,0x15171c,0,.735,-.1,.16,.02,.12);
  bT.add(U.tcyl(.06,.065,12),WH,0,1.2,-.1,1,.04,1);bS.at(0,0,0,0).add(U.tcyl(.042,.046,12),SK,0,1.205,-.095,1,.1,1);
  if(dr.tie){bT.add(U.box,0x6b1f2b,0,1.02,.062,.045,.3,.012).add(U.box,0x6b1f2b,0,1.17,.05,.06,.045,.02)}
  if(dr.lanyard){bT.add(U.box,0xa8442f,-.05,1.04,.063,.014,.3,.008,0,0,.2).add(U.box,0xa8442f,.05,1.04,.063,.014,.3,.008,0,0,-.2).add(rb(.075,.1,.008,.008),WH,0,.9,.07,1,1,1)}
  /* head */
  const hS=nb(),hH=nb(),hG=nb(),hT=nb();hS.at(0,0,0,0);hH.at(0,0,0,0);hG.at(0,0,0,0);hT.at(0,0,0,0);
  hS.add(U.sph3,SK,0,0,0,.082,.108,.097).add(U.sphS,SK,0,-.062,.03,.07,.06,.075);
  for(const s of[-1,1]){hS.add(U.sphS,WH,s*.036,.016,.087,.0165,.011,.008);hT.add(U.sphT,0x2c2018,s*.036,.016,.094,.0085,.0095,.005);hT.add(U.box,dr.hair,s*.037,.044,.088,.032,.0065,.008,0,0,-s*.12);hS.add(U.sphS,SK,s*.083,0,-.004,.011,.027,.02)}
  hS.add(U.sphS,SK,0,-.016,.098,.015,.021,.02);hT.add(U.box,0x8a4f4a,0,-.056,.088,.036,.005,.006).add(U.box,0x7a4040,0,-.063,.085,.026,.004,.006);
  const hc=dr.hair,cap=(r,ang,B,c,y,sc)=>B.add(geo('cap'+r+ang,()=>new THREE.SphereGeometry(r,20,10,0,Math.PI*2,0,ang)),c,0,y==null?.006:y,-.012,sc||1,sc||1,sc||1);
  if(dr.glasses){for(const s of[-1,1])hG.add(geo('gl',()=>new THREE.TorusGeometry(.03,.0045,6,16)),BLK,s*.038,.016,.1,1,1,1);hG.add(U.box,BLK,0,.02,.1,.02,.005,.005)}
  if(dr.beard)hH.add(U.sph2,hc,0,-.06,.012,.092,.075,.092);
  hH.add(U.sph3,hc,0,.012,-.014,.086,.108,.1);  // hair mass (scalp), style adds volume below
  if(dr.style==='short'){cap(.106,Math.PI*.5,hH,hc,.01,1)}
  else if(dr.style==='spiky'){cap(.104,Math.PI*.46,hH,hc,.012,1);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;hH.add(geo('spk',()=>new THREE.ConeGeometry(.026,.075,8)),hc,Math.sin(a)*.052,.1,Math.cos(a)*.052-.012,1,1,1,0,Math.cos(a)*.5,-Math.sin(a)*.5)}hH.add(geo('spk'),hc,0,.125,-.012,1,1,1)}
  else if(dr.style==='pony'){cap(.108,Math.PI*.55,hH,hc,.008);hH.add(U.sph2,hc,0,.045,-.108,.04,.04,.04).add(U.tcyl(.025,.012,10),hc,0,-.03,-.135,1,.2,1,.3,0,0)}
  else if(dr.style==='bob'){cap(.11,Math.PI*.56,hH,hc,.008);hH.add(U.sph2,hc,0,-.03,-.03,.108,.1,.09);for(const s of[-1,1])hH.add(U.sph2,hc,s*.085,-.045,.02,.03,.08,.06)}
  else if(dr.style==='bun'){cap(.108,Math.PI*.54,hH,hc,.008);hH.add(U.sph2,hc,0,.1,-.06,.048,.045,.048)}
  else if(dr.style==='hardhat'){hG.add(geo('cap.12'+Math.PI*.48,()=>new THREE.SphereGeometry(.12,24,12,0,Math.PI*2,0,Math.PI*.48)),0xd8a92a,0,.025,-.008,1,1,1).cyl2(.14,.012,0xd8a92a,0,.035,.02).box(.03,.012,.16,0xc0951f,0,.14,-.005)}
  if(dr.headset){hG.add(geo('hs',()=>new THREE.TorusGeometry(.108,.01,8,24,Math.PI)),BLK,0,.01,0,1,1,1);for(const s of[-1,1])hG.cyl2(.03,.025,BLK,s*.105,0,0,0,Math.PI/2);hG.add(U.box,BLK,.1,-.035,.04,.008,.008,.08)}
  /* hands/arms/legs */
  for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.2,1.13,-.1);D.add(p);const aT=nb(),aS=nb();aT.at(0,0,0,0).add(U.sphS,SH,0,0,0,.062,.062,.062).add(U.tcyl(.056,.044,14),SH,0,-.14,0,1,.28,1).add(U.sphS,SH,0,-.285,0,.047,.047,.047);aT.atE(0,-.285,0,-.3,0,0).add(U.tcyl(.044,.034,14),SH,0,-.12,0,1,.25,1).add(U.tcyl(.036,.034,12),WH,0,-.25,0,1,.03,1);
    aS.atE(0,-.285,0,-.3,0,0).add(U.sphS,SK,0,-.31,.005,.036,.05,.026).add(U.sphT,SK,-s*.03,-.285,.026,.016,.03,.016);const am=nb();mk(aT,'matte',p);mk(aS,'skin',p);g.arms.push(p)}
  for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.115,.665,.31);D.add(p);const lb=nb(),lS=nb();lb.at(0,0,0,0).add(U.sphS,PANTS,0,0,0,.088,.088,.088).add(U.tcyl(.075,.056,16),PANTS,0,-.2,0,1,.4,1);
    lS.at(0,0,0,0).add(rb(.105,.075,.255,.034),SHOE,0,-.435,.06,1,1,1).add(rb(.108,.02,.26,.01),0x6b625a,0,-.472,.06,1,1,1);mk(lb,'matte',p);mk(lS,'leather',p);g.legs.push(p)}
  const H=new THREE.Group();H.position.set(0,1.34,-.09);D.add(H);g.head=H;mk(hS,'skin',H);mk(hH,'hair',H);mk(hT,'matte',H);mk(hG,'gloss',H);
  mk(bT,'matte',D);mk(bS,'skin',D);
  flush(b);
  b.scale.setScalar(1.4);
  return g;
}

/* Inter-Office Mail: an original rolling steel mail cart with a rounded lid, brass slot, red flag and a bundle of envelopes */
function makeMail(){const g=new THREE.Group(),B=new Batch().opt({ut:.5}),Br=new Batch().opt({ut:.5}),U=UG,rb=(w,h,d,r)=>rbox(w,h,d,r);
  B.at(0,0,0,0).add(rb(1.5,.95,2.1,.1),0x2f5a8a,0,.85,0,1,1,1).add(rb(1.58,.14,2.18,.05),0x1f3b5c,0,.4,0,1,1,1).add(U.tcyl(.75,.75,20),0x2a527f,0,1.33,0,1,.42,1.4,0,Math.PI/2,0).add(rb(1.2,.04,1.8,.02),0xcfd6e0,0,.55,0,1,1,1);
  B.add(rb(1.2,.5,.04,.02),0xe8e4d8,0,.92,1.07,1,1,1).add(rb(.98,.34,.02,.01),0x1f3b5c,0,.92,1.085,1,1,1);
  Br.at(0,0,0,0).add(rb(.7,.07,.05,.03),0xb08a3a,0,1.12,1.05,1,1,1).add(U.box,0xb08a3a,.62,1.4,0,.03,.4,.03).add(U.box,0xb08a3a,.83,1.57,0,.04,.04,.04);for(const s of[-1,1])Br.add(U.sphS,0xb08a3a,s*.7,.5,.98,.05,.05,.05);
  B.add(U.box,0xbf3a2f,.8,1.62,0,.02,.18,.3).add(U.box,0xf2eee2,-.3,1.82,.2,.5,.05,.34,.3).add(U.box,0xf2eee2,.1,1.85,-.25,.46,.05,.3,-.4).add(U.box,0xe8dfc8,-.35,1.8,-.35,.4,.04,.28,.8);
  const bm=new THREE.Mesh(B.geometry(),rmat('gloss'));bm.castShadow=true;g.add(bm);const gm=new THREE.Mesh(Br.geometry(),rmat('brass'));g.add(gm);
  const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).cyl2(.2,.14,0x15171c,0,0,0).cyl2(.12,.16,0x8d939d,0,0,0);for(const sx of[-1,1])for(const sz of[-1,1]){const m=new THREE.Mesh(wb.geometry(),rmat('rubber'));m.rotation.z=Math.PI/2;m.position.set(sx*.7,.2,sz*.7);g.add(m)}
  g.scale.setScalar(.9);return g}
/* animate limbs: t phase, mode 0 scoot, 1 boost, 2 spin, 3 drift(dir) */
function poseRacer(g,dt,ph,speedN,mode,dir){
  if(g.human){g.human.pose(g,dt,ph,speedN,mode,dir);for(const w of g.wheels)w.rotation.x+=speedN*dt*30;if(g.float.length){const t=performance.now()/1000;g.float.forEach((f,i)=>{f.rotation.z=Math.sin(t*1.7+i*2)*.12;f.rotation.x=Math.cos(t*1.3+i)*.08;f.position.y=1.1+Math.sin(t*2+i)*.025})}if(g.jig.length)g.body.rotation.z=Math.sin(ph*7)*.012*speedN;return}
  const L=g.legs,A=g.arms,k=Math.min(1,dt*10);let l0,l1,a0,a1,az0=0,az1=0;
  if(mode===1){l0=l1=-1.45;a0=a1=-2.9+Math.sin(ph*3)*.15;az0=-.35;az1=.35}
  else if(mode===2){l0=-1.2+Math.sin(ph*4);l1=-1.2-Math.sin(ph*4);a0=-2.2+Math.sin(ph*5);a1=-2.2-Math.sin(ph*5);az0=-.8;az1=.8}
  else if(mode===3){l0=l1=-1.0;a0=a1=-1.1;az0=dir*.6-.1;az1=dir*.6+.1}
  else{const s=speedN;l0=-.55+Math.sin(ph)*.6*s;l1=-.55-Math.sin(ph)*.6*s;a0=a1=-1.0;az0=-.1;az1=.1}
  L[0].rotation.x+=(l0-L[0].rotation.x)*k;L[1].rotation.x+=(l1-L[1].rotation.x)*k;
  A[0].rotation.x+=(a0-A[0].rotation.x)*k;A[1].rotation.x+=(a1-A[1].rotation.x)*k;A[0].rotation.z+=(az0-A[0].rotation.z)*k;A[1].rotation.z+=(az1-A[1].rotation.z)*k;
  for(const w of g.wheels)w.rotation.x+=speedN*dt*30;
  if(g.float.length){const t=performance.now()/1000;g.float.forEach((f,i)=>{f.rotation.z=Math.sin(t*1.7+i*2)*.12;f.rotation.x=Math.cos(t*1.3+i)*.08;f.position.y=1.1+Math.sin(t*2+i)*.025})}
  if(g.jig.length){g.body.rotation.z=Math.sin(ph*7)*.012*speedN}
}

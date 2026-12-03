'use strict';
/* ===== Swivel GP — profile: XP, levels, unlocks, challenges, records, medals, ghosts, stats (M3) =====
   Loaded after d.js. Everything here only READS the sim (polling in a step() wrapper and wrappers around hitKart/pushOut/spawnJam);
   the saved data lives under new keys of the existing 'swivelgp2' record (SAVE.pf, SAVE.rec, SAVE.keys, SAVE.opt.*) and one new key for ghosts. */
const PF={R:null,lastSnap:null,toasts:[],ghost:null,gcur:null,gbest:null,gmesh:null,earnedNow:[]};
const XP_NEED=L=>120+60*L;/* xp from level L to L+1 */
const MAXLVL=30;
/* ---------- unlock table: kind -> index -> rule. {s:1} start; {l:n} level n; {cup:n} finish cup n (1-based) in any class; {gold:1} win any Grand Prix; {ch:id} challenge ---------- */
const UNLOCKS={
 chair:{0:{s:1},1:{s:1},2:{s:1},3:{l:2},4:{gold:1},5:{s:1},6:{s:1},7:{s:1},8:{l:3},9:{l:4},10:{cup:1},11:{l:6},12:{cup:2},13:{l:5},14:{ch:'tricks25'},15:{l:8}},
 /* 14 drivers (0.12.0-cast): six from the start (Bdog, Jordan, Ben, Hassan, Evan, Zero), the rest by level, cup or challenge. Every M3 unlock event still opens at least one driver. */
 driver:{0:{s:1},1:{s:1},2:{s:1},3:{s:1},4:{s:1},5:{l:2},6:{s:1},7:{cup:1},8:{l:4},9:{cup:2},10:{ch:'untouch'},11:{ch:'hits10'},12:{l:10},13:{l:6}},
 track:{0:{s:1},1:{s:1},2:{s:1},3:{s:1},4:{cup:1},5:{cup:1},6:{cup:1},7:{cup:1}}};
function unlockText(r){return r.s?'Unlocked from the start':r.l?'Reach level '+r.l:r.cup?'Finish the '+CUPS[r.cup-1].name+(r.cup===2?' (needs cup 1 first)':'')+' in any class':r.gold?'Win a Grand Prix (1st place)':r.ch?'Challenge: '+((CHALLENGES.find(c=>c.id===r.ch)||{}).name||r.ch):''}
/* ---------- challenges ---------- */
const cupW=(cup,cls)=>s=>!!((cup?s.pf.cw2:s.pf.cw1)||{})[cls];
const CHALLENGES=[
 {id:'first',ic:'🏁',name:'First Day',desc:'Finish any race.',xp:60,f:s=>s.pf.st.races>=1},
 {id:'podium',ic:'🥉',name:'Employee of the Month',desc:'Finish on the podium (top 3).',xp:80,f:s=>s.pf.st.pod>=1},
 {id:'win',ic:'🏆',name:'Promotion',desc:'Win a race.',xp:100,f:s=>s.pf.st.wins>=1},
 {id:'cup1',ic:'📎',name:'Nine to Five',desc:'Finish the Nine to Five Cup (any class).',xp:150,f:s=>!!s.pf.un.cup1},
 {id:'cup2',ic:'🌆',name:'Beyond the Building',desc:'Finish the Beyond the Building Cup (any class).',xp:200,f:s=>!!s.pf.un.cup2},
 {id:'c1i',ic:'🥇',name:'Intern of the Year',desc:'Win the Nine to Five Cup on Intern.',xp:120,f:cupW(0,0)},
 {id:'c1m',ic:'🥇',name:'Middle Management',desc:'Win the Nine to Five Cup on Manager.',xp:200,f:cupW(0,1)},
 {id:'c1e',ic:'🥇',name:'Corner Office',desc:'Win the Nine to Five Cup on Executive.',xp:300,f:cupW(0,2)},
 {id:'c2i',ic:'🥇',name:'Skyline Intern',desc:'Win the Beyond the Building Cup on Intern.',xp:150,f:cupW(1,0)},
 {id:'c2m',ic:'🥇',name:'Skyline Manager',desc:'Win the Beyond the Building Cup on Manager.',xp:250,f:cupW(1,1)},
 {id:'c2e',ic:'🥇',name:'Skyline Executive',desc:'Win the Beyond the Building Cup on Executive.',xp:350,f:cupW(1,2)},
 {id:'chain3',ic:'🤸',name:'Triple Threat',desc:'Land trick boosts on 3 jumps in a row.',xp:120,f:s=>s.R.chainMax>=3},
 {id:'tricks25',ic:'🎪',name:'Stunt Double',desc:'Land 25 air tricks in total. Unlocks the Barber Chair.',xp:120,f:s=>s.pf.st.tricks>=25},
 {id:'ultra',ic:'💗',name:'Ultra Violet',desc:'Release an ULTRA (pink) drift boost.',xp:80,f:s=>s.pf.st.ultra>=1},
 {id:'boost30',ic:'🌀',name:'Sideways',desc:'Cash in 30 drift boosts.',xp:100,f:s=>s.pf.st.boosts>=30},
 {id:'clean',ic:'🧱',name:'Mind the Walls',desc:'Finish a race without touching a wall.',xp:120,f:s=>s.E.finished&&s.R.wall===0&&s.E.laps>=2},
 {id:'jam3',ic:'📄',name:'Paper Trail',desc:'Hit three rivals with a single Paper Jam.',xp:120,f:s=>s.R.jamMax>=3},
 {id:'hits10',ic:'🎯',name:'Prank Master',desc:'Land 10 hits on rivals with items.',xp:100,f:s=>s.pf.st.hits>=10},
 {id:'hits60',ic:'😈',name:'Office Menace',desc:'Land 60 hits on rivals with items.',xp:200,f:s=>s.pf.st.hits>=60},
 {id:'chairs5',ic:'💺',name:'Seat Hopper',desc:'Win races with 5 different chairs.',xp:120,f:s=>Object.keys(s.pf.st.chairWin).length>=5},
 {id:'chairs16',ic:'👑',name:'Chairman of the Board',desc:'Win a race on every chair.',xp:400,f:s=>CHAIRS.every((c,i)=>s.pf.st.chairWin[i])},
 {id:'drivers14',ic:'🧑‍💼',name:'Team Player',desc:'Win a race with every one of the 14 drivers.',xp:400,f:s=>DRIVERS.every((c,i)=>s.pf.st.drvWin[i])},
 {id:'sigpair',ic:'⭐',name:'Matching Set',desc:'Finish a race with a driver on their signature chair (Bdog, Jordan or Zero).',xp:80,f:s=>s.E.finished&&!!s.R.sigPair},
 {id:'dist20',ic:'🛣️',name:'Marathon',desc:'Drive 20 km in total.',xp:120,f:s=>s.pf.st.dist>=20000},
 {id:'ttmed',ic:'⏱',name:'On the Clock',desc:'Earn any medal in Time Trial.',xp:80,f:s=>Object.keys(s.pf.med).length>=1},
 {id:'ttgold',ic:'🏅',name:'Gold Standard',desc:'Earn a gold medal in Time Trial.',xp:200,f:s=>Object.values(s.pf.med).some(m=>m>=3)},
 {id:'ghost',ic:'👻',name:'Beat Yourself',desc:'Beat your own ghost in Time Trial.',xp:120,f:s=>s.pf.st.ghostBeat>=1},
 {id:'comeback',ic:'📈',name:'Overtime Hero',desc:'Win after being in last place on the first lap.',xp:150,f:s=>s.E.finished&&s.E.place===1&&s.R.wasLast},
 {id:'photo',ic:'📸',name:'Photo Finish',desc:'Win by less than 0.4 seconds.',xp:120,f:s=>s.E.finished&&s.E.place===1&&s.E.gap!=null&&s.E.gap<.4},
 {id:'short10',ic:'🚪',name:'Shortcut Shopper',desc:'Take 10 shortcuts in total.',xp:80,f:s=>s.pf.st.short>=10},
 {id:'untouch',ic:'🛡️',name:'Untouchable',desc:'Win a race without being hit.',xp:150,f:s=>s.E.finished&&s.E.place===1&&s.R.gotHit===0&&s.E.nk>=4},
 {id:'pstart',ic:'🚦',name:'Perfect Start x3',desc:'Nail 3 perfect starts.',xp:80,f:s=>s.pf.st.pstart>=3},
 {id:'online',ic:'🌐',name:'Social Network',desc:'Finish an online race.',xp:100,f:s=>s.pf.st.online>=1},
 {id:'split',ic:'🛋️',name:'Couch Co-op',desc:'Finish a 2 Players race.',xp:80,f:s=>s.pf.st.split>=1},
 {id:'lvl5',ic:'⭐',name:'Rising Star',desc:'Reach level 5.',xp:100,f:s=>PF.level()>=5},
 {id:'lvl10',ic:'🌟',name:'Executive Suite',desc:'Reach level 10.',xp:250,f:s=>PF.level()>=10},
 {id:'golden',ic:'🪑',name:'Golden Parachute',desc:'Unlock the Golden Throne by winning a Grand Prix.',xp:150,f:s=>!!s.pf.un.gold}];
/* ---------- cosmetics (bought with coins; paint / outfit / trail / horn) ---------- */
const COSMETICS={
 paint:[{n:'Factory',c:null,p:0},{n:'Sunset',c:0xe8582c,p:120},{n:'Mint',c:0x2fbf94,p:120},{n:'Grape',c:0x7a4fd0,p:150},{n:'Bubblegum',c:0xff6fae,p:150},{n:'Lemon',c:0xf2d13f,p:150},{n:'Sky',c:0x3d9bff,p:200},{n:'Lava',c:0xd0212b,p:200},{n:'Chrome',c:0xb8c0cc,p:300},{n:'Midnight',c:0x14172a,p:300}],
 outfit:[{n:'Classic',c:null,p:0},{n:'Crimson',c:0xc4283f,p:100},{n:'Teal',c:0x1f9aa8,p:100},{n:'Violet',c:0x7a4fd0,p:140},{n:'Sunny',c:0xf2c21f,p:140},{n:'Noir',c:0x1c1f2b,p:200}],
 trail:[{n:'Default',c:null,p:0},{n:'Cyan',c:[0x52d6ff,0xffffff],p:100},{n:'Pink',c:[0xff5a8a,0xffd9e6],p:100},{n:'Lime',c:[0x9ae62f,0xe9ffb0],p:140},{n:'Rainbow',c:'rainbow',p:260},{n:'Gold',c:[0xffd23f,0xfff2b0],p:200}],
 horn:[{n:'Honk',f:[330,262],t:'sawtooth',em:'HONK!',p:0},{n:'Bicycle bell',f:[2400,3000],t:'sine',em:'RING RING',p:80},{n:'Quack',f:[420,300],t:'square',em:'QUACK!',p:100},{n:'Air horn',f:[466,466],t:'sawtooth',em:'HOOOONK',p:160},{n:'Slide whistle',f:[500,1600],t:'sine',em:'WHEEE',p:120}]};
/* ---------- time-trial lap targets [developer, gold, silver, bronze] per track id and class, derived from the headless bot (t/m3/medals.js) ---------- */
PF.MED={"cubicle-circuit":{"0":[47.58,50.44,54.72,61.86],"1":[40.83,43.28,46.96,53.08],"2":[38.75,41.07,44.56,50.37]},"gridlock-garage":{"0":[47.18,50.01,54.26,61.34],"1":[41.52,44.01,47.74,53.97],"2":[35.5,37.63,40.82,46.15]},"terminal-velocity":{"0":[51.48,54.57,59.21,66.93],"1":[43.72,46.34,50.27,56.83],"2":[38.87,41.2,44.7,50.53]},"downtown-dash":{"0":[43.92,46.55,50.5,57.09],"1":[37.47,39.71,43.09,48.71],"2":[33,34.98,37.95,42.9]},"server-farm":{"0":[46.47,49.25,53.44,60.41],"1":[41.58,44.08,47.82,54.06],"2":[37.78,40.05,43.45,49.12]},"topping-out":{"0":[49.33,52.29,56.73,64.13],"1":[41.38,43.87,47.59,53.8],"2":[37.17,39.4,42.74,48.32]},"lunar-lunchbreak":{"0":[49.27,52.22,56.66,64.05],"1":[40.32,42.74,46.36,52.41],"2":[35.82,37.97,41.19,46.56]},"cloud-nine-skyway":{"0":[47.72,50.58,54.87,62.03],"1":[41.42,43.9,47.63,53.84],"2":[35.08,37.19,40.35,45.61]}};
const MEDAL_NAMES=['None','Bronze','Silver','Gold','Developer'];

/* ---------- save: sanitise + migrate (M2 saves keep working; corrupt values fall back to defaults) ---------- */
const OPT_DEF={music:.5,sfx:.8,voice:.8,gfx:1,laps:3,shake:1,flash:1,hud:1,rm:0,driftToggle:0,autoGas:0,cb:0,cc:0,padLayout:0,padInvert:0,unlockAll:0,hints:1,tags:1};
const pnum=(v,d,a,b)=>typeof v==='number'&&isFinite(v)?clamp(v,a,b):d;
const pisObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
function defPf(){return{v:1,xp:0,coins:0,st:{races:0,wins:0,pod:0,tricks:0,boosts:0,ultra:0,hits:0,dist:0,time:0,laps:0,short:0,pstart:0,online:0,split:0,ghostBeat:0,ttRuns:0,gps:0,chairWin:{},chairUse:{},drvWin:{},drvUse:{}},
 un:{cup1:0,cup2:0,gold:0},cw1:{},cw2:{},ch:{},med:{},own:{paint:[0],outfit:[0],trail:[0],horn:[0]},eq:{paint:0,outfit:0,trail:0,horn:0},seen:{},tutDone:0,mig:0}}
function sanitizeSave(){
 PF.ver0=pisObj(SAVE)?(SAVE.ver|0):0;
 if(!pisObj(SAVE))SAVE={};const D={best:{},lap:{},cups:{},cups2:{},nick:'',opt:{}};for(const k in D)if(typeof SAVE[k]!==typeof D[k]||!SAVE[k]||(k!=='nick'&&!pisObj(SAVE[k])))SAVE[k]=D[k];
 SAVE.nick=String(SAVE.nick||'').slice(0,12);
 const o=SAVE.opt;for(const k in OPT_DEF)o[k]=typeof OPT_DEF[k]==='number'&&typeof o[k]!=='number'?OPT_DEF[k]:o[k];
 for(const k of['music','sfx','voice'])o[k]=pnum(o[k],OPT_DEF[k],0,1);o.gfx=o.gfx?1:0;o.laps=clamp(Math.round(pnum(o.laps,3,1,9)),1,5);o.shake=pnum(o.shake,1,0,1);o.flash=pnum(o.flash,1,0,1);o.hud=pnum(o.hud,1,.8,1.5);
 for(const k of['rm','driftToggle','autoGas','cb','cc','padInvert','unlockAll','hints','tags'])o[k]=o[k]?1:0;o.padLayout=o.padLayout===1?1:0;
 for(const k of['best','lap','cups','cups2'])for(const x in SAVE[k])if(typeof SAVE[k][x]!=='number'||!isFinite(SAVE[k][x]))delete SAVE[k][x];
 SAVE.tut=pisObj(SAVE.tut)?SAVE.tut:{r:0,d:0};SAVE.rec=pisObj(SAVE.rec)?SAVE.rec:{};
 /* profile */
 const fresh=!pisObj(SAVE.pf),P=Object.assign(defPf(),pisObj(SAVE.pf)?SAVE.pf:{});const D2=defPf();
 P.st=Object.assign(D2.st,pisObj(P.st)?P.st:{});for(const k in D2.st)if(typeof D2.st[k]==='number'){P.st[k]=pnum(P.st[k],0,0,1e9)}else if(!pisObj(P.st[k]))P.st[k]={};
 P.un=Object.assign(D2.un,pisObj(P.un)?P.un:{});for(const k of['cw1','cw2','ch','med','seen'])if(!pisObj(P[k]))P[k]={};
 P.xp=pnum(P.xp,0,0,1e9);P.coins=pnum(P.coins,0,0,1e9);P.eq=Object.assign(D2.eq,pisObj(P.eq)?P.eq:{});P.own=Object.assign(D2.own,pisObj(P.own)?P.own:{});
 for(const k in D2.own){if(!Array.isArray(P.own[k]))P.own[k]=[0];P.own[k]=P.own[k].filter(i=>Number.isInteger(i)&&i>=0&&i<COSMETICS[k].length);if(!P.own[k].includes(0))P.own[k].push(0);const e=P.eq[k];if(!Number.isInteger(e)||!P.own[k].includes(e))P.eq[k]=0}
 /* M2 -> M3: trophies earned before the profile existed count as cups finished (and the Golden Throne stays unlocked) */
 if(!P.mig){const t1=Object.keys(SAVE.cups).length>0,t2=Object.keys(SAVE.cups2).length>0;
  if(t1||t2){P.un.cup1=1;P.un.gold=1}if(t2)P.un.cup2=1;
  for(const c in SAVE.cups){if(SAVE.cups[c]===1)P.cw1[c]=1}for(const c in SAVE.cups2){if(SAVE.cups2[c]===1)P.cw2[c]=1}
  const n=Object.keys(SAVE.cups).length+Object.keys(SAVE.cups2).length;P.xp+=n*250;P.coins+=n*120;P.mig=(t1||t2)?2:1}
 SAVE.pf=P;
 /* key bindings: validated in opt.js (needs the action list); keep only well-formed entries here */
 if(!pisObj(SAVE.keys))SAVE.keys={};
 SAVE.ver=Math.max(3,SAVE.ver|0);if(typeof PF.migrate4==='function')PF.migrate4();return SAVE}
sanitizeSave();

/* ---------- level / unlock queries ---------- */
PF.level=(xp)=>{xp=xp==null?SAVE.pf.xp:xp;let L=1;while(L<MAXLVL&&xp>=XP_NEED(L)){xp-=XP_NEED(L);L++}return L};
PF.levelInfo=(xp)=>{xp=xp==null?SAVE.pf.xp:xp;let L=1;while(L<MAXLVL&&xp>=XP_NEED(L)){xp-=XP_NEED(L);L++}return{L,cur:L>=MAXLVL?0:xp,need:L>=MAXLVL?0:XP_NEED(L)}};
PF.ruleOK=(r)=>{const P=SAVE.pf;/*QA*/if(!r||typeof r!=='object')return false;return !!(r.s||(r.l&&PF.level()>=r.l)||(r.cup&&P.un['cup'+r.cup])||(r.gold&&P.un.gold)||(r.ch&&P.ch[r.ch]))};
PF.has=(kind,i)=>{if(SAVE.opt.unlockAll)return true;if(kind==='driver'&&Array.isArray(SAVE.pf.gd)&&SAVE.pf.gd.includes(i))return true;const r=UNLOCKS[kind]&&UNLOCKS[kind][i];return r?PF.ruleOK(r):true};
/* what a screen may offer: split-screen and online never lock anything (friends must not be locked out) */
PF.can=(kind,i)=>PF.has(kind,i)||cfg.mode==='2p'||cfg.mode==='online';
PF.snap=()=>{const s=[];for(const k in UNLOCKS)for(const i in UNLOCKS[k])if(PF.ruleOK(UNLOCKS[k][i]))s.push(k[0]+i);return s};
PF.nameOf=id=>{const k=id[0],i=+id.slice(1);return k==='c'?CHAIRS[i].name:k==='d'?DRIVERS[i].name+' (driver)':TRACKS[i].name+' (track)'};

/* ---------- 0.12.0-cast: roster change migration (save ver 3 -> 4) ----------
   - driver stats: old Dejevan (6) -> Evan (4); every other old driver's count moves to the 'x' (former cast) bucket, so favourites and totals survive
   - records / ghost: chair names renamed (Bdog, Jordan, Gamer Throne), driver Dejevan -> Evan, other old drivers -> 'Former cast'; times are untouched
   - unlocks are rule based, so the new table already opens at least as many drivers as the M3 table did; if a save somehow has fewer, extra drivers are granted (SAVE.pf.gd)
   - challenge 'drivers7' (win with all 7) becomes 'drivers14' and stays earned */
PF.OLD_DRV=['Dana','Kev','Sam','Margo','Lou','Tess','Dejevan'];
PF.CH_RENAME={'Bdog':'The Porcelain Throne','Jordan':'The Open Bar','Gamer Throne':'Redline GX'};
PF.fixCh=n=>PF.CH_RENAME[n]||n;
PF.fixDr=n=>DRIVERS.some(d=>d.name===n)&&!PF.OLD_DRV.includes(n)?n:n==='Dejevan'?'Evan':PF.OLD_DRV.includes(n)?'Former cast':n;
PF.oldDrvCount=(P)=>{const L=PF.level(P.xp);return 3+(P.un.cup1?1:0)+(L>=2?1:0)+(L>=4?1:0)+(P.un.cup2?1:0)};
PF.migrate4=function(){if(PF.ver0>=4&&SAVE.ver>=4)return false;const P=SAVE.pf;if(!P){SAVE.ver=4;return false}
 const S=P.st,fresh=!(S.races>0||Object.keys(SAVE.rec).length);
 for(const k of['drvUse','drvWin']){const o=S[k]||{},n={};let x=0;for(const i in o){const v=+o[i]||0;if(i==='x'){x+=v;continue}if(+i===6){n[4]=(n[4]|0)+v}else if(+i>=0&&+i<7){x+=v}else if(+i<DRIVERS.length&&PF.ver0>=4){n[i]=v}}if(x)n.x=x;S[k]=n}
 const fx=r=>{if(!pisObj(r))return;if(typeof r.ch==='string')r.ch=PF.fixCh(r.ch);if(typeof r.dr==='string')r.dr=PF.fixDr(r.dr)};
 for(const key in SAVE.rec){const r=SAVE.rec[key];if(pisObj(r)){fx(r.race);fx(r.lap);fx(r.tt)}}
 try{const g=PF.gload(),ks=Object.keys(g);if(ks.length){for(const key of ks)fx(g[key]);PF.gsave(g)}}catch(e){}
 if(P.ch.drivers7){if(!P.ch.drivers14)P.ch.drivers14=P.ch.drivers7;delete P.ch.drivers7}
 if(!fresh||P.xp>0){const old=PF.oldDrvCount(P),now=DRIVERS.filter((_,i)=>PF.ruleOK(UNLOCKS.driver[i])).length;
  if(now<old){const have=new Set(DRIVERS.map((_,i)=>i).filter(i=>PF.ruleOK(UNLOCKS.driver[i]))),gd=Array.isArray(P.gd)?P.gd.slice():[];for(let i=0;i<DRIVERS.length&&have.size+gd.length<old;i++)if(!have.has(i)&&!gd.includes(i))gd.push(i);P.gd=gd}}
 SAVE.ver=4;PF.ver0=4;try{save()}catch(e){}return true};
PF.cupOpen=(i)=>!i||PF.has('track',CUPS[i].tracks[0]);

/* ---------- toasts ---------- */
PF.toast=(title,sub,ic,cls)=>{let box=document.getElementById('toasts');if(!box){box=el('div');box.id='toasts';box.setAttribute('aria-live','polite');document.body.append(box)}
 const t=el('div','toast '+(cls||''));t.append(el('i','',ic||'★'),el('div'));t.lastChild.append(el('b','',title),el('span','',sub||''));box.append(t);setTimeout(()=>t.classList.add('out'),3800);setTimeout(()=>t.remove(),4300);PF.toasts.push(title);while(box.children.length>4)box.firstChild.remove()};

/* ---------- XP / coins / challenges ---------- */
PF.addXP=(n,why)=>{const P=SAVE.pf,L0=PF.level();P.xp+=Math.round(n);const L1=PF.level();if(L1>L0){PF.toast('LEVEL '+L1+'!','Keep racing for more unlocks','⭐','lvl');PF.scan()}};
PF.scan=(E)=>{/* evaluate every unearned challenge; E = race summary (or {}) */
 const P=SAVE.pf,ctx={pf:P,R:PF.R||PF.newR(),E:E||{},st:P.st};const out=[];
 for(let pass=0;pass<3;pass++){let any=false;for(const c of CHALLENGES){if(P.ch[c.id])continue;let ok=false;try{ok=!!c.f(ctx)}catch(e){}if(ok){P.ch[c.id]=Date.now();any=true;out.push(c);PF.earnedNow.push(c.id);P.xp+=c.xp;P.coins+=Math.round(c.xp/2);PF.toast(c.name,c.desc+'  +'+c.xp+' XP','🏆','ch')}}if(!any)break}
 PF.unlockToasts();return out};
PF.newUnl=[];
PF.unlockToasts=()=>{const now=PF.snap(),old=PF.lastSnap||[];if(PF.lastSnap){for(const id of now)if(!old.includes(id)){PF.newUnl.push(id);PF.toast('Unlocked: '+PF.nameOf(id),'','🔓','un')}}PF.lastSnap=now};
PF.newR=()=>({wall:0,hits:0,gotHit:0,tricks:0,boosts:0,ultra:0,jamMax:0,chain:0,chainMax:0,chainT:-99,wasLast:false,lapWall:0,cleanLaps:0,laps:[],short:0,jam:{}});
PF.me=()=>views[0]&&views[0].kart;
PF.isMe=k=>!!k&&k===PF.me();

/* ---------- live events (polling + wrappers; no edits inside the sim) ---------- */
(function(){
 const _hk=hitKart;hitKart=function(k,why,mul,by){const r=_hk.apply(this,arguments);if(r&&PF.R&&RC&&!RC.fixed){
   if(by&&by!==k&&PF.isMe(by)){PF.R.hits++;SAVE.pf.st.hits++;if(why==='Paper jam!'){const key=by.slot+':'+Math.floor(raceT/2.5),j=PF.R.jam[key]||(PF.R.jam[key]=new Set);j.add(k.slot);PF.R.jamMax=Math.max(PF.R.jamMax,j.size)}PF.scan()}
   if(PF.isMe(k))PF.R.gotHit++}return r};
 const _po=pushOut;pushOut=function(k,c,lim,dt){if(PF.R&&PF.isMe(k)&&state==='race'){const dx=k.x-c.x,dz=k.z-c.z,d=Math.hypot(dx,dz)||1,vo=(k.vx*dx+k.vz*dz)/d;if(vo>3&&raceT-(PF.R.wallT||-9)>.35){PF.R.wallT=raceT;PF.R.wall++;PF.R.lapWall++}}return _po.apply(this,arguments)};
 const _tl=trickLand;trickLand=function(k){const e0=k.evTrickBoost,n=k.trickN|0;_tl.apply(this,arguments);if(k.evTrickBoost!==e0&&n>0)k.nTr=(k.nTr|0)+n;if(PF.R&&PF.isMe(k)){if(k.evTrickBoost!==e0&&n>0){const R=PF.R;SAVE.pf.st.tricks+=n;R.tricks+=n;R.chain=(raceT-R.chainT<14?R.chain:0)+1;R.chainT=raceT;R.chainMax=Math.max(R.chainMax,R.chain);PF.scan()}else if(n>0||k.evStumble===raceT)PF.R.chain=0}};
 const _sp=startRace0;startRace0=function(rc){_sp.apply(this,arguments);PF.begin(rc)};
})();
function trailCol(k){const e=k.trail;if(!e)return Math.random()<.5?0xffd23f:0xff6a2e;if(e==='rainbow')return new THREE.Color().setHSL((raceT*2+Math.random()*.2)%1,1,.6).getHex();return e[Math.random()<.5?0:1]}
/* the player's cosmetics: the first local kart is built from copies of the driver / chair with the equipped colours (stats and names untouched) */
(function(){const _nk=newKart;newKart=function(slot,dr,ch,ctl,grid,name){let mine=false;if(ctl==='local'&&!(typeof karts!=='undefined'&&karts.some(q=>q.ctl==='local'))&&!(RC&&(RC.fixed||RC.tut&&0))){mine=true;const E=SAVE.pf.eq,pa=COSMETICS.paint[E.paint],ou=COSMETICS.outfit[E.outfit];if(pa&&pa.c!=null)ch=Object.assign({},ch,{color:pa.c});if(ou&&ou.c!=null)dr=Object.assign({},dr,{shirt:ou.c})}
  const k=_nk.call(this,slot,dr,ch,ctl,grid,name);if(mine){const t=COSMETICS.trail[SAVE.pf.eq.trail];k.trail=t&&t.c||null}return k}})();
PF.begin=(rc)=>{HZ.off=0;HZ.tgt=null;HZ.n=0;PF.R=PF.newR();{const m=PF.me();if(m)PF.R.sigPair=sigPair(m.dr,m.ch)}PF.pst=null;PF.ghostBegin(rc);const k=PF.me();if(k){PF.prev={ls:0,dr:k.drifted|0,short:false,lap:0,drl:0}}if(!PF.lastSnap)PF.lastSnap=PF.snap()};
/* ---------- per-step tick (wrapped step) ---------- */
(function(){const _st=step;step=function(dt){_st.apply(this,arguments);if(PF.R)PF.tick(dt)}})();
PF.tick=function(dt){const k=PF.me();if(!k||!RC||RC.fixed)return;const P=SAVE.pf,R=PF.R,pv=PF.prev||(PF.prev={ls:0,dr:k.drifted|0,short:false,lap:0,drl:0});
 if(k.item&&!P.seen[k.item])P.seen[k.item]=1;
 if((state==='race'||state==='done')&&k.lapStart!==pv.ls){const lt=k.lapStart-pv.ls;if(k.maxLap>=2&&lt>3){R.laps.push(lt);P.st.laps++;if(R.lapWall===0)R.cleanLaps++;PF.onLap(k,lt)}pv.ls=k.lapStart;R.lapWall=0}
 if(state==='race'&&!k.finished){P.st.dist+=Math.abs(k.speed)*dt;P.st.time+=dt;
  if(raceT<.25&&k.boost>1.05&&!R.ps){R.ps=1;P.st.pstart++;PF.scan()}
  if(k.drifting)pv.drl=Math.max(pv.drl,k.dCharge>2.5?3:k.dCharge>1.4?2:k.dCharge>.55?1:0);
  if((k.drifted|0)>pv.dr){const lv=pv.drl;pv.dr=k.drifted|0;pv.drl=0;P.st.boosts++;R.boosts++;if(lv>=3){P.st.ultra++;R.ultra++}PF.scan()}
  if(!k.drifting&&!(k.dCharge>0))pv.drl=0;
  if(k.onShort&&!pv.short){P.st.short++;R.short++;if(P.st.short%5===0||P.st.short===10)PF.scan()}pv.short=!!k.onShort;
  if(k.lap<=1&&k.rank===karts.filter(q=>!q.gone).length&&raceT>3&&RC.mode!=='tt'&&karts.length>2)R.wasLast=true}
 PF.ghostTick(k,dt)};

/* ---------- records, medals ---------- */
const trackId=t=>TRACKS[t].id;
PF.recKey=(t,cls)=>trackId(t)+'_'+cls;
PF.medalFor=(t,cls,lap)=>{const m=PF.MED[trackId(t)];const r=m&&m[cls];if(!r)return 0;return lap<=r[0]?4:lap<=r[1]?3:lap<=r[2]?2:lap<=r[3]?1:0};
PF.onLap=(k,lt)=>{/* best lap bookkeeping during the race; ghost + medal are final at race end for TT */
 if(RC.mode==='tt')PF.ghostLap(k,lt)};
PF.recordRace=(L)=>{const out={newBest:false,newLap:false,medal:0,medalNew:false};const k=PF.me();if(!k||RC.online||RC.fixed||RC.tut)return out;const key=PF.recKey(RC.track,RC.cls),rec=SAVE.rec[key]||(SAVE.rec[key]={});
 const info=(t)=>({t:Math.round(t*100)/100,ch:k.ch.name,dr:k.dr.name,laps:RC.laps,d:Date.now()});
 if(k.finished&&RC.mode!=='tt'&&(!rec.race||k.time<rec.race.t)){if(rec.race)out.newBest=true;else out.first=true;rec.race=info(k.time)}
 const bl=k.bestLap;if(bl>3&&(!rec.lap||bl<rec.lap.t)){if(rec.lap)out.newLap=true;rec.lap=Object.assign(info(bl),{laps:undefined})}
 if(RC.mode==='tt'&&bl>3){const m=PF.medalFor(RC.track,RC.cls,bl);out.medal=m;const P=SAVE.pf;if(m>(P.med[key]|0)){P.med[key]=m;out.medalNew=true}
   const tt=rec.tt;if(!tt||bl<tt.t){rec.tt=info(bl);out.ttBest=true}}
 return out};

/* ---------- race end: XP, coins, stats, challenges ---------- */
PF.raceEnd=function(L){/* L = standings array at the moment the results screen opens; called once per race */
 const k=PF.me();const P=SAVE.pf,R=PF.R||PF.newR();if(!k||!RC||RC.fixed||RC.tut)return null;if(RC.pfDone)return RC.pfSum;RC.pfDone=true;
 const place=L.indexOf(k)+1,fin=!!k.finished,nk=L.filter(q=>!q.gone).length,tt=RC.mode==='tt',cm=[.8,1,1.25][RC.cls]||1;
 const fin2=L.filter(q=>q.finished);const gap=fin&&place===1&&fin2.length>1?fin2[1].time-fin2[0].time:null;
 const B=[];let xp=0;const add=(n,t)=>{if(n>0){B.push([t,Math.round(n)]);xp+=n}};
 if(fin)add(30,'Finished the race');
 if(fin&&!tt)add([60,45,35,28,22,18][place-1]||15,'Placed '+place+ord(place));
 if(!tt&&place===1&&fin)add(20,'Victory bonus');
 add(Math.min(R.tricks,12)*8,'Air tricks x'+R.tricks);add(Math.min(R.boosts,15)*4,'Drift boosts x'+R.boosts);add(Math.min(R.hits,8)*10,'Rivals hit x'+R.hits);add(R.cleanLaps*10,'Clean laps x'+R.cleanLaps);
 let base=xp;if(cm!==1&&xp>0){const bonus=base*(cm-1);B.push([CLASSES[RC.cls].name+' class '+(cm>1?'bonus':'adjust'),Math.round(bonus)]);xp+=bonus}
 xp=Math.round(xp);const coins=Math.round(xp*.5);const L0=PF.level();P.xp+=xp;P.coins+=coins;
 const S=P.st,ci=CHAIRS.findIndex(c=>c.name===k.ch.name),di=DRIVERS.findIndex(d=>d.id===k.dr.id);S.races++;
 if(fin&&place===1&&!tt){S.wins++;S.chairWin[ci]=(S.chairWin[ci]|0)+1;S.drvWin[di]=(S.drvWin[di]|0)+1}
 if(fin&&place<=3&&!tt)S.pod++;S.chairUse[ci]=(S.chairUse[ci]|0)+1;S.drvUse[di]=(S.drvUse[di]|0)+1
 if(RC.online&&fin)S.online++;if(RC.mode==='2p'&&fin)S.split++;if(tt)S.ttRuns++;
 if(PF.gBeat){S.ghostBeat++;PF.gBeat=false}
 const rec=PF.recordRace(L);
 const E={finished:fin,place,laps:RC.laps,gap,nk,mode:RC.mode,tt};
 const sum={xp,coins,B,place,fin,rec,lvl0:L0,lvl1:PF.level(),earned:[],tt,R,awards:PF.awards(L)};
 PF.earnedNow=[];PF.newUnl=[];PF.scan(E);sum.earned=PF.earnedNow.slice();if(PF.level()>L0)PF.toast('LEVEL '+PF.level()+'!','New unlocks may be waiting','⭐','lvl');
 PF.unlockToasts();sum.unl=PF.newUnl.slice();RC.pfSum=sum;save();return sum};
PF.gpEnd=(me,cls,cup)=>{/* Grand Prix finished: trophy bookkeeping (the table SAVE.cups is written by d.js) */
 const P=SAVE.pf;P.un['cup'+(cup+1)]=1;if(cup===1)P.un.cup1=1;if(me===1){(cup?P.cw2:P.cw1)[cls]=1;P.un.gold=1}P.st.gps++;
 PF.addXP(me<=3?[0,250,180,120][me]:60);P.coins+=me<=3?[0,200,140,100][me]:40;
 PF.earnedNow=[];PF.scan({});save();return PF.earnedNow.slice()};
/* awards among everybody in the race */
PF.awards=(L)=>{const a=[];const live=L.filter(q=>!q.gone);if(live.length<2)return a;
 const best=(f,thr)=>{let b=null,v=thr-1;for(const q of live){const x=f(q);if(x>v){v=x;b=q}}return b?{k:b,v}:null};
 const t=best(q=>q.nTr||0,1),p=best(q=>q.hd||0,1),d=best(q=>q.drifted||0,2),c=best(q=>-(q.nWall||0),-1e9);
 if(t)a.push(['Most tricks',t.k.name,t.v]);if(p)a.push(['Prank master',p.k.name,p.v]);if(d)a.push(['Drift king',d.k.name,d.v]);
 const fl=live.filter(q=>q.finished).map(q=>q.bestLap).filter(x=>x>3);if(fl.length){const bl=Math.min(...fl),q=live.find(x=>x.bestLap===bl);if(q)a.push(['Fastest lap',q.name,bl])}
 return a};

/* ---------- ghost (Time Trial best lap): 10 Hz samples, quantised, delta-coded Int16, base64 in its own localStorage key ---------- */
const GKEY='swivelgp_ghosts',GDT=.1;
PF.gload=()=>{try{const o=JSON.parse(localStorage.getItem(GKEY)||'{}');return pisObj(o)?o:{}}catch(e){return{}}};
PF.gsave=o=>{try{localStorage.setItem(GKEY,JSON.stringify(o))}catch(e){}};
PF.gpack=(S)=>{/* S: array of [x,z,y,h] floats -> base64 string */
 const n=S.length,a=new Int16Array(n*4);let px=0,pz=0,py=0,ph=0;for(let i=0;i<n;i++){const x=Math.round(S[i][0]*8),z=Math.round(S[i][1]*8),y=Math.round(S[i][2]*8),h=Math.round(angWrap(S[i][3])*5000);a[i*4]=x-px;a[i*4+1]=z-pz;a[i*4+2]=y-py;a[i*4+3]=h-ph;px=x;pz=z;py=y;ph=h}
 const u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)};
PF.gunpack=(b64)=>{try{const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const a=new Int16Array(u.buffer),n=a.length>>2,o=[];let x=0,z=0,y=0,h=0;for(let i=0;i<n;i++){x+=a[i*4];z+=a[i*4+1];y+=a[i*4+2];h+=a[i*4+3];o.push([x/8,z/8,y/8,h/5000])}return o}catch(e){return null}};
function angWrap(a){while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a}
PF.ghostKey=(t,cls)=>trackId(t)+'_'+cls;
PF.ghostBegin=(rc)=>{PF.gcur=null;PF.gt=0;PF.ghost=null;PF.gBeat=false;if(PF.gmesh&&scene){try{scene.remove(PF.gmesh)}catch(e){}}PF.gmesh=null;PF.gmeta=null;
 if(rc.mode!=='tt'||rc.fixed)return;const g=PF.gload()[PF.ghostKey(rc.track,rc.cls)];if(g&&g.d){const S=PF.gunpack(g.d);if(S&&S.length>5){PF.ghost={S,t:g.t,ch:g.ch,dr:g.dr}}}
 PF.gcur=[];PF.gbest=PF.ghost?PF.ghost.t:null};
PF.ghostTick=(k,dt)=>{if(!RC||RC.mode!=='tt'||RC.fixed||state!=='race'||k.finished||k.lap<1)return;
 const lt=raceT-k.lapStart;if(!PF.gcur||PF.gcur.t0!==k.lapStart){PF.gcur=[];PF.gcur.t0=k.lapStart}
 const need=Math.floor(lt/GDT)+1;while(PF.gcur.length<need)PF.gcur.push([k.x,k.z,k.y,k.h]);
 if(PF.ghost&&scene)PF.ghostShow(k,lt)};
PF.ghostLap=(k,lt)=>{/* a lap just closed: PF.gcur (recorded during that lap) is its trace */
 const buf=PF.gcur;if(!buf||buf.length<5)return;const key=PF.ghostKey(RC.track,RC.cls),all=PF.gload();const old=all[key];if(!old||lt<old.t-1e-6){if(old&&PF.ghost)PF.gBeat=true;all[key]={t:Math.round(lt*1000)/1000,ch:k.ch.name,dr:k.dr.name,d:PF.gpack(buf)};PF.gsave(all);PF.gnew=true}
 PF.gcur=[];PF.gcur.t0=k.lapStart};
PF.ghostShow=(k,lt)=>{const G=PF.ghost;if(!G.S.length)return;
 if(!PF.gmesh){const di=Math.max(0,DRIVERS.findIndex(d=>d.name===G.dr)),ci=Math.max(0,CHAIRS.findIndex(c=>c.name===G.ch)),m=makeRacer(DRIVERS[di],CHAIRS[ci]);
  m.traverse(o=>{if(o.isMesh){const ms=Array.isArray(o.material)?o.material:[o.material],c=ms.map(x=>{const y=x.clone();y.transparent=true;y.opacity=.38;y.depthWrite=false;if(y.emissive){y.emissive=new THREE.Color(0x52d6ff);y.emissiveIntensity=.35}return y});o.material=Array.isArray(o.material)?c:c[0];o.castShadow=false;o.renderOrder=5}});
  m.userData.ghost=1;PF.gmesh=m;scene.add(m)}
 const f=lt/GDT,i=Math.floor(f),u=f-i,S=G.S;if(i>=S.length-1){PF.gmesh.visible=false;return}PF.gmesh.visible=true;const a=S[Math.max(0,i)],b=S[Math.min(S.length-1,i+1)];
 const m=PF.gmesh;m.position.set(a[0]+(b[0]-a[0])*u,a[2]+(b[2]-a[2])*u,a[1]+(b[1]-a[1])*u);m.rotation.y=a[3]+angWrap(b[3]-a[3])*u};
PF.ghostPos=(lt)=>{/* pure: interpolated [x,z,y,h] at lap time lt for the loaded ghost (used by tests) */const S=PF.ghost&&PF.ghost.S;if(!S)return null;const f=lt/GDT,i=Math.floor(f),u=f-i;if(i<0||i>=S.length-1)return null;const a=S[i],b=S[i+1];return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,a[3]+angWrap(b[3]-a[3])*u]};

PF.migrate4();/* 0.12.0-cast: roster migration (needs PF.gload / PF.level above) */

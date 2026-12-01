'use strict';
/* ===== Swivel GP — renderer, menus, HUD, race flow ===== */
let renderer=null;
try{if(window.THREE)renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true})}catch(e){}
if(!renderer){$('err').classList.remove('hide');throw new Error('no webgl')}
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
function applyGfx(){renderer.setPixelRatio(SAVE.opt.gfx?Math.min(2,window.devicePixelRatio||1):1);renderer.shadowMap.enabled=!!SAVE.opt.gfx}
applyGfx();

const cfg={mode:'gp',cls:1,d:[0,1],c:[2,0],track:0,si:0};
let GP=null;
const FLOW={gp:['class','char0','chair0','cup'],vs:['class','char0','chair0','track'],tt:['class','char0','chair0','track'],'2p':['class','char0','chair0','char1','chair1','track'],online:['char0','chair0','lobby']};
const UI={cur:'title'};
const unlocked=()=>Object.keys(SAVE.cups).length>0;

/* ---------- menu backdrop ---------- */
const pscene=new THREE.Scene();pscene.background=lin(0x171c30);pscene.fog=new THREE.Fog(lin(0x171c30),14,40);
pscene.add(new THREE.HemisphereLight(lin(0xffffff),lin(0x555577),.8));
const pl=new THREE.DirectionalLight(0xffffff,1.1);pl.position.set(4,9,6);pl.castShadow=true;pl.shadow.mapSize.set(1024,1024);const pc_=pl.shadow.camera;pc_.left=pc_.bottom=-5;pc_.right=pc_.top=5;pscene.add(pl);{const rim=new THREE.DirectionalLight(lin(0x9db4ff),.7);rim.position.set(-5,4,-7);pscene.add(rim);const fill=new THREE.DirectionalLight(lin(0xffe2c0),.45);fill.position.set(-6,3,6);pscene.add(fill)}
const pcam=new THREE.PerspectiveCamera(36,1,.1,100);
const ped=new THREE.Mesh(new THREE.CylinderGeometry(1.7,1.85,.26,56),new THREE.MeshStandardMaterial({color:lin(0x2a3040),roughness:.4,metalness:.35}));ped.position.y=-.13;ped.receiveShadow=true;pscene.add(ped);
const pfl=new THREE.Mesh(new THREE.CircleGeometry(40,40),new THREE.MeshStandardMaterial({color:lin(0x2e3a66),roughness:.6,metalness:.1}));pfl.rotation.x=-Math.PI/2;pfl.position.y=-.3;pfl.receiveShadow=true;pscene.add(pfl);
for(let i=0;i<10;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(4+i*2.6,.05,6,60),MB([0x8a94b0,0x6a7490,0x7fa0b8][i%3],{transparent:true,opacity:.1}));r.rotation.x=Math.PI/2;r.position.y=-.28;pscene.add(r)}
let pmodel=null,pkey='',pT=0;
function setPreview(d,c){const k=d+'_'+c;if(k===pkey)return;pkey=k;if(pmodel){pscene.remove(pmodel);pmodel.traverse(o=>{if(o.geometry)o.geometry.dispose()})}pmodel=makeRacer(DRIVERS[d],CHAIRS[c]);applyEnv(pmodel,!!pscene.environment,.9);pscene.add(pmodel)}
function layoutPreview(){const W=innerWidth,Hh=innerHeight,a=W/Hh,wide=W>940;pcam.aspect=a;pcam.fov=wide?34:40;const vt=Math.tan(pcam.fov*Math.PI/360),H=3.05,cy=1.3,dist=wide?H/(.7*2*vt):H/(.31*2*vt);
  /* model centred in the free right-hand panel on wide screens, in the upper part of the screen on tall ones */
  const dx=wide?.4*dist*vt*a:0,dy=wide?0:.55*dist*vt;pcam.position.set(-dx,cy+(wide?.55:.9)-dy,dist);pcam.lookAt(-dx,cy-dy-.05,0);pcam.updateProjectionMatrix()}

/* ---------- screens ---------- */
function show(name){UI.cur=name;$('ui').dataset.s=name;const s=$('screen');s.innerHTML='';s.className='scr scr-'+name;SCR[name](s);$('ui').classList.remove('hide');const f=s.querySelector('.sel')||s.querySelector('button.card,button.btn');if(f&&!touchMode)f.focus({preventScroll:true})}
function header(s,title,sub){const h=el('div','hd'),b=el('button','bk','◀ Back');b.onclick=()=>{if(AC)sfx.back();goBack()};h.append(b,el('h2','',title));s.append(h);if(sub)s.append(el('p','sub',sub))}
function card(par,cls,onpick,onfocus){const b=el('button','card '+(cls||''));b.onclick=()=>{initAudio();sfx.ok&&AC&&sfx.ok();onpick()};if(onfocus){b.onfocus=onfocus;b.onmouseenter=onfocus}par.append(b);return b}
function startFlow(mode){cfg.mode=mode;cfg.si=0;show(FLOW[mode][0])}
function next(){const f=FLOW[cfg.mode];cfg.si++;if(cfg.si>=f.length)launch();else show(f[cfg.si])}
function goBack(){const c=UI.cur;if(c==='title')return;if(c==='main'){show('title');return}if(c==='lobby')netLeave();const f=FLOW[cfg.mode];if(f&&f.includes(c)&&cfg.si>0){cfg.si--;show(f[cfg.si])}else show('main')}
/* bars show the chair's real multipliers, scaled between the lowest and highest chair for that stat; the number is shown too */
function statBar(l,k,c){const a=CHAIRS.map(x=>x[k]),lo=Math.min(...a),hi=Math.max(...a),v=c[k],w=el('div','st');w.title=l+' '+v.toFixed(2);w.append(el('span','',l+' '+v.toFixed(2)));const b=el('div','bar'),i=el('i');i.style.width=Math.round((.1+.9*(v-lo)/((hi-lo)||1))*100)+'%';b.append(i);w.append(b);return w}
const SCR={
 title(s){setPreview(cfg.d[0],cfg.c[0]);const w=el('div','title');w.append(el('div','logo','SWIVEL GP'),el('div','tagline','Office chair racing'));const b=el('button','btn big','PRESS START');b.onclick=()=>{initAudio();playMusic('menu');if(AC)sfx.ok();show('main')};w.append(b);w.append(el('div','foot','Grand Prix · Split-screen · Online rooms'));s.append(w)},
 main(s){setPreview(cfg.d[0],cfg.c[0]);const h=el('div','hd');h.append(el('h2','','Main Menu'));s.append(h);const g=el('div','col');s.append(g);
  const tro=Object.values(SAVE.cups).map(r=>['🏆','🥈','🥉'][r-1]||'').join(' ');
  [['gp','🏁 Grand Prix','Five races, points for every finish. '+(tro?'Trophies: '+tro:'Win a cup to unlock the Golden Throne.')],['vs','⚡ Quick Race','One race on any track against five rivals.'],['tt','⏱ Time Trial','Just you, three espressos and the clock.'],['2p','👥 2 Players','Split-screen on one keyboard or two gamepads.'],['online','🌐 Online','Race people who have this page open right now.']]
   .forEach(([m,t,d])=>{const c=card(g,'wide',()=>startFlow(m));c.append(el('b','',t),el('small','',d))});
  const r=el('div','row2');g.append(r);const o=card(r,'',()=>show('options'));o.append(el('b','','⚙ Options'));const hw=card(r,'',()=>show('howto'));hw.append(el('b','','❓ How to Play'))},
 class(s){header(s,'Choose a Class',({gp:'Grand Prix',vs:'Quick Race',tt:'Time Trial','2p':'2 Players'})[cfg.mode]);const g=el('div','col');s.append(g);CLASSES.forEach((c,i)=>{const b=card(g,'wide'+(cfg.cls===i?' sel':''),()=>{cfg.cls=i;next()});b.append(el('b','',c.name+(SAVE.cups[i]?'  '+['🏆','🥈','🥉'][SAVE.cups[i]-1]:'')),el('small','',c.desc))})},
 char0(s){charScreen(s,0)},char1(s){charScreen(s,1)},chair0(s){chairScreen(s,0)},chair1(s){chairScreen(s,1)},
 track(s){header(s,'Choose a Track');const g=el('div','grid g2');s.append(g);TRACKS.forEach((t,i)=>{const b=card(g,'trk'+(cfg.track===i?' sel':''),()=>{cfg.track=i;launch()});b.append(trackThumb(t,96));const d=el('div');d.append(el('b','',t.name),el('small','',t.desc));const bt=SAVE.best[i+'_'+cfg.cls+'_'+SAVE.opt.laps];if(bt)d.append(el('em','','Best '+fmt(bt)));b.append(d)})},
 cup(s){header(s,'Office Cup',CLASSES[cfg.cls].name+' class · '+SAVE.opt.laps+' laps each');const g=el('div','grid g3 cupg');s.append(g);TRACKS.forEach((t,i)=>{const b=el('div','card trk v');b.append(trackThumb(t,84),el('b','',(i+1)+'. '+t.name));g.append(b)});const b=el('button','btn big','START GRAND PRIX');b.onclick=()=>{if(AC)sfx.ok();launch()};s.append(b)},
 options(s){header(s,'Options');const g=el('div','col opts');s.append(g);
  const slider=(label,key)=>{const r=el('label','opt');r.append(el('span','',label));const i=el('input');i.type='range';i.min=0;i.max=1;i.step=.05;i.value=SAVE.opt[key];i.oninput=()=>{SAVE.opt[key]=+i.value;initAudio();setVol();save();if(key==='sfx'&&AC)sfx.sel();if(key==='music')playMusic('menu')};r.append(i);g.append(r)};slider('Music','music');slider('Sound effects','sfx');
  const chips=(label,key,opts)=>{const r=el('div','opt');r.append(el('span','',label));const c=el('div','chips');opts.forEach(([v,t])=>{const b=el('button','chip'+(SAVE.opt[key]===v?' on':''),t);b.onclick=()=>{SAVE.opt[key]=v;save();applyGfx();show('options')};c.append(b)});r.append(c);g.append(r)};
  chips('Graphics','gfx',[[1,'High (shadows)'],[0,'Low (faster)']]);chips('Laps per race','laps',[[2,'2'],[3,'3'],[4,'4'],[5,'5']]);
  const rs=el('button','btn alt','Reset saved progress');rs.onclick=()=>{SAVE.best={};SAVE.lap={};SAVE.cups={};save();show('options')};g.append(rs)},
 howto(s){header(s,'How to Play');const g=el('div','how');s.append(g);
  const sec=(t,rows)=>{g.append(el('h3','',t));const u=el('div','rows');rows.forEach(([a,b])=>{const r=el('div');r.append(el('b','',a),el('span','',b));u.append(r)});g.append(u)};
  sec('Controls',[['1 player','W/↑ push · A D / ← → steer · S/↓ brake · Space drift · E or Shift item · R reset · Esc pause'],['2 players','P1: W A S D, Space drift, E item.  P2: arrows, Right Shift drift, Enter item'],['Gamepad','Stick steer · RT or A push · LT brake · RB or X drift · B or Y item'],['Touch','◀ ▶ steer, DRIFT, ITEM. You push automatically.']]);
  sec('Racing',[['Drift','Hold drift while turning. Blue, orange, then pink sparks: release for a bigger boost each tier.'],['Perfect start','Start pushing just as the 1 fades.'],['Track','Orange pads boost, ramps give air (land for a boost), the pale lane is a shortcut.']]);
  sec('Lucky Box items',Object.keys(ITEMS).map(k=>[ITEMS[k].ic+' '+ITEMS[k].name,({coffee:'Speed boost.',coffee3:'Three boosts.',staple:'Fires down the track at whoever is in the way.',plane:'Homes in on the racer ahead of you.',puddle:'Drop it behind you; spins out whoever hits it.',shield:'Blocks one hit.',storm:'Shrinks and slows everyone ahead of you.',audit:'Hunts down first place and blows up on arrival.',star:'Faster and unstoppable for a few seconds.',rocket:'Hop in a runaway mail cart: autopilot, flattens anyone in the way (shorter ride the closer you are to the front).',virus:'Throws fake pop-up windows over every rival ahead. They have to close them.',meeting:'Invites the racer ahead to a meeting. Decline in time or be stopped for a moment.',swap:'Reverses left and right steering for the racer ahead.',notes:'Sticky notes plastered over rivals ahead; a boost blows them off.',drill:'Sprinklers: every other racer loses grip for a few seconds.',poach:'Steals the item held by the racer ahead.',jam:'Fires a fan of five paper sheets down the track.',bungee:'Ties you to the racer ahead and slingshots you toward them.',shred:'Spinning blades for 4 seconds: shreds shots, puddles, walls and toner clouds near you. Each shred gives a small boost. Pranks still get through.',ink:'Drops a toner cloud on the road behind you. Drivers who drive through lose sight of the road for about 2 seconds; steer around it.',wall:'Plants a whiteboard across half the road behind you for 9 seconds. Drive around it. Crunch Time smashes it.',clock:'Everyone else moves in slow motion for 2 seconds. Shields pop instead; Crunch Time ignores it.',run:'Three boost pads appear in your lane just ahead. Rivals can grab them too.',turret:'A stapler turret fires three aimed shots over 3 seconds at the racers ahead.',promo:'Swap places with the racer ahead after a 1.5 second warning both of you can see. A shield or Crunch Time cancels it.',muzak:'Pipes elevator music to every racer ahead: their controls lag for about 2 seconds.'})[k]]))
  sec('Fair play',[['After a hit','You blink and cannot be hit again for a moment. Two hits in a row are shorter.'],['Shields','Bubble Wrap and Feet Up block one hit or prank. After any prank ends you shrug off the next one for a few seconds.'],['Warnings','An orange warning with an arrow shows shots coming from behind. Chair abilities show a bar at the bottom.']])},
 lobby(s){header(s,'Online Race',window.claude?'Everyone needs this page open, signed in, with access to it.':'Create a room, send friends the code, race. Up to 6 players.');const b=el('div','lob');b.id='lob';s.append(b);lobbyRefresh();netInit().then(()=>{NET.tried=true;lobbyRefresh()})},
 gpstand(s){const h=el('div','hd');h.append(el('h2','','Standings after race '+GP.i+' of '+TRACKS.length));s.append(h);const g=el('div','tbl');s.append(g);GP.roster.slice().sort((a,b)=>b.pts-a.pts).forEach((r,i)=>{const d=el('div',r.h>=0?'me':'');d.append(el('span','',(i+1)+ord(i+1)),el('span','',DRIVERS[r.d].name+(r.h>=0?' (you)':'')),el('span','',r.pts+' pts'));g.append(d)});
  const b=el('button','btn big',GP.i<TRACKS.length?'NEXT: '+TRACKS[GP.i].name.toUpperCase():'TROPHY CEREMONY');b.onclick=()=>{if(AC)sfx.ok();if(GP.i<TRACKS.length)startRace({mode:'gp',track:GP.i,cls:GP.cls});else show('gpfinal')};s.append(b)},
 gpfinal(s){playMusic('win');const o=GP.roster.slice().sort((a,b)=>b.pts-a.pts),me=o.findIndex(r=>r.h>=0)+1,first=!unlocked();if(me<=3){if(!SAVE.cups[GP.cls]||me<SAVE.cups[GP.cls])SAVE.cups[GP.cls]=me;save()}
  setPreview(cfg.d[0],cfg.c[0]);const w=el('div','title');w.append(el('div','trophy',me<=3?['🏆','🥈','🥉'][me-1]:'💼'),el('div','logo sm',me===1?'CHAMPION!':me<=3?'ON THE PODIUM':'BACK TO WORK'),el('div','tagline','You finished '+me+ord(me)+' in the Office Cup ('+CLASSES[GP.cls].name+')'));if(me<=3&&first)w.append(el('div','foot','Unlocked: the Golden Throne chair'));const b=el('button','btn big','MAIN MENU');b.onclick=()=>{playMusic('menu');show('main')};w.append(b);s.append(w)}
};
function charScreen(s,p){header(s,(cfg.mode==='2p'?'Player '+(p+1)+': ':'')+'Choose a Driver');const g=el('div','grid g3');s.append(g);DRIVERS.forEach((d,i)=>{const b=card(g,'chr'+(cfg.d[p]===i?' sel':''),()=>{cfg.d[p]=i;next()},()=>setPreview(i,cfg.c[p]));const a=el('div','av');a.style.background=hex(d.shirt);a.textContent=d.name[0];b.append(a,el('b','',d.name),el('span','',d.role),el('em','',d.perk),el('small','',d.desc))});setPreview(cfg.d[p],cfg.c[p])}
function chairScreen(s,p){header(s,(cfg.mode==='2p'?'Player '+(p+1)+': ':'')+'Choose a Chair',CHAIRS.length+' chairs, each with its own ability');const g=el('div','grid g2 chairs');s.append(g);CHAIRS.forEach((c,i)=>{const lock=c.lock&&!unlocked();const b=card(g,'chr'+(cfg.c[p]===i?' sel':'')+(lock?' lock':''),()=>{if(lock)return;cfg.c[p]=i;next()},()=>setPreview(cfg.d[p],i));b.append(el('b','',(lock?'🔒 ':'')+c.name),el('small','',c.desc));const st=el('div','sts');st.append(statBar('Speed','top',c),statBar('Accel','acc',c),statBar('Handling','turn',c),statBar('Drift','drift',c),statBar('Weight','mass',c));b.append(st);const ab=el('div','abil');ab.append(el('em','','★ '+c.abn),el('small','',c.abd));b.append(ab)});if(CHAIRS[cfg.c[p]].lock&&!unlocked())cfg.c[p]=2;setPreview(cfg.d[p],cfg.c[p])}
function lobbyRefresh(){const b=$('lob');if(!b||UI.cur!=='lobby'||state!=='menu')return;b.innerHTML='';
  if(!NET.tried){b.append(el('p','note','Connecting…'));return}
  if(!NET.room){b.append(el('p','note',window.claude?'Online rooms aren\'t available in this view. They work when the page is opened from its shared link by signed-in people it has been shared with. Split-screen 2 Players works everywhere.':'Online rooms couldn\'t start in this browser (the connection library didn\'t load, or direct connections are blocked). Split-screen 2 Players still works.'));return}
  if(!NET.nr){const f=el('div','col');const n=el('input','inp');n.placeholder='Your name';n.maxLength=12;n.value=SAVE.nick||'';n.oninput=()=>{SAVE.nick=n.value;save()};
    const c=el('input','inp');c.placeholder='Room code';c.maxLength=8;const j=el('button','btn','JOIN ROOM');j.onclick=async()=>{if(!c.value.trim())return;j.disabled=true;await netJoin(c.value,'join');lobbyRefresh()};
    const m=el('button','btn alt','CREATE A NEW ROOM');m.onclick=async()=>{const L='abcdefghjkmnpqrstuvwxyz';let code='';for(let i=0;i<4;i++)code+=L[Math.floor(Math.random()*L.length)];m.disabled=true;await netJoin(code,'create');lobbyRefresh()};
    f.append(el('label','lbl','Name'),n,el('label','lbl','Have a code from a friend?'),c,j,el('div','or','or'),m);if(NET.err)f.append(el('p','note',NET.err));b.append(f);return}
  const host=netIsHost(),hp=NET.list[0],hs=host?NET.set:(hp&&hp.presence.set&&typeof hp.presence.set==='object'?hp.presence.set:NET.set),set={t:clamp(hs.t|0,0,TRACKS.length-1),cls:clamp(hs.cls|0,0,2),laps:clamp(hs.laps|0,1,5),bots:hs.bots?1:0};
  const top=el('div','code');top.append(el('span','','Room code'),el('b','',NET.code.toUpperCase()),el('small','',NET.room&&NET.room.standalone?'Share this code. Friends pick Online, type it and press Join. Keep this tab open: the room lives on the host.':'Share this code. Everyone joins it from the Online menu.'));b.append(top);
  const pl=el('div','tbl');NET.list.forEach((p,i)=>{const r=el('div',p.peer===NET.me?'me':''),a=el('i','dot');a.style.background=hex(DRIVERS[clamp(p.presence.d|0,0,5)].shirt);const nm=el('span');nm.append(a,document.createTextNode(cleanNick(p.presence.nick)));r.append(el('span','',i===0?'HOST':''),nm,el('span','',p.presence.st==='race'?'racing':p.peer===NET.me?'you':'ready'));pl.append(r)});b.append(pl);
  const chips=(label,key,opts)=>{const r=el('div','opt');r.append(el('span','',label));const c=el('div','chips');opts.forEach(([v,t])=>{const x=el('button','chip'+(set[key]===v?' on':''),t);x.disabled=!host;x.onclick=()=>{NET.set[key]=v;netLobbyPres();lobbyRefresh()};c.append(x)});r.append(c);b.append(r)};
  chips('Track','t',TRACKS.map((t,i)=>[i,t.name]));chips('Class','cls',CLASSES.map((c,i)=>[i,c.name]));chips('Laps','laps',[[2,'2'],[3,'3'],[4,'4'],[5,'5']]);chips('CPU rivals','bots',[[1,'Fill the grid'],[0,'Humans only']]);
  if(host){const st=el('button','btn big','START RACE');st.onclick=()=>{initAudio();netHostStart()};b.append(st)}else b.append(el('p','note','Waiting for the host to start…'))}

/* ---------- HUD ---------- */
const HUDT='<div class="lap">LAP <b></b></div><div class="time"></div><div class="blap"></div><div class="item"><span></span></div><div class="itemn"></div><div class="pos"><span></span><sup></sup></div><div class="dm"><i></i></div><div class="spd"><b>0</b>km/h</div><div class="msg"></div><div class="warn"></div><div class="inc"></div><div class="sl"></div><div class="flash"></div><div class="fxl"></div><div class="abr"><i></i><span></span></div><div class="tip"></div><div class="call"></div>';
function addView(k){const v={i:views.length,kart:k,cam:new THREE.PerspectiveCamera(70,1,.3,2600),camH:k.h,orbit:0,shake:0,msgT:0,warnT:0,fxT:0};k.view=v;k.ctl='local';views.push(v);return v}
function layoutViews(){const W=$('views');W.innerHTML='';const two=views.length>1;views.forEach((v,i)=>{v.rect=two?{x:0,y:i===0?.5:0,w:1,h:.5}:{x:0,y:0,w:1,h:1};const d=el('div','vh'+(two?' half':''));d.style.top=two&&i===1?'50%':'0';d.style.height=two?'50%':'100%';d.innerHTML=HUDT;W.append(d);v.el=d;const q=c=>d.querySelector(c);v.h={lap:q('.lap b'),time:q('.time'),blap:q('.blap'),item:q('.item span'),itemn:q('.itemn'),pos:q('.pos span'),sup:q('.pos sup'),dm:q('.dm i'),spd:q('.spd b'),msg:q('.msg'),warn:q('.warn'),sl:q('.sl'),flash:q('.flash'),fxl:q('.fxl'),inc:q('.inc'),abr:q('.abr'),abi:q('.abr i'),abs:q('.abr span'),tip:q('.tip'),call:q('.call')};v.cam.aspect=innerWidth/(innerHeight*(two?.5:1));v.cam.updateProjectionMatrix()});$('split').classList.toggle('hide',!two)}
function viewSay(v,t){v.h.msg.textContent=t;v.h.msg.style.opacity=1;v.msgT=1.5}
function viewFx(v,type){const h=v.h;if(type==='hit'){h.flash.className='flash hitf';v.shake=.6;setTimeout(()=>h.flash.className='flash',400)}
  else if(type==='storm'){h.flash.className='flash stormf';for(let i=0;i<16;i++){const e=el('span','mail',['✉️','📧','📨'][i%3]);e.style.left=Math.random()*100+'%';e.style.animationDelay=Math.random()*1.6+'s';e.style.fontSize=24+Math.random()*40+'px';h.fxl.append(e)}setTimeout(()=>{h.flash.className='flash';h.fxl.innerHTML=''},3400)}
  else if(type==='star'){h.flash.className='flash starf';setTimeout(()=>h.flash.className='flash',6500)}
  else if(type==='audit'){h.warn.textContent='⚠ AUDIT INCOMING ⚠';v.warnT=3;if(AC){tone(900,.15,'square',.08);tone(900,.15,'square',.08,0,AC.currentTime+.3)}}}
/* ---------- prank-item overlays: DOM only, always inside the victim's own view (half) ---------- */
const POPT=[["You've won a free stapler!","Click here to claim"],['Printer needs your attention','Toner low: 3%'],['Update 1 of 847','Restart required'],['Reply-all storm detected','47 unread messages'],['Your cubicle lease is expiring','Renew for $0.99'],['Low disk space','Cleaning... 0%'],['Syncing 14,203 sticky notes','Please wait'],['Meeting moved to 7:00 AM','Accept / Decline']];
function viewPops(v){return v.pops&&v.pops.length}
function viewPopClose(v){const p=v.pops.pop();if(p)p.el.remove()}
function closePopEl(v,p){const i=v.pops.indexOf(p);if(i>=0)v.pops.splice(i,1);p.el.remove()}
function popClear(v,type){if(type==='notes'&&v.notes){for(const n of v.notes)n.el.remove();v.notes=[]}
  if(type==='meeting'&&v.meetEl){v.meetEl.remove();v.meetEl=null}
  if(type==='virus'&&v.pops){for(const p of v.pops)p.el.remove();v.pops=[]}}
function popFx(v,type){if(!v||!v.el)return;const k=v.kart;
  if(type==='virus'){v.pops=v.pops||[];const n=4+Math.floor(Math.random()*3);for(let i=0;i<n;i++){const T=POPT[Math.floor(Math.random()*POPT.length)],d=el('div','pop'),tb=el('div','pt'),x=el('button','px','x'),bd=el('div','pb');x.setAttribute('aria-label','Close');tb.append(el('span','',T[0].length>22?'System Alert':T[0].slice(0,18)),x);bd.append(el('i','','!'),el('p','',T[0]),el('u','',T[1]));d.append(tb,bd);d.style.left=(4+Math.random()*60)+'%';d.style.top=(12+Math.random()*50)+'%';
      const p={el:d,t:4.6+Math.random()*.4};x.onclick=x.ontouchend=ev=>{ev.preventDefault();ev.stopPropagation();closePopEl(v,p)};d.onpointerdown=ev=>ev.stopPropagation();v.pops.push(p);v.el.append(d);{const W=v.el.clientWidth,w=d.offsetWidth;if(W>0&&w>0)d.style.left=Math.max(2,Math.min(W-w-2,W*parseFloat(d.style.left)/100))+'px'}}
    viewSay(v,'POP-UPS! Close them (X or item key)')}
  else if(type==='meeting'){if(v.meetEl)v.meetEl.remove();const c=el('div','meet'),b=el('button','btn','Decline');b.onclick=ev=>{ev.stopPropagation();declineMeet(k)};c.append(el('b','','Mandatory Meeting'),el('span','','Q4 Synergy Sync. Starts in'),el('div','mc','3'),b,el('small','','or press Brake'));v.el.append(c);v.meetEl=c}
  else if(type==='notes'){v.notes=v.notes||[];const n=6+Math.floor(Math.random()*3),cols=['#f4dc5a','#f2d13f','#f7e77a'];for(let i=0;i<n;i++){const d=el('div','note2');d.style.left=(2+Math.random()*80)+'%';d.style.top=(6+Math.random()*68)+'%';d.style.background=cols[i%3];d.style.transform='rotate('+((Math.random()-.5)*34)+'deg)';d.textContent=['Call Gary','TPS report','Buy milk','Fix printer','Pass code: 1234','Q4!!','Ask HR','Lunch?'][i%8];v.notes.push({el:d,t:.5+(i+1)*3.4/n});v.el.append(d)}}
  else if(type==='drill'){v.h.flash.className='flash drillf';const s=el('div','streaks');v.h.fxl.append(s);v.streak=s;viewSay(v,'FIRE DRILL!')}
  else if(type==='ink'){if(v.inkEl)v.inkEl.remove();const e=el('div','inkfx');v.el.prepend(e);v.inkEl=e}
  else if(type==='clock'){if(v.clkEl)v.clkEl.remove();const e=el('div','clockfx');e.append(el('b','','⏰ OVERTIME'));v.el.prepend(e);v.clkEl=e}
  else if(type==='muzak'){if(v.muzEl)v.muzEl.remove();const e=el('div','muzfx');v.el.prepend(e);v.muzEl=e;v.muzT=0}}
function popTick(v,dt){const k=v.kart;
  if(v.pops)for(let i=v.pops.length-1;i>=0;i--){const p=v.pops[i];p.t-=dt;if(p.t<=0)closePopEl(v,p)}
  if(v.notes&&v.notes.length){for(let i=v.notes.length-1;i>=0;i--){const n=v.notes[i];n.t-=dt;if(n.t<=0){n.el.classList.add('peel');const e=n.el;setTimeout(()=>e.remove(),420);v.notes.splice(i,1)}}}
  if(v.meetEl){if(k.meet>0)v.meetEl.querySelector('.mc').textContent=Math.ceil(k.meet);else{v.meetEl.remove();v.meetEl=null}}
  if(v.streak&&k.drill<=0){v.streak.remove();v.streak=null;v.h.flash.className='flash'}
  if(v.inkEl){if(k.inkT>0)v.inkEl.style.opacity=clamp(k.inkT/.5,0,1);else{v.inkEl.remove();v.inkEl=null}}
  if(v.clkEl&&!(k.tslow>0)){v.clkEl.remove();v.clkEl=null}
  if(v.muzEl){if(k.lag>0){v.muzT-=dt;if(v.muzT<=0){v.muzT=.35;const n=el('span','',['♪','♫','🎵'][Math.floor(Math.random()*3)]);n.style.left=Math.random()*90+'%';v.muzEl.append(n);setTimeout(()=>n.remove(),2000)}}else{v.muzEl.remove();v.muzEl=null}}}
let resT=0;
/* roulette: a random icon every ~85 ms with no immediate repeat; the real item is drawn the moment the reel stops */
function rouletteIcon(v){const now=performance.now();if(!v.rI||now>v.rT){const names=Object.keys(ITEMS);let n;do{n=names[Math.floor(Math.random()*names.length)]}while(n===v.rI&&names.length>1);v.rI=n;v.rT=now+85}return ITEMS[v.rI].ic}
function warnText(k){return k.promoT>0?'📈 PROMOTION FOR '+(k.promoWith?k.promoWith.name:'?')+' IN '+k.promoT.toFixed(1):k.promo?'📈 PROMOTING '+k.promo.tg.name+' IN '+Math.max(0,k.promo.t).toFixed(1):k.swap>0?'CONTROLS REVERSED!':k.lag>0?'♪ LAGGY CONTROLS':k.clockOwn>0?'⏰ OVERTIME!':k.wrong>1?'WRONG WAY':''}
const PSPD={plane:52,audit:72,cannon:78,staple:60,jam:60};
function incomingText(k){if(!TR||k.finished)return'';const N=TR.N,lat=k.onShort?0:latOf(k);let best=null,bt=3.2;
  for(const p of projs){if(p.owner===k)continue;const d=((k.idx-p.fi)%N+N)%N;if(d<2||d>70)continue;if(!(p.tg===k||Math.abs(p.lat-lat)<3.4))continue;const rel=((PSPD[p.type]||60)*spMul-Math.max(0,k.speed))/TR.sp;if(rel<=0)continue;const t=d/rel;if(t<bt){bt=t;best=p}}
  if(!best)return'';const an=angd(Math.atan2(best.x-k.x,best.z-k.z),k.h),ar=Math.abs(an)>2.2?'⬇':an>0?'⬋':'⬊';return'⚠ '+ar+' '+(best.type==='audit'?'AUDIT':best.type==='cannon'?'CANNONBALL':best.type==='plane'?'PAPER PLANE':'INCOMING')+' '+ar}
function ctlText(v){if(views.length>1)return v.i===0?'P1: W A S D · Space drift · E item':'P2: arrows · Right Shift drift · Enter item';return touchMode?'◀ ▶ steer · tap DRIFT in turns · tap ITEM':'W/↑ push · A D steer · Space drift · E item'}
function driftText(v){return views.length>1?(v.i===0?'Hold Space through a turn, then let go for a boost':'Hold Right Shift through a turn, then let go for a boost'):touchMode?'Hold DRIFT through a turn, then let go for a boost':'Hold Space through a turn, then let go for a boost'}
function rankCall(v,a,b){const h=v.h,o=karts.find(x=>x.rank===(b<a?b+1:b-1)&&x!==v.kart);h.call.className='call'+(b<a?'':' dn');h.call.textContent=b===1?'▲ You lead!':b<a?'▲ Passed '+(o?o.name:'a rival')+' · '+b+ord(b):'▼ '+(o?o.name:'Rival')+' passed you · '+b+ord(b);h.call.style.opacity=1;v.callT=1.6}
function hudExtra(v,dt){const k=v.kart,h=v.h,ab=k.st.ab;
  let on=false,fill=0,txt='',rdy=false;
  if(k.abMax&&(ab==='flush'||ab==='openbar'||ab==='broadside')){on=true;fill=1-clamp(k.abT/k.abMax,0,1);rdy=k.abT<1.2;txt=k.ch.abn+(rdy?' · READY':'')}
  else if(ab==='feetup'){on=true;if(k.shield>0&&k.feet){fill=clamp(k.shield/7,0,1);txt='Feet Up: shield on (slower)';rdy=true}else{fill=1-clamp(k.abT/k.abMax,0,1);rdy=k.abT<1.2;txt='Feet Up'+(rdy?' · READY':'')}}
  else if(ab==='slip'){on=true;fill=k.slipT||0;rdy=!!k.slipOn;txt=rdy?'SLIPSTREAM!':'Slipstream: tuck behind a racer'}
  h.abr.classList.toggle('on',on&&!k.finished);h.abr.classList.toggle('rdy',rdy);if(on){h.abi.style.width=Math.round(fill*100)+'%';if(h.abs.textContent!==txt)h.abs.textContent=txt}
  const inc=incomingText(k);if(h.inc.textContent!==inc)h.inc.textContent=inc;
  if(v.callT>0){v.callT-=dt;if(v.callT<=0)h.call.style.opacity=0}
  const T=SAVE.tut||(SAVE.tut={r:0,d:0});let tip='';
  if(k.drifted>0&&!T.d){T.d=1;save()}
  if(!k.finished&&!RC.fixed&&(state==='race'||state==='count')){if(k.drifting&&!T.d)tip='Keep holding... let go when the sparks turn blue, orange or pink';else if((T.r|0)<=2&&raceT<(state==='count'?99:9))tip=ctlText(v);else if(!T.d&&state==='race'&&raceT>8&&!k.drifting&&k.speed>10)tip=driftText(v)}
  if(h.tip.textContent!==tip){h.tip.textContent=tip;h.tip.classList.toggle('on',!!tip)}}
function hudUpdate(dt){const names=Object.keys(ITEMS);
  for(const v of views){popTick(v,dt);const k=v.kart,h=v.h;h.pos.textContent=k.rank;h.sup.textContent=ord(k.rank);h.lap.textContent=clamp(k.lap,1,RC.laps)+'/'+RC.laps;h.time.textContent=fmt(k.finished?k.time:Math.max(raceT,.001));h.blap.textContent=k.bestLap?'Best lap '+fmt(k.bestLap):'';h.spd.textContent=Math.round(Math.abs(k.speed)*3.1);
    h.item.textContent=k.roul>0?rouletteIcon(v):k.item?(k.item==='coffee'&&k.stock>0?'☕×'+(k.stock+1):ITEMS[k.item].ic):'';h.itemn.textContent=k.item&&k.roul<=0?ITEMS[k.item].name+(k.item2?'  +'+ITEMS[k.item2].ic:''):'';
    const f=h.dm;if(k.drifting){const c=k.dCharge;f.style.width=clamp(c/2.5,0,1)*100+'%';f.style.background=c>2.5?'#ff4dd8':c>1.4?'#ff9d2e':c>.55?'#4db8ff':'#9aa3b5'}else if(k.boost>0){f.style.width=clamp(k.boost/2.2,0,1)*100+'%';f.style.background='#ffd23f'}else f.style.width='0';
    h.sl.style.opacity=k.boost>0||k.star>0?1:0;
    if(v.msgT>0){v.msgT-=dt;if(v.msgT<=0)h.msg.style.opacity=0}
    if(v.warnT>0){v.warnT-=dt;if(v.warnT<=0)h.warn.textContent=''}else h.warn.textContent=warnText(k);hudExtra(v,dt)}
  const g=$('map').getContext('2d');g.clearRect(0,0,280,280);g.drawImage(mapBg,0,0);for(const o of karts){if(o.view||o.gone)continue;const q=mapTf(o.x,o.z);g.fillStyle=hex(o.dr.shirt);g.beginPath();g.arc(q[0],q[1],6,0,7);g.fill()}
  for(const v of views){const q=mapTf(v.kart.x,v.kart.z);g.fillStyle=v.i?'#7fd6ff':'#ffd23f';g.strokeStyle='#10131c';g.lineWidth=3;g.beginPath();g.arc(q[0],q[1],9,0,7);g.fill();g.stroke()}
  if(RC.online&&resultsOpen()){resT-=dt;if(resT<=0){resT=.5;fillResults()}}}

/* ---------- race flow ---------- */
function disposeScene(){if(!scene)return;const gcs=new Set(Object.values(_gc)),mcs=new Set(Object.values(_mc));scene.traverse(o=>{if(o.skeleton&&o.skeleton.dispose)o.skeleton.dispose();if(o.geometry&&!o.geometry.userData.keep&&!gcs.has(o.geometry))o.geometry.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){if(mcs.has(m)||m.userData.keep)continue;if(m.map&&m.map!==partTex&&!m.map.keep)m.map.dispose();m.dispose()}}});scene=null;GFX.curLib=null}
function launch(){if(cfg.mode==='gp'){const others=DRIVERS.map((d,i)=>i).filter(i=>i!==cfg.d[0]);GP={i:0,cls:cfg.cls,roster:others.slice(0,5).map((d,i)=>({d,c:AIC[(i*2+cfg.c[0]+1)%AIC.length],h:-1,pts:0})).concat([{d:cfg.d[0],c:cfg.c[0],h:0,pts:0}])};startRace({mode:'gp',track:0,cls:cfg.cls})}
  else startRace({mode:cfg.mode,track:cfg.track,cls:cfg.cls})}
/* assets for the track's theme (HDR, PBR textures, GLB props) are fetched first; every failure just falls back to the procedural look */
function startRace(rc){const th=TRACKS[rc.track].theme;if(GFX.ready(th)){startRace0(rc);return}
  if(GFX.pending)return;GFX.pending=rc;$('loading').classList.remove('hide');
  GFX.load(th).then(()=>{GFX.pending=null;$('loading').classList.add('hide');startRace0(rc)})}
function startRace0(rc){
  initAudio();RC=rc;window.POSTON=!!SAVE.opt.gfx&&rc.mode!=='2p'&&typeof THREE.EffectComposer==='function';rc.laps=rc.laps||SAVE.opt.laps;disposeScene();karts=[];projs=[];puddles=[];parts=[];views=[];itemWorldReset();
  buildWorld(TRACKS[rc.track],SAVE.opt.gfx);spMul=CLASSES[rc.cls].sp;aiBase=CLASSES[rc.cls].ai;
  const mk=(d,c,ctl,name)=>{const s=karts.length,k=newKart(s,DRIVERS[d],CHAIRS[c],ctl,s,name);karts.push(k);return k};
  if(rc.online){NET.st='race';NET.ev=[];NET.seen={};rc.roster.forEach(peer=>{const p=netPeer(peer),pr=p?p.presence:{},me=peer===NET.me,k=mk(clamp(pr.d|0,0,5),clamp(pr.c|0,0,CHAIRS.length-1),'remote',cleanNick(me?SAVE.nick:pr.nick));k.peer=peer;if(me)addView(k)});for(let j=0;j<rc.bots;j++){const k=mk((rc.id+j)%6,AIC[(rc.id+j*2)%AIC.length],'ai');k.bot=true;k.name='CPU '+k.dr.name}netSend(1)}
  else if(rc.mode==='tt'){const k=mk(cfg.d[0],cfg.c[0],'local');k.item='coffee';k.stock=2;addView(k)}
  else if(rc.mode==='gp'){for(const r of GP.roster){const k=mk(r.d,r.c,'ai');k.gp=r;if(r.h>=0)addView(k)}}
  else if(rc.fixed){rc.fixed.forEach(f=>mk(f[0],f[1],'ai'))}/* test/sim hook: explicit [driver,chair] list, all AI, no views */
  else{const hum=rc.mode==='2p'?2:1,used=cfg.d.slice(0,hum),others=DRIVERS.map((d,i)=>i).filter(i=>!used.includes(i));for(let i=0;i<NR-hum;i++)mk(others[i%others.length],AIC[(i*3+cfg.c[0]+1)%AIC.length],'ai');for(let p=0;p<hum;p++){const k=mk(cfg.d[p],cfg.c[p],'local',hum>1?'P'+(p+1)+' '+DRIVERS[cfg.d[p]].name:null);addView(k)}}
  raceT=0;cd=3.6;doneT=0;startGas=[-1,-1];paused=false;state='count';
  ['ui','results','pause'].forEach(i=>$(i).classList.add('hide'));$('ghud').classList.remove('hide');$('touch').classList.toggle('hide',!(touchMode&&views.length===1));$('count').textContent='3';
  for(const k of karts){const m=k.sh.material;m.map=GFX.blob();m.opacity=SAVE.opt.gfx?.42:.6;m.needsUpdate=true;k.sh.visible=true}
  applyEnv(scene,TR.envOn,TR.envI);
  if(!rc.fixed&&views.length){SAVE.tut=Object.assign({r:0,d:0},SAVE.tut);SAVE.tut.r=(SAVE.tut.r|0)+1;save()}
  layoutViews();for(const v of views)updateCam(v,1);for(const k of karts)kartVisual(k,.016);onResize();playMusic(TRACKS[rc.track].song);
}
function toMenu(scr){state='menu';paused=false;['ghud','touch','results','pause'].forEach(i=>$(i).classList.add('hide'));$('views').innerHTML='';$('split').classList.add('hide');if(AC){rollG.gain.value=0;sqG.gain.value=0}disposeScene();pkey='';playMusic('menu');
  if(RC&&RC.online){NET.st='lobby';NET.race=null;cfg.mode='online';cfg.si=2;if(NET.nr)netLobbyPres();show('lobby')}else show(scr||'main');onResize()}
function togglePause(){if(state!=='race'&&state!=='count')return;paused=!paused;$('pause').classList.toggle('hide',!paused);$('restart').classList.toggle('hide',!!RC.online||RC.mode==='gp');$('ptitle').textContent=RC.online?'MENU':'PAUSED';if(AC&&paused&&!RC.online){rollG.gain.value=0;sqG.gain.value=0}}
function onViewFinish(v){const k=v.kart;if(AC)sfx.fin();const r=standings().indexOf(k)+1;viewSay(v,r===1?'YOU WIN!':'Finished '+r+ord(r)+'!');if(views.every(x=>x.kart.finished)){state='done';doneT=2.8;MUS.rate=1}}
const resultsOpen=()=>!$('results').classList.contains('hide');
function fillResults(){const L=standings(),N=TR.N,l=$('rl');l.innerHTML='';let est=raceT;
  L.forEach((k,i)=>{let t=k.finished?fmt(k.time):k.gone?'left':'—';if(!RC.online&&!k.finished){est=Math.max(est+.4,raceT+((RC.laps+1)*N-k.prog)*TR.sp/(BASE*spMul*.92));t=fmt(est)}
    const d=el('div',k.view?'me':'');d.append(el('span','',(i+1)+ord(i+1)),el('span','',k.name+(k.view&&views.length===1?' (you)':'')+' · '+k.ch.name),el('span','',t+(RC.mode==='gp'?'  +'+POINTS[i]:'')));l.append(d)});return L}
function showResults(){const L=fillResults(),me=views[0].kart,place=L.indexOf(me)+1;let note=TRACKS[RC.track].name+' · '+CLASSES[RC.cls].name;
  if(!RC.online)for(const v of views){const k=v.kart,key=RC.track+'_'+RC.cls+'_'+RC.laps;if(k.finished&&(!SAVE.best[key]||k.time<SAVE.best[key])){SAVE.best[key]=k.time;note+=' — new best time!'}}save();
  if(RC.mode==='gp'&&!RC.scored){RC.scored=true;L.forEach((k,i)=>{if(k.gp)k.gp.pts+=POINTS[i]||0});GP.i++}
  $('rh').textContent=RC.mode==='tt'?fmt(me.time):views.length>1?(L[0].view?L[0].name+' WINS!':'FINISH'):place===1?'YOU WIN!':place<=3?'PODIUM!':'FINISH';$('rb').textContent=note+(me.bestLap?' · best lap '+fmt(me.bestLap):'');
  const B=$('rbtn');B.innerHTML='';const btn=(t,cls,f)=>{const b=el('button','btn '+cls,t);b.onclick=()=>{if(AC)sfx.ok();f()};B.append(b)};
  if(RC.mode==='gp')btn('CONTINUE','',()=>toMenu('gpstand'));else if(RC.online)btn('BACK TO LOBBY','',()=>toMenu());else{btn('RACE AGAIN','',()=>startRace({mode:RC.mode,track:RC.track,cls:RC.cls}));btn('CHANGE TRACK','alt',()=>{cfg.si=FLOW[cfg.mode].length-1;toMenu('track')});btn('MAIN MENU','alt',()=>toMenu('main'))}
  $('results').classList.remove('hide');$('touch').classList.add('hide');const f=B.querySelector('button');if(f&&!touchMode)f.focus()}

/* ---------- input wiring ---------- */
function focusMove(dx,dy){const L=[...document.querySelectorAll('#ui:not(.hide) button:not(:disabled),#ui:not(.hide) input,#results:not(.hide) button,#pause:not(.hide) button')].filter(e=>e.offsetParent);if(!L.length)return;const a=document.activeElement;if(!L.includes(a)){L[0].focus();return}
  const r=a.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,bd=1e9;for(const e of L){if(e===a)continue;const q=e.getBoundingClientRect(),ex=q.left+q.width/2-cx,ey=q.top+q.height/2-cy,along=ex*dx+ey*dy,across=Math.abs(ex*dy)+Math.abs(ey*dx);if(along<8)continue;const d=along+across*2.5;if(d<bd){bd=d;best=e}}if(best){best.focus();best.scrollIntoView({block:'nearest'});if(AC)sfx.sel()}}
addEventListener('keydown',e=>{K[e.code]=true;const menu=state==='menu'||paused||resultsOpen(),typing=e.target&&e.target.tagName==='INPUT'&&e.target.type!=='range';
  if(menu&&!typing){const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.code];if(m){e.preventDefault();focusMove(m[0],m[1])}if(e.code==='Escape'){if(paused)togglePause();else if(state==='menu'){if(AC)sfx.back();goBack()}}return}
  if(state!=='menu'){if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter','Slash'].includes(e.code))e.preventDefault();if(e.code==='Escape'||e.code==='KeyP')togglePause();if(state==='race'&&!paused){if(e.code==='KeyR'&&views[0]&&!views[0].kart.finished)resetToTrack(views[0].kart);if(e.code==='Backslash'&&views[1]&&!views[1].kart.finished)resetToTrack(views[1].kart)}}});
addEventListener('keyup',e=>{K[e.code]=false});addEventListener('blur',()=>{for(const c in K)K[c]=false});
[['tl','l'],['tr','r'],['td','d'],['ti','i'],['tk','b']].forEach(([id,f])=>{const e=$(id),on=ev=>{ev.preventDefault();Tc[f]=true;e.classList.add('dn')},off=ev=>{ev.preventDefault();Tc[f]=false;e.classList.remove('dn')};e.addEventListener('pointerdown',on);e.addEventListener('pointerup',off);e.addEventListener('pointercancel',off);e.addEventListener('pointerleave',off)});
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touchMode){touchMode=true;if(state!=='menu'&&views.length===1)$('touch').classList.remove('hide')}},true);
try{if(matchMedia('(pointer:coarse)').matches)touchMode=true}catch(e){}
setInterval(()=>document.body.classList.toggle('tch',!!touchMode),500);
$('resume').onclick=togglePause;$('pausb').onclick=togglePause;$('quit').onclick=()=>toMenu('main');$('restart').onclick=()=>startRace({mode:RC.mode,track:RC.track,cls:RC.cls});
let gpPrev={};
function menuPad(){const gp=gpad(0);if(!gp)return;const B=i=>gp.buttons[i]&&gp.buttons[i].pressed,ax=gp.axes[0]||0,ay=gp.axes[1]||0,now={l:B(14)||ax<-.6,r:B(15)||ax>.6,u:B(12)||ay<-.6,d:B(13)||ay>.6,a:B(0),b:B(1),s:B(9)};
  const menu=state==='menu'||paused||resultsOpen();if(menu){if(now.l&&!gpPrev.l)focusMove(-1,0);if(now.r&&!gpPrev.r)focusMove(1,0);if(now.u&&!gpPrev.u)focusMove(0,-1);if(now.d&&!gpPrev.d)focusMove(0,1);if(now.a&&!gpPrev.a&&document.activeElement&&document.activeElement.click)document.activeElement.click();if(now.b&&!gpPrev.b&&state==='menu')goBack()}
  if(now.s&&!gpPrev.s&&state!=='menu')togglePause();gpPrev=now}

/* ---------- main loop ---------- */
function onResize(){renderer.setSize(innerWidth,innerHeight,false);layoutPreview();const two=views.length>1;for(const v of views){v.cam.aspect=innerWidth/(innerHeight*(two?.5:1));v.cam.updateProjectionMatrix()}}
addEventListener('resize',onResize);
/* ---------- High-graphics post chain (single view only): HDR scene -> bloom -> ACES tone map + grade + vignette + sRGB -> SMAA ---------- */
const POST={on:false,comp:null,rp:null,fin:null,bloom:null,sig:''};
const GRADE={uniforms:{tDiffuse:{value:null},exposure:{value:1},sat:{value:.92},contrast:{value:1.06},vig:{value:.28}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float exposure;uniform float sat;uniform float contrast;uniform float vig;varying vec2 vUv;
 vec3 fit(vec3 v){vec3 a=v*(v+0.0245786)-0.000090537;vec3 b=v*(0.983729*v+0.4329510)+0.238081;return a/b;}
 vec3 aces(vec3 c){const mat3 I=mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777));const mat3 O=mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602));c*=exposure/0.6;c=I*c;c=fit(c);c=O*c;return clamp(c,0.0,1.0);}
 void main(){vec4 t=texture2D(tDiffuse,vUv);vec3 c=aces(max(t.rgb,vec3(0.0)));c=pow(c,vec3(1.0/2.2));
  float l=dot(c,vec3(0.2126,0.7152,0.0722));c=mix(vec3(l),c,sat);c=(c-0.5)*contrast+0.5;
  vec2 q=vUv-0.5;float v=1.0-vig*smoothstep(0.35,0.95,length(q*vec2(1.0,0.9))*1.45);c*=v;gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);}`};
const BLOOM={office:[.18,1.9],city:[.15,2.4],server:[.55,1.0],moon:[.2,2.2],sky:[.6,1.0]};
function postEnsure(){
  const want=!!(TR&&TR.post&&SAVE.opt.gfx&&views.length===1&&THREE.EffectComposer&&THREE.RenderPass&&THREE.ShaderPass&&THREE.UnrealBloomPass&&THREE.SMAAPass&&!POST.broken);
  if(!want){POST.on=false;return}
  try{const pr=renderer.getPixelRatio(),W=Math.max(2,Math.floor(innerWidth*pr)),H=Math.max(2,Math.floor(innerHeight*pr)),th=TR.def.theme,sig=W+'x'+H+th;
    if(!POST.comp){const rt=new THREE.WebGLRenderTarget(W,H,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:THREE.HalfFloatType});
      const c=new THREE.EffectComposer(renderer,rt);POST.rp=new THREE.RenderPass(scene,views[0].cam);c.addPass(POST.rp);
      POST.bloom=new THREE.UnrealBloomPass(new THREE.Vector2(W,H),.3,.55,1.5);c.addPass(POST.bloom);
      POST.fin=new THREE.ShaderPass(GRADE);c.addPass(POST.fin);
      const sm=new THREE.SMAAPass(W,H);sm.renderToScreen=true;c.addPass(sm);POST.comp=c;POST.sig=''}
    if(POST.sig!==sig){POST.comp.setSize(W,H);POST.sig=sig}
    const b=BLOOM[th]||[.2,1.8];POST.bloom.strength=b[0];POST.bloom.threshold=b[1];POST.fin.uniforms.exposure.value=renderer.toneMappingExposure;POST.fin.uniforms.sat.value=th==='server'||th==='sky'?1.0:.9;POST.on=true}
  catch(e){POST.on=false;POST.broken=true;console.warn('post disabled',e)}}
let FDT=.016;
function renderRace(){if(TR&&TR.fxs&&SAVE.opt.gfx&&views.length===1)for(const f of TR.fxs)f(FDT);postEnsure();const wantTM=POST.on?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;if(renderer.toneMapping!==wantTM)renderer.toneMapping=wantTM;
  if(POST.on){const v=views[0],k=v.kart;renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);sun.target.position.set(k.x,0,k.z);sun.position.set(k.x+30,60,k.z+22);sun.target.updateMatrixWorld();POST.rp.scene=scene;POST.rp.camera=v.cam;try{POST.comp.render(.016)}catch(e){POST.on=false;POST.broken=true;renderer.toneMapping=THREE.ACESFilmicToneMapping;console.warn(e)}return}const W=innerWidth,H=innerHeight,two=views.length>1;renderer.setScissorTest(two);for(const v of views){const r=v.rect,k=v.kart;renderer.setViewport(r.x*W,r.y*H,r.w*W,r.h*H);if(two)renderer.setScissor(r.x*W,r.y*H,r.w*W,r.h*H);sun.target.position.set(k.x,0,k.z);sun.position.set(k.x+30,60,k.z+22);sun.target.updateMatrixWorld();renderer.render(scene,v.cam)}}
let last=performance.now(),fpsN=0,fpsT=0;
function frame(t){requestAnimationFrame(frame);const raw=(t-last)/1000,dt=Math.min(.05,Math.max(.001,raw));last=t;FDT=dt;menuPad();
  if(state==='race'&&SAVE.opt.gfx&&raw<1){fpsN++;fpsT+=raw;if(fpsT>2.5){if(fpsN/fpsT<24){SAVE.opt.gfx=0;applyGfx();sun.castShadow=false;scene.environment=null;TR.envOn=false;applyEnv(scene,false,1);for(const k of karts)k.sh.visible=true;onResize();for(const v of views)viewSay(v,'Graphics set to Low for speed')}fpsN=fpsT=0}}
  if(state==='menu'){pT+=dt;if(pmodel){pmodel.rotation.y=pT*.7;poseRacer(pmodel,dt,pT*6,.7,Math.floor(pT/4)%3===2?1:0,1)}renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);renderer.render(pscene,pcam)}
  else{if(!paused||RC.online)step(dt);if(scene&&state!=='menu')renderRace()}}
show('title');onResize();requestAnimationFrame(frame);GFX.boot();
window.__gp={get state(){return state},get karts(){return karts},get views(){return views},K,cfg,NET,get TR(){return TR},get RC(){return RC},startRace,show,startFlow};

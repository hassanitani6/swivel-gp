'use strict';
/* ===== Swivel GP — options, key rebinding, gamepad layout, accessibility (M3). Loaded after d.js/pf.js ===== */
/* ---------- key bindings ---------- */
const ACTIONS=[['gas','Accelerate'],['brake','Brake / reverse'],['left','Steer left'],['right','Steer right'],['drift','Drift'],['item','Use item'],['reset','Reset to track'],['horn','Horn']];
const BIND_DEF=[
 {gas:['KeyW',null],brake:['KeyS',null],left:['KeyA',null],right:['KeyD',null],drift:['Space',null],item:['KeyE',null],reset:['KeyR',null],horn:['KeyH',null]},
 {gas:['ArrowUp',null],brake:['ArrowDown',null],left:['ArrowLeft',null],right:['ArrowRight',null],drift:['ShiftRight',null],item:['Enter',null],reset:['Backslash',null],horn:['KeyM',null]}];
const RESERVED={Escape:'Esc is always Pause',KeyP:'P is always Pause',Tab:'Tab is used to move around menus',F5:'F5 reloads the page',F11:'F11 is full screen',F12:'F12 opens browser tools'};
/* legacy aliases (the M2 keys) stay active until the player rebinds anything; after that the screen shows exactly what works */
const LEGACY={single:{item:['KeyQ','ShiftLeft','KeyX','ShiftRight']},two:[{item:['KeyQ'],drift:['ShiftLeft']},{drift:['Slash'],item:['Period']}]};
const BINDS={cache:null,sig:'',capturing:false,
 clean(){const K0=SAVE.keys;for(const p of Object.keys(K0)){if(p!=='0'&&p!=='1'||!pisObj(K0[p])){delete K0[p];continue}for(const a of Object.keys(K0[p])){if(!ACTIONS.some(x=>x[0]===a)||!Array.isArray(K0[p][a])){delete K0[p][a];continue}K0[p][a]=[0,1].map(i=>{const c=K0[p][a][i];return typeof c==='string'&&/^[A-Za-z0-9]{1,16}$/.test(c)&&!RESERVED[c]?c:null})}}},
 get(p,a){const o=SAVE.keys[p]&&SAVE.keys[p][a];return o?o.slice():BIND_DEF[p][a].slice()},
 custom(){return Object.keys(SAVE.keys).some(p=>Object.keys(SAVE.keys[p]).length)},
 set(p,a,slot,code){const cur=BINDS.get(p,a);cur[slot]=code;(SAVE.keys[p]||(SAVE.keys[p]={}))[a]=cur;BINDS.cache=null;save()},
 reset(){SAVE.keys={};BINDS.cache=null;save()},
 /* who uses this key right now? -> [p,a,slot] or null (ignoring the spot being edited) */
 find(code,ex){for(const p of[0,1])for(const [a] of ACTIONS)for(const s of[0,1]){if(ex&&ex[0]===p&&ex[1]===a&&ex[2]===s)continue;if(BINDS.get(p,a)[s]===code)return[p,a,s]}return null},
 /* try to assign; returns {ok} or {conflict:[p,a,slot]} or {reserved:text}; swap=true exchanges with the conflicting spot */
 assign(p,a,slot,code,swap){if(RESERVED[code])return{reserved:RESERVED[code]};const c=BINDS.find(code,[p,a,slot]);if(c&&!swap)return{conflict:c};
  const old=BINDS.get(p,a)[slot];if(c){BINDS.set(c[0],c[1],c[2],old||null)}BINDS.set(p,a,slot,code);return{ok:true,swapped:!!c}},
 /* codes that currently trigger action a for player p in a game with `two` human views */
 keys(p,two){const sig=JSON.stringify(SAVE.keys)+(two?'2':'1')+p;if(BINDS.sig!==sig||!BINDS.cache){BINDS.sig=sig;BINDS.cache={}}const ck=BINDS.cache;if(ck[p+':'+two])return ck[p+':'+two];
  const o={};for(const [a] of ACTIONS){let l=BINDS.get(p,a);if(!two&&a!=='drift')l=l.concat(BINDS.get(1-p,a));o[a]=l.filter(Boolean)}
  if(!BINDS.custom()){if(!two){o.item=o.item.concat(LEGACY.single.item)}else{const L=LEGACY.two[p];for(const a in L)o[a]=o[a].concat(L[a])}}
  return ck[p+':'+two]=o},
 is(p,a,code){const two=typeof views!=='undefined'&&views.length>1;return BINDS.keys(p,two)[a].includes(code)},
 name(c){if(!c)return'—';return({Space:'Space',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'L-Shift',ShiftRight:'R-Shift',ControlLeft:'L-Ctrl',ControlRight:'R-Ctrl',AltLeft:'L-Alt',AltRight:'R-Alt',Enter:'Enter',Backslash:'\\',Slash:'/',Period:'.',Comma:',',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`',Backspace:'Backspace',NumpadEnter:'Num Enter'})[c]||c.replace(/^Key/,'').replace(/^Digit/,'').replace(/^Numpad/,'Num ')},
 label(p,a){return BINDS.get(p,a).filter(Boolean).map(BINDS.name).join(' / ')||'unbound'}};
BINDS.clean();
/* ---------- gamepad layouts ---------- */
const PAD_LAYOUTS=[{name:'Standard',gas:'RT or A',brake:'LT',drift:'RB or X',item:'B, Y or LB',drift_b:[5,2],item_b:[1,3,4]},{name:'Swapped',gas:'RT or A',brake:'LT',drift:'B, Y or LB',item:'RB or X',drift_b:[1,3,4],item_b:[5,2]}];
/* ---------- the input function (replaces c.js playerInput; same maths, bindings + options) ---------- */
function playerInput(v,dt){let s=0,g=0,b=0,d=0,u=0;const two=views.length>1,p=v.i,O=SAVE.opt,ks=BINDS.keys(p,two),dn=a=>{for(const c of ks[a])if(K[c])return true;return false};
 if(dn('left'))s+=1;if(dn('right'))s-=1;g=dn('gas');b=dn('brake');d=dn('drift');u=dn('item');
 if(!two){if(Tc.l)s+=1;if(Tc.r)s-=1;g=g||(touchMode&&!Tc.b);b=b||Tc.b;d=d||Tc.d||Tc.dL;u=u||Tc.i||Tc.iL;Tc.dL=Tc.iL=false/*REL: a tap shorter than one frame still counts*/}
 const gp=gpad(p);if(gp){const B=i=>gp.buttons[i]&&gp.buttons[i].pressed,ax=gp.axes[0]||0,L=PAD_LAYOUTS[O.padLayout]||PAD_LAYOUTS[0],inv=O.padInvert?-1:1;if(Math.abs(ax)>.18)s=-ax*inv;if(B(14))s=1*inv;if(B(15))s=-1*inv;if(B(7)||B(0))g=1;if(B(6))b=1;if(L.drift_b.some(B))d=1;if(L.item_b.some(B))u=1}
 const k=v.kart;
 if(O.autoGas&&!b&&state!=='menu')g=1;
 if(O.driftToggle){if(d&&!v.dPrev)v.dLatch=!v.dLatch;v.dPrev=d;d=v.dLatch&&!k.finished;if(!k.grounded&&k.airT>.3)v.dLatch=false}else v.dLatch=false;
 k.steerS+=(clamp(s,-1,1)-k.steerS)*Math.min(1,dt*9);return{steer:k.steerS,sraw:clamp(s,-1,1),gas:g?1:0,brake:b?1:0,drift:d?1:0,use:u?1:0,rawGas:!!g}}
/* on-screen control hints follow the bindings */
ctlText=function(v){if(views.length>1){const p=v.i;return 'P'+(p+1)+': '+BINDS.label(p,'gas')+' '+BINDS.label(p,'left')+' '+BINDS.label(p,'right')+' · '+BINDS.label(p,'drift')+' drift · '+BINDS.label(p,'item')+' item'}return touchMode?'◀ ▶ steer · tap DRIFT in turns · tap ITEM':(SAVE.opt.autoGas?'':BINDS.label(0,'gas')+' push · ')+BINDS.label(0,'left')+' / '+BINDS.label(0,'right')+' steer · '+BINDS.label(0,'drift')+' drift · '+BINDS.label(0,'item')+' item'};
driftText=function(v){const t=SAVE.opt.driftToggle?'Tap ':'Hold ';const k=BINDS.label(views.length>1?v.i:0,'drift');return touchMode?t+'DRIFT through a turn, '+(SAVE.opt.driftToggle?'tap again':'then let go')+' for a boost':t+k+' through a turn, '+(SAVE.opt.driftToggle?'tap again':'then let go')+' for a boost'};
/* ---------- accessibility application ---------- */
const A11Y={shake:()=>SAVE.opt.rm?0:SAVE.opt.shake,flash:()=>SAVE.opt.rm?Math.min(.3,SAVE.opt.flash):SAVE.opt.flash};
function applyA11y(){const o=SAVE.opt,b=document.body,r=document.documentElement.style;b.classList.toggle('rm',!!o.rm);b.classList.toggle('cb',!!o.cb);b.classList.toggle('cc',!!o.cc);r.setProperty('--fl',A11Y.flash());r.setProperty('--hs',o.hud)}
applyA11y();
const GFX_DESC=['Low: no shadows or post effects, 1x resolution. Best for older laptops and phones.','High: shadows, outlines, bloom and sharper resolution. Needs a decent GPU.'];
/* ---------- screens: Options and Controls ---------- */
function optSlider(g,label,get,set,o){o=o||{};const r=el('label','opt');r.append(el('span','',label));const i=el('input');i.type='range';i.min=o.min==null?0:o.min;i.max=o.max==null?1:o.max;i.step=o.step||.05;i.value=get();const val=el('em','val',o.fmt?o.fmt(get()):Math.round(get()*100)+'%');i.oninput=()=>{set(+i.value);val.textContent=o.fmt?o.fmt(+i.value):Math.round(i.value*100)+'%';save();if(o.on)o.on()};i.setAttribute('aria-label',label);r.append(i,val);g.append(r);return i}
function optChips(g,label,key,opts,after,desc){const r=el('div','opt');r.append(el('span','',label));const c=el('div','chips');opts.forEach(([v,t])=>{const b=el('button','chip'+(SAVE.opt[key]===v?' on':''),t);b.onclick=()=>{SAVE.opt[key]=v;save();if(after)after();show(UI.cur)};c.append(b)});r.append(c);g.append(r);if(desc)g.append(el('p','optd',desc(SAVE.opt[key])))}
function optToggle(g,label,key,desc,after){optChips(g,label,key,[[1,'On'],[0,'Off']],after,()=>desc)}
function optHead(g,t){g.append(el('h3','oh',t))}
Object.assign(SCR,{
 options(s){header(s,'Options');const g=el('div','col opts');s.append(g);
  optHead(g,'Audio');optSlider(g,'Music',()=>SAVE.opt.music,v=>{SAVE.opt.music=v;initAudio();setVol();playMusic('menu')});optSlider(g,'Sound effects',()=>SAVE.opt.sfx,v=>{SAVE.opt.sfx=v;initAudio();setVol();if(AC)sfx.sel()});optSlider(g,'Voice call-outs',()=>SAVE.opt.voice,v=>{SAVE.opt.voice=v;initAudio();setVol();if(v>0&&typeof voiceSay==='function')voiceSay('Final lap')});
  optHead(g,'Graphics');optChips(g,'Quality','gfx',[[1,'High'],[0,'Low']],applyGfx,v=>GFX_DESC[v?1:0]);
  optHead(g,'Gameplay');optChips(g,'Laps per race','laps',[[2,'2'],[3,'3'],[4,'4'],[5,'5']]);
  optChips(g,'Drift button','driftToggle',[[0,'Hold'],[1,'Toggle']],null,v=>v?'Tap once to start drifting, tap again to release the boost.':'Hold while turning, let go to release the boost.');
  optToggle(g,'Auto-accelerate','autoGas','You push automatically; the brake still works.');
  optToggle(g,'Name tags','tags','Floating driver names above rival karts, to tell them apart from behind.',()=>{});
  optToggle(g,'Unlock everything','unlockAll','Every chair, driver and track is available (for party play). Progress still counts.',()=>PF.unlockToasts());
  optHead(g,'Accessibility');optSlider(g,'Camera shake',()=>SAVE.opt.shake,v=>{SAVE.opt.shake=v});optSlider(g,'Screen flashes',()=>SAVE.opt.flash,v=>{SAVE.opt.flash=v},{on:applyA11y});
  optToggle(g,'Reduce motion','rm','Turns off camera shake, caps flashes at 30%, stops flickering alarms and menu animations.',()=>{if(SAVE.opt.rm){SAVE.opt.shake=0;SAVE.opt.flash=Math.min(SAVE.opt.flash,.3)}applyA11y()});
  optSlider(g,'HUD size',()=>SAVE.opt.hud,v=>{SAVE.opt.hud=v},{min:.8,max:1.5,step:.1,fmt:v=>Math.round(v*100)+'%',on:applyA11y});
  optToggle(g,'Colour-blind cues','cb','Adds drift tier numbers, hazard warning icons and shape-coded markers so nothing relies on colour alone.',applyA11y);
  optToggle(g,'Sound captions','cc','Shows a caption and a visual cue for important sounds and warnings.',applyA11y);
  optHead(g,'Controls');const cb=el('button','btn alt','Keyboard and gamepad controls...');cb.onclick=()=>show('controls');g.append(cb);
  optHead(g,'Progress');const nm=el('div','opt');nm.append(el('span','','Profile'));nm.append(el('em','val','Level '+PF.level()+' · '+SAVE.pf.coins+' coins'));g.append(nm);
  const rs=el('button','btn alt','Reset saved progress');rs.onclick=()=>{if(!rs.dataset.sure){rs.dataset.sure=1;rs.textContent='Really erase everything? Press again';return}const keep={opt:SAVE.opt,keys:SAVE.keys,nick:SAVE.nick};SAVE.best={};SAVE.lap={};SAVE.cups={};SAVE.cups2={};SAVE.rec={};SAVE.pf=null;SAVE.tut={r:0,d:0};try{localStorage.removeItem('swivelgp_ghosts')}catch(e){}sanitizeSave();PF.lastSnap=PF.snap();save();show('options')};g.append(rs)},
 controls(s){header(s,'Controls','Click a key slot, then press the new key. Esc cancels.');const g=el('div','col ctl');s.append(g);const msg=el('p','note ctlmsg');msg.id='ctlmsg';msg.setAttribute('aria-live','polite');
  const draw=()=>{g.innerHTML='';for(const p of[0,1]){const box=el('div','ctlbox');box.append(el('h3','oh',p?'Player 2 (and 2P right side)':'Player 1 (keyboard)'));for(const [a,t] of ACTIONS){const r=el('div','krow');r.append(el('span','',t));for(const sl of[0,1]){const code=BINDS.get(p,a)[sl],b=el('button','key'+(code?'':' empty'),code?BINDS.name(code):'—');b.setAttribute('aria-label',t+' slot '+(sl+1)+': '+(code?BINDS.name(code):'unbound'));b.onclick=()=>capture(p,a,sl,b);r.append(b)}if(BINDS.get(p,a)[1]){const x=el('button','key clr','✕');x.title='Clear second key';x.setAttribute('aria-label','Clear second key for '+t);x.onclick=()=>{BINDS.set(p,a,1,null);draw()};r.append(x)}box.append(r)}g.append(box)}
   const pad=el('div','ctlbox');pad.append(el('h3','oh','Gamepad'));const L=PAD_LAYOUTS[SAVE.opt.padLayout]||PAD_LAYOUTS[0];[['Steer','Left stick or D-pad'+(SAVE.opt.padInvert?' (inverted)':'')],['Accelerate',L.gas],['Brake / reverse',L.brake],['Drift',L.drift],['Use item',L.item],['Pause','Start']].forEach(([a,b])=>{const r=el('div','krow');r.append(el('span','',a),el('b','pad',b));pad.append(r)});
   const ch=el('div','chips');[[0,'Layout: Standard'],[1,'Layout: Swapped drift / item']].forEach(([v,t])=>{const b=el('button','chip'+(SAVE.opt.padLayout===v?' on':''),t);b.onclick=()=>{SAVE.opt.padLayout=v;save();draw()};ch.append(b)});const iv=el('button','chip'+(SAVE.opt.padInvert?' on':''),'Invert steering');iv.onclick=()=>{SAVE.opt.padInvert=SAVE.opt.padInvert?0:1;save();draw()};ch.append(iv);pad.append(ch);g.append(pad);
   const rs=el('button','btn alt','Reset keys to defaults');rs.onclick=()=>{BINDS.reset();msg.textContent='Keys reset to defaults.';draw()};g.append(rs,msg)};
  const capture=(p,a,sl,btn)=>{if(BINDS.capturing)return;BINDS.capturing=true;btn.textContent='press a key…';btn.classList.add('wait');msg.textContent='Press the new key for '+ACTIONS.find(x=>x[0]===a)[1]+' (Esc to cancel)';
   const done=()=>{BINDS.capturing=false;removeEventListener('keydown',h,true)};
   const h=e=>{e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape'){done();msg.textContent='';draw();return}
    const r=BINDS.assign(p,a,sl,e.code,false);if(r.reserved){msg.textContent=r.reserved+'. Pick another key.';return}
    if(r.conflict){done();const c=r.conflict,who='P'+(c[0]+1)+' '+ACTIONS.find(x=>x[0]===c[1])[1];msg.innerHTML='';msg.append(document.createTextNode(BINDS.name(e.code)+' is already used for '+who+'. '));const sw=el('button','chip','Swap keys'),cn=el('button','chip','Cancel');sw.onclick=()=>{BINDS.assign(p,a,sl,e.code,true);msg.textContent='Swapped.';draw()};cn.onclick=()=>{msg.textContent='';draw()};msg.append(sw,cn);sw.focus();return}
    done();msg.textContent='Saved: '+BINDS.name(e.code);draw()};addEventListener('keydown',h,true)};
  draw()}});
/* reset key from the bindings (d.js had R / Backslash hard-coded) */
addEventListener('keydown',e=>{/*QA*/if(isTypingTarget(e.target))return;if(BINDS.capturing||state!=='race'||paused)return;for(const v of views){if(BINDS.is(v.i,'reset',e.code)&&!v.kart.finished){resetToTrack(v.kart);return}}},false);
/* pause-menu controls card */
(function(){const ov=$('pause');const b=document.createElement('button');b.className='btn alt';b.id='pctl';b.textContent='CONTROLS';ov.firstChild.insertBefore(b,$('quit').nextSibling);ov.firstChild.insertBefore(document.createElement('br'),b);
 b.onclick=()=>{let c=$('ctlcard');if(c){c.remove();return}c=el('div','ctlcard');c.id='ctlcard';const rows=[];const two=views.length>1;for(const v of views){const p=v.i;rows.push([two?'Player '+(p+1):'Keyboard',ACTIONS.slice(0,6).map(([a,t])=>t+': '+(BINDS.keys(p,two)[a].slice(0,2).map(BINDS.name).join(' / '))).join('\n')])}
  rows.push(['Gamepad','Stick/D-pad steer · '+PAD_LAYOUTS[SAVE.opt.padLayout].gas+' push · '+PAD_LAYOUTS[SAVE.opt.padLayout].brake+' brake · '+PAD_LAYOUTS[SAVE.opt.padLayout].drift+' drift · '+PAD_LAYOUTS[SAVE.opt.padLayout].item+' item · Start pause']);rows.push(['Touch','◀ ▶ steer · DRIFT · ITEM · BRAKE']);rows.push(['Air tricks','In the air: steer left/right = spin, accelerate / brake = flips, drift = grab. Land them for a boost.']);
  c.append(el('h4','','Controls'));for(const [a,t] of rows){const r=el('div','cr');r.append(el('b','',a),el('pre','',t));c.append(r)}const x=el('button','btn alt','Close');x.onclick=()=>c.remove();c.append(x);ov.firstChild.append(c)}})();

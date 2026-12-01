'use strict';
/* ===== Swivel GP — items v3: draw table, eight new power-ups, their world objects, AI item logic ===== */
Object.assign(ITEMS,{shred:{ic:'✂️',name:'Shredder'},ink:{ic:'🌫️',name:'Toner Cloud'},wall:{ic:'🪧',name:'Whiteboard Wall'},clock:{ic:'⏰',name:'Overtime Clock'},run:{ic:'🏃',name:'Coffee Run'},turret:{ic:'🛠️',name:'Stapler Turret'},promo:{ic:'📈',name:'Lucky Promotion'},muzak:{ic:'🎵',name:'Elevator Music'}});

/* ---------- item draw ----------
   Weighted by race position (index 0 = 1st ... 5 = 6th). Leader: defensive / low-impact items. Back of the pack: stronger catch-up items.
   Every item has weight at 3+ positions. A per-kart history makes the previous item impossible and the one before it less likely. */
const IW={
 coffee:[13,13,12,10,8,6],coffee3:[2,3,5,7,8,7],staple:[13,12,10,8,6,4],puddle:[13,11,8,5,4,3],shield:[12,10,8,5,4,3],jam:[8,8,7,6,5,4],drill:[6,6,5,4,4,3],
 shred:[7,6,5,4,3,2],ink:[6,6,5,4,3,2],wall:[6,6,5,4,3,2],run:[4,5,6,7,7,6],
 plane:[0,5,8,10,10,8],turret:[0,4,6,7,6,5],notes:[0,4,5,6,6,6],virus:[0,3,5,6,7,7],muzak:[0,3,5,6,6,6],meeting:[0,3,4,5,6,6],swap:[0,3,4,5,5,5],bungee:[0,2,4,5,5,5],poach:[0,2,3,4,4,4],
 storm:[0,2,3,6,8,10],audit:[0,2,4,6,8,10],promo:[0,2,5,7,8,8],clock:[0,0,2,4,6,8],star:[0,0,2,5,8,10],rocket:[0,0,0,3,6,9]};
const STRONG=new Set(['coffee3','star','rocket','audit','storm','plane','clock','promo']);
function posIdx(k){let n=0;for(const o of karts)if(!o.gone)n++;n=Math.max(2,n);return clamp(Math.round((k.rank-1)/(n-1)*5),0,5)}
function itemWeights(k,pi){const p=pi==null?posIdx(k):pi,h=k.hist||[],L=k.st&&k.st.lucky?1.6:1,w={};for(const i in IW){let x=IW[i][p];if(!x)continue;if(STRONG.has(i))x*=L;if(h[0]===i)x=0;else if(h[1]===i)x*=.35;if(x>0)w[i]=x}return w}
function pickItem(k){if(RC.mode==='tt')return'coffee';const w=itemWeights(k);let t=0;for(const i in w)t+=w[i];let x=Math.random()*t,it='coffee';for(const i in w){x-=w[i];if(x<=0){it=i;break}}
  k.hist=[it,(k.hist||[])[0]];return it}

/* ---------- world objects: walls, toner clouds, pickup pads (all bounded, all spawned from the same few numbers on every client) ---------- */
let walls=[],clouds=[],tpads=[];
function itemWorldReset(){walls=[];clouds=[];tpads=[]}
function trackAt(fi,lat){const N=TR.N,i=((Math.round(fi)%N)+N)%N,p=TR.P[i],q=TR.Nn[i],t=TR.T[i];return{i,x:p.x+q.x*lat,z:p.z+q.z*lat,tx:t.x,tz:t.z,nx:q.x,nz:q.z}}
let _wbT=null,_inkT=null;
function wbTex(){if(_wbT)return _wbT;_wbT=ctex(256,128,(g,w,h)=>{g.fillStyle='#f6f7f4';g.fillRect(0,0,w,h);g.strokeStyle='#2a3b66';g.lineWidth=5;g.font='700 26px Rubik,sans-serif';g.fillStyle='#2a3b66';g.fillText('Q4 SYNERGY',14,38);g.lineWidth=3;g.beginPath();g.moveTo(14,56);g.lineTo(110,56);g.moveTo(14,70);g.lineTo(80,70);g.stroke();
  g.strokeStyle='#c9463a';g.strokeRect(130,52,100,56);g.beginPath();g.moveTo(130,108);g.lineTo(230,52);g.stroke();g.fillStyle='#2f7f4f';g.beginPath();g.arc(40,100,12,0,7);g.fill()});_wbT.keep=true;_wbT.wrapS=_wbT.wrapT=THREE.ClampToEdgeWrapping;return _wbT}
function inkTex(){if(_inkT)return _inkT;_inkT=ctex(64,64,(g)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(18,16,28,.95)');gr.addColorStop(.55,'rgba(26,22,38,.7)');gr.addColorStop(1,'rgba(26,22,38,0)');g.fillStyle=gr;g.fillRect(0,0,64,64)});_inkT.keep=true;_inkT.wrapS=_inkT.wrapT=THREE.ClampToEdgeWrapping;return _inkT}
function spawnWall(fi,lat,owner){if(!TR)return;const half=TR.hw*.5,c=clamp(+lat||0,-TR.hw+half,TR.hw-half),a=trackAt(fi,c);if(walls.length>=5){const o=walls.shift();scene.remove(o.m)}
  const g=new THREE.Group(),len=half*2;add(g,gBox(len+.3,1.9,.2),M(0x4a5060),0,1.45,0);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(len,1.6),new THREE.MeshBasicMaterial({map:wbTex()}));f.position.set(0,1.45,.11);g.add(f);const b=f.clone();b.position.z=-.11;b.rotation.y=Math.PI;g.add(b);
  for(const s of[-1,1])add(g,gCyl(.09,.09,.55,8),M(0x2b3140),s*(half-.3),.28,0);
  g.position.set(a.x,0,a.z);g.rotation.y=Math.atan2(-a.nz,a.nx);scene.add(g);walls.push({m:g,x:a.x,z:a.z,tx:a.tx,tz:a.tz,nx:a.nx,nz:a.nz,half,life:9,idx:a.i,lat:c,owner,cd:{}})}
function spawnCloud(fi,lat,owner){if(!TR)return;const R=clamp(TR.hw*.55,3.6,4.4),c=clamp(+lat||0,-TR.hw*.3,TR.hw*.3),a=trackAt(fi,c);if(clouds.length>=3){const o=clouds.shift();scene.remove(o.m)}
  const g=new THREE.Group(),tex=inkTex(),sp=[];for(let i=0;i<8;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:.85}));const r=Math.random()*R*.8,an=Math.random()*6.28;m.position.set(Math.cos(an)*r,1.1+Math.random()*2,Math.sin(an)*r);const s=R*(.9+Math.random()*.7);m.scale.set(s,s*.8,1);g.add(m);sp.push({m,ph:Math.random()*6,y:m.position.y})}
  g.position.set(a.x,0,a.z);scene.add(g);clouds.push({m:g,sp,x:a.x,z:a.z,R,life:7,seen:{},idx:a.i,lat:c,owner})}
function spawnRun(fi,lat,owner){if(!TR)return;lat=clamp(+lat||0,-TR.hw+2,TR.hw-2);for(let j=0;j<3;j++){const a=trackAt(fi+(11+j*8)/TR.sp,lat);if(tpads.length>=9){const o=tpads.shift();scene.remove(o.m)}
    const g=new THREE.Group(),pl=new THREE.Mesh(new THREE.PlaneGeometry(3,4.6),new THREE.MeshBasicMaterial({map:TR.padTex,transparent:true}));pl.rotation.x=-Math.PI/2;g.add(pl);
    const ring=new THREE.Mesh(new THREE.RingGeometry(1.9,2.25,24),new THREE.MeshBasicMaterial({color:0x6fe8ff,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.02;g.add(ring);
    g.position.set(a.x,.06,a.z);g.rotation.y=Math.atan2(a.tx,a.tz)+Math.PI;scene.add(g);tpads.push({m:g,ring,x:a.x,z:a.z,life:10,seen:{},idx:a.i,lat})}}
function killObj(list,o){const i=list.indexOf(o);if(i>=0)list.splice(i,1);scene.remove(o.m)}
/* per-frame world upkeep + collisions; only karts this client controls are affected (victim decides) */
function itemWorldTick(dt){
  for(let i=walls.length-1;i>=0;i--){const w=walls[i];w.life-=dt;if(w.life<=0){killObj(walls,w);continue}if(w.life<1)w.m.visible=Math.floor(w.life*14)%2===0;
    for(const k of karts){if(k.gone||k.ctl==='remote'||k.y>1.4)continue;const dx=k.x-w.x,dz=k.z-w.z,d=dx*w.tx+dz*w.tz,e=dx*w.nx+dz*w.nz;if(Math.abs(e)>w.half+.7||Math.abs(d)>1.5)continue;
      if(k.star>0||k.auto>0){burst(w.x,1.2,w.z,18,[0xffffff,0xc9d1e4,0x2a3b66],12);if(AC&&k.view)sfx.hit();killObj(walls,w);break}
      const sg=d>=0?1:-1;k.x+=w.tx*(sg*1.5-d);k.z+=w.tz*(sg*1.5-d);const vT=k.vx*w.tx+k.vz*w.tz;if(vT*sg<0){k.vx-=w.tx*vT*1.1;k.vz-=w.tz*vT*1.1;k.vx*=.62;k.vz*=.62}
      if(!w.cd[k.slot]||raceT-w.cd[k.slot]>.7){w.cd[k.slot]=raceT;ks(k,'bump');if(k.view){k.view.shake=.3;say(k,'Whiteboard!')}}}}
  for(let i=clouds.length-1;i>=0;i--){const c=clouds[i];c.life-=dt;if(c.life<=0){killObj(clouds,c);continue}const f=clamp(c.life/1.2,0,1);for(const s of c.sp){s.m.material.opacity=.85*f;s.m.position.y=s.y+Math.sin(raceT*1.3+s.ph)*.2}
    for(const k of karts){if(k.gone||k.ctl==='remote'||k.finished||k.y>2.2||c.seen[k.slot])continue;const dx=k.x-c.x,dz=k.z-c.z;if(dx*dx+dz*dz<c.R*c.R*.8){c.seen[k.slot]=1;applyFx(k,'ink',c.owner)}}}
  for(let i=tpads.length-1;i>=0;i--){const p=tpads[i];p.life-=dt;if(p.life<=0){killObj(tpads,p);continue}p.ring.material.opacity=p.life<2?(Math.floor(p.life*8)%2?.85:.15):.85;
    for(const k of karts){if(k.gone||k.ctl==='remote'||!k.grounded||p.seen[k.slot])continue;const dx=k.x-p.x,dz=k.z-p.z;if(dx*dx+dz*dz<7.5){p.seen[k.slot]=1;k.boost=Math.max(k.boost,.8*k.st.boostMul*k.st.show*k.st.padK);ks(k,'pad')}}}
}

/* ---------- per-kart item timers (shredder, turret, promotion, input lag) ---------- */
function shredTick(k,dt){if(!(k.shred>0))return;k.shred-=dt;let got=0;
  for(let i=projs.length-1;i>=0;i--){const p=projs[i];if(p.owner===k)continue;const dx=p.x-k.x,dz=p.z-k.z;if(dx*dx+dz*dz<36){burst(p.x,1,p.z,10,[0xf2f0ea,0xe2452f,0xffffff],9);scene.remove(p.m);projs.splice(i,1);got++}}
  for(let i=puddles.length-1;i>=0;i--){const p=puddles[i],dx=p.x-k.x,dz=p.z-k.z;if(dx*dx+dz*dz<25){burst(p.x,.5,p.z,6,[0xf2f0ea,0x9aa0aa],6);scene.remove(p.m);puddles.splice(i,1);got++}}
  for(let i=walls.length-1;i>=0;i--){const w=walls[i],dx=w.x-k.x,dz=w.z-k.z;if(dx*dx+dz*dz<36){burst(w.x,1.2,w.z,14,[0xffffff,0xc9d1e4],10);killObj(walls,w);got++}}
  for(let i=clouds.length-1;i>=0;i--){const c=clouds[i],dx=c.x-k.x,dz=c.z-k.z,r=c.R+1.5;if(dx*dx+dz*dz<r*r){c.life=Math.min(c.life,.5);got++}}
  if(got){k.boost=Math.max(k.boost,.35*k.st.boostMul);if(AC&&k.view)tone(900,.1,'square',.06,.5);if(k.view)say(k,'Shredded!')}
  if(Math.random()<.6)spark(k.x+(Math.random()-.5)*2.4,.4+Math.random()*1.4,k.z+(Math.random()-.5)*2.4,0,2,0,[0xf2f0ea,0xe2452f,0xffd23f][Math.floor(Math.random()*3)],.45,.4);if(k.shred<=0)say(k,'Shredder off')}
function turretStart(k){k.tur={n:3,t:.4};k.turV=3.4;netEv(k,'turret',[]);say(k,'Stapler Turret online!')}
function turretTick(k,dt){if(!k.tur)return;const T=k.tur;T.t-=dt;if(T.t>0)return;T.t=1.0;T.n--;
  let tg=null,bd=1e9;for(const o of karts){if(o===k||o.gone||o.finished)continue;const d=(o.prog-k.prog)*TR.sp;if(d>2&&d<75&&d<bd){bd=d;tg=o}}
  const fi=Math.round(k.idx)%TR.N,lat=clamp(k.onShort?0:latOf(k),-TR.hw+1,TR.hw-1);spawnProj('staple',k,fi,lat,tg,1);netEv(k,'staple',[fi,Math.round(lat*10)/10,tg?tg.slot:-1,1]);ks(k,'use');
  if(T.n<=0)k.tur=null}
function lagInput(k,inp,dt){if(!(k.lag>0)){k.lagBuf=null;return inp}k.lag-=dt;const B=k.lagBuf||(k.lagBuf=[]);B.push({t:raceT,i:inp});while(B.length>1&&B[1].t<=raceT-.3)B.shift();return B[0].i}
/* Lucky Promotion: 1.5 s visible warning for both racers, then the two swap places (victim decides in online games, the shield / Crunch Time cancel it) */
function promoStart(k){const t=ahead1(k);if(!t){say(k,'Nobody ahead...');k.item='promo';k.itemT=1.5;return false}
  k.promo={t:1.5,tg:t,ack:RC.online&&t.ctl==='remote'?0:1,wait:.8};k.promoBeam={tg:t,t:1.5};if(t.ctl!=='remote'){if(!applyFx(t,'promo',k)){k.promo=null;say(k,'Promotion refused!');return true}}
  netEv(k,'promo',[t.slot]);say(k,'Promotion for '+t.name+' in 1.5s...');return true}
function canMoveK(k){return k&&!k.gone&&!k.finished&&k.grounded&&!k.fall&&k.y<.8&&k.spin<=0}
function placeLike(k,s){k.x=s.x;k.z=s.z;k.y=0;k.vy=0;k.grounded=true;k.h=s.h;const sp=Math.max(6,Math.abs(k.speed));k.vx=Math.sin(s.h)*sp;k.vz=Math.cos(s.h)*sp;k.speed=sp;k.drifting=false;k.dCharge=0;k.onShort=false;k.mi=nearMain(k.x,k.z,Math.round(s.idx)%TR.N,60);k.idx=s.idx;k.lap=s.lap;k.maxLap=Math.max(k.maxLap,k.lap);k.prog=k.lap*TR.N+k.idx;k.inv=Math.max(k.inv,1.2);k.stuck=0;k.promoFx=.8}
const snapK=k=>({x:k.x,z:k.z,h:k.h,idx:k.idx,lap:k.lap});
function promoDone(k,tg,mine){ /* mine: move this client's kart; for remote partners only the local side moves */
  if(!canMoveK(k)||!canMoveK(tg))return false;const a=snapK(k),b=snapK(tg);
  if(k.ctl!=='remote')placeLike(k,b);if(tg.ctl!=='remote')placeLike(tg,a);
  burst(a.x,1,a.z,16,[0xffd23f,0x6fe8ff,0xffffff],10);burst(b.x,1,b.z,16,[0xffd23f,0x6fe8ff,0xffffff],10);return true}
function promoTick(k,dt){
  if(k.promoFx>0)k.promoFx-=dt;
  const P=k.promo;if(P){P.t-=dt;const t=P.tg;if(k.finished||t.gone||t.finished){k.promo=null}
    else if(P.t<=0){if(P.ack===1){const r0=t.rank;if(promoDone(k,t)){say(k,'PROMOTED to '+r0+ord(r0)+'!');if(t.view)say(t,'Demoted by '+k.name+'!');ks(k,'boost');if(t.view)ks(t,'hit');k.promo=null;if(t.ctl!=='remote')t.promoT=0}else{P.wait-=dt;P.t=.1;if(P.wait<=0){k.promo=null;say(k,'Promotion cancelled');if(t.ctl!=='remote')t.promoT=0}}}
      else{k.promo=null;say(k,'Promotion declined')}}}
  if(k.promoT>0){k.promoT-=dt;const w=k.promoWith;if(!w||w.gone||k.finished)k.promoT=0;
    else if(k.promoT<=0&&w.ctl==='remote'){ /* online: victim moves itself to the other racer's last known spot */ if(canMoveK(k)&&canMoveK(w)){placeLike(k,snapK(w));say(k,'Demoted by '+w.name+'!');ks(k,'hit');if(k.view)viewFx(k.view,'hit')}}}}

/* ---------- applying the new pranks / effects to a victim this client controls (called from applyFx) ---------- */
function applyFx2(o,type,from){const hu=!!o.view;
  if(type==='ink'){o.inkT=2.4;if(hu&&typeof popFx==='function')popFx(o.view,'ink');else{o.slow=Math.max(o.slow,.7);o.weave=1.3}say(o,'Toner cloud! Can\'t see the road');ks(o,'hit');return true}
  if(type==='clock'){o.tslow=2.0;if(hu&&typeof popFx==='function')popFx(o.view,'clock');say(o,'OVERTIME! Everything slows down');ks(o,'hit');return true}
  if(type==='muzak'){o.lag=2.2;o.lagBuf=null;if(hu&&typeof popFx==='function')popFx(o.view,'muzak');say(o,'Elevator music: laggy controls');ks(o,'hit');return true}
  if(type==='promo'){o.promoT=1.5;o.promoWith=from;if(RC.online&&from&&from.ctl==='remote')netEv(o,'promoOk',[from.slot,1]);ks(o,'hit');say(o,'Lucky Promotion for '+from.name+' in 1.5s!');return true}
  return false}
function fxBusy(k){const v=k.view;return k.meet>0||k.swap>0||k.drill>0||k.lag>0||k.tslow>0||k.inkT>0||k.promoT>0||!!(v&&((v.pops&&v.pops.length)||(v.notes&&v.notes.length)))}
const SCRFX=new Set(['virus','meeting','swap','notes','drill','ink','clock','muzak']);

/* ---------- AI: when to use which item, and what to steer around ---------- */
function aiNear(k){let ah=null,ahd=1e9,bh=null,bhd=1e9;for(const o of karts){if(o===k||o.gone||o.finished)continue;const d=(o.prog-k.prog)*TR.sp;if(d>0&&d<ahd){ahd=d;ah=o}else if(d<=0&&-d<bhd){bhd=-d;bh=o}}return{ah,ahd,bh,bhd}}
function aiThreat(k){const N=TR.N;for(const p of projs){if(p.owner===k)continue;const d=((k.idx-p.fi)%N+N)%N;if(d>1&&d<46&&(p.tg===k||Math.abs(p.lat-(k.onShort?0:latOf(k)))<3.2))return true}return false}
function aiWantUse(k,curv){const it=k.item;if(!it)return false;const h=k.hold,n=aiNear(k),ah=n.ah&&n.ahd,bh=n.bh&&n.bhd,rk=k.rank,l0=k.onShort?0:latOf(k),inL=o=>o&&Math.abs((o.onShort?0:latOf(o))-l0)<4.5;
  switch(it){
   case'coffee':case'coffee3':return curv<.3||h>5;
   case'star':return(ah&&ah<48)||h>5;
   case'rocket':return h>1.2;
   case'shield':return aiThreat(k)||h>14;
   case'shred':return aiThreat(k)||h>11;
   case'staple':return(ah&&ah>4&&ah<44&&inL(n.ah))||h>9;
   case'jam':return(ah&&ah>4&&ah<44)||h>9;
   case'turret':return(ah&&ah>4&&ah<60)||h>9;
   case'plane':case'audit':return rk>1||h>3;
   case'puddle':case'ink':case'wall':return(bh&&bh<38&&inL(n.bh))||h>9;
   case'drill':return rk>=3||h>8;
   case'clock':return rk>=3||h>6;
   case'run':return curv<.35&&h>.3;
   case'storm':case'virus':case'notes':case'meeting':case'swap':case'bungee':case'poach':case'muzak':case'promo':return rk>1||h>6;
  }return h>2}
/* steer around puddles, walls and toner clouds that are a short way ahead */
function aiAvoid(k){const N=TR.N,lat0=k.latC,me=k.mi;let best=null,bd=1e9;
  const chk=(idx,lat,wid)=>{const d=(((idx-me)%N+N)%N)*TR.sp;if(d<3||d>22||d>=bd)return;if(Math.abs(lat-lat0)<wid+1.7){bd=d;best={lat,wid}}};
  for(const p of puddles)chk(p.idx,p.lat,1.7);for(const w of walls)chk(w.idx,w.lat,w.half);for(const c of clouds)chk(c.idx,c.lat,c.R*.8);
  if(!best)return null;const side=best.lat>lat0?-1:best.lat<lat0?1:(Math.random()<.5?-1:1),t=best.lat+side*(best.wid+2.1);return clamp(t,-(TR.hw-1.8),TR.hw-1.8)}
/* mild catch-up for CPU racers relative to the human leader (never more than +-5%, eased off near the finish so a win is never snatched) */
function rubber(k,lead){const N=TR.N;let c=clamp((lead-k.prog)/N*.5,-.05,.05);if(c>0&&lead>(RC.laps+1)*N-N*.12)c*=.35;return c}
function fKart(k,dt){shredTick(k,dt);turretTick(k,dt);promoTick(k,dt);if(k.clockOwn>0)k.clockOwn-=dt;if(k.turV>0)k.turV-=dt}
/* visual cues for the item system (shredder blades, turret, slipstream streaks, promotion beam, Royal Flush bubbles) */
function itemVisuals(k,dt,fx,fz,lx,lz){const m=k.mesh;
  if(k.shred>0){if(!k.shrM){const g=new THREE.Group();for(let i=0;i<6;i++){const b=new THREE.Mesh(gBox(1.15,.14,.3),MB(0xf4f6fa));const a=i/6*6.283;b.position.set(Math.cos(a)*1.5,.75,Math.sin(a)*1.5);b.rotation.y=-a;g.add(b)}m.add(g);k.shrM=g}k.shrM.visible=true;k.shrM.rotation.y+=dt*16}else if(k.shrM)k.shrM.visible=false;
  if(k.turV>0){if(!k.turM){const g=new THREE.Group();add(g,gBox(.55,.3,.5),M(0xc9463a),0,0,0);add(g,gCyl(.09,.09,.9,8),MP(0xcccccc,90),0,.1,.5).rotation.x=Math.PI/2;add(g,gBox(.5,.08,.1),MP(0xcccccc,90),0,.2,.2);g.position.set(0,2.0,-.35);m.add(g);k.turM=g}k.turM.visible=true;k.turM.rotation.y=Math.sin(raceT*3+k.slot)*.35}else if(k.turM)k.turM.visible=false;
  if(k.slipOn&&Math.random()<.7)spark(k.x-fx*1.3+lx*(Math.random()-.5)*1.6,.5+Math.random()*.9,k.z-fz*1.3+lz*(Math.random()-.5)*1.6,-fx*10,0,-fz*10,0xffffff,.22,.35);
  if(k.flushT>0&&Math.random()<.8)spark(k.x-fx*1.2+(Math.random()-.5),.5+Math.random(),k.z-fz*1.2+(Math.random()-.5),0,1.5,0,0x9fd8ff,.5,.55);
  if(k.tslow>0&&Math.random()<.25)spark(k.x+(Math.random()-.5)*2,.4+Math.random()*1.6,k.z+(Math.random()-.5)*2,0,1.2,0,0x8fb4ff,.5,.4);
  const pb=k.promoBeam;if(pb){pb.t-=dt;if(pb.t<=0||!pb.tg||pb.tg.gone)k.promoBeam=null;else{if(!k.cord2){k.cord2=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,1,6),new THREE.MeshBasicMaterial({color:0xffd23f}));scene.add(k.cord2)}const t=pb.tg,dx=t.x-k.x,dz=t.z-k.z,dy=t.y-k.y,L=Math.hypot(dx,dz,dy)||1;k.cord2.visible=true;k.cord2.position.set((k.x+t.x)/2,1.3+(k.y+t.y)/2,(k.z+t.z)/2);k.cord2.scale.set(1+Math.sin(raceT*30)*.4,L,1+Math.sin(raceT*30)*.4);k.cord2.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,dy,dz).normalize())}}
  if(!k.promoBeam&&k.cord2)k.cord2.visible=false;
  if(k.promoFx>0&&Math.random()<.9)spark(k.x+(Math.random()-.5)*2,.4+Math.random()*2,k.z+(Math.random()-.5)*2,0,3,0,[0xffd23f,0x6fe8ff][Math.floor(Math.random()*2)],.5,.5)}

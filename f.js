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
function itemWeights(k,pi){const p=pi==null?posIdx(k):pi,h=k.hist||[],L=k.st&&k.st.lucky?1.9:1,w={};for(const i in IW){let x=IW[i][p];if(!x)continue;if(STRONG.has(i))x*=L;if(h[0]===i)x=0;else if(h[1]===i)x*=.35;if(x>0)w[i]=x}return w}
function pickItem(k){if(RC.mode==='tt')return'coffee';const w=itemWeights(k);let t=0;for(const i in w)t+=w[i];let x=Math.random()*t,it='coffee';for(const i in w){x-=w[i];if(x<=0){it=i;break}}
  k.hist=[it,(k.hist||[])[0]];return it}

/* ---------- world objects: walls, toner clouds, pickup pads (all bounded, all spawned from the same few numbers on every client) ---------- */
let walls=[],clouds=[],tpads=[];
function itemWorldReset(){walls=[];clouds=[];tpads=[]}
function trackAt(fi,lat){const N=TR.N,i=((Math.round(fi)%N)+N)%N,p=TR.P[i],q=TR.Nn[i],t=TR.T[i];return{i,x:p.x+q.x*lat,z:p.z+q.z*lat,h:TR.H[i],tx:t.x,tz:t.z,nx:q.x,nz:q.z}}
let _wbT=null,_inkT=null;
function wbTex(){if(_wbT)return _wbT;_wbT=ctex(256,128,(g,w,h)=>{g.fillStyle='#f6f7f4';g.fillRect(0,0,w,h);g.strokeStyle='#2a3b66';g.lineWidth=5;g.font='700 26px Rubik,sans-serif';g.fillStyle='#2a3b66';g.fillText('Q4 SYNERGY',14,38);g.lineWidth=3;g.beginPath();g.moveTo(14,56);g.lineTo(110,56);g.moveTo(14,70);g.lineTo(80,70);g.stroke();
  g.strokeStyle='#c9463a';g.strokeRect(130,52,100,56);g.beginPath();g.moveTo(130,108);g.lineTo(230,52);g.stroke();g.fillStyle='#2f7f4f';g.beginPath();g.arc(40,100,12,0,7);g.fill()});_wbT.keep=true;_wbT.wrapS=_wbT.wrapT=THREE.ClampToEdgeWrapping;return _wbT}
function inkTex(){if(_inkT)return _inkT;_inkT=ctex(64,64,(g)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(18,16,28,.95)');gr.addColorStop(.55,'rgba(26,22,38,.7)');gr.addColorStop(1,'rgba(26,22,38,0)');g.fillStyle=gr;g.fillRect(0,0,64,64)});_inkT.keep=true;_inkT.wrapS=_inkT.wrapT=THREE.ClampToEdgeWrapping;return _inkT}
/*HIT*/function wallFree(idx,c,half){/* widest gap (m, for a kart centre) left across the road by the live boards near idx plus a new one at lateral c; need >= 3 */const N=TR.N,lim=TR.hw-.5,iv=[[c-half-.15-KR,c+half+.15+KR]];for(const w of walls){let d=Math.abs(w.idx-idx);if(d>N/2)d=N-d;if(d*TR.sp<9)iv.push([w.lat-w.half-.15-KR,w.lat+w.half+.15+KR])}iv.sort((p,q)=>p[0]-q[0]);let best=0,cur=-lim;for(const v of iv){if(v[0]>cur)best=Math.max(best,Math.min(v[0],lim)-cur);cur=Math.max(cur,v[1])}best=Math.max(best,lim-cur);return best}
function spawnWall(fi,lat,owner){if(!TR)return;const half=TR.hw*.5;let c=clamp(+lat||0,-TR.hw+half,TR.hw-half);/*HIT: the new board must leave a lane: try the other side, then shift back along the road, else do not place it*/let ok=wallFree(fi,c,half)>=1.5;if(!ok&&wallFree(fi,-c,half)>=1.5){c=-c;ok=true}for(let s=1;!ok&&s<=3;s++){const f2=((fi-s*7)%TR.N+TR.N)%TR.N;if(wallFree(f2,c,half)>=1.5){fi=f2;ok=true}}if(!ok)return;const a=trackAt(fi,c);if(walls.length>=5){const o=walls.shift();scene.remove(o.m)}
  const g=new THREE.Group(),len=half*2;add(g,gBox(len+.3,1.9,.2),M(0x4a5060),0,1.45,0);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(len,1.6),new THREE.MeshBasicMaterial({map:wbTex()}));f.position.set(0,1.45,.11);g.add(f);const b=f.clone();b.position.z=-.11;b.rotation.y=Math.PI;g.add(b);
  for(const s of[-1,1])add(g,gCyl(.09,.09,.55,8),M(0x2b3140),s*(half-.3),.28,0);
  g.position.set(a.x,a.h,a.z);g.rotation.y=Math.atan2(-a.nz,a.nx);scene.add(g);walls.push({m:g,h:a.h,x:a.x,z:a.z,tx:a.tx,tz:a.tz,nx:a.nx,nz:a.nz,half,life:9,idx:a.i,lat:c,owner,cd:{}})}
function spawnCloud(fi,lat,owner){if(!TR)return;const R=clamp(TR.hw*.55,3.6,4.4),c=clamp(+lat||0,-TR.hw*.3,TR.hw*.3),a=trackAt(fi,c);if(clouds.length>=3){const o=clouds.shift();scene.remove(o.m)}
  const g=new THREE.Group(),tex=inkTex(),sp=[];for(let i=0;i<8;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:.85}));const r=Math.random()*R*.45,an=Math.random()*6.28;m.position.set(Math.cos(an)*r,1.1+Math.random()*2,Math.sin(an)*r);const s=R*(1+Math.random()*.3);/*HIT: visible blob radius is about .85 R = the hit radius*/m.scale.set(s,s*.8,1);g.add(m);sp.push({m,ph:Math.random()*6,y:m.position.y})}
  {const rg=new THREE.Mesh(new THREE.RingGeometry(R*.85*.94,R*.85,40),new THREE.MeshBasicMaterial({color:0x8a7fb0,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide}));rg.rotation.x=-Math.PI/2;rg.position.y=.14;g.add(rg)}g.position.set(a.x,a.h,a.z);scene.add(g);clouds.push({m:g,h:a.h,sp,x:a.x,z:a.z,R,life:7,seen:{},idx:a.i,lat:c,owner})}
function spawnRun(fi,lat,owner){if(!TR)return;lat=clamp(+lat||0,-TR.hw+2,TR.hw-2);for(let j=0;j<3;j++){const a=trackAt(fi+(11+j*8)/TR.sp,lat);if(tpads.length>=9){const o=tpads.shift();scene.remove(o.m)}
    const g=new THREE.Group(),pl=new THREE.Mesh(new THREE.PlaneGeometry(3,4.6),new THREE.MeshBasicMaterial({map:TR.padTex,transparent:true}));pl.rotation.x=-Math.PI/2;g.add(pl);
    const ring=new THREE.Mesh(new THREE.RingGeometry(1.9,2.25,24),new THREE.MeshBasicMaterial({color:0x6fe8ff,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.02;g.add(ring);
    g.position.set(a.x,.06+a.h,a.z);g.rotation.y=Math.atan2(a.tx,a.tz)+Math.PI;scene.add(g);tpads.push({m:g,h:a.h,ring,x:a.x,z:a.z,life:10,seen:{},idx:a.i,lat})}}
function killObj(list,o){const i=list.indexOf(o);if(i>=0)list.splice(i,1);scene.remove(o.m)}
/* per-frame world upkeep + collisions; only karts this client controls are affected (victim decides) */
function itemWorldTick(dt){
  for(let i=walls.length-1;i>=0;i--){const w=walls[i];w.life-=dt;if(w.life<=0){killObj(walls,w);continue}if(w.life<1)w.m.visible=Math.floor(w.life*14)%2===0;
    for(const k of karts){if(k.gone||k.ctl==='remote')continue;const dx=k.x-w.x,dz=k.z-w.z,d=dx*w.tx+dz*w.tz;if(!HIT.wall(w,k.x,k.z,k.y-w.h))continue;/*HIT: the drawn board (thickness .2) swept by the kart radius*/
      /*HIT: the first kart to touch a board smashes it (it is gone for every client); a star / auto kart plows through; the board is removed, so no kart can be left wedged against it*/
      burst(HIT.cx,w.h+HIT.cy,HIT.cz,18,[0xffffff,0xc9d1e4,0x2a3b66],12);if(AC&&k.view)sfx.hit();if(!(k.star>0||k.auto>0)){const vT=k.vx*w.tx+k.vz*w.tz;k.vx*=.62;k.vz*=.62;ks(k,'bump');if(k.view){k.view.shake=.3;say(k,'Whiteboard smashed!')}}
      netEv(k,'wallx',[w.idx,Math.round(w.lat*10)/10]);killObj(walls,w);break}}
  for(let i=clouds.length-1;i>=0;i--){const c=clouds[i];c.life-=dt;if(c.life<=0){killObj(clouds,c);continue}const f=clamp(c.life/1.2,0,1);for(const s of c.sp){s.m.material.opacity=.85*f;s.m.position.y=s.y+Math.sin(raceT*1.3+s.ph)*.2}
    for(const k of karts){if(k.gone||k.ctl==='remote'||k.finished||k.y-c.h>2.2||k.y-c.h<-2||(c.seen[k.slot]&&!(k.inkT>0)))continue;if(HIT.cloud(c,k.x,k.z,k.y-c.h)){/*HIT: the visible cloud ring*/if(!c.seen[k.slot]){c.seen[k.slot]=1;applyFx(k,'ink',c.owner)}else if(k.inkT>0)k.inkT=Math.max(k.inkT,1.4)}}}
  for(let i=tpads.length-1;i>=0;i--){const p=tpads[i];p.life-=dt;if(p.life<=0){killObj(tpads,p);continue}p.ring.material.opacity=p.life<2?(Math.floor(p.life*8)%2?.85:.15):.85;
    for(const k of karts){if(k.gone||k.ctl==='remote'||!k.grounded||p.seen[k.slot])continue;if(HIT.tpad(p,k.x,k.z,k.y-p.h)){p.seen[k.slot]=1;k.boost=Math.max(k.boost,.8*k.st.boostMul*k.st.show*k.st.padK);ks(k,'pad')}}}
}

/* ---------- per-kart item timers (shredder, turret, promotion, input lag) ---------- */
function shredTick(k,dt,rem){if(!(k.shred>0))return;if(!rem)k.shred-=dt;let got=0;/* SGP-059: rem=true for a shredder simulated on another client: the same world objects are destroyed here too, so a shot it shredded cannot still hit a racer on this client */
  for(let i=projs.length-1;i>=0;i--){const p=projs[i];if(p.owner===k)continue;const dx=p.x-k.x,dz=p.z-k.z;if(dx*dx+dz*dz<HIT.R.shred*HIT.R.shred){burst(p.x,1,p.z,10,[0xf2f0ea,0xe2452f,0xffffff],9);scene.remove(p.m);projs.splice(i,1);got++}}
  for(let i=puddles.length-1;i>=0;i--){const p=puddles[i],dx=p.x-k.x,dz=p.z-k.z;if(dx*dx+dz*dz<HIT.R.shred*HIT.R.shred){burst(p.x,.5,p.z,6,[0xf2f0ea,0x9aa0aa],6);scene.remove(p.m);puddles.splice(i,1);got++}}
  for(let i=walls.length-1;i>=0;i--){const w=walls[i],dx=w.x-k.x,dz=w.z-k.z;if(dx*dx+dz*dz<HIT.R.shred*HIT.R.shred){burst(w.x,1.2,w.z,14,[0xffffff,0xc9d1e4],10);killObj(walls,w);got++}}
  for(let i=clouds.length-1;i>=0;i--){const c=clouds[i],dx=c.x-k.x,dz=c.z-k.z,r=HIT.R.shred;if(dx*dx+dz*dz<r*r){c.life=Math.min(c.life,.5);got++}}
  if(got&&!rem){k.boost=Math.max(k.boost,.35*k.st.boostMul);if(AC&&k.view)tone(900,.1,'square',.06,.5);if(k.view)say(k,'Shredded!')}
  if(Math.random()<.6)spark(k.x+(Math.random()-.5)*2.4,.4+Math.random()*1.4,k.z+(Math.random()-.5)*2.4,0,2,0,[0xf2f0ea,0xe2452f,0xffd23f][Math.floor(Math.random()*3)],.45,.4);if(k.shred<=0)say(k,'Shredder off')}
function turretStart(k){k.tur={n:3,t:.4};k.turV=3.4;netEv(k,'turret',[]);say(k,'Stapler Turret online!')}
function turretTick(k,dt){if(!k.tur)return;const T=k.tur;T.t-=dt;if(T.t>0)return;T.t=1.0;T.n--;
  let tg=null,bd=1e9;for(const o of karts){if(o===k||o.gone||o.finished)continue;const d=(o.prog-k.prog)*TR.sp;if(d>2&&d<75&&d<bd){bd=d;tg=o}}
  const fi=Math.round(k.idx)%TR.N,lat=clamp(k.onShort?0:latOf(k),-TR.hw+1,TR.hw-1);spawnProj('staple',k,fi,lat,tg,1);netEv(k,'staple',[fi,Math.round(lat*10)/10,tg?tg.slot:-1,1]);ks(k,'use');
  if(T.n<=0)k.tur=null}
function lagInput(k,inp,dt){if(!(k.lag>0)){k.lagBuf=null;return inp}k.lag-=dt;const B=k.lagBuf||(k.lagBuf=[]);B.push({t:raceT,i:inp});while(B.length>1&&B[1].t<=raceT-.3)B.shift();return B[0].i}
/* Lucky Promotion: 1.5 s visible warning for both racers, then the two swap places (victim decides in online games, the shield / Crunch Time cancel it) */
function promoStart(k){const t=ahead1(k);if(!t){useFallback(k,'Nobody ahead: small boost');return true}
  k.promo={t:1.5,tg:t,ack:RC.online&&t.ctl==='remote'?0:1,wait:.8};k.promoBeam={tg:t,t:1.5};if(t.ctl!=='remote'){if(!applyFx(t,'promo',k)){k.promo=null;say(k,'Promotion refused!');return true}}
  netEv(k,'promo',[t.slot]);say(k,'Promotion for '+t.name+' in 1.5s...');return true}
function canMoveK(k){return k&&!k.gone&&!k.finished&&k.grounded&&!k.fall&&k.y-(k.gH||0)<.8&&k.spin<=0}
function placeLike(k,s){k.x=s.x;k.z=s.z;k.y=TR.H[Math.round(s.idx)%TR.N]||0;k.gH=k.y;k.hbP=null;k.vy=0;k.grounded=true;k.h=s.h;const sp=Math.max(6,Math.abs(k.speed));k.vx=Math.sin(s.h)*sp;k.vz=Math.cos(s.h)*sp;k.speed=sp;k.drifting=false;k.dCharge=0;k.onShort=false;k.mi=nearMain(k.x,k.z,Math.round(s.idx)%TR.N,60);k.idx=s.idx;k.lap=s.lap;k.maxLap=Math.max(k.maxLap,k.lap);k.prog=k.lap*TR.N+k.idx;k.inv=Math.max(k.inv,1.2);k.stuck=0;k.promoFx=.8}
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
  if(type==='ink'){o.inkT=3.0;if(hu&&typeof popFx==='function')popFx(o.view,'ink');else{o.slow=Math.max(o.slow,.7);o.weave=1.3}say(o,'Toner cloud! Can\'t see the road');ks(o,'hit');return true}
  if(type==='clock'){o.tslow=2.0;if(hu&&typeof popFx==='function')popFx(o.view,'clock');say(o,'OVERTIME! Everything slows down');ks(o,'hit');return true}
  if(type==='muzak'){o.lag=2.2;o.lagBuf=null;if(hu&&typeof popFx==='function')popFx(o.view,'muzak');say(o,'Elevator music: laggy controls');ks(o,'hit');return true}
  if(type==='promo'){o.promoT=1.5;o.promoWith=from;if(RC.online&&from&&from.ctl==='remote')netEv(o,'promoOk',[from.slot,1]);ks(o,'hit');say(o,'Lucky Promotion for '+from.name+' in 1.5s!');return true}
  return false}
function fxBusy(k){const v=k.view;return k.meet>0||k.swap>0||k.drill>0||k.lag>0||k.tslow>0||k.inkT>0||k.promoT>0||!!(v&&((v.pops&&v.pops.length)||(v.notes&&v.notes.length)||(v.popQ&&v.popQ.length)))}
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
function rubber(k,lead){const N=TR.N,rb=(RC.cls!=null&&CLASSES[RC.cls]&&CLASSES[RC.cls].rb)||.05;/* SGP-038: catch-up strength per class (a.js CLASSES.rb), same slope as before at .05 */let c=clamp((lead-k.prog)/N*rb*10,-rb,rb);if(c>0&&lead>(RC.laps+1)*N-N*.12)c*=.35;return c}
function fKart(k,dt){shredTick(k,dt);turretTick(k,dt);promoTick(k,dt);if(k.clockOwn>0)k.clockOwn-=dt;if(k.turV>0)k.turV-=dt}
/* visual cues for the item system (shredder blades, turret, slipstream streaks, promotion beam, Royal Flush bubbles) */
function itemVisuals(k,dt,fx,fz,lx,lz){const m=k.mesh;
  if(k.shred>0){if(!k.shrM){const g=new THREE.Group();for(let i=0;i<6;i++){const b=new THREE.Mesh(gBox(1.15,.14,.3),MB(0xf4f6fa));const a=i/6*6.283;b.position.set(Math.cos(a)*1.5,.75,Math.sin(a)*1.5);b.rotation.y=-a;g.add(b)}m.add(g);k.shrM=g}k.shrM.visible=true;k.shrM.rotation.y+=dt*16}else if(k.shrM)k.shrM.visible=false;
  if(k.shred>0){if(!k.shrR||k.shrR.parent!==scene){k.shrR=new THREE.Mesh(new THREE.RingGeometry(HIT.R.shred*.95,HIT.R.shred,48),new THREE.MeshBasicMaterial({color:0xf4f6fa,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide}));k.shrR.rotation.x=-Math.PI/2;k.shrR.renderOrder=37;scene.add(k.shrR)}k.shrR.visible=true;k.shrR.position.set(k.x,(k.gH||0)+.13,k.z)}else if(k.shrR)k.shrR.visible=false;/*HIT: ring = the shredder's reach*/
  if(k.turV>0){if(!k.turM){const g=new THREE.Group();add(g,gBox(.55,.3,.5),M(0xc9463a),0,0,0);add(g,gCyl(.09,.09,.9,8),MP(0xcccccc,90),0,.1,.5).rotation.x=Math.PI/2;add(g,gBox(.5,.08,.1),MP(0xcccccc,90),0,.2,.2);g.position.set(0,2.0,-.35);m.add(g);k.turM=g}k.turM.visible=true;k.turM.rotation.y=Math.sin(raceT*3+k.slot)*.35}else if(k.turM)k.turM.visible=false;
  if(k.slipOn&&Math.random()<.7)spark(k.x-fx*1.3+lx*(Math.random()-.5)*1.6,.5+Math.random()*.9,k.z-fz*1.3+lz*(Math.random()-.5)*1.6,-fx*10,0,-fz*10,0xffffff,.22,.35);
  if(k.flushT>0&&Math.random()<.8)spark(k.x-fx*1.2+(Math.random()-.5),.5+Math.random(),k.z-fz*1.2+(Math.random()-.5),0,1.5,0,0x9fd8ff,.5,.55);
  if(k.tslow>0&&Math.random()<.25)spark(k.x+(Math.random()-.5)*2,.4+Math.random()*1.6,k.z+(Math.random()-.5)*2,0,1.2,0,0x8fb4ff,.5,.4);
  const pb=k.promoBeam;if(pb){pb.t-=dt;if(pb.t<=0||!pb.tg||pb.tg.gone)k.promoBeam=null;else{if(!k.cord2){k.cord2=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,1,6),new THREE.MeshBasicMaterial({color:0xffd23f}));scene.add(k.cord2)}const t=pb.tg,dx=t.x-k.x,dz=t.z-k.z,dy=t.y-k.y,L=Math.hypot(dx,dz,dy)||1;k.cord2.visible=true;k.cord2.position.set((k.x+t.x)/2,1.3+(k.y+t.y)/2,(k.z+t.z)/2);k.cord2.scale.set(1+Math.sin(raceT*30)*.4,L,1+Math.sin(raceT*30)*.4);k.cord2.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,dy,dz).normalize())}}
  if(!k.promoBeam&&k.cord2)k.cord2.visible=false;
  if(k.promoFx>0&&Math.random()<.9)spark(k.x+(Math.random()-.5)*2,.4+Math.random()*2,k.z+(Math.random()-.5)*2,0,3,0,[0xffd23f,0x6fe8ff][Math.floor(Math.random()*2)],.5,.5)}

/* ---------- prank overlays v2: bigger, louder, still inside the victim's own view (set up after d.js has defined the originals; all styling inline) ---------- */
(function(){
 const css=document.createElement('style');css.textContent='@keyframes ptPulse{to{transform:translateX(-50%) scale(1.05)}}@keyframes ptGlow{from{opacity:.35}to{opacity:1}}@keyframes ptKey{0%{transform:translateX(0)}50%{transform:translateX(var(--d))}100%{transform:translateX(0)}}@keyframes ptEq{from{height:15%}to{height:100%}}@keyframes ptPop{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}';document.head.appendChild(css);
 const TXT=[['You\'ve won a free stapler!','Click here to claim'],['Printer needs your attention','Toner low: 3%'],['Update 1 of 847','Restart required'],['Reply-all storm detected','47 unread messages'],['Your cubicle lease is expiring','Renew for $0.99'],['Low disk space','Cleaning... 0%'],['Syncing 14,203 sticky notes','Please wait'],['Meeting moved to 7:00 AM','Accept / Decline'],['Your PC is slow!','Download RAM now'],['Congratulations!','You are visitor #1,000,000']];
 const rnd=(a,b)=>a+Math.random()*(b-a),blip=(f,d,v)=>{try{if(AC)tone(f,d,'square',v||.05)}catch(e){}};
 const dims=v=>({W:v.el.clientWidth||innerWidth,H:v.el.clientHeight||innerHeight});
 function spawnPop(v,spec){const {W,H}=dims(v);v.pops=v.pops||[];const T=TXT[Math.floor(Math.random()*TXT.length)],d=el('div','pop'),tb=el('div','pt'),x=el('button','px','x'),bd=el('div','pb');x.setAttribute('aria-label','Close');
  tb.append(el('span','',T[0].length>22?'System Alert':T[0].slice(0,18)),x);bd.append(el('i','','!'),el('p','',T[0]),el('u','',T[1]));d.append(tb,bd);
  const w=Math.min(W-10,Math.max(150,Math.min(700,W*((W<520&&H>=420)?rnd(.58,.7):rnd(.3,.38)),(H-62)*rnd(.46,.56)/.7))),hEst=w*.7;d.style.width=w+'px';d.style.maxWidth='96%';bd.style.fontSize=Math.round(clamp(w/15,10,26))+'px';tb.style.fontSize=Math.round(clamp(w/20,10,18))+'px';bd.style.minHeight=Math.round(w*.58)+'px';
  x.style.minWidth=x.style.minHeight=Math.round(clamp(w/9,30,44))+'px';d.style.animation='ptPop .14s ease-out both';
  /* SGP-052: pop-ups are spread over the view with a low-discrepancy sequence (spec.i) so the virus reliably covers the middle; a dodging window re-places itself at random */
  const place=rand=>{const fr=q=>q-Math.floor(q),sq=!rand&&spec.i!=null,fx=sq?fr(.5+spec.i*.7548776662):Math.random(),fy=sq?fr(.5+spec.i*.569840291):Math.random(),mL=Math.max(3,W-w-3),mT=Math.max(34,H-hEst-70);d.style.left=clamp(3+fx*(mL-3)+rnd(-.03,.03)*W,3,mL)+'px';d.style.top=clamp(34+fy*(mT-34)+rnd(-.02,.02)*H,34,mT)+'px'};place();
  const p={el:d,t:Math.max(.6,(v.popEnd||raceT+4.8)-raceT),dodge:!!spec.dodge,resp:!!spec.resp};
  const close=ev=>{ev.preventDefault();ev.stopPropagation();if(p.dodge){p.dodge=false;place(true);d.style.animation='none';void d.offsetWidth;d.style.animation='ptPop .14s ease-out both';blip(500,.06);return}
   closePopEl(v,p);blip(780,.05);if(p.resp&&!spec.again&&raceT<(v.popEnd||0)-.8){v.popQ=v.popQ||[];v.popQ.push({at:(v.popT||0)+.35,again:true})}};
  x.onclick=close;x.ontouchend=close;d.onpointerdown=ev=>ev.stopPropagation();
  v.pops.push(p);v.el.append(d);v.shake=Math.max(v.shake||0,.28);blip(220+Math.random()*320,.07,.045)}
 function virus(v){if(v.pops)for(const p of v.pops)p.el.remove();v.pops=[];const {W,H}=dims(v),n=(W<520&&H>=420)?4:4;v.popEnd=raceT+4.8;v.popT=0;v.popQ=[];
  for(let i=0;i<n;i++)v.popQ.push({at:i*.1,i,dodge:i===2||i===6,resp:i===1||i===4||i===9});v.kart.popSlow=Math.max(v.kart.popSlow||0,4);viewSay(v,'POP-UPS! Close them (X, tap or item key)')}
 function notes(v){const {W,H}=dims(v);v.notes=v.notes||[];const n=W<520?13:17,cols=['#f4dc5a','#f2d13f','#f7e77a','#ffb3c7','#9ce3a5'],tx=['Call Gary','TPS report','Buy milk','Fix printer','Pass code: 1234','Q4!!','Ask HR','Lunch?','URGENT','See me'];
  for(let i=0;i<n;i++){const d=el('div','note2'),sz=Math.round(clamp(W*rnd(.15,.22),64,140));d.style.width=d.style.height=sz+'px';d.style.fontSize=Math.round(sz/6.5)+'px';d.style.padding='8%';
   d.style.left=clamp(W*(.5+rnd(-.5,.5)*(i<n/2?.7:1))-sz/2,2,W-sz-2)+'px';d.style.top=clamp(H*rnd(.08,.72),30,H-sz-40)+'px';d.style.background=cols[i%cols.length];d.style.transform='rotate('+rnd(-17,17)+'deg)';d.textContent=tx[i%tx.length];d.style.pointerEvents='auto';
   const e={el:d,t:1.1+(i/n)*3.5};d.onpointerdown=ev=>{ev.stopPropagation();const j=v.notes.indexOf(e);if(j>=0){v.notes.splice(j,1);d.classList.add('peel');setTimeout(()=>d.remove(),420);blip(900,.04,.03)}};v.notes.push(e);v.el.append(d)}
  v.shake=Math.max(v.shake||0,.3);blip(180,.12,.05);v.kart.popSlow=Math.max(v.kart.popSlow||0,3.2);viewSay(v,'STICKY NOTES! Tap to peel, or boost them off')}
 function ink(v){if(v.inkEl)v.inkEl.remove();const e=el('div','inkfx');e.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:3;transition:opacity .12s;background:radial-gradient(ellipse 46% 26% at 50% 100%,rgba(10,8,16,.15) 0,rgba(10,8,16,.8) 80%),linear-gradient(to bottom,rgba(10,8,16,.985),rgba(10,8,16,.95))';
  const t=el('div','','TONER CLOUD');t.style.cssText='position:absolute;left:0;right:0;top:34%;text-align:center;font:800 clamp(20px,6vw,44px) Rubik,sans-serif;color:#cfd3e8;opacity:.8;letter-spacing:.08em';e.append(t);v.el.prepend(e);v.inkEl=e;v.kart.popSlow=Math.max(v.kart.popSlow||0,2.6);v.shake=Math.max(v.shake||0,.3)}
 function banner(v,key,css,html,cls){if(v[key])v[key].remove();const e=el('div',cls||'');e.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:4;'+css;e.innerHTML=html;v.el.prepend(e);v[key]=e}
 function swap(v){banner(v,'swapEl','box-shadow:inset 0 0 0 7px #ff2d9b,inset 0 0 90px 10px rgba(255,45,155,.55);animation:ptGlow .25s infinite alternate','<div style="position:absolute;left:0;right:0;top:18%;text-align:center;font:800 clamp(22px,7vw,52px) Rubik,sans-serif;color:#fff;text-shadow:3px 3px 0 #ff2d9b,-2px -2px 0 #10131c">&#8644; CONTROLS SWAPPED &#8644;</div><div style="position:absolute;left:50%;top:36%;transform:translateX(-50%);display:flex;gap:18px;font:800 clamp(24px,8vw,56px) Rubik,sans-serif"><span style="--d:60px;animation:ptKey .7s infinite;background:#fff;color:#10131c;border:4px solid #10131c;border-radius:10px;padding:2px 16px">A</span><span style="--d:-60px;animation:ptKey .7s infinite;background:#fff;color:#10131c;border:4px solid #10131c;border-radius:10px;padding:2px 16px">D</span></div>');blip(300,.25,.07);v.shake=Math.max(v.shake||0,.4)}
 function muzakBanner(v){if(!v.muzEl)return;const b=el('div');b.style.cssText='position:absolute;left:0;right:0;top:20%;text-align:center;font:800 clamp(18px,6vw,40px) Rubik,sans-serif;color:#fff;text-shadow:3px 3px 0 #7a3fc4';b.innerHTML='&#9834; ELEVATOR MUSIC &#9834;<div style="font-size:.5em;opacity:.9">your controls are lagging</div>';const eq=el('div');eq.style.cssText='position:absolute;left:50%;bottom:26%;transform:translateX(-50%);display:flex;gap:6px;align-items:flex-end;height:60px';for(let i=0;i<9;i++){const s=el('i');s.style.cssText='display:block;width:9px;background:#d9a8ff;animation:ptEq '+(.25+i%4*.09)+'s infinite alternate;height:30%';eq.append(s)}v.muzEl.append(b,eq);v.shake=Math.max(v.shake||0,.3);blip(330,.2,.05)}
 function meetStyle(v){const c=v.meetEl;if(!c)return;c.style.cssText+=';top:12%;width:min(88%,360px);max-width:none;background:#fff0ec;border-color:#d8261b;animation:ptPulse .45s infinite alternate';const mc=c.querySelector('.mc');if(mc)mc.style.cssText+=';font-size:76px;color:#d8261b';const b=c.querySelector('b');if(b)b.textContent='MANDATORY MEETING!';banner(v,'meetFx','box-shadow:inset 0 0 0 6px #d8261b,inset 0 0 80px 8px rgba(216,38,27,.55);animation:ptGlow .3s infinite alternate','');v.meetSec=0;v.shake=Math.max(v.shake||0,.4);blip(440,.3,.08)}
 function patch(){const oPop=window.popFx,oTick=window.popTick,oClear=window.popClear;if(typeof oPop!=='function'||typeof oTick!=='function'||window.__fxPatched)return;window.__fxPatched=1;
  window.popFx=function(v,type){if(!v||!v.el)return;if(type==='virus')return virus(v);if(type==='notes')return notes(v);if(type==='ink')return ink(v);if(type==='swap')return swap(v);
   oPop(v,type);if(type==='muzak')muzakBanner(v);else if(type==='meeting')meetStyle(v)};
  window.popTick=function(v,dt){oTick(v,dt);const k=v.kart;
   if(v.popQ&&v.popQ.length){v.popT=(v.popT||0)+dt;while(v.popQ.length&&v.popQ[0].at<=v.popT)spawnPop(v,v.popQ.shift())}
   if(v.popEnd&&raceT>v.popEnd+.15&&v.pops&&v.pops.length){for(const p of v.pops)p.el.remove();v.pops=[];v.popQ=[]}
   if(k.finished&&v.pops&&v.pops.length){for(const p of v.pops)p.el.remove();v.pops=[];v.popQ=[]}
   if(v.swapEl&&!(k.swap>0)){v.swapEl.remove();v.swapEl=null}
   if(v.meetFx&&!v.meetEl){v.meetFx.remove();v.meetFx=null}
   if(v.meetEl&&k.meet>0){const s=Math.ceil(k.meet);if(s!==v.meetSec){v.meetSec=s;blip(s===1?980:660,.18,.08);v.shake=Math.max(v.shake||0,.25)}}};
  window.popClear=function(v,type){oClear(v,type);if(type==='virus')v.popQ=[];if(type==='meeting'&&v.meetFx){v.meetFx.remove();v.meetFx=null}}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',patch);else patch()})();

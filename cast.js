'use strict';
/* ===== Swivel GP — cast kit glue (0.12.0-cast) =====
   k.js (the character kit adapter, re-exported by the character agent) wraps CAST.build / attach / pose and falls back to the code-built driver per driver
   whenever a model is not loaded. This file decides WHEN models are loaded:
     - only the drivers a race needs (<= 6 karts, plus the ghost driver in Time Trial), only the LOD in use (High = as_drv_<id>.glb, Low graphics = as_drv_<id>_lo.glb)
     - menus load the previewed driver on demand (the previous preview stays up until the new one is ready)
     - everything is cached for the session (KIT.raw); a model that fails or is slow (KG.ms) is simply skipped: that driver uses the code-built fallback, nothing ever blocks
   Refreshing the kit = re-copy kit/*.glb and kit/k.js next to the game (see /home/claude/t/cast/refresh_kit.sh). Nothing here depends on file contents. */
const KG={ms:6000,fetchMs:15000,retryMs:15000,pend:{},bytes:{},tms:{},failAt:{},log:[],gl:null};
KG.lod=()=>SAVE.opt.gfx?'hi':'lo';
KG.idOf=d=>{const x=typeof d==='number'?DRIVERS[drvIdx(d)]:d;return x&&x.id};
KG.file=(id,lod)=>'as_drv_'+id+(lod==='lo'?'_lo':'')+'.glb';
KG.key=(id,lod)=>id+':'+lod;
/* is this driver settled for the current LOD: loaded, or failed recently (so the fallback is used without waiting) */
KG.settled=(id,lod)=>{lod=lod||KG.lod();const k=KG.key(id,lod);return !!(typeof KIT!=='undefined'&&KIT.ok&&KIT.ok[k])||!KG.avail()||(KG.failAt[k]&&Date.now()-KG.failAt[k]<KG.retryMs)};
KG.avail=()=>typeof KIT!=='undefined'&&KIT.cfg&&typeof THREE!=='undefined'&&typeof THREE.GLTFLoader==='function';
KG.ready=ds=>ds.every(d=>{const id=KG.idOf(d);return !id||!KIT.cfg||!KIT.cfg[id]||KG.settled(id)});
KG.loadOne=function(id,lod){const k=KG.key(id,lod);if(KIT.ok[k])return Promise.resolve(true);
  if(KG.pend[k])return KG.pend[k];if(KG.failAt[k]&&Date.now()-KG.failAt[k]<KG.retryMs)return Promise.resolve(false);
  const t0=performance.now(),ac=typeof AbortController==='function'?new AbortController():null,tm=setTimeout(()=>{try{ac&&ac.abort()}catch(e){}},KG.fetchMs);
  const p=fetch((KIT.base||'')+KG.file(id,lod),ac?{signal:ac.signal}:undefined).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.arrayBuffer()}).then(buf=>new Promise((res,rej)=>{KG.bytes[k]=buf.byteLength;(KG.gl||(KG.gl=new THREE.GLTFLoader())).parse(buf,'',res,rej)}))
   .then(g=>{KIT.raw[k]=g.scene;KIT.ok[k]=1;delete KIT.fail[k];delete KG.failAt[k];KG.tms[k]=Math.round(performance.now()-t0);KG.log.push('ok '+k);return true})
   .catch(e=>{KIT.fail[k]=String(e&&e.message||e);KG.failAt[k]=Date.now();KG.log.push('fail '+k+' '+KIT.fail[k]);console.warn('KG: '+KG.file(id,lod)+' unavailable ('+KIT.fail[k]+'), using the code-built driver');return false})
   .then(r=>{clearTimeout(tm);delete KG.pend[k];return r});
  return KG.pend[k]=p};
/* load the given drivers (indices) in the current LOD. Resolves when all are settled or after the budget: never rejects, never waits longer than ms */
KG.need=function(ds,opt){opt=opt||{};if(!KG.avail())return Promise.resolve();const lod=opt.lod||KG.lod(),ms=opt.ms||KG.ms,seen={},jobs=[];
  for(const d of ds){const id=KG.idOf(d);if(!id||seen[id]||!KIT.cfg[id])continue;seen[id]=1;if(KG.settled(id,lod))continue;jobs.push(KG.loadOne(id,lod))}
  if(!jobs.length)return Promise.resolve();
  return Promise.race([Promise.all(jobs),new Promise(r=>setTimeout(r,ms))]).then(()=>{})};
/* session totals for the report / tests */
KG.stats=()=>{let n=0,b=0;for(const k in KG.bytes){n++;b+=KG.bytes[k]}return{files:n,bytes:b,loaded:Object.keys(KIT.ok||{}).length,failed:Object.keys(KIT.fail||{}).length,fallback:(KIT.stats&&KIT.stats.fallback)||0,built:(KIT.stats&&KIT.stats.built)||0}};
/* which driver indices does this race need (karts + ghost) */
KG.driversFor=function(rc){const out=[];for(const p of rosterPlan(rc))out.push(p.d);
  if(rc.mode==='tt'&&!rc.fixed&&typeof PF!=='undefined'){try{const g=PF.gload()[PF.ghostKey(rc.track,rc.cls)];if(g&&g.dr){const gi=DRIVERS.findIndex(d=>d.name===g.dr);if(gi>=0)out.push(gi)}}catch(e){}}
  return out};
/* the previewed driver may finish loading after the screen moved on: callers pass a callback that checks they are still current */
KG.when=(d,fn,ms)=>{if(KG.ready([d])){fn();return}KG.need([d],{ms:ms||5000}).then(fn)};

/*REL: KG.tags / KG.hud (name tags, Alex Classified strip) live in ux.js, which replaces anything defined here; the dead copies were removed.*/

/* ---------- signature chair flourish (cosmetic only: no stat changes anywhere): a driver on their own chair throws a few gold sparkles ---------- */
KG.install=function(){(function(){const _nk=newKart;newKart=function(slot,dr,ch){CAST.cut=1;let k;try{k=_nk.apply(this,arguments)}finally{CAST.cut=0}/*SEAT*/k.sigPair=sigPair(dr,ch);return k};
 const _kv=kartVisual;kartVisual=function(k,dt){_kv.apply(this,arguments);if(k.mesh&&k.mesh.fx)k.mesh.fx.reveal=k.finished?1:0;/* finish celebration: Hassan pulls his wrap down, Michael drops his hood */if(k.sigPair&&!k.gone&&k.mesh.visible&&Math.random()<dt*2.2)spark(k.x+(Math.random()-.5)*1.6,1.9+Math.random()*.9+k.y,k.z+(Math.random()-.5)*1.6,0,1.2,0,0xffd23f,.7,.4)}})();};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',KG.install);else KG.install();

/*SEAT*/ /* ===== seat audit fixes (0.12.x): (1) per chair x driver seat anchors, (2) lower chair backs on race karts so the chase camera sees the shoulders =====
   (1) CAST.FIT[chair name][driver id] = [dy,dz,dlean,dfootY,dfootZ,dhandX,dhandY,dhandZ] offsets baked from the numeric audit (/home/claude/t/seat: fit_all.js + fit_apply.js;
       t_seat.js in the playtest suite re-measures every combination). Applied on top of CAST.seat() (and k.js's per-driver seat) when the driver is attached.
   (2) CAST.CUT[chair name] = {y,k}: on karts built for a race (CAST.cut=1 while newKart runs) everything of the chair that is behind the driver (z < zb) and above height y is
       squashed to k of its height (chair space), ink hull included. The menu previews keep the full chair. A tall back otherwise hides the whole body from the chase
       camera (only 10-14% of the shoulder band is visible over an Executive / Ergo / Redline back, 0% over the Recliner) and the driver looks like a floating head. */
(function(){
CAST.fit=function(R,dr,ch){const t=CAST.FIT&&ch&&CAST.FIT[ch.name],e=t&&dr&&t[dr.id];if(!e||!R||!R.S)return R;const S=Object.assign({},R.S);
  S.hy+=e[0]||0;S.hz+=e[1]||0;S.lean+=e[2]||0;S.ft=Object.assign({},S.ft,{y:S.ft.y+(e[3]||0),z:S.ft.z+(e[4]||0)});
  if(S.hd&&S.hd.x!=null&&(e[5]||e[6]||e[7]))S.hd=Object.assign({},S.hd,{x:S.hd.x+(e[5]||0),y:S.hd.y+(e[6]||0),z:S.hd.z+(e[7]||0)});
  R.S=S;R.fit=e;if(CAST.SC&&CAST.SC!==1){R.sc=CAST.SC;R.root.scale.setScalar(R.sc)}R.root.position.set(0,S.hy,S.hz);return R};
CAST.SC=1.1;/* driver scale: the cast's legs (0.91) are too short for seat heights of 0.55-0.65 with the feet on the floor; 10% bigger closes the thigh/cushion overlap */
const _att=CAST.attach;CAST.attach=function(g,b,dr,ch){const R=_att.apply(this,arguments);try{if(CAST.FIT_ON!==false)CAST.fit(R,dr,ch)}catch(e){console.warn('seat fit',e)}return R};
const cutGeo=(geo,y0,k,zb)=>{const pa=geo&&geo.attributes&&geo.attributes.position;if(!pa)return 0;let n=0;for(let i=0;i<pa.count;i++){const y=pa.getY(i);if(y>y0&&pa.getZ(i)<zb){pa.setY(i,y0+(y-y0)*k);n++}}
  if(n){pa.needsUpdate=true;geo.computeBoundingSphere();geo.computeBoundingBox()}return n};
CAST.cutBack=function(g,ch){const c=CAST.CUT&&ch&&CAST.CUT[ch.name];if(!c||!g||!g.chair||CAST.CUT_ON===false)return 0;let n=0;
  for(const o of g.chair){if(!o.isMesh)continue;n+=cutGeo(o.geometry,c.y,c.k==null?.1:c.k,c.z==null?-.12:c.z);for(const h of o.children)if(h.isMesh&&h.userData&&h.userData.isHull)n+=cutGeo(h.geometry,c.y,c.k==null?.1:c.k,c.z==null?-.12:c.z)}
  g.cutN=n;return n};
const _mr=makeRacer;makeRacer=function(dr,ch){const g=_mr.apply(this,arguments);if(CAST.cut){try{CAST.cutBack(g,ch)}catch(e){console.warn('chair cut',e)}}return g};
CAST.CUT={"Task Chair":{y:0.87,k:.12,z:-.1},"The Executive":{y:0.87,k:.12,z:-.1},"Ergo 9000":{y:0.87,k:.12,z:-.1},"Redline GX":{y:0.87,k:.12,z:-.1},"Golden Throne":{y:0.87,k:.12,z:-.1},"Recliner":{y:0.94,k:.12,z:-.1},"The Porcelain Throne":{y:0.96,k:.12,z:-.1},"Captain's Chair":{y:0.91,k:.12,z:-.1},"Shopping Trolley":{y:0.82,k:.12,z:-.1},"Barber Chair":{y:0.98,k:.12,z:-.1},"Lawn Chair":{y:0.87,k:.12,z:-.1}};
})();
/*SEATFIT:BEGIN*/
/* per chair x driver trims on top of CAST.solveSeat ([dy,dz,dlean,dfootY,dfootZ,dhandX,dhandY,dhandZ], chair space). Pass 2 replaced the pass-1 optimiser table
   (it fixed penetration by standing the drivers up); the solver needs no trims at the moment. */
CAST.FIT={"Recliner":{yakob:[.004]},"Exercise Ball":{taylor:[.003]},"Shopping Trolley":{hassan:[-.004]}};/* pelvis-band trims of 3-4 mm */
/*SEATFIT:END*/
/*SEAT*/ /* ===== seat pass 2: analytic seat solver =====
   Every driver is placed from measured body dimensions and the chair's real seat surface instead of baked offsets:
     pelvis: buttocks ON the seat top (1.2 cm visual sink), back a hand's width off the backrest (chest/cloak clearance included);
     legs:   thigh angle and shin angle per chair family; the foot target is computed from them so the IK reproduces exactly that knee.
             If the sole would go under the floor / footrest the shin swings forward; if it cannot reach the floor the toes point down to touch it ('toe');
             short drivers (Yakob) dangle. Recliner, Barber, stools and the carts use explicit foot rests.
   CAST.DIM[id] = [drop hips->buttocks, hips->back of pelvis, hips->back of chest/cloak, ankle->sole] in root units (x R.sc), measured in a canonical sit
   (/home/claude/t/seat2/probe2.js). Code-built fallback drivers use CAST.DIM0 scaled by their thigh length. CAST.SEAT2[model] = chair surfaces (chair space,
   from the a.js builders): ys seat top, zb backrest face at pelvis height, tilt back recline, th/sh thigh/shin angles (deg), sup floor/rest height under the
   feet, fx foot spread, zf knee must clear this z (seat front), ft explicit ankle target. */
CAST.DIM0=[.116,.122,.14,.085];
CAST.DIM={bdog:[.113,.113,.125,.085],jordan:[.116,.118,.126,.085],ben:[.117,.118,.162,.085],hassan:[.125,.127,.16,.085],evan:[.119,.134,.135,.085],coulton:[.114,.12,.135,.085],
 zero:[.118,.109,.12,.085],vessey:[.119,.115,.122,.09],taylor:[.115,.126,.139,.09],yakob:[.123,.14,.15,.093],spinny:[.114,.125,.14,.083],alex:[.119,.125,.143,.083],michael:[.115,.108,.125,.083],mason:[.119,.115,.167,.083]};/* v4 photo pass: bdog/jordan/ben/evan/coulton/vessey/michael re-measured (probe2); hip drop kept >= the v3 value */
CAST.SEAT2={
 office:{ys:.634,zb:-.277,tilt:.12,th:3,sh:6,sup:0,fx:.12,zf:.36},
 captain:{ys:.632,zb:-.28,tilt:.1,th:3,sh:6,sup:0,fx:.12,zf:.36},
 lawn:{ys:.581,zb:-.334,tilt:.2,th:0,sh:18,sup:0,fx:.14,zf:.3},
 recliner:{palm:.08,liftK:1.5,sink:.018,ys:.667,zb:-.3,tilt:.3,ft:{y:.58,z:.7},fx:.1,zf:.33},
 barber:{sink:.018,dangleShort:1,ftShort:{y:.47,z:.43},ys:.707,zb:-.276,tilt:.18,ft:{y:.48,z:.54},fx:.11,zf:.33},
 stool:{ys:1.03,hz:-.05,tilt:-.02,ft:{y:.56,z:.25},fx:.11,sink:0,dangleShort:1,spin:1},
 draft:{ys:1.095,hz:-.07,tilt:-.02,ft:{y:.63,z:.23},fx:.1,sink:0,dangleShort:1,spin:1},
 bdog:{ys:.745,hz:-.01,tilt:.02,th:5,sh:4,sup:0,fx:.13,zf:.4},
 ball:{spin:1,sink:.008,ys:.71,hz:0,tilt:-.02,th:17,sh:10,sup:0,fx:.21,zf:.2},
 bean:{ys:.37,hz:-.04,tilt:.36,ft:{y:.335,z:.45},fx:.17,sink:0,push:'swing',hd:{kind:'bag',x:.31,y:.62,z:.12}},
 jordan:{ys:.78,hz:-.04,tilt:.02,th:5,sh:3,sup:0,fx:.12,zf:.44},
 trolley:{ys:.553,zb:-.225,tilt:.06,th:-7,sh:8,sup:0,fx:.12,zf:.47}
};
CAST.solveSeat=function(R,dr,ch){const base=R.S,P=CAST.SEAT2[ch.model];if(!P)return base;const S=Object.assign({},base),sc=R.sc||1,id=R.k&&R.k.id||(dr&&dr.id),
   L=R.len,lt=L.lt*sc,ls=L.ls*sc,D=CAST.DIM[id]||CAST.DIM0.map((v,i)=>i<3?v*(L.lt/.44):v*(L.ls/.47));
  const hp=R.bones[R.bi.hpL].position,hpy=(R.rest?R.rest[R.bi.hpL].y:hp.y)*sc,rad=Math.PI/180;
  S.hy=P.ys+D[0]*sc-(P.sink==null?-.003:P.sink);
  let hz=P.hz!=null?P.hz:P.zb+Math.max(D[1],D[2]-.02)*sc+.015;
  const th=(P.th||0)*rad;if(P.zf!=null&&!P.ft)hz=Math.max(hz,P.zf-lt*Math.cos(th));if(P.zf!=null&&P.ft)hz=Math.max(hz,P.zf-lt*.97);
  S.hz=hz;S.lean=P.tilt!=null?P.tilt:base.lean;if(P.pel!=null)S.pel=P.pel;
  if(!CAST.cut&&P.zb!=null){S.lean-=P.tilt>.25?.12:.08;S.hz+=.012}/* menus / previews keep the full back: sit a little more upright so heads, ponytails and hats clear it */
  const fx=P.fx!=null?P.fx:base.ft.x;
  const fdz=P.ft?P.ft.z-hz:0,fdy=P.ft?P.ft.y-(S.hy+hpy):0,fd=Math.hypot(fdy,fdz),reach=(lt+ls)*.93;
  if(P.ft&&!(P.dangleShort&&fd>(lt+ls)*.8)){const k=fd>reach?reach/fd:1;/* short legs: pull the rest target in so the knee still bends */
    S.ft=Object.assign({},base.ft,{x:fx,y:S.hy+hpy+fdy*k,z:hz+fdz*k,pitch:0})}
  else if(P.ftShort&&Math.hypot(P.ftShort.y-(S.hy+hpy),P.ftShort.z-hz)<(lt+ls)*.86)S.ft=Object.assign({},base.ft,{x:fx,y:P.ftShort.y,z:P.ftShort.z,pitch:0});/* short legs: the near end of the rest */
  else if(P.ft){const t8=8*rad,ky=S.hy+hpy-lt*Math.sin(t8),kz=hz+lt*Math.cos(t8);S.ft=Object.assign({},base.ft,{x:fx,y:ky-ls*.995,z:kz+.02,kind:'dangle',pitch:0})}/* stool rings out of reach: feet dangle */
  else{const ky=S.hy+hpy-lt*Math.sin(th),kz=hz+lt*Math.cos(th),sole=D[3]*sc,toe=.2*sc;let sh=(P.sh||0)*rad,ay=ky-ls*Math.cos(sh);
    if(ay-sole<P.sup){sh=Math.acos(Math.min(1,(ky-P.sup-sole)/ls));ay=ky-ls*Math.cos(sh)}
    const gap=ay-sole-P.sup;let kind='floor',pitch=0;if(gap>.004){if(gap<toe*.75){kind='toe';pitch=Math.asin(gap/toe)}else kind='dangle'}
    S.ft=Object.assign({},base.ft,{x:fx,y:ay,z:kz+ls*Math.sin(sh),kind,pitch})}
  if(P.hd)S.hd=Object.assign({},S.hd,P.hd);if(P.push)S.push=P.push;if(P.liftK!=null)S.liftK=P.liftK;S.spinOK=!!P.spin;
  if(S.hd&&S.hd.kind==='arm'&&S.arm)S.hd=Object.assign({},S.hd,{y:Math.max(S.hd.y,S.arm.y+(P.palm||.06))});/* palm on top of the armrest, not in it */
  S.solved=1;return S};
CAST.fit=function(R,dr,ch){if(!R||!R.S)return R;if(CAST.SC&&CAST.SC!==1){R.sc=CAST.SC;R.root.scale.setScalar(R.sc)}
  R.S=CAST.solveSeat(R,dr,ch);const t=CAST.FIT&&ch&&CAST.FIT[ch.name],e=t&&dr&&t[dr.id];
  if(e){const S=Object.assign({},R.S);S.hy+=e[0]||0;S.hz+=e[1]||0;S.lean+=e[2]||0;S.ft=Object.assign({},S.ft,{y:S.ft.y+(e[3]||0),z:S.ft.z+(e[4]||0)});
    if(S.hd&&S.hd.x!=null&&(e[5]||e[6]||e[7]))S.hd=Object.assign({},S.hd,{x:S.hd.x+(e[5]||0),y:S.hd.y+(e[6]||0),z:S.hd.z+(e[7]||0)});R.S=S;R.fit=e}
  R.root.position.set(0,R.S.hy,R.S.hz);return R};
/*SEAT*/ /* ===== seat pass 2: soft seats + chair geometry touch-ups (every makeRacer, menus included; geometry is per racer so nothing is shared) =====
   Exercise Ball: squashed under the driver (0.86 high, 1.08 wide) with a flattened top where the pelvis rests.
   Bean bag: a dent carved under the pelvis and behind the back from the solved seat (ellipsoids in chair space), so the driver sinks INTO the bag.
   Bar / Drafting stool: the chrome centre pole poked 4-5 cm up through the seat top (hidden in the old pose, through the pelvis in the new one): clamped under the seat. */
(function(){
const each=(g,fn)=>{const seen=new Set();for(const o of g.chair||[]){if(!o.isMesh)continue;if(!seen.has(o.geometry)){seen.add(o.geometry);fn(o,o.geometry,o)}for(const h of o.children)if(h.isMesh&&h.userData&&h.userData.isHull&&!seen.has(h.geometry)){seen.add(h.geometry);fn(h,h.geometry,o)}}};
const done=geo=>{const pa=geo.attributes.position;pa.needsUpdate=true;geo.computeBoundingSphere();geo.computeBoundingBox();if(geo.attributes.normal)geo.computeVertexNormals()};
CAST.SOFT={ball:{c:.24,sy:.86,sxz:1.08,top:.695,k:.3},bean:{}};
CAST.soft=function(g,ch){if(!g||!g.chair||CAST.SOFT_ON===false)return 0;const M=ch.model;let n=0;
  if(M==='ball'){const B=CAST.SOFT.ball;each(g,(o,geo)=>{const pa=geo.attributes.position,bb=(geo.boundingBox||(geo.computeBoundingBox(),geo.boundingBox));if(!pa||bb.max.y<.6||bb.min.y<.15)return;
      for(let i=0;i<pa.count;i++){let y=pa.getY(i);if(y<B.c)continue;y=B.c+(y-B.c)*B.sy;if(y>B.top)y=B.top+(y-B.top)*B.k;pa.setXYZ(i,pa.getX(i)*B.sxz,y,pa.getZ(i)*B.sxz);n++}done(geo)})}
  else if(M==='bean'&&g.rig&&g.rig.S){const S=g.rig.S,sc=g.rig.sc||1,by=S.hy-.13*sc,hz=S.hz,
      E=[[0,by+.175,hz+.03,.21,.16,.24,'y'],[0,by+.38,hz-.08,.22,.34,.16,'z'],[0,by+.17,hz-.06,.2,.17,.16,'z'],[.31,by+.2,hz-.06,.11,.12,.2,'y'],[-.31,by+.2,hz-.06,.11,.12,.2,'y'],[0,by+.1,hz+.26,.25,.1,.2,'y']];/* + under the thighs *//* + elbow rests on the side bolsters *//* pelvis (pressed down), back and small of the back (pressed back): cx,cy,cz,rx,ry,rz,dir */
    each(g,(o,geo,src)=>{const pa=geo.attributes.position;if(!pa||src.material!==RMATS.fabric)return;let m=0;
      for(let i=0;i<pa.count;i++){let x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);if(y<.25)continue;
        for(const e of E){const dx=(x-e[0])/e[3],dy=(y-e[1])/e[4],dz=(z-e[2])/e[5];if(dx*dx+dy*dy+dz*dz>=1)continue;m++;
          if(e[6]==='z'){const q=1-dx*dx-dy*dy;z=e[2]-e[5]*Math.sqrt(Math.max(0,q))}else{const q=1-dx*dx-dz*dz;y=e[1]-e[4]*Math.sqrt(Math.max(0,q))}}/* press down (pelvis) / back (back) */
        pa.setXYZ(i,x,y,z)}if(m){done(geo);n+=m}})}
  else if(M==='bdog'){/* the seat ring was built as a torus in the XY plane: it stood upright as a hoop between the driver's thighs. Lay it flat on the bowl
      (rotate 90 degrees about x around its centre (0,.67,.07); its 1.22 stretch then runs front to back as intended). */
    const cy=.67,cz=.07;each(g,(o,geo,src)=>{const pa=geo.attributes.position;if(!pa||src.material!==RMATS.gloss)return;let m=0;
      for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),dz=z-cz,dy=(y-cy)/1.22,rr=Math.hypot(x,dy);if(Math.abs(dz)>.053||Math.abs(rr-.2)>.053||Math.hypot(rr-.2,dz)>.053)continue;
        pa.setY(i,cy+.0+dz);pa.setZ(i,cz+(y-cy));m++}if(m){done(geo);n+=m}})}
  else if(M==='stool'||M==='draft'){const top=M==='stool'?1.02:1.085;each(g,(o,geo)=>{const pa=geo.attributes.position;if(!pa)return;let m=0;
      for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i),y=pa.getY(i);if(Math.abs(x)<.045&&Math.abs(z)<.045&&y>top-.02&&y<top+.12){pa.setY(i,top-.02);m++}}if(m){done(geo);n+=m}})}
  g.softN=n;return n};
const _mr2=makeRacer;makeRacer=function(dr,ch){const g=_mr2.apply(this,arguments);try{CAST.soft(g,ch)}catch(e){console.warn('soft seat',e)}return g};
})();

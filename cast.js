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

/* ---------- Alex "Classified": sees what every rival is holding (local / AI karts only: held items are not sent online) ---------- */
/* floating name tags over rival karts (Options > Name tags, default on; your own kart only in split-screen) */
KG.tags=function(v){const on=SAVE.opt.tags!==0&&!!v.cam&&state!=='menu';let box=v.tagEl;
  if(!box){if(!on)return;box=v.tagEl=el('div','tags');box.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2';v.el.append(box);v.tagPool=[]}
  const pool=v.tagPool,W=v.el.clientWidth||innerWidth,H=v.el.clientHeight||innerHeight,me=v.kart,split=views.length>1;let n=0;
  if(on){v.cam.updateMatrixWorld();const P=new THREE.Vector3();
   for(const k of karts){if(k.gone)continue;if(k===me&&!split)continue;const dx=k.x-v.cam.position.x,dz=k.z-v.cam.position.z,d2=dx*dx+dz*dz;if(d2>3600||d2<9)continue;
    P.set(k.x,k.y+3.4,k.z).project(v.cam);if(P.z>1||Math.abs(P.x)>1.05||Math.abs(P.y)>1.05)continue;
    let t=pool[n];if(!t){t=el('div','tag');t.style.cssText='position:absolute;left:0;top:0;white-space:nowrap;font:800 11px Rubik,sans-serif;color:#fff;background:rgba(16,19,28,.72);border-radius:9px;padding:1px 7px 1px 5px;text-shadow:1px 1px 0 #10131c;will-change:transform';const dot=el('i');dot.style.cssText='display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px;border:1px solid #10131c';t.append(dot,el('span'));box.append(t);pool.push(t)}
    n++;const nm=k.ctl==='remote'||k.peer?k.name:k.dr.name;if(t.lastChild.textContent!==nm)t.lastChild.textContent=nm;t.firstChild.style.background=hex(k.dr.acc||k.dr.shirt);
    t.style.display='block';t.style.opacity=clamp(1.25-Math.sqrt(d2)/55,.35,1);t.style.transform='translate('+Math.round((P.x*.5+.5)*W)+'px,'+Math.round((-P.y*.5+.5)*H)+'px) translate(-50%,-100%)'}}
  for(let i=n;i<pool.length;i++)pool[i].style.display='none'};
KG.hud=function(){try{for(const v of views)KG.tags(v)}catch(e){}try{for(const v of views){const k=v.kart;let e=v.spyEl;
   if(!(k.st&&k.st.classified)||k.finished||!karts){if(e&&e.style.display!=='none')e.style.display='none';continue}
   if(!e){e=v.spyEl=el('div','spy');e.style.cssText='position:absolute;left:50%;top:46px;transform:translateX(-50%);z-index:5;max-width:94%;display:flex;gap:6px;flex-wrap:wrap;justify-content:center;pointer-events:none;font:800 12px Rubik,sans-serif;color:#fff;text-shadow:1px 1px 0 #10131c';e.setAttribute('aria-label','Rivals held items (Classified)');v.el.append(e)}
   e.style.display='flex';const rows=karts.filter(o=>o!==k&&!o.gone&&!o.finished).sort((a,b)=>a.rank-b.rank).map(o=>{const t=o.ctl==='remote'?'?':o.roul>0?'…':o.item?ITEMS[o.item].ic:'–';return(o.rank)+(o.rank===1?'st':o.rank===2?'nd':o.rank===3?'rd':'th')+' '+t}).join('|');
   if(e.dataset.s!==rows){e.dataset.s=rows;e.innerHTML='';e.append(el('span','','🕵️'));for(const r of rows.split('|')){const s=el('span','',r);s.style.cssText='background:rgba(16,19,28,.72);border-radius:8px;padding:1px 6px';e.append(s)}}}}catch(e){}};

/* ---------- signature chair flourish (cosmetic only: no stat changes anywhere): a driver on their own chair throws a few gold sparkles ---------- */
KG.install=function(){(function(){const _nk=newKart;newKart=function(slot,dr,ch){const k=_nk.apply(this,arguments);k.sigPair=sigPair(dr,ch);return k};
 const _kv=kartVisual;kartVisual=function(k,dt){_kv.apply(this,arguments);if(k.mesh&&k.mesh.fx)k.mesh.fx.reveal=k.finished?1:0;/* finish celebration: Hassan pulls his wrap down, Michael drops his hood */if(k.sigPair&&!k.gone&&k.mesh.visible&&Math.random()<dt*2.2)spark(k.x+(Math.random()-.5)*1.6,1.9+Math.random()*.9+k.y,k.z+(Math.random()-.5)*1.6,0,1.2,0,0xffd23f,.7,.4)}})();};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',KG.install);else KG.install();

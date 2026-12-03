'use strict';
/* ===== Swivel GP — "First day at the office" tutorial, first-time hints, title-screen attract mode (M3) ===== */
const TUT={on:false,i:0,S:null,steps:null,el:null};
const kl=a=>touchMode?({gas:'(you push automatically)',left:'◀',right:'▶',brake:'BRAKE',drift:'DRIFT',item:'ITEM'})[a]||'':BINDS.label(0,a);
TUT.steps=[
 {id:'push',title:'Push',txt:()=>SAVE.opt.autoGas||touchMode?'You push automatically. Watch the speedometer climb to 45 km/h.':'Hold '+kl('gas')+' to push. Reach 45 km/h.',init:S=>{S.t=0},
  chk:(k,S,dt)=>{S.t=Math.abs(k.speed)*3.1>=45?S.t+dt:0;S.p=Math.min(1,S.t/.6);return S.t>=.6}},
 {id:'steer',title:'Steer',txt:()=>'Steer left and right: '+kl('left')+' and '+kl('right')+'. Do both for about a second each.',init:S=>{S.l=0;S.r=0},
  chk:(k,S,dt)=>{if(k.speed>6){if(k.steerS>.5)S.l+=dt;if(k.steerS<-.5)S.r+=dt}S.p=(Math.min(1,S.l/.8)+Math.min(1,S.r/.8))/2;return S.l>=.8&&S.r>=.8}},
 {id:'brake',title:'Brake',txt:()=>'Get up to speed, then brake with '+kl('brake')+' until you almost stop.',init:S=>{S.fast=false},
  chk:(k,S)=>{if(k.speed>22)S.fast=true;S.p=S.fast?.5:Math.min(.5,k.speed/44);if(S.fast&&k.speed<4){return true}return false}},
 {id:'drift',title:'Drift boost',txt:()=>(SAVE.opt.driftToggle?'Tap ':'Hold ')+kl('drift')+' while turning a corner. When the sparks turn blue, '+(SAVE.opt.driftToggle?'tap again':'let go')+' for a boost.',init:S=>{S.d0=PF.me().drifted|0},
  chk:(k,S)=>{S.p=k.drifting?Math.min(.9,.3+k.dCharge/2.5*.6):0;return (k.drifted|0)>S.d0}},
 {id:'item',title:'Use an item',txt:()=>'You got an Espresso Shot. Press '+kl('item')+' to use it.',init:S=>{const k=PF.me();k.item='coffee';k.stock=0;k.roul=0;S.b=k.evUse||0},
  chk:(k,S)=>{S.p=0;if(!k.item&&k.boost>0.3&&(k.evUse||0)!==S.b)return true;if(!k.item&&k.boost<=0&&(k.evUse||0)!==S.b){k.item='coffee';k.stock=0}return false}},
 {id:'trick',title:'Jump and trick',txt:()=>'Hit the ramp, then in the air: '+(touchMode?'tap DRIFT':kl('left')+' / '+kl('right')+' spin, '+kl('gas')+' / '+kl('brake')+' flip, '+kl('drift')+' grab')+'. Land it straight for a boost.',init:S=>{S.b=PF.me().evTrickBoost||0;S.tn=PF.me().trickN|0;TUT.toRamp()},
  chk:(k,S)=>{S.p=k.trick?.6:!k.grounded?.3:0;return (k.evTrickBoost||0)!==S.b},retry:()=>TUT.toRamp()},
 {id:'hud',title:'Read the HUD',txt:()=>'Top left: your place and lap. Bottom: your item and the drift meter (it fills blue, orange, pink). Right: speed and the minimap. Press "Got it" when you have looked.',init:S=>{S.ok=false},manual:true,chk:(k,S)=>S.ok}];
TUT.start=()=>{if(TUT.on)return;TUT.on=true;TUT.i=0;cfg.mode='vs';cfg.d[0]=0;cfg.c[0]=0;cfg.cls=0;cfg.track=0;TUT.launching=true;startRace({mode:'vs',track:0,cls:0,laps:99,tut:true})};
/* after the world exists: only the player on the road, no item boxes, short countdown */
(function(){const _sp=startRace0;startRace0=function(rc){_sp.apply(this,arguments);if(rc.tut&&TUT.on){TUT.launching=false;for(const k of karts)if(!k.view){k.gone=true;k.mesh.visible=false;k.sh.visible=false}for(const b of boxes){b.t=1e9;b.m.visible=false}cd=.9;const k=views[0].kart;k.item=null;k.stock=0;playMusic('menu');TUT.begin()}}})();
TUT.begin=()=>{if(!TUT.el||!TUT.el.isConnected){TUT.el=el('div');TUT.el.id='tutp';document.body.append(TUT.el)}TUT.i=-1;TUT.next()};
TUT.next=()=>{TUT.i++;if(TUT.i>=TUT.steps.length){TUT.finish();return}const st=TUT.steps[TUT.i],k=PF.me();TUT.S={t0:raceT,p:0};st.init(TUT.S);TUT.passT=0;TUT.render()};
TUT.render=()=>{const st=TUT.steps[TUT.i],p=TUT.el;if(!p)return;p.className=TUT.passT>0?'pass':'';p.innerHTML='';const n=TUT.steps.length;p.append(el('b','','First day at the office · step '+(TUT.i+1)+' of '+n+': '+st.title));
 p.append(el('p','',TUT.passT>0?'✔ Nice!':st.txt()));const r=el('div','tb2'),bar=el('div','tbar'),bi=el('i');bar.append(bi);r.append(bar);TUT.bar=bi;
 if(st.manual&&TUT.passT<=0){const g=el('button','','Got it');g.onclick=()=>{TUT.S.ok=true};r.append(g)}
 const rt=el('button','','Retry step');rt.onclick=()=>TUT.retry();rt.id='tutretry';rt.style.display=TUT.showRetry?'':'none';r.append(rt);
 const sk=el('button','','Skip step');sk.onclick=()=>{TUT.passT=0;TUT.next()};r.append(sk);const q=el('button','','Skip tutorial');q.onclick=()=>TUT.end(true);r.append(q);p.append(r)};
TUT.retry=()=>{const st=TUT.steps[TUT.i],k=PF.me();if(!k)return;TUT.showRetry=false;TUT.S={t0:raceT,p:0};st.init(TUT.S);if(st.retry)st.retry();else resetToTrack(k);TUT.render()};
TUT.toRamp=()=>{const k=PF.me(),r=TR.ramps[0];if(!k||!r)return;const N=TR.N,i=((r.i-46)%N+N)%N,p=TR.P[i];k.mi=i;k.idx=i;k.onShort=false;resetToTrack(k);const h=Math.atan2(TR.T[i].x,TR.T[i].z);k.h=h;k.vx=Math.sin(h)*27;k.vz=Math.cos(h)*27;k.speed=27;k.boost=0;k.drifting=false;k.dCharge=0;k.steerS=0};
TUT.finish=()=>{const P=SAVE.pf,first=!P.tutDone;P.tutDone=1;if(first){PF.addXP(150);P.coins+=100;PF.toast('Tutorial complete','+150 XP and 100 coins','🎓')}save();TUT.end(false)};
TUT.end=(skipped)=>{if(!TUT.on)return;TUT.cleanup();RC.tut=false;toMenu('main')};
TUT.cleanup=()=>{TUT.on=false;if(TUT.el){TUT.el.remove();TUT.el=null}save()};
(function(){const _tm=toMenu;toMenu=function(){if(TUT.on)TUT.cleanup();return _tm.apply(this,arguments)}})();
/* per-step checking; wrapped step so it works in stepped tests too */
(function(){const _st=step;step=function(dt){_st.apply(this,arguments);if(TUT.on&&TUT.S&&state==='race')TUT.tick(dt)}})();
TUT.tick=(dt)=>{const k=PF.me();if(!k||TUT.i<0||TUT.i>=TUT.steps.length)return;const st=TUT.steps[TUT.i];
 if(TUT.passT>0){TUT.passT-=dt;if(TUT.passT<=0)TUT.next();return}
 const ok=st.chk(k,TUT.S,dt);if(TUT.bar)TUT.bar.style.width=Math.round((ok?1:TUT.S.p||0)*100)+'%';
 /* a stuck kart is put back on the road, and retry appears after 18 s or a fall */
 if(!TUT.showRetry&&raceT-TUT.S.t0>18){TUT.showRetry=true;const b=document.getElementById('tutretry');if(b)b.style.display=''}
 if(ok){TUT.passT=.9;TUT.showRetry=false;TUT.render();if(AC)sfx.pick()}};
/* the tutorial never ends a race with results: it loops the track forever */
(function(){const _sr=showResults;showResults=function(){if(TUT.on){return}return _sr.apply(this,arguments)}})();
(function(){const _tg=togglePause;togglePause=function(){_tg.apply(this,arguments);if(RC&&RC.tut)$('restart').classList.add('hide')}})();
/* ---------- first-time hints in early races (stop once the player has done the thing) ---------- */
(function(){const _he=hudExtra;hudExtra=function(v,dt){_he.apply(this,arguments);const k=v.kart,h=v.h;if(RC&&(RC.tut||RC.fixed)){if(RC.tut){h.tip.textContent='';h.tip.classList.remove('on')}return}
 const T=SAVE.tut||(SAVE.tut={r:0,d:0});if(k.evUse&&!T.i){T.i=1;save()}if((k.trickN|0)>0&&!T.t){T.t=1;save()}
 if(!SAVE.opt.hints||h.tip.textContent||k.finished||state!=='race'||views.length>1)return;
 let tip='';if(k.item&&!T.i&&k.roul<=0)tip='Press '+(touchMode?'ITEM':BINDS.label(0,'item'))+' to use your item';else if(!k.grounded&&k.airT>.2&&k.y-(k.gH||0)>.6&&!T.t&&(T.r|0)<=6)tip='In the air: '+(touchMode?'tap DRIFT':BINDS.label(0,'left')+'/'+BINDS.label(0,'right')+' spin · '+BINDS.label(0,'gas')+'/'+BINDS.label(0,'brake')+' flip')+' - land it for a boost';
 if(tip){h.tip.textContent=tip;h.tip.classList.add('on')}}})();
/* ---------- title-screen attract mode: an all-AI race plays behind the title after 25 s of no input ---------- */
const ATT={on:false,last:performance.now(),idle:25000,n:0};
ATT.touch=()=>{ATT.last=performance.now();if(ATT.on)ATT.stop()};
['keydown','pointerdown','touchstart','mousemove','wheel'].forEach(e=>addEventListener(e,ATT.touch,true));
ATT.start=()=>{if(ATT.on||state!=='menu'||UI.cur!=='title'||GFX.pending||window.__sim||window.__fast)return;/* test harnesses set __sim/__fast; without this guard attract mode could take over a stepped soak race that was waiting for assets (the 1-in-200 'unfinished, state menu' stall) */const open=TRACKS.map((t,i)=>i).filter(i=>PF.has('track',i)),tr=open[ATT.n%open.length],th=TRACKS[tr].theme;
 if(!GFX.ready(th)){try{GFX.load(th)}catch(e){}return}ATT.n++;const ids=AIC.slice(),pair=[];for(let i=0;i<6;i++)pair.push([(i*2+ATT.n)%DRIVERS.length,ids[(i*3+ATT.n)%ids.length]]);ATT.on=true;
 startRace({mode:'vs',track:tr,cls:1,laps:2,fixed:pair,attract:true})};
(function(){const _sp=startRace0;startRace0=function(rc){_sp.apply(this,arguments);if(rc.attract){if(!ATT.on){toMenu('title');return}addView(karts[0]);layoutViews();document.body.classList.add('att');window.__auto=1;$('ghud').classList.add('hide');$('touch').classList.add('hide');$('ui').classList.remove('hide');onResize();playMusic('menu')}}})();
ATT.stop=()=>{if(!ATT.on)return;ATT.on=false;document.body.classList.remove('att');window.__auto=0;ATT.last=performance.now();toMenu('title')};
(function(){const _sr=showResults;showResults=function(){if(ATT.on){ATT.stop();return}return _sr.apply(this,arguments)}})();
setInterval(()=>{try{const gp=gpad(0);if(gp&&(gp.buttons.some(b=>b.pressed)||Math.abs(gp.axes[0]||0)>.5))ATT.touch()}catch(e){}if(!ATT.on&&state==='menu'&&UI.cur==='title'&&performance.now()-ATT.last>ATT.idle&&!document.hidden)ATT.start()},1000);

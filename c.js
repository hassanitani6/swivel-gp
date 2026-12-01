'use strict';
/* ===== Swivel GP — simulation: karts, items, AI, online sync ===== */
Object.assign(ITEMS,{coffee3:{ic:'☕☕',name:'Triple Espresso'},audit:{ic:'📋',name:'Surprise Audit'},star:{ic:'🔥',name:'Crunch Time'},rocket:{ic:'📬',name:'Inter-Office Mail'},virus:{ic:'🦠',name:'Pop-Up Virus'},meeting:{ic:'📅',name:'Mandatory Meeting'},swap:{ic:'⌨️',name:'Keyboard Swap'},notes:{ic:'🗒️',name:'Sticky Notes'},drill:{ic:'🚨',name:'Fire Drill'},poach:{ic:'🧲',name:'Head-Hunter'},jam:{ic:'🖨️',name:'Paper Jam'},bungee:{ic:'🪢',name:'Bungee Cord'}});
let karts=[],views=[],projs=[],puddles=[],parts=[],state='menu',paused=false,raceT=0,cd=0,RC=null,spMul=1,aiBase=.95,doneT=0,startGas=[];

function say(k,t){if(k.view)viewSay(k.view,t)}
function ks(k,n){if(k.view&&AC)sfx[n]()}
function newKart(slot,dr,ch,ctl,grid,name){
  const N=TR.N,i=(N-5-Math.floor(grid/2)*4+N)%N,lat=(grid%2?-1:1)*2.6,p=TR.P[i],q=TR.Nn[i];
  const mesh=makeRacer(dr,ch);scene.add(mesh);
  const sh=new THREE.Mesh(new THREE.CircleGeometry(1,16),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.visible=!SAVE.opt.gfx;scene.add(sh);
  const sm=new THREE.Mesh(new THREE.SphereGeometry(1.75,16,12),new THREE.MeshBasicMaterial({color:lin(0x7fd6ff),transparent:true,opacity:.28,depthWrite:false}));sm.position.y=1.25;sm.visible=false;mesh.add(sm);
  const gl=new THREE.Mesh(new THREE.SphereGeometry(1.9,16,12),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.14,depthWrite:false,blending:THREE.AdditiveBlending}));gl.position.y=1.25;gl.visible=false;mesh.add(gl);
  const k={slot,dr,ch,ctl,name:name||dr.name,mesh,sh,sm,gl,view:null,bot:false,peer:null,net:null,gone:false,x:p.x+q.x*lat,z:p.z+q.z*lat,y:0,vy:0,h:Math.atan2(TR.T[i].x,TR.T[i].z),vx:0,vz:0,speed:0,grounded:true,airT:0,
    drifting:false,dDir:0,dCharge:0,dHeld:false,boost:0,slow:0,spin:0,spinDur:1,inv:0,shield:0,star:0,auto:0,item:null,stock:0,roul:0,itemT:0,useHeld:false,padT:0,
    mi:i,si:0,onShort:false,safeI:i,fall:0,stun:0,dM:0,lap:0,maxLap:0,lapStart:0,bestLap:0,idx:i,prog:i,finished:false,time:0,rank:slot+1,latT:lat,latC:lat,latTimer:1+Math.random()*3,cornerT:0,stuck:0,wrong:0,aiMul:1,vr:.97+Math.random()*.06,steerS:0,bob:Math.random()*6,lastSteer:0,
    st:{top:ch.top,acc:ch.acc,turn:ch.turn,drift:ch.drift*(dr.perk==='Corner Office'?1.25:1),boostMul:dr.perk==='Caffeinated'?1.3:1,spinMul:(dr.perk==='Firewall'?.55:1)*(ch.ab==='spinmaster'?.75:1),mass:ch.mass||1,ab:ch.ab,driftBoost:ch.ab==='rgb'?1.2:1,jump:ch.ab==='bounce'?1.25:ch.ab==='pump'?1.2:1,land:ch.ab==='bounce'?1.4:1,padK:ch.ab==='bounce'?1.3:1,cushion:ch.ab==='cushion',float:ch.ab==='float',lucky:dr.perk==='Lucky Streak',heavy:dr.perk==='Heavy Duty',show:dr.perk==='Showboat'?1.5:1}};
  k.mail=makeMail();k.mail.visible=false;mesh.add(k.mail);k.item2=null;k.dropT=0;k.abT=({flush:9+Math.random()*5,openbar:10+Math.random()*4,feetup:12,broadside:9+Math.random()*5})[ch.ab]||0;k.abMax=({flush:16,openbar:17,feetup:24,broadside:18})[ch.ab]||0;k.hold=0;k.hist=[];
  if(dr.perk==='Firewall')k.shield=12;if(ch.ab==='gold'&&RC.mode!=='tt'){k.item=['coffee','staple','shield','puddle','coffee'][Math.floor(Math.random()*5)];k.hist=[k.item]}return k}
function resetToTrack(k){const i=k.onShort?Math.round(k.idx)%TR.N:k.mi,p=TR.P[i];k.x=p.x;k.z=p.z;k.y=0;k.vy=0;k.vx=k.vz=0;k.h=Math.atan2(TR.T[i].x,TR.T[i].z);k.onShort=false;k.mi=i;k.grounded=true;k.drifting=false;k.stuck=0;k.inv=1.5;k.fall=0}
/* open (railless) tracks: is the kart over a gap in the deck; where it last stood safely; put it back after a fall */
function inGap(k){const N=TR.N;for(const g of TR.gaps){const d=((k.mi-g.a)%N+N)%N;if(d<g.len)return true}return false}
function pastGap(k){const N=TR.N;for(const g of TR.gaps){const d=((k.mi-g.b)%N+N)%N;if(d<30)return true}return false}
function nearGap(m){const N=TR.N;for(const g of TR.gaps){const d=((m-(g.a-30))%N+N)%N;if(d<g.len+34)return true}return false}
function fallRecover(k){k.mi=k.safeI;k.onShort=false;resetToTrack(k);k.inv=2.4;k.stun=.9;k.boost=0;k.spin=0;k.dCharge=0;k.padT=0;say(k,'Back on the deck!');ks(k,'hit')}
function latOf(k){const p=TR.P[k.mi],q=TR.Nn[k.mi];return(k.x-p.x)*q.x+(k.z-p.z)*q.z}
/* one consistent hit: spin, then a grace period (blinking). Shield pop gives a short grace too. A kart can be spun at most 3 times in 10 s and a second hit inside 6 s is shorter. */
function hazOk(k,key){return raceT-((k.hz&&k.hz[key])||-99)>3.5}
function hazMark(k,key){(k.hz||(k.hz={}))[key]=raceT}
function hitKart(k,why,mul,by){if(k.ctl==='remote'||k.inv>0||k.star>0||k.auto>0)return false;if(k.shield>0){k.shield=0;k.feet=false;k.inv=Math.max(k.inv,.6);ks(k,'shield');say(k,'Shield popped!');return false}
  const hl=k.hl||(k.hl=[]);while(hl.length&&raceT-hl[0]>10)hl.shift();if(hl.length>=3)return false;const quick=hl.length>0&&raceT-hl[hl.length-1]<6;hl.push(raceT);
  k.ht=(k.ht||0)+1;if(by&&by!==k)by.hd=(by.hd||0)+1;k.spinDur=k.spin=1.15*k.st.spinMul*(mul||1)*(quick?.75:1);k.hitT=1;if(k.st.ab==='openbar'&&by&&by!==k&&!/spilled/.test(why||''))dropPuddle(k,2,true);k.inv=k.spin+(quick?2.2:1.6);k.drifting=false;k.boost=0;ks(k,'hit');say(k,why||'Wipeout!');if(k.view)viewFx(k.view,'hit');return true}
function pushOut(k,c,lim,dt){const dx=k.x-c.x,dz=k.z-c.z,d=Math.hypot(dx,dz)||1,nx=dx/d,nz=dz/d;k.x=c.x+nx*lim;k.z=c.z+nz*lim;const vo=k.vx*nx+k.vz*nz;if(vo>0){k.vx-=nx*vo*1.25;k.vz-=nz*vo*1.25;if(vo>9){const f=k.st.cushion?.97:k.st.recov?.9:k.st.heavy?.93:.82;k.vx*=f;k.vz*=f;ks(k,'bump');if(k.view)k.view.shake=.25}}const f=Math.exp(-.9*dt);k.vx*=f;k.vz*=f}
function constrain(k,dt){const S=TR.S,limM=TR.hw-.95;let dS=1e9,si=0;if(S){si=nearList(S.P,k.x,k.z);dS=nd}const limS=S?S.hw-.95:0;
  if(!k.onShort){const mi=nearMain(k.x,k.z,k.mi,16),dM=nd;k.mi=mi;k.dM=dM;if(dM>limM){if(S&&dS<=limS){k.onShort=true;k.si=si}else if(k.fall||TR.open&&!TR.rail[mi]){if(TR.open&&dM>TR.hw-.25&&!k.fall&&k.grounded&&k.y<.6){k.fall=1;k.grounded=false;k.vy=0;k.airT=0}}else pushOut(k,TR.P[mi],limM,dt)}}
  else{if(dS<=limS)k.si=si;else{const g=nearList(TR.P,k.x,k.z);if(nd<=limM){k.onShort=false;k.mi=g}else pushOut(k,S.P[si],limS,dt)}}
  const prev=k.idx,N=TR.N;k.idx=k.onShort?S.a+(k.si/(S.P.length-1))*(S.b-S.a):k.mi;
  if(prev>N*.75&&k.idx<N*.25)k.lap++;else if(prev<N*.25&&k.idx>N*.75)k.lap--;k.prog=k.lap*N+k.idx}
const lvl=c=>c>2.5?3:c>1.4?2:c>.55?1:0;

function simKart(k,dt,inp){
  const st=k.st;if(k.inv>0)k.inv-=dt;if(k.shield>0)k.shield-=dt;if(k.star>0)k.star-=dt;if(k.padT>0)k.padT-=dt;
  {const bz=fxBusy(k);if(k.fxWas&&!bz)k.fxImm=3.5;k.fxWas=bz;if(k.fxImm>0)k.fxImm-=dt;if(k.inkT>0)k.inkT-=dt}
  if(k.auto>0){k.auto-=dt;const a=aiInput(k,dt,true);inp={steer:a.steer,gas:1,brake:0,drift:0,use:0};k.boost=Math.max(k.boost,.2)}
  if(k.spin>0){k.spin-=dt;inp={steer:0,gas:0,brake:0,drift:0,use:0};if(k.spin<=0&&st.ab==='recover')k.boost=Math.max(k.boost,.6)}
  abTick(k,dt);
  if(k.stun>0){k.stun-=dt;inp={steer:0,gas:0,brake:0,drift:0,use:0}}
  if(k.poachWait>0)k.poachWait-=dt;if(k.weave>0)k.weave-=dt;if(k.drill>0)k.drill-=dt;
  if(k.swap>0){k.swap-=dt;inp=Object.assign({},inp,{steer:-inp.steer*(k.view?1:.4)})}
  if(k.meet>0){k.meet-=dt;if(k.view&&inp.brake&&!k.brkH)declineMeet(k);else if(k.meetDecline&&k.meet<2.1)declineMeet(k);else if(k.meet<=0){k.stun=1.5;k.inv=Math.max(k.inv,2.6);k.vx*=.2;k.vz*=.2;say(k,'Pulled into a meeting!');ks(k,'hit');if(k.view&&typeof popClear==='function')popClear(k.view,'meeting')}}
  k.brkH=!!inp.brake;
  if(inp.use&&!k.useHeld&&k.view&&typeof viewPops==='function'&&viewPops(k.view)){viewPopClose(k.view);k.useHeld=true;inp=Object.assign({},inp,{use:0})}
  let maxS=BASE*spMul*st.top*k.aiMul;const boosting=k.boost>0;if(boosting){k.tBoost=(k.tBoost||0)+dt;maxS*=k.auto>0?1.62:1.38;k.boost-=dt}if(k.star>0)maxS*=1.22;k.slipOn=false;if(st.ab==='slip'&&k.grounded){const sx=Math.sin(k.h),sz=Math.cos(k.h);for(const o of karts){if(o===k||o.gone)continue;const ax=o.x-k.x,az=o.z-k.z,al=ax*sx+az*sz,lt=Math.abs(ax*sz-az*sx);if(al>1.6&&al<14&&lt<2.6){k.slipOn=true;k.vx+=sx*4*dt;k.vz+=sz*4*dt;break}}}if(st.ab==='slip'){k.slipT=clamp((k.slipT||0)+(k.slipOn?dt*1.4:-dt*2),0,1);maxS*=1+.06*k.slipT}if(k.slow>0){maxS*=.6;k.slow-=dt}if(k.feet)maxS*=.95;
  if(k.bungee){const bu=k.bungee,bt=bu.tg;bu.t-=dt;if(bu.t<=0||!bt||bt.gone)k.bungee=null;else{const bx=bt.x-k.x,bz=bt.z-k.z,bd=Math.hypot(bx,bz);if(bd>3){k.vx+=bx/bd*40*dt;k.vz+=bz/bd*40*dt}}}
  let fx=Math.sin(k.h),fz=Math.cos(k.h),vF=k.vx*fx+k.vz*fz,turn,grip;const B0=BASE*spMul;
  if(inp.drift&&!k.dHeld&&!k.drifting&&k.grounded&&vF>B0*.42&&Math.abs(inp.steer)>.3){k.drifting=true;k.dDir=Math.sign(inp.steer);k.dCharge=0}
  k.dHeld=!!inp.drift;
  if(k.drifting&&(!inp.drift||vF<B0*.3||!k.grounded&&k.airT>.25)){const lv=lvl(k.dCharge);if(lv&&(k.grounded||st.ab==='lumbar')){k.drifted=(k.drifted||0)+1;k.boost=Math.max(k.boost,[0,.7,1.35,2.2][lv]*st.boostMul*st.driftBoost);if(lv===3&&st.ab==='broadside')fireCannon(k);ks(k,'boost');say(k,['','Mini boost','Super boost!','ULTRA BOOST!!'][lv])}k.drifting=false}
  if(k.drifting){const s=k.dDir*(.55+.45*inp.steer*k.dDir);turn=s*TURN*1.4;grip=2.3;const b=lvl(k.dCharge);k.dCharge+=dt*(.65+.35*Math.abs(s))*st.drift;if(lvl(k.dCharge)>b&&k.view)tone(500+b*250,.1,'square',.06)}
  else{turn=inp.steer*TURN*st.turn;grip=k.drill>0?2.2:9}
  const tf=clamp(Math.abs(vF)/9,0,1)*(vF<0?-1:1);k.h+=turn*tf*dt*(k.grounded?1:.35);
  fx=Math.sin(k.h);fz=Math.cos(k.h);const lx=fz,lz=-fx;vF=k.vx*fx+k.vz*fz;let vS=k.vx*lx+k.vz*lz;
  if(k.grounded){
    if(boosting){if(vF<maxS)vF+=42*dt}else if(inp.gas&&vF<maxS)vF+=ACC*spMul*st.acc*dt*(1.25-vF/maxS*.5);
    if(inp.brake)vF-=(vF>0?46:14)*dt;if(vF<-9)vF=-9;
    if(!inp.gas&&!inp.brake&&!boosting)vF-=vF*.9*dt;
    if(vF>maxS)vF-=(vF-maxS)*2.6*dt;
    if(k.spin>0)vF-=vF*2.4*dt;
    vS*=Math.exp(-grip*dt);
  }
  k.vx=fx*vF+lx*vS;k.vz=fz*vF+lz*vS;k.speed=vF;k.x+=k.vx*dt;k.z+=k.vz*dt;k.lastSteer=inp.steer;
  const lapB=k.lap;constrain(k,dt);
  if(k.lap>k.maxLap){k.maxLap=k.lap;if(k.lap>=2){const lt=raceT-k.lapStart;if(!k.bestLap||lt<k.bestLap)k.bestLap=lt;if(k.view&&k.lap<=RC.laps){ks(k,'lap');say(k,k.lap===RC.laps?'FINAL LAP!':'Lap '+fmt(lt));if(k.lap===RC.laps&&views[0]===k.view)MUS.rate=1.12}}k.lapStart=raceT}
  // wrong way
  const ti=TR.T[k.mi];if(!k.onShort&&fx*ti.x+fz*ti.z<-.4&&vF>4)k.wrong+=dt;else k.wrong=0;
  // ramps
  let gy=0;if(!k.onShort)for(const r of TR.ramps){let di=k.mi-r.i;if(di<-TR.N/2)di+=TR.N;if(Math.abs(di)>6)continue;const d=(k.x-r.x)*r.tx+(k.z-r.z)*r.tz;if(d>0&&d<5.2){gy=d*.22;if(d>4.3&&k.grounded&&vF>12){k.grounded=false;k.vy=(5+vF*.22)*(TR.open?Math.min(st.jump,1.1):st.jump);k.y=gy;k.airT=0}}else if(TR.open&&d>=5.2&&d<9&&k.grounded&&!k.fall&&vF>12&&TR.gaps.length){k.grounded=false;k.vy=(5+vF*.22)*(TR.open?Math.min(st.jump,1.1):st.jump);k.y=1.1;k.airT=0}}
  if(TR.open){if(k.grounded&&!k.fall&&TR.gaps.length&&!k.onShort&&inGap(k)){k.grounded=false;k.vy=0;k.airT=0;k.fall=1}
    if(!k.grounded&&!k.fall&&k.y<=gy&&k.vy<0&&(inGap(k)||k.dM>TR.hw-.25))k.fall=1;
    if(k.grounded&&!k.fall&&!k.onShort&&k.y<.5&&k.dM<TR.hw-1&&!nearGap(k.mi))k.safeI=k.mi}
  if(k.grounded)k.y=gy;else{k.vy-=TR.g*(st.float?(TR.open?.85:.5):1)*((TR.open&&!k.fall&&k.y<5&&TR.gaps.length&&pastGap(k)&&k.dM<TR.hw)?3:1)*dt;k.y+=k.vy*dt;k.airT+=dt;if(k.fall){if(k.y<-26){fallRecover(k);return}}else if(k.y<=gy&&k.vy<0){k.y=gy;k.grounded=true;if(k.airT>.6){k.boost=Math.max(k.boost,.55*st.boostMul*st.show*st.land);say(k,'Air time!');ks(k,'boost')}if(st.ab==='pump'&&k.airT>.5)stomp(k,true);if(k.view)k.view.shake=.2}}
  // boost pads
  if(k.grounded&&k.padT<=0)for(const p of pads){const dx=k.x-p.x,dz=k.z-p.z;if(dx*dx+dz*dz<7.5){k.boost=Math.max(k.boost,.95*st.boostMul*st.show*st.padK);k.padT=1;ks(k,'pad');break}}
  // items
  if(k.roul>0){k.roul-=dt;if(k.roul<=0){let it=pickItem(k);if(it==='coffee3'){it='coffee';k.stock=2}if(k.item&&k.st.ab==='dual')k.item2=it;else k.item=it;k.itemT=.8+Math.random()*1.6;k.hold=0}}
  if(inp.use&&!k.useHeld&&k.item)useItem(k);k.useHeld=!!inp.use;
  if(k.boost>0&&!k.bPrev&&k.view&&typeof popClear==='function')popClear(k.view,'notes');k.bPrev=k.boost>0;
  if(!k.finished&&k.lap>RC.laps){k.finished=true;k.time=raceT;if(k.view)onViewFinish(k.view)}
}
function netKart(k,dt){abTick(k,dt,true);if(k.shred>0)k.shred-=dt;if(k.turV>0)k.turV-=dt;if(k.clockOwn>0)k.clockOwn-=dt;const n=k.net;if(k.spin>0)k.spin-=dt;if(k.boost>0)k.boost-=dt;if(k.slow>0)k.slow-=dt;if(k.star>0)k.star-=dt;if(k.shield>0)k.shield-=dt;if(!n)return;
  const age=Math.min(.35,(performance.now()-n.t)/1000),tx=n.x+n.vx*age,tz=n.z+n.vz*age,far=Math.abs(tx-k.x)+Math.abs(tz-k.z)>40,a=far?1:Math.min(1,dt*12);
  k.x+=(tx-k.x)*a;k.z+=(tz-k.z)*a;k.y+=(n.y-k.y)*a;k.h+=angd(n.h,k.h)*a;k.vx=n.vx;k.vz=n.vz;k.speed=Math.hypot(n.vx,n.vz);k.grounded=k.y<.05}
function kartVisual(k,dt){
  const m=k.mesh,b=m.body,vF=k.speed,fx=Math.sin(k.h),fz=Math.cos(k.h),lx=fz,lz=-fx,steer=k.lastSteer||0,boosting=k.boost>0;
  m.position.set(k.x,k.y,k.z);m.rotation.y=k.h;k.bob+=dt*(3+Math.abs(vF)*.45);
  const ty=k.spin>0?(1-k.spin/k.spinDur)*Math.PI*4:k.drifting?k.dDir*.5:0;b.rotation.y=k.spin>0?ty:b.rotation.y+(ty-b.rotation.y)*Math.min(1,dt*10);
  b.rotation.z+=((k.drifting?-k.dDir*.2:-steer*.13)-b.rotation.z)*Math.min(1,dt*8);b.rotation.x+=((boosting?-.16:!k.grounded?-.25:0)-b.rotation.x)*Math.min(1,dt*6);
  b.position.y=Math.abs(Math.sin(k.bob))*.03*clamp(Math.abs(vF)/10,0,1);
  poseRacer(m,dt,k.bob,clamp(Math.abs(vF)/(BASE*.8),0,1),k.spin>0?2:(boosting||!k.grounded)?1:k.drifting?3:0,k.dDir);
  if(m.head)m.head.rotation.y+=((k.drifting?k.dDir*.5:steer*.4)-m.head.rotation.y)*Math.min(1,dt*8);
  const sc=k.slow>0?.62:k.star>0?1.12+Math.sin(raceT*14)*.05:1;m.scale.x+=(sc-m.scale.x)*Math.min(1,dt*8);m.scale.y=m.scale.z=m.scale.x;
  k.sh.position.set(k.x,.04,k.z);k.sh.visible=k.y>-.3;const ss=clamp(1.1-k.y*.08,.4,1.1);k.sh.scale.set(ss,ss,ss);k.sm.visible=k.shield>0;
  k.gl.visible=k.star>0;if(k.star>0)k.gl.material.color.setHSL((raceT*1.5)%1,1,.55);
  m.visible=!k.gone&&!(k.inv>0&&k.spin<=0&&Math.floor(k.inv*12)%2);
  if(k.mail){const on=k.auto>0;k.mail.visible=on;m.body.visible=!on;if(on){k.mail.rotation.z=Math.sin(raceT*14+k.slot)*.03;k.mail.position.y=Math.abs(Math.sin(raceT*11+k.slot))*.04}}
  if(k.ctl==='remote'&&k.bungee){k.bungee.t-=dt;if(k.bungee.t<=0)k.bungee=null}
  if(k.bungee&&k.bungee.tg){if(!k.cord){k.cord=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,1,6),new THREE.MeshBasicMaterial({color:0xe2762f}));scene.add(k.cord)}const t=k.bungee.tg,dx=t.x-k.x,dz=t.z-k.z,dy=(t.y-k.y),L=Math.hypot(dx,dz,dy)||1;k.cord.visible=true;k.cord.position.set((k.x+t.x)/2,.9+(k.y+t.y)/2,(k.z+t.z)/2);k.cord.scale.set(1,L,1);k.cord.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,dy,dz).normalize())}else if(k.cord)k.cord.visible=false;
  if(k.gone)return;
  itemVisuals(k,dt,fx,fz,lx,lz);
  if(k.drifting&&k.grounded){const c=[0xcfd3da,0x4db8ff,0xff9d2e,0xff4dd8][lvl(k.dCharge)];for(let s=-1;s<=1;s+=2)if(Math.random()<.7)spark(k.x-fx*.9+lx*s*.5,.15,k.z-fz*.9+lz*s*.5,-k.vx*.1+(Math.random()-.5)*4,2+Math.random()*3,-k.vz*.1+(Math.random()-.5)*4,c,.4,lvl(k.dCharge)?.5:.35)}
  if(boosting&&Math.random()<.9)spark(k.x-fx*1.1,.7+Math.random()*.5,k.z-fz*1.1,-fx*7+(Math.random()-.5)*2,Math.random()*2,-fz*7+(Math.random()-.5)*2,Math.random()<.5?0xffd23f:0xff6a2e,.35,.7);
  if(k.auto>0){for(let i=0;i<2;i++)paper(k.x-fx*1.6+(Math.random()-.5)*1.2,.9+Math.random()*.8,k.z-fz*1.6+(Math.random()-.5)*1.2,-fx*(5+Math.random()*5)+(Math.random()-.5)*4,2+Math.random()*3,-fz*(5+Math.random()*5)+(Math.random()-.5)*4)}
  if(false)for(let i=0;i<2;i++)spark(k.x-fx*1.3,.9,k.z-fz*1.3,-fx*10+(Math.random()-.5)*5,Math.random()*3,-fz*10+(Math.random()-.5)*5,0xffffff,.6,1);
  if(k.star>0&&Math.random()<.5)spark(k.x+(Math.random()-.5)*2,Math.random()*2.5,k.z+(Math.random()-.5)*2,0,2,0,[0xffd23f,0xff4dd8,0x4db8ff,0x57ff7a][Math.floor(Math.random()*4)],.5,.45);
}

/* ---------- items ---------- */
function spawnProj(type,owner,fi,lat,tg,mini){if(projs.length>40){const o=projs.shift();scene.remove(o.m)}const g=new THREE.Group();
  if(type==='staple'){add(g,gBox(.5,.3,1.2),M(0xe2452f));add(g,gBox(.4,.1,1),MP(0xcccccc,90),0,-.2,0)}
  else if(type==='plane'){const c=add(g,geo('pl',()=>new THREE.ConeGeometry(.5,1.6,3)),M(0xffffff,{flatShading:true}));c.rotation.x=Math.PI/2;c.scale.z=.35}
  else if(type==='jam'){add(g,gBox(.55,.04,.75),M(0xf2f0ea),0,0,0).rotation.y=Math.random()-.5;add(g,gBox(.4,.045,.04),M(0x6a7280),0,.01,.15)}
  else if(type==='cannon'){add(g,gSph(.38),MP(0x1c1d22,40),0,0,0);add(g,gSph(.12),MB(0xffb347),0,.32,-.1)}
  else{add(g,gBox(1.1,.25,1.1),M(0x2b3140));add(g,gBox(.8,1,.06),M(0xffffff),0,.6,0);add(g,gBox(.5,.12,.07),M(0xe2452f),0,.85,.02);add(g,gSph(.16),MB(0xff2d55),0,1.25,0);for(const a of[-1,1])for(const b of[-1,1])add(g,gCyl(.4,.4,.04,10),MB(0xdddddd,{transparent:true,opacity:.5}),a*.6,.2,b*.6)}
  if(mini)g.scale.set(.75,.75,.75);scene.add(g);projs.push({m:g,type,mini:!!mini,owner,fi,lat,life:type==='staple'?4.5:type==='jam'?3.8:type==='cannon'?3.6:type==='plane'?9:16,tg,x:owner.x,z:owner.z})}
function spawnPuddle(x,z,kind,owner){kind=kind|0;if(puddles.length>36){const o=puddles.shift();scene.remove(o.m)}const g=new THREE.Group(),col=[0x6b4423,0x4a2c14,0x9a6a2a][kind]||0x6b4423,c=new THREE.Mesh(new THREE.CircleGeometry(kind===1?1.25:1.5,18),MB(col,{transparent:true,opacity:kind===0?.85:.8}));c.rotation.x=-Math.PI/2;c.position.y=.05;g.add(c);
  if(kind===0)add(g,geo('wf',()=>new THREE.ConeGeometry(.5,1.2,4)),M(0xd9b23a),0,.6,0);else if(kind===2){add(g,gCyl(.09,.09,.5,8),MP(0x2f6b3f,90),.3,.25,.2).rotation.z=1.2;add(g,gCyl(.1,.07,.18,8),MP(0xdfeff2,90),-.4,.09,-.3)}
  g.position.set(x,0,z);scene.add(g);{const ix=nearList(TR.P,x,z);puddles.push({m:g,x,z,life:[20,3.5,5][kind]||5,arm:kind===0?.6:.12,kind,owner:owner||null,imm:3,idx:ix,lat:(x-TR.P[ix].x)*TR.Nn[ix].x+(z-TR.P[ix].z)*TR.Nn[ix].z})}}
function dropPuddle(k,kind,force){if(k.dropT>0&&!force)return false;k.dropT=kind===1?.6:.5;const fx=Math.sin(k.h),fz=Math.cos(k.h),x=k.x-fx*2.3,z=k.z-fz*2.3;spawnPuddle(x,z,kind,k);return true}
function stomp(k,send){burst(k.x,.3,k.z,16,[0xdddddd,0xb5bcc6,0xffffff],10);if(AC&&k.view)sfx.bump();for(const o of karts)if(o!==k&&!o.gone&&o.ctl!=='remote'){const dx=o.x-k.x,dz=o.z-k.z;if(o.y<1.5&&dx*dx+dz*dz<23)hitKart(o,'Shockwave from '+k.name+'!',.6,k)}if(send)netEv(k,'stomp',[Math.round(k.x*10)/10,Math.round(k.z*10)/10])}
function fireCannon(k){const fi=Math.round(k.idx)%TR.N,lat=clamp(k.onShort?0:latOf(k),-TR.hw+1,TR.hw-1);spawnProj('cannon',k,fi,lat,null);netEv(k,'cannon',[fi,Math.round(lat*10)/10,-1]);say(k,'Broadside!');ks(k,'use')}
/* chair abilities that tick every frame (local + AI karts fully; remote karts only the bits that affect local karts) */
function abTick(k,dt,rem){const st=k.st,ab=st.ab;if(k.dropT>0)k.dropT-=dt;
  if(ab==='flush'){if(k.flushT>0){k.flushT-=dt;if(k.grounded)dropPuddle(k,1)}if(!rem){k.abT-=dt;if(k.abT<=0&&state==='race'){k.abT=k.abMax;k.flushT=1.2;k.boost=Math.max(k.boost,1.1*st.boostMul);netEv(k,'flush',[]);say(k,'Royal Flush!');ks(k,'boost');for(let i=0;i<16;i++)spark(k.x,.6,k.z,(Math.random()-.5)*8,Math.random()*5,(Math.random()-.5)*8,[0x9fd8ff,0xe0f4ff][i&1],.7,.6)}}}
  else if(rem)return;
  else if(ab==='openbar'){k.abT-=dt;if(k.abT<=0&&state==='race'){k.abT=k.abMax=16+Math.random()*3;dropPuddle(k,2);say(k,'Open Bar!')}}
  else if(ab==='feetup'){if(k.shield>0){}else{k.feet=false;k.abT-=dt;if(k.abT<=0&&state==='race'){k.abT=k.abMax;k.shield=7;k.feet=true;say(k,'Feet up: shield! (slower while up)');ks(k,'shield')}}}
  else if(ab==='broadside'){k.abT-=dt;if(k.abT<.8&&k.abT+dt>=.8&&state==='race'){burst(k.x,1.1,k.z,8,[0xffb347,0xffffff],6);if(k.view&&AC)tone(180,.2,'sawtooth',.06,.5)}if(k.abT<=0&&state==='race'){k.abT=k.abMax;fireCannon(k)}}}
function applyStorm(owner){let n=0;for(const o of karts)if(o!==owner&&o.prog>owner.prog&&!o.finished&&!o.gone){n++;if(o.ctl==='remote'||o.star>0||o.auto>0)continue;if(o.shield>0){o.shield=0;continue}o.slow=2.4;say(o,'Buried in Reply-Alls!');ks(o,'hit');if(o.view)viewFx(o.view,'storm')}return n}
function useItem(k){const it=k.item;k.item=null;const fx=Math.sin(k.h),fz=Math.cos(k.h);ks(k,'use');const fi=Math.round(k.idx)%TR.N,lat=clamp(k.onShort?0:latOf(k),-TR.hw+1,TR.hw-1);
  if(it==='coffee'){k.boost=Math.max(k.boost,1.7*k.st.boostMul);ks(k,'boost');if(k.stock>0){k.stock--;k.item='coffee'}}
  else if(it==='shield'){k.shield=10}
  else if(it==='star'){k.star=6.5;say(k,'CRUNCH TIME!');if(k.view)viewFx(k.view,'star')}
  else if(it==='rocket'){const rr=(k.rank-1)/Math.max(1,karts.length-1);k.auto=2.6+2.6*rr;k.drifting=false;say(k,'Special delivery!');ks(k,'boost')}
  else if(it==='virus'||it==='notes'){const n=fxAhead(k,it);netEv(k,it,[]);say(k,n?(it==='virus'?'Pop-Up Virus':'Sticky Notes')+' sent to '+n+'!':'Nobody ahead...')}
  else if(it==='meeting'||it==='swap'){const t=ahead1(k);if(t){const ok=applyFx(t,it,k)||t.ctl==='remote';netEv(k,it,[]);say(k,ok?(it==='meeting'?'Meeting invite sent to ':'Keyboard swapped for ')+t.name+'!':t.name+' shrugged it off!')}else say(k,'Nobody ahead...')}
  else if(it==='drill'){let n=0;for(const o of karts)if(o!==k&&!o.gone&&!o.finished){n++;applyFx(o,'drill',k)}netEv(k,'drill',[]);say(k,'Fire drill! Sprinklers on.')}
  else if(it==='poach'){const t=ahead1(k);if(!t||!t.item){k.item='poach';k.itemT=1.5;say(k,'Nothing to poach...');return}
    if(t.ctl==='remote'){k.poachWait=3;netEv(k,'poach',[t.slot]);say(k,'Poaching from '+t.name+'...')}else{const key=t.item,st=t.stock;t.item=null;t.stock=0;if(t.shield>=0)say(t,'Poached by '+k.name+'!');k.item=key;k.stock=key==='coffee'?st:0;say(k,'Stole '+ITEMS[key].name+'!');ks(k,'pick')}}
  else if(it==='jam'){spawnJam(k,fi,lat);netEv(k,'jam',[fi,Math.round(lat*10)/10]);say(k,'Paper jam!')}
  else if(it==='bungee'){const t=ahead1(k);if(t){k.bungee={t:3,tg:t};netEv(k,'bungee',[t.slot]);say(k,'Bungee locked on '+t.name+'!')}else say(k,'Nobody ahead...')}

  else if(it==='shred'){k.shred=4.2;netEv(k,'shred',[]);say(k,'SHREDDER ON!');if(AC&&k.view)tone(240,.4,'sawtooth',.08,2)}
  else if(it==='ink'){const bi=((fi-Math.round(5/TR.sp))%TR.N+TR.N)%TR.N,l=(Math.random()*2-1)*TR.hw*.28;spawnCloud(bi,l,k);netEv(k,'ink',[bi,Math.round(l*10)/10]);say(k,'Toner cloud dropped!')}
  else if(it==='wall'){const bi=((fi-Math.round(6/TR.sp))%TR.N+TR.N)%TR.N,l=(Math.random()<.5?-1:1)*TR.hw*.5;spawnWall(bi,l,k);netEv(k,'wall',[bi,Math.round(l*10)/10]);say(k,'Whiteboard wall!')}
  else if(it==='clock'){for(const o of karts)if(o!==k&&!o.gone&&!o.finished)applyFx(o,'clock',k);k.clockOwn=2;netEv(k,'clock',[]);say(k,'OVERTIME! Everyone else slows down')}
  else if(it==='run'){spawnRun(fi,lat,k);netEv(k,'run',[fi,Math.round(lat*10)/10]);say(k,'Coffee Run! Grab the pads')}
  else if(it==='turret'){turretStart(k)}
  else if(it==='promo'){promoStart(k)}
  else if(it==='muzak'){const n=fxAhead(k,'muzak');netEv(k,'muzak',[]);say(k,n?'Elevator music sent to '+n+'!':'Nobody ahead...')}
  else if(it==='puddle'){const x=k.x-fx*2.8,z=k.z-fz*2.8;spawnPuddle(x,z);netEv(k,'puddle',[Math.round(x*10)/10,Math.round(z*10)/10])}
  else if(it==='staple'||it==='plane'||it==='audit'){let tg=null;const want=it==='plane'?k.rank-1:1;for(const o of karts)if(o.rank===want&&o!==k&&!o.gone)tg=o;if(it==='audit'&&!tg){k.boost=1;return}
    spawnProj(it,k,fi,lat,tg);netEv(k,it,[fi,Math.round(lat*10)/10,tg?tg.slot:-1]);if(tg&&tg.view&&it==='audit'){viewFx(tg.view,'audit')}}
  else if(it==='storm'){const n=applyStorm(k);netEv(k,'storm',[]);say(k,n?'Reply-All sent to '+n+'!':'Nobody ahead...')}
  if(!k.item&&k.item2){k.item=k.item2;k.item2=null}
}
/* ----- office-prank item effects: the victim's own client decides (ctl!=='remote'); AI victims get a smaller version ----- */
function ahead1(k){let t=null;for(const o of karts)if(o.rank===k.rank-1&&o!==k&&!o.gone&&!o.finished)t=o;return t}
function fxAhead(k,type){let n=0;for(const o of karts)if(o!==k&&!o.gone&&!o.finished&&o.prog>k.prog){n++;applyFx(o,type,k)}return n}
function applyFx(o,type,from){if(o.ctl==='remote'||o.gone||o.finished||o.star>0||o.auto>0)return false;
  /* after one prank ends there is a short immunity to the next one (no stacking screen-blockers) */
  if(SCRFX.has(type)&&(fxBusy(o)||o.fxImm>0)){if(o.view)say(o,'Prank deflected!');return false}
  if(o.shield>0&&type!=='ink'){if(type==='drill')return false;o.shield=0;o.feet=false;o.inv=Math.max(o.inv,.6);ks(o,'shield');say(o,'Shield popped!');return false}
  const hu=!!o.view;
  if(type==='virus'){if(hu&&typeof popFx==='function')popFx(o.view,'virus');else o.weave=3;say(o,'Pop-Up Virus!')}
  else if(type==='meeting'){o.meet=3;o.meetDecline=!hu&&Math.random()<.6;if(hu&&typeof popFx==='function')popFx(o.view,'meeting')}
  else if(type==='swap'){o.swap=3;say(o,'KEYBOARD SWAPPED!')}
  else if(type==='notes'){if(hu&&typeof popFx==='function')popFx(o.view,'notes');else o.slow=Math.max(o.slow,1.3);say(o,'Sticky notes!')}
  else if(type==='drill'){o.drill=4;if(hu&&typeof popFx==='function')popFx(o.view,'drill');say(o,'Fire drill! Slippery floor')}
  else return applyFx2(o,type,from);
  ks(o,'hit');return true}
function declineMeet(k){if(k.meet>0){k.meet=0;say(k,'Meeting declined');if(k.view&&typeof popClear==='function')popClear(k.view,'meeting')}}
function spawnJam(k,fi,lat){for(let i=-2;i<=2;i++)spawnProj('jam',k,fi,clamp(lat+i*TR.hw*.3,-TR.hw+1,TR.hw-1),null)}

/* envelopes / paper streaming off the mail cart: small pooled sprites with normal blending */
let papers=[],paperTex=null;
function paper(x,y,z,vx,vy,vz){if(papers.sc!==scene){papers=[];papers.sc=scene}let p=null;for(const q of papers)if(q.life<=0){p=q;break}
  if(!p){if(papers.length>34)return;if(!paperTex)paperTex=ctex(32,24,(g,w,h)=>{g.fillStyle='#f2eee2';g.fillRect(1,1,w-2,h-2);g.strokeStyle='#b9b2a0';g.lineWidth=1;g.strokeRect(1.5,1.5,w-3,h-3);g.beginPath();g.moveTo(2,2);g.lineTo(w/2,h*.6);g.lineTo(w-2,2);g.stroke();g.fillStyle='#c9463a';g.fillRect(w-9,h-9,6,5)});
    const m=new THREE.Sprite(new THREE.SpriteMaterial({map:paperTex,transparent:true,depthWrite:false}));scene.add(m);p={m};papers.push(p)}
  p.m.visible=true;p.m.position.set(x,y,z);p.m.material.rotation=Math.random()*6;p.m.scale.set(.55,.42,1);p.vx=vx;p.vy=vy;p.vz=vz;p.life=1.4+Math.random()*.6;p.sp=(Math.random()-.5)*8}
function burst(x,y,z,n,cols,sp){for(let i=0;i<n;i++)spark(x,y,z,(Math.random()-.5)*sp,Math.random()*sp*.7,(Math.random()-.5)*sp,cols[i%cols.length],.6,.8)}

/* ---------- particles ---------- */
let partTex=null;
function spark(x,y,z,vx,vy,vz,c,life,size){let p=null;for(const q of parts)if(q.life<=0){p=q;break}
  if(!p){if(parts.length>150)return;if(!partTex)partTex=ctex(32,32,(g)=>{const gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.7)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32)});
    const m=new THREE.Sprite(new THREE.SpriteMaterial({map:partTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(m);p={m};parts.push(p)}
  p.m.visible=true;p.m.position.set(x,y,z);p.m.material.color.copy(lin(c));p.s=size||.4;p.m.scale.set(p.s,p.s,1);p.vx=vx;p.vy=vy;p.vz=vz;p.life=p.max=life}

/* ---------- AI ---------- */
function aiInput(k,dt,pure){const N=TR.N;if(k.onShort&&TR.S){const S=TR.S,ti=Math.min(S.P.length-1,k.si+6),p=S.P[ti],d=angd(Math.atan2(p.x-k.x,p.z-k.z),k.h);return{steer:clamp(d*3,-1,1),gas:1,brake:0,drift:0,use:0}}
  const skill=RC.cls!=null&&CLASSES[RC.cls]?CLASSES[RC.cls].sk:.5,look=Math.floor(5+Math.max(0,k.speed)*.32),ti=(k.mi+look)%N;
  k.latTimer-=dt;if(k.latTimer<=0){k.latTimer=1.5+Math.random()*3.5;k.latT=(Math.random()*2-1)*(TR.hw-3)}
  if(!pure){k.avT=(k.avT||0)-dt;if(k.avT<=0){k.avT=.2;k.avoid=Math.random()<.4+.55*skill?aiAvoid(k):null}if(k.avoid!=null)k.latT=k.avoid}
  k.latC+=(k.latT-k.latC)*Math.min(1,dt*(!pure&&k.avoid!=null?2.4:.7));
  const p=TR.P[ti],q=TR.Nn[ti],tx=p.x+q.x*k.latC,tz=p.z+q.z*k.latC,d=angd(Math.atan2(tx-k.x,tz-k.z),k.h);
  if(pure)return{steer:clamp(d*3,-1,1)};
  const a=TR.T[k.mi],b=TR.T[(k.mi+look+8)%N],curv=Math.acos(clamp(a.x*b.x+a.z*b.z,-1,1)),cdir=(a.z*b.x-a.x*b.z)>0?1:-1,steer=clamp(d*3+(k.weave>0?Math.sin(raceT*7+k.slot)*.8:0),-1,1);
  /* drift boosts: pick per corner whether to drift it (skill by class), hold through the bend, release on the exit */
  let drift=0;
  if(curv>.7){if(!k.cSeen){k.cSeen=true;k.aiWill=Math.random()<.45+.5*skill}}else if(curv<.3)k.cSeen=false;
  if(k.aiD){k.aiDT+=dt;if(curv<.35||k.aiDT>2.8||!k.grounded||k.speed<BASE*spMul*.3||k.auto>0||(k.aiDT>.3&&!k.drifting))k.aiD=false;else if(k.dCharge>2.55&&curv<.4)k.aiD=false;else drift=1}
  else if(k.aiWill&&curv>.7&&!k.drifting&&k.grounded&&k.auto<=0&&k.speed>BASE*spMul*.6&&Math.abs(steer)>.4&&Math.sign(steer)===cdir&&!k.dHeld){k.aiD=true;k.aiDT=0;k.aiWill=false;drift=1}
  let use=0;if(k.item){if(k.item!==k.hIt){k.hIt=k.item;k.hold=0}k.hold+=dt;if(k.hold>=k.itemT&&aiWantUse(k,curv))use=1}
  if(state==='race'&&Math.abs(k.speed)<3){k.stuck+=dt;if(k.stuck>2.2)resetToTrack(k)}else k.stuck=0;
  return{steer,gas:1,brake:Math.abs(d)>1.1&&k.speed>14&&!k.aiD?1:0,drift,use}}

/* ---------- input ---------- */
const K={},Tc={};let touchMode=false;
function gpad(i){try{const g=navigator.getGamepads?navigator.getGamepads():[];let n=0;for(const p of g){if(!p)continue;if(n++===i)return p}}catch(e){}return null}
function playerInput(v,dt){let s=0,g=0,b=0,d=0,u=0;const two=views.length>1,p=v.i;
  if(!two||p===0){if(K.KeyA)s+=1;if(K.KeyD)s-=1;g=g||K.KeyW;b=b||K.KeyS;d=d||K.Space||(two&&K.ShiftLeft);u=u||K.KeyE||K.KeyQ||(!two&&(K.ShiftLeft||K.KeyX))}
  if(!two||p===1){if(K.ArrowLeft)s+=1;if(K.ArrowRight)s-=1;g=g||K.ArrowUp;b=b||K.ArrowDown;if(two){d=d||K.ShiftRight||K.Slash;u=u||K.Enter||K.Period}else u=u||K.ShiftRight||K.Enter}
  if(!two){if(Tc.l)s+=1;if(Tc.r)s-=1;g=g||(touchMode&&!Tc.b);b=b||Tc.b;d=d||Tc.d;u=u||Tc.i}
  const gp=gpad(p);if(gp){const B=i=>gp.buttons[i]&&gp.buttons[i].pressed,ax=gp.axes[0]||0;if(Math.abs(ax)>.18)s=-ax;if(B(14))s=1;if(B(15))s=-1;if(B(7)||B(0))g=1;if(B(6))b=1;if(B(5)||B(2))d=1;if(B(1)||B(3)||B(4))u=1}
  const k=v.kart;k.steerS+=(clamp(s,-1,1)-k.steerS)*Math.min(1,dt*9);return{steer:k.steerS,gas:g?1:0,brake:b?1:0,drift:d?1:0,use:u?1:0,rawGas:!!g}}

/* ---------- race step ---------- */
function standings(){return karts.slice().sort((a,b)=>(a.gone?1:0)-(b.gone?1:0)||(a.finished?0:1)-(b.finished?0:1)||(a.finished&&b.finished?a.time-b.time:b.prog-a.prog))}
function updateCam(v,dt){const k=v.kart,cam=v.cam;if(k.finished)v.orbit+=dt*.5;const want=k.h+v.orbit;v.camH+=angd(want,v.camH)*Math.min(1,dt*5.5);const fx=Math.sin(v.camH),fz=Math.cos(v.camH);
  const tx=k.x-fx*6.8,ty=Math.max(k.y,-3)*.7+3.4,tz=k.z-fz*6.8,a=Math.min(1,dt*12);
  if(dt>=1)cam.position.set(tx,ty,tz);else{cam.position.x+=(tx-cam.position.x)*a;cam.position.y+=(ty-cam.position.y)*a;cam.position.z+=(tz-cam.position.z)*a}
  if(v.shake>0){v.shake-=dt;cam.position.x+=(Math.random()-.5)*v.shake;cam.position.y+=(Math.random()-.5)*v.shake}
  cam.lookAt(k.x+fx*5,Math.max(k.y,-3)*.6+1.5,k.z+fz*5);{const rt=views.length>1||k.finished?0:(k.drifting&&k.grounded?-k.dDir*(.022+.016*Math.min(1,k.dCharge/2.5)):0);v.roll=(v.roll||0)+(rt-(v.roll||0))*Math.min(1,dt*4);if(Math.abs(v.roll)>1e-4)cam.rotateZ(v.roll)}const f=k.boost>0||k.star>0?86:70;if(Math.abs(cam.fov-f)>.2){cam.fov+=(f-cam.fov)*Math.min(1,dt*5);cam.updateProjectionMatrix()}}

function step(dt){
  const N=TR.N;
  if(state==='count'){const before=Math.ceil(cd);cd-=dt;const now=Math.ceil(cd);if(now!==before&&now>0&&now<=3){$('count').textContent=now;if(AC)sfx.tick()}
    for(const v of views){const g=playerInput(v,dt).rawGas;if(g&&startGas[v.i]<0)startGas[v.i]=cd;if(!g)startGas[v.i]=-1}
    if(cd<=0){state='race';$('count').textContent='GO!';if(AC)sfx.go();setTimeout(()=>{if($('count').textContent==='GO!')$('count').textContent=''},800);for(const v of views)if(startGas[v.i]>0&&startGas[v.i]<.45){v.kart.boost=1.1;say(v.kart,'Perfect start!');ks(v.kart,'boost')}}}
  if(state==='race'||state==='done')raceT+=dt;
  if(RC.online)netApply();
  let lead=0,nh=0;for(const k of karts)if(!k.bot&&k.ctl!=='ai'||k.view){lead=Math.max(lead,k.prog);nh++}
  if(state==='race'||state==='done'){
    for(const k of karts){
      if(k.gone)continue;
      if(k.ctl==='remote'){netKart(k,dt);continue}
      if(k.ctl==='ai')k.aiMul=aiBase*k.vr+(window.__sim?0:rubber(k,lead));
      let inp=(k.view&&!k.finished&&!window.__auto)?playerInput(k.view,dt):aiInput(k,dt);
      if(k.view){k.aiMul=k.finished?.9:1}
      inp=lagInput(k,inp,dt);fKart(k,dt);const ts=k.tslow>0?.5:1;if(ts<1)k.tslow-=dt;
      simKart(k,dt*ts,inp);
    }
    for(let i=0;i<karts.length;i++)for(let j=i+1;j<karts.length;j++){const a=karts[i],b=karts[j];if(a.gone||b.gone)continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<1.9&&d>.001&&Math.abs(a.y-b.y)<1.3){const nx=dx/d,nz=dz/d,o=(1.9-d)/2,wa=a.ctl==='remote'?0:b.ctl==='remote'?2:1,wb=2-wa,ma=a.st.mass,mb=b.st.mass,fa=2*mb/(ma+mb),fb=2*ma/(ma+mb);a.x-=nx*o*wa*fa;a.z-=nz*o*wa*fa;b.x+=nx*o*wb*fb;b.z+=nz*o*wb*fb;if(wa){a.vx-=nx*1.6*fa;a.vz-=nz*1.6*fa}if(wb){b.vx+=nx*1.6*fb;b.vz+=nz*1.6*fb}
      if(a.star>0||a.auto>0)hitKart(b,'Flattened by '+a.name+'!',0,a);if(b.star>0||b.auto>0)hitKart(a,'Flattened by '+b.name+'!',0,b)}}
    for(const b of boxes){if(b.t>0){b.t-=dt;if(b.t<=0)b.m.visible=true;continue}b.m.rotation.y+=dt*2;b.m.rotation.x+=dt;b.m.position.y=1.15+Math.sin(raceT*3+b.x)*.12;for(const k of karts){if(!k.gone&&k.y<2.2&&Math.abs(k.x-b.x)<1.5&&Math.abs(k.z-b.z)<1.5){b.t=4;b.m.visible=false;if(k.ctl!=='remote'&&(!k.item||k.st.ab==='dual'&&!k.item2)&&k.roul<=0){k.roul=k.view?1.1:.8;ks(k,'pick')}burst(b.x,1.1,b.z,10,[0xffd23f,0xff7a59,0xb05cff],9);break}}}
    for(const o of obst){if(o.fly>0){o.fly-=dt;o.vy-=20*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;if(o.y<0){o.y=0;o.vy*=-.3;o.vx*=.6;o.vz*=.6}o.m.position.set(o.x,o.y,o.z);o.m.rotation.x+=dt*5;o.m.rotation.z+=dt*3;if(o.fly<=0){o.x=o.hx;o.z=o.hz;o.y=0;o.m.position.set(o.x,0,o.z);o.m.rotation.set(0,0,0)}continue}
      for(const k of karts){if(k.gone)continue;const dx=k.x-o.x,dz=k.z-o.z;if(k.y<1.2&&dx*dx+dz*dz<2.4){o.fly=3.5;o.vx=k.vx*.9+(Math.random()-.5)*4;o.vz=k.vz*.9+(Math.random()-.5)*4;o.vy=8;if(k.ctl!=='remote'&&k.shield<=0&&k.boost<=0&&k.star<=0){const f=k.st.cushion?.9:k.st.heavy?.85:.5;k.vx*=f;k.vz*=f}ks(k,'bump');if(k.view)k.view.shake=.3;break}}}
    for(const m of movers){const lat=Math.sin(raceT*m.sp+m.ph)*(TR.hw-1.9),p=TR.P[m.i],q=TR.Nn[m.i];const ox=m.x;m.x=p.x+q.x*lat;m.z=p.z+q.z*lat;m.m.position.set(m.x,0,m.z);if(TR.def.theme==='office'||TR.def.theme==='server')m.m.rotation.y+=dt*3;else m.m.rotation.y=Math.atan2(q.x,q.z)+(Math.cos(raceT*m.sp+m.ph)<0?Math.PI:0);for(const k of karts){const dx=k.x-m.x,dz=k.z-m.z;if(!k.gone&&k.y<.9&&dx*dx+dz*dz<3.2)hitKart(k,'Run over!')}}
    for(const g of gates){const on=Math.sin(raceT*1.5+g.ph)>-.1;g.m.children[0].visible=g.m.children[1].visible=on;if(!on)continue;for(const k of karts){if(k.gone||k.onShort||k.y>1.6)continue;let di=k.mi-g.i;if(Math.abs(di)>1)continue;const d=(k.x-g.x)*TR.T[g.i].x+(k.z-g.z)*TR.T[g.i].z;if(Math.abs(d)<.9&&latOf(k)*g.s>.2)hitKart(k,'Zapped by the firewall!')}}
    for(let i=projs.length-1;i>=0;i--){const p=projs[i];p.life-=dt;p.fi+=(p.type==='plane'?52:p.type==='audit'?72:p.type==='cannon'?78:60)*spMul*dt/TR.sp;const ii=Math.floor(p.fi)%N,c=TR.P[ii],q=TR.Nn[ii];
      if(p.tg&&!p.tg.onShort){const tl=latOf(p.tg);p.lat+=clamp(tl-p.lat,-9*dt,9*dt)}
      p.x=c.x+q.x*p.lat;p.z=c.z+q.z*p.lat;p.m.position.set(p.x,p.type==='audit'?2.2+Math.sin(raceT*8)*.2:.9,p.z);p.m.rotation.y=Math.atan2(TR.T[ii].x,TR.T[ii].z);if(p.type==='staple')p.m.rotation.z+=dt*12;if(p.type==='cannon')p.m.rotation.x+=dt*9;
      let dead=p.life<=0;
      if(p.type==='audit'){const t=p.tg;if(!t||t.gone||t.finished)dead=true;else{const dx=t.x-p.x,dz=t.z-p.z;if(Math.random()<.5)spark(p.x,2.2,p.z,0,1,0,0xff2d55,.4,.5);if(dx*dx+dz*dz<9){burst(t.x,1.2,t.z,40,[0xff2d55,0xffd23f,0xffffff],16);if(AC)sfx.hit();for(const k of karts){const ex=k.x-t.x,ez=k.z-t.z;if(!k.gone&&ex*ex+ez*ez<40&&k!==p.owner)hitKart(k,'AUDITED!',0,p.owner)}for(const v of views)v.shake=.5;dead=true}}}
      else for(const k of karts){if(k===p.owner||k.gone)continue;const dx=k.x-p.x,dz=k.z-p.z;if(k.y<2&&dx*dx+dz*dz<3.6){const h=hitKart(k,p.type==='plane'?'Paper plane to the face!':p.type==='cannon'?'Cannonball!':p.type==='jam'?'Paper jam!':'Stapled!',p.type==='jam'?.45:p.mini?.6:p.type==='cannon'?.85:0,p.owner);if(h||k.ctl==='remote')say(p.owner,'Direct hit on '+k.name+'!');burst(p.x,1,p.z,8,[0xffffff,0xe2452f],8);dead=true;break}}
      if(dead){scene.remove(p.m);projs.splice(i,1)}}
    for(let i=puddles.length-1;i>=0;i--){const p=puddles[i];p.life-=dt;p.arm-=dt;let dead=p.life<=0;p.imm-=dt;if(p.arm<=0){const hk=(p.owner?p.owner.slot:'x')+':'+p.kind;for(const k of karts){if(k.gone||(p.owner===k&&p.imm>0))continue;const dx=k.x-p.x,dz=k.z-p.z;if(k.y<.8&&dx*dx+dz*dz<(p.kind===1?2.4:3.4)){if(!hazOk(k,hk))continue;hazMark(k,hk);hitKart(k,['Slipped on wet floor!','Slipped on the Bdog trail!','Slipped on spilled drinks!'][p.kind]||'Slipped!',p.kind?.65:1,p.owner);dead=true;break}}}if(dead){scene.remove(p.m);puddles.splice(i,1)}}
    standings().forEach((k,i)=>k.rank=i+1);itemWorldTick(dt);
    for(const v of views){const k=v.kart;if(k.lastRank&&k.rank!==k.lastRank&&state==='race'&&raceT>3&&raceT-(k.lastCall||-9)>1.4&&typeof rankCall==='function'){k.lastCall=raceT;rankCall(v,k.lastRank,k.rank)}k.lastRank=k.rank}
    if(state==='done'){doneT-=dt;if(doneT<=0&&!resultsOpen())showResults()}
  }
  if(window.__fast){return}
  for(const k of karts)kartVisual(k,dt);
  if(TR.padTex)TR.padTex.offset.y-=dt*2;if(TR.anim)TR.anim(dt);
  for(const p of papers)if(p.life>0){p.life-=dt;p.vy-=3*dt;p.m.position.x+=p.vx*dt;p.m.position.y=Math.max(.1,p.m.position.y+p.vy*dt);p.m.position.z+=p.vz*dt;p.m.material.rotation+=p.sp*dt;if(p.life<=0)p.m.visible=false}
  for(const p of parts)if(p.life>0){p.life-=dt;p.vy-=10*dt;p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;const a=clamp(p.life/p.max,0,1);p.m.material.opacity=a;const s=p.s*(.5+a*.5);p.m.scale.set(s,s,1);if(p.life<=0)p.m.visible=false}
  for(const v of views)updateCam(v,dt);
  hudUpdate(dt);
  if(RC.online)netSend(dt);
  if(AC&&views[0]){const k=views[0].kart,sp=clamp(Math.abs(k.speed)/40,0,1);rollG.gain.value=k.grounded?sp*.16:0;rollF.frequency.value=180+sp*500;sqG.gain.value=k.drifting&&k.grounded?.035:0}
}

/* ---------- online: presence-synced rooms ---------- */
const NET={room:null,nr:null,code:'',me:null,list:[],lastRace:0,ev:[],evn:0,seen:{},sendT:0,st:'lobby',set:{t:0,cls:1,laps:3,bots:1},err:'',unsub:null};
async function netInit(){if(NET.room)return true;try{if(window.claude&&claude.use)NET.room=await claude.use('room');else if(window.Peer&&window.RTCPeerConnection)NET.room=peerRoom()}catch(e){}return!!NET.room}
function netPres(p){try{if(NET.nr)NET.nr.presence(p).catch(()=>{})}catch(e){}}
function cleanNick(s){return String(s||'').replace(/[^\w \-]/g,'').slice(0,12)||'Racer'}
async function netJoin(code,intent){NET.intent=intent||'join';code=String(code||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8);if(!code)return false;await netLeave();
  try{NET.nr=await NET.room.join('swivel-'+code)}catch(e){NET.err=NET.intent==='join'?'No open room with that code. Check the code, or ask the host to keep the game open.':'Could not create a room. Check your connection and try again.';NET.nr=null;return false}
  NET.code=code;NET.err='';NET.st='lobby';NET.unsub=NET.nr.onPeers(ch=>netPeers(ch.peers),()=>{NET.err='Connection to the room was lost.';NET.nr=null;NET.list=[];if(typeof lobbyRefresh==='function')lobbyRefresh()});
  netLobbyPres();return true}
function netLobbyPres(){netPres({v:3,nick:cleanNick(SAVE.nick),d:cfg.d[0],c:cfg.c[0],st:NET.st,set:NET.set,race:NET.race||null,k:null,bots:null,ev:null})}
async function netLeave(){if(NET.nr){try{if(NET.unsub)NET.unsub();await NET.nr.leave()}catch(e){}}NET.nr=null;NET.list=[];NET.code='';NET.race=null}
function netIsHost(){return NET.list.length>0&&NET.list[0].peer===NET.me}
function netPeers(peers){const me=peers.find(p=>p.isMe&&p.sameTab);NET.me=me?me.peer:NET.me;
  NET.list=peers.filter(p=>p.kind==='viewer'&&p.presence&&p.presence.v===3).slice().sort((a,b)=>a.peer<b.peer?-1:a.peer>b.peer?1:0);
  for(const p of NET.list){const r=p.presence.race;if(r&&typeof r==='object'&&Number.isFinite(r.id)&&r.id!==NET.lastRace&&Array.isArray(r.roster)&&r.roster.includes(NET.me)&&(state==='menu'||(RC&&RC.online&&resultsOpen()))){NET.lastRace=r.id;startOnline(r);return}}
  if(typeof lobbyRefresh==='function')lobbyRefresh()}
function netHostStart(){if(!netIsHost())return;const roster=NET.list.filter(p=>p.presence.st!=='race').slice(0,6).map(p=>p.peer);if(!roster.includes(NET.me))roster[roster.length<6?roster.length:5]=NET.me;
  const s=NET.set;NET.race={id:Math.floor(Math.random()*1e9)+1,t:s.t,cls:s.cls,laps:s.laps,bots:s.bots?Math.max(0,6-roster.length):0,roster};netLobbyPres();NET.lastRace=NET.race.id;startOnline(NET.race)}
function startOnline(r){const roster=r.roster.filter(x=>typeof x==='string').slice(0,6);
  startRace({mode:'online',online:true,id:r.id,track:clamp(r.t|0,0,TRACKS.length-1),cls:clamp(r.cls|0,0,2),laps:clamp(r.laps|0,1,5),roster,bots:clamp(r.bots|0,0,6-roster.length)})}
function netPeer(peer){for(const p of NET.list)if(p.peer===peer)return p;return null}
const r2=v=>Math.round(v*100)/100;
function pack(k){return[r2(k.x),r2(k.z),r2(clamp(k.y,0,40)),r2(k.h),r2(k.vx),r2(k.vz),(k.drifting?1:0)|(k.dDir>0?2:0)|(k.boost>0?4:0)|(k.spin>0?8:0)|(k.shield>0?16:0)|(k.slow>0?32:0)|(k.finished?64:0)|(lvl(k.dCharge)<<7)|(k.star>0?512:0)|(k.auto>0?1024:0),k.lap,r2(k.idx),r2(k.time),RC.id]}
function unpack(k,a){if(!Array.isArray(a)||a.length<11||k.lastA===a||a[10]!==RC.id)return;k.seenRace=true;for(let i=0;i<10;i++)if(!Number.isFinite(a[i]))return;k.lastA=a;
  k.net={x:a[0],z:a[1],y:clamp(a[2],0,40),h:a[3],vx:clamp(a[4],-80,80),vz:clamp(a[5],-80,80),t:performance.now()};const f=a[6]|0;
  k.drifting=!!(f&1);k.dDir=f&2?1:-1;k.boost=f&4?.25:0;if(f&8){if(k.spin<=0)k.spinDur=k.spin=1.1}k.shield=f&16?.4:0;k.slow=f&32?.4:0;k.dCharge=[0,.6,1.5,2.6][(f>>7)&3];k.star=f&512?.4:0;k.auto=f&1024?.4:0;
  k.lap=clamp(a[7]|0,0,99);k.idx=clamp(a[8],0,TR.N-1);k.mi=Math.floor(k.idx);k.prog=k.lap*TR.N+k.idx;if(f&64&&!k.finished){k.finished=true;k.time=clamp(a[9],1,3600)}}
function netEv(k,kind,d){if(!RC||!RC.online)return;NET.ev.push({n:++NET.evn,r:RC.id,o:k.slot,k:kind,d});if(NET.ev.length>8)NET.ev.shift()}
function netApply(){if(!NET.nr)return;let owner=null;for(const peer of RC.roster)if(netPeer(peer)){owner=peer;break}const mine=owner===NET.me||!owner;
  const op=owner&&netPeer(owner),ob=op&&Array.isArray(op.presence.bots)?op.presence.bots:null;let bi=0;
  for(const k of karts){if(k.bot){const j=bi++;if(mine)k.ctl='ai';else{k.ctl='remote';if(ob)unpack(k,ob[j])}}
    else if(!k.view){const p=netPeer(k.peer);if(!p||(k.seenRace&&p.presence.st!=='race'&&!k.finished)){if(!k.gone&&!k.finished){k.gone=true;k.mesh.visible=false}}else unpack(k,p.presence.k)}}
  for(const p of NET.list){if(p.peer===NET.me)continue;const ev=p.presence.ev;if(!Array.isArray(ev))continue;let seen=NET.seen[p.peer]||0;
    for(const e of ev){if(!e||e.r!==RC.id||!Number.isFinite(e.n)||e.n<=seen)continue;seen=e.n;const o=karts[e.o|0],d=Array.isArray(e.d)?e.d:[];if(!o||o.ctl!=='remote')continue;
      if(e.k==='puddle'&&Number.isFinite(d[0])&&Number.isFinite(d[1]))spawnPuddle(d[0],d[1]);
      else if((e.k==='staple'||e.k==='plane'||e.k==='audit'||e.k==='cannon')&&Number.isFinite(d[0])&&Number.isFinite(d[1])){const tg=karts[d[2]|0]&&d[2]>=0?karts[d[2]|0]:null;spawnProj(e.k,o,clamp(d[0]|0,0,TR.N-1),clamp(d[1],-TR.hw,TR.hw),tg,e.k==='staple'&&d[3]===1);if(e.k==='audit'&&tg&&tg.view)viewFx(tg.view,'audit')}
      else if(e.k==='stomp'&&Number.isFinite(d[0])&&Number.isFinite(d[1])){for(const q of karts)if(q!==o&&!q.gone&&q.ctl!=='remote'){const dx=q.x-d[0],dz=q.z-d[1];if(q.y<1.5&&dx*dx+dz*dz<23)hitKart(q,'Shockwave from '+o.name+'!',.6,o)}}
      else if(e.k==='virus'||e.k==='notes'){for(const q of karts)if(q!==o&&q.ctl!=='remote'&&q.prog>o.prog)applyFx(q,e.k,o)}
      else if(e.k==='meeting'||e.k==='swap'){for(const q of karts)if(q!==o&&q.ctl!=='remote'&&q.rank===o.rank-1)applyFx(q,e.k,o)}
      else if(e.k==='drill'){for(const q of karts)if(q!==o&&q.ctl!=='remote')applyFx(q,'drill',o)}
      else if(e.k==='poach'&&Number.isFinite(d[0])){const q=karts[d[0]|0];if(q&&q!==o&&q.ctl!=='remote'&&q.item&&typeof q.item==='string'){const key=q.item,st=q.stock;q.item=null;q.stock=0;say(q,'Poached by '+o.name+'!');netEv(q,'poached',[o.slot,key,st|0])}}
      else if(e.k==='poached'&&Number.isFinite(d[0])&&typeof d[1]==='string'&&Object.prototype.hasOwnProperty.call(ITEMS,d[1])){const t=karts[d[0]|0];if(t&&t.ctl!=='remote'&&t.poachWait>0&&!t.item){t.poachWait=0;t.item=d[1];t.stock=d[1]==='coffee'?clamp(d[2]|0,0,2):0;say(t,'Stole '+ITEMS[d[1]].name+'!')}}
      else if(e.k==='jam'&&Number.isFinite(d[0])&&Number.isFinite(d[1]))spawnJam(o,clamp(d[0]|0,0,TR.N-1),clamp(d[1],-TR.hw,TR.hw))
      else if(e.k==='bungee'&&Number.isFinite(d[0])&&karts[d[0]|0]&&karts[d[0]|0]!==o)o.bungee={t:3,tg:karts[d[0]|0]}
      else if(e.k==='storm')applyStorm(o)
      else if(e.k==='ink'&&Number.isFinite(d[0])&&Number.isFinite(d[1]))spawnCloud(clamp(d[0]|0,0,TR.N-1),clamp(d[1],-TR.hw,TR.hw),o)
      else if(e.k==='wall'&&Number.isFinite(d[0])&&Number.isFinite(d[1]))spawnWall(clamp(d[0]|0,0,TR.N-1),clamp(d[1],-TR.hw,TR.hw),o)
      else if(e.k==='run'&&Number.isFinite(d[0])&&Number.isFinite(d[1]))spawnRun(clamp(d[0]|0,0,TR.N-1),clamp(d[1],-TR.hw,TR.hw),o)
      else if(e.k==='shred')o.shred=4.2
      else if(e.k==='turret')o.turV=3.4
      else if(e.k==='flush')o.flushT=1.2
      else if(e.k==='clock'){o.clockOwn=2;for(const q of karts)if(q!==o&&q.ctl!=='remote')applyFx(q,'clock',o)}
      else if(e.k==='muzak'){for(const q of karts)if(q!==o&&q.ctl!=='remote'&&q.prog>o.prog)applyFx(q,'muzak',o)}
      else if(e.k==='promo'&&Number.isFinite(d[0])){const q=karts[d[0]|0];if(q&&q!==o&&!q.gone&&!q.finished){o.promoBeam={tg:q,t:1.5};if(q.ctl!=='remote'&&q.prog>o.prog)applyFx(q,'promo',o)}}
      else if(e.k==='promoOk'&&Number.isFinite(d[0])&&d[1]===1){const q=karts[d[0]|0];if(q&&q.ctl!=='remote'&&q.promo&&q.promo.tg===o)q.promo.ack=1}}
    NET.seen[p.peer]=seen}}
function netSend(dt){NET.sendT-=dt;if(NET.sendT>0||!NET.nr)return;NET.sendT=.066;const me=views[0]&&views[0].kart;if(!me)return;const bots=karts.filter(k=>k.bot);
  netPres({st:NET.st,k:pack(me),bots:bots.length&&bots[0].ctl==='ai'?bots.map(pack):null,ev:NET.ev})}

'use strict';
/* ===== Swivel GP — simulation: karts, items, AI, online sync ===== */
Object.assign(ITEMS,{coffee3:{ic:'☕☕',name:'Triple Espresso'},audit:{ic:'📋',name:'Surprise Audit'},star:{ic:'🔥',name:'Crunch Time'},rocket:{ic:'🧯',name:'Extinguisher Rocket'}});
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
    mi:i,si:0,onShort:false,lap:0,maxLap:0,lapStart:0,bestLap:0,idx:i,prog:i,finished:false,time:0,rank:slot+1,latT:lat,latC:lat,latTimer:1+Math.random()*3,cornerT:0,stuck:0,wrong:0,aiMul:1,vr:.97+Math.random()*.06,steerS:0,bob:Math.random()*6,lastSteer:0,
    st:{top:ch.top,acc:ch.acc,turn:ch.turn,drift:ch.drift*(dr.perk==='Corner Office'?1.25:1),boostMul:dr.perk==='Caffeinated'?1.3:1,spinMul:dr.perk==='Firewall'?.55:1,lucky:dr.perk==='Lucky Streak',heavy:dr.perk==='Heavy Duty',show:dr.perk==='Showboat'?1.5:1}};
  if(dr.perk==='Firewall')k.shield=12;return k}
function resetToTrack(k){const i=k.onShort?Math.round(k.idx)%TR.N:k.mi,p=TR.P[i];k.x=p.x;k.z=p.z;k.y=0;k.vy=0;k.vx=k.vz=0;k.h=Math.atan2(TR.T[i].x,TR.T[i].z);k.onShort=false;k.mi=i;k.grounded=true;k.drifting=false;k.stuck=0;k.inv=1.5}
function latOf(k){const p=TR.P[k.mi],q=TR.Nn[k.mi];return(k.x-p.x)*q.x+(k.z-p.z)*q.z}
function hitKart(k,why){if(k.ctl==='remote'||k.inv>0||k.star>0||k.auto>0)return false;if(k.shield>0){k.shield=0;ks(k,'shield');say(k,'Shield popped!');return false}k.spinDur=k.spin=1.15*k.st.spinMul;k.inv=k.spin+1.6;k.drifting=false;k.boost=0;ks(k,'hit');say(k,why||'Wipeout!');if(k.view)viewFx(k.view,'hit');return true}
function pushOut(k,c,lim,dt){const dx=k.x-c.x,dz=k.z-c.z,d=Math.hypot(dx,dz)||1,nx=dx/d,nz=dz/d;k.x=c.x+nx*lim;k.z=c.z+nz*lim;const vo=k.vx*nx+k.vz*nz;if(vo>0){k.vx-=nx*vo*1.25;k.vz-=nz*vo*1.25;if(vo>9){const f=k.st.heavy?.93:.82;k.vx*=f;k.vz*=f;ks(k,'bump');if(k.view)k.view.shake=.25}}const f=Math.exp(-.9*dt);k.vx*=f;k.vz*=f}
function constrain(k,dt){const S=TR.S,limM=TR.hw-.95;let dS=1e9,si=0;if(S){si=nearList(S.P,k.x,k.z);dS=nd}const limS=S?S.hw-.95:0;
  if(!k.onShort){const mi=nearMain(k.x,k.z,k.mi,16),dM=nd;k.mi=mi;if(dM>limM){if(S&&dS<=limS){k.onShort=true;k.si=si}else pushOut(k,TR.P[mi],limM,dt)}}
  else{if(dS<=limS)k.si=si;else{const g=nearList(TR.P,k.x,k.z);if(nd<=limM){k.onShort=false;k.mi=g}else pushOut(k,S.P[si],limS,dt)}}
  const prev=k.idx,N=TR.N;k.idx=k.onShort?S.a+(k.si/(S.P.length-1))*(S.b-S.a):k.mi;
  if(prev>N*.75&&k.idx<N*.25)k.lap++;else if(prev<N*.25&&k.idx>N*.75)k.lap--;k.prog=k.lap*N+k.idx}
const lvl=c=>c>2.5?3:c>1.4?2:c>.55?1:0;

function simKart(k,dt,inp){
  const st=k.st;if(k.inv>0)k.inv-=dt;if(k.shield>0)k.shield-=dt;if(k.star>0)k.star-=dt;if(k.padT>0)k.padT-=dt;
  if(k.auto>0){k.auto-=dt;const a=aiInput(k,dt,true);inp={steer:a.steer,gas:1,brake:0,drift:0,use:0};k.boost=Math.max(k.boost,.2)}
  if(k.spin>0){k.spin-=dt;inp={steer:0,gas:0,brake:0,drift:0,use:0}}
  let maxS=BASE*spMul*st.top*k.aiMul;const boosting=k.boost>0;if(boosting){maxS*=k.auto>0?1.62:1.38;k.boost-=dt}if(k.star>0)maxS*=1.22;if(k.slow>0){maxS*=.6;k.slow-=dt}
  let fx=Math.sin(k.h),fz=Math.cos(k.h),vF=k.vx*fx+k.vz*fz,turn,grip;const B0=BASE*spMul;
  if(inp.drift&&!k.dHeld&&!k.drifting&&k.grounded&&vF>B0*.42&&Math.abs(inp.steer)>.3){k.drifting=true;k.dDir=Math.sign(inp.steer);k.dCharge=0}
  k.dHeld=!!inp.drift;
  if(k.drifting&&(!inp.drift||vF<B0*.3||!k.grounded&&k.airT>.25)){const lv=lvl(k.dCharge);if(lv&&k.grounded){k.boost=Math.max(k.boost,[0,.7,1.35,2.2][lv]*st.boostMul);ks(k,'boost');say(k,['','Mini boost','Super boost!','ULTRA BOOST!!'][lv])}k.drifting=false}
  if(k.drifting){const s=k.dDir*(.55+.45*inp.steer*k.dDir);turn=s*TURN*1.4;grip=2.3;const b=lvl(k.dCharge);k.dCharge+=dt*(.65+.35*Math.abs(s))*st.drift;if(lvl(k.dCharge)>b&&k.view)tone(500+b*250,.1,'square',.06)}
  else{turn=inp.steer*TURN*st.turn;grip=9}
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
  let gy=0;if(!k.onShort)for(const r of TR.ramps){let di=k.mi-r.i;if(di<-TR.N/2)di+=TR.N;if(Math.abs(di)>6)continue;const d=(k.x-r.x)*r.tx+(k.z-r.z)*r.tz;if(d>0&&d<5.2){gy=d*.22;if(d>4.3&&k.grounded&&vF>12){k.grounded=false;k.vy=5+vF*.22;k.y=gy;k.airT=0}}}
  if(k.grounded)k.y=gy;else{k.vy-=TR.g*dt;k.y+=k.vy*dt;k.airT+=dt;if(k.y<=gy&&k.vy<0){k.y=gy;k.grounded=true;if(k.airT>.6){k.boost=Math.max(k.boost,.55*st.boostMul*st.show);say(k,'Air time!');ks(k,'boost')}if(k.view)k.view.shake=.2}}
  // boost pads
  if(k.grounded&&k.padT<=0)for(const p of pads){const dx=k.x-p.x,dz=k.z-p.z;if(dx*dx+dz*dz<7.5){k.boost=Math.max(k.boost,.95*st.boostMul*st.show);k.padT=1;ks(k,'pad');break}}
  // items
  if(k.roul>0){k.roul-=dt;if(k.roul<=0){k.item=pickItem(k);if(k.item==='coffee3'){k.item='coffee';k.stock=2}k.itemT=1+Math.random()*3}}
  if(inp.use&&!k.useHeld&&k.item)useItem(k);k.useHeld=!!inp.use;
  if(!k.finished&&k.lap>RC.laps){k.finished=true;k.time=raceT;if(k.view)onViewFinish(k.view)}
}
function netKart(k,dt){const n=k.net;if(k.spin>0)k.spin-=dt;if(k.boost>0)k.boost-=dt;if(k.slow>0)k.slow-=dt;if(k.star>0)k.star-=dt;if(k.shield>0)k.shield-=dt;if(!n)return;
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
  k.sh.position.set(k.x,.04,k.z);const ss=clamp(1.1-k.y*.08,.4,1.1);k.sh.scale.set(ss,ss,ss);k.sm.visible=k.shield>0;
  k.gl.visible=k.star>0;if(k.star>0)k.gl.material.color.setHSL((raceT*1.5)%1,1,.55);
  m.visible=!k.gone&&!(k.inv>0&&k.spin<=0&&Math.floor(k.inv*12)%2);
  if(k.gone)return;
  if(k.drifting&&k.grounded){const c=[0xcfd3da,0x4db8ff,0xff9d2e,0xff4dd8][lvl(k.dCharge)];for(let s=-1;s<=1;s+=2)if(Math.random()<.7)spark(k.x-fx*.9+lx*s*.5,.15,k.z-fz*.9+lz*s*.5,-k.vx*.1+(Math.random()-.5)*4,2+Math.random()*3,-k.vz*.1+(Math.random()-.5)*4,c,.4,lvl(k.dCharge)?.5:.35)}
  if(boosting&&Math.random()<.9)spark(k.x-fx*1.1,.7+Math.random()*.5,k.z-fz*1.1,-fx*7+(Math.random()-.5)*2,Math.random()*2,-fz*7+(Math.random()-.5)*2,Math.random()<.5?0xffd23f:0xff6a2e,.35,.7);
  if(k.auto>0)for(let i=0;i<2;i++)spark(k.x-fx*1.3,.9,k.z-fz*1.3,-fx*10+(Math.random()-.5)*5,Math.random()*3,-fz*10+(Math.random()-.5)*5,0xffffff,.6,1);
  if(k.star>0&&Math.random()<.5)spark(k.x+(Math.random()-.5)*2,Math.random()*2.5,k.z+(Math.random()-.5)*2,0,2,0,[0xffd23f,0xff4dd8,0x4db8ff,0x57ff7a][Math.floor(Math.random()*4)],.5,.45);
}

/* ---------- items ---------- */
function pickItem(k){if(RC.mode==='tt')return'coffee';const n=Math.max(2,karts.length),r=(k.rank-1)/(n-1),L=k.st.lucky?1.6:1;
  const w={coffee:3,coffee3:(.3+1.6*r)*L,staple:3,puddle:1+2.5*(1-r),shield:1.5,plane:(.4+3*r)*L,storm:2.4*r*L,audit:r>.5?1.8*r*L:0,star:r>.35?1.6*r*L:0,rocket:r>.7?2*L:0};
  let t=0;for(const i in w)t+=w[i];let x=Math.random()*t;for(const i in w){x-=w[i];if(x<=0)return i}return'coffee'}
function spawnProj(type,owner,fi,lat,tg){const g=new THREE.Group();
  if(type==='staple'){add(g,gBox(.5,.3,1.2),M(0xe2452f));add(g,gBox(.4,.1,1),MP(0xcccccc,90),0,-.2,0)}
  else if(type==='plane'){const c=add(g,geo('pl',()=>new THREE.ConeGeometry(.5,1.6,3)),M(0xffffff,{flatShading:true}));c.rotation.x=Math.PI/2;c.scale.z=.35}
  else{add(g,gBox(1.1,.25,1.1),M(0x2b3140));add(g,gBox(.8,1,.06),M(0xffffff),0,.6,0);add(g,gBox(.5,.12,.07),M(0xe2452f),0,.85,.02);add(g,gSph(.16),MB(0xff2d55),0,1.25,0);for(const a of[-1,1])for(const b of[-1,1])add(g,gCyl(.4,.4,.04,10),MB(0xdddddd,{transparent:true,opacity:.5}),a*.6,.2,b*.6)}
  scene.add(g);projs.push({m:g,type,owner,fi,lat,life:type==='staple'?4.5:type==='plane'?9:16,tg,x:owner.x,z:owner.z})}
function spawnPuddle(x,z){const g=new THREE.Group(),c=new THREE.Mesh(new THREE.CircleGeometry(1.5,18),MB(0x6b4423,{transparent:true,opacity:.85}));c.rotation.x=-Math.PI/2;c.position.y=.05;g.add(c);add(g,geo('wf',()=>new THREE.ConeGeometry(.5,1.2,4)),M(0xffd23f),0,.6,0);g.position.set(x,0,z);scene.add(g);puddles.push({m:g,x,z,life:28,arm:.6})}
function applyStorm(owner){let n=0;for(const o of karts)if(o!==owner&&o.prog>owner.prog&&!o.finished&&!o.gone){n++;if(o.ctl==='remote'||o.star>0||o.auto>0)continue;if(o.shield>0){o.shield=0;continue}o.slow=3.2;say(o,'Buried in Reply-Alls!');ks(o,'hit');if(o.view)viewFx(o.view,'storm')}return n}
function useItem(k){const it=k.item;k.item=null;const fx=Math.sin(k.h),fz=Math.cos(k.h);ks(k,'use');const fi=Math.round(k.idx)%TR.N,lat=clamp(k.onShort?0:latOf(k),-TR.hw+1,TR.hw-1);
  if(it==='coffee'){k.boost=Math.max(k.boost,1.7*k.st.boostMul);ks(k,'boost');if(k.stock>0){k.stock--;k.item='coffee'}}
  else if(it==='shield'){k.shield=10}
  else if(it==='star'){k.star=6.5;say(k,'CRUNCH TIME!');if(k.view)viewFx(k.view,'star')}
  else if(it==='rocket'){k.auto=3.4;k.drifting=false;say(k,'Hold on!');ks(k,'boost')}
  else if(it==='puddle'){const x=k.x-fx*2.8,z=k.z-fz*2.8;spawnPuddle(x,z);netEv(k,'puddle',[Math.round(x*10)/10,Math.round(z*10)/10])}
  else if(it==='staple'||it==='plane'||it==='audit'){let tg=null;const want=it==='plane'?k.rank-1:1;for(const o of karts)if(o.rank===want&&o!==k&&!o.gone)tg=o;if(it==='audit'&&!tg){k.boost=1;return}
    spawnProj(it,k,fi,lat,tg);netEv(k,it,[fi,Math.round(lat*10)/10,tg?tg.slot:-1]);if(tg&&tg.view&&it==='audit'){viewFx(tg.view,'audit')}}
  else if(it==='storm'){const n=applyStorm(k);netEv(k,'storm',[]);say(k,n?'Reply-All sent to '+n+'!':'Nobody ahead...')}
}
function burst(x,y,z,n,cols,sp){for(let i=0;i<n;i++)spark(x,y,z,(Math.random()-.5)*sp,Math.random()*sp*.7,(Math.random()-.5)*sp,cols[i%cols.length],.6,.8)}

/* ---------- particles ---------- */
let partTex=null;
function spark(x,y,z,vx,vy,vz,c,life,size){let p=null;for(const q of parts)if(q.life<=0){p=q;break}
  if(!p){if(parts.length>150)return;if(!partTex)partTex=ctex(32,32,(g)=>{const gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.7)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32)});
    const m=new THREE.Sprite(new THREE.SpriteMaterial({map:partTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(m);p={m};parts.push(p)}
  p.m.visible=true;p.m.position.set(x,y,z);p.m.material.color.copy(lin(c));p.s=size||.4;p.m.scale.set(p.s,p.s,1);p.vx=vx;p.vy=vy;p.vz=vz;p.life=p.max=life}

/* ---------- AI ---------- */
function aiInput(k,dt,pure){const N=TR.N;if(k.onShort&&TR.S){const S=TR.S,ti=Math.min(S.P.length-1,k.si+6),p=S.P[ti],d=angd(Math.atan2(p.x-k.x,p.z-k.z),k.h);return{steer:clamp(d*3,-1,1),gas:1,brake:0,drift:0,use:0}}
  const look=Math.floor(5+Math.max(0,k.speed)*.32),ti=(k.mi+look)%N;
  k.latTimer-=dt;if(k.latTimer<=0){k.latTimer=1.5+Math.random()*3.5;k.latT=(Math.random()*2-1)*(TR.hw-3)}k.latC+=(k.latT-k.latC)*Math.min(1,dt*.7);
  const p=TR.P[ti],q=TR.Nn[ti],tx=p.x+q.x*k.latC,tz=p.z+q.z*k.latC,d=angd(Math.atan2(tx-k.x,tz-k.z),k.h);
  if(pure)return{steer:clamp(d*3,-1,1)};
  const a=TR.T[k.mi],b=TR.T[(k.mi+look+8)%N],curv=Math.acos(clamp(a.x*b.x+a.z*b.z,-1,1));
  if(curv>.45)k.cornerT+=dt;else{if(k.cornerT>.9&&k.grounded)k.boost=Math.max(k.boost,.75);k.cornerT=0}
  let use=0;if(k.item){k.itemT-=dt;if(k.itemT<=0)use=1}
  if(state==='race'&&Math.abs(k.speed)<3){k.stuck+=dt;if(k.stuck>2.2)resetToTrack(k)}else k.stuck=0;
  return{steer:clamp(d*3,-1,1),gas:1,brake:Math.abs(d)>1.1&&k.speed>14?1:0,drift:0,use}}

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
  const tx=k.x-fx*6.8,ty=k.y*.7+3.4,tz=k.z-fz*6.8,a=Math.min(1,dt*12);
  if(dt>=1)cam.position.set(tx,ty,tz);else{cam.position.x+=(tx-cam.position.x)*a;cam.position.y+=(ty-cam.position.y)*a;cam.position.z+=(tz-cam.position.z)*a}
  if(v.shake>0){v.shake-=dt;cam.position.x+=(Math.random()-.5)*v.shake;cam.position.y+=(Math.random()-.5)*v.shake}
  cam.lookAt(k.x+fx*5,k.y*.6+1.5,k.z+fz*5);const f=k.boost>0||k.star>0?86:70;if(Math.abs(cam.fov-f)>.2){cam.fov+=(f-cam.fov)*Math.min(1,dt*5);cam.updateProjectionMatrix()}}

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
      if(k.ctl==='ai')k.aiMul=aiBase*k.vr+clamp((lead-k.prog)/N*.55,-.07,.1);
      const inp=(k.view&&!k.finished&&!window.__auto)?playerInput(k.view,dt):aiInput(k,dt);
      if(k.view){k.aiMul=k.finished?.9:1}
      simKart(k,dt,inp);
    }
    for(let i=0;i<karts.length;i++)for(let j=i+1;j<karts.length;j++){const a=karts[i],b=karts[j];if(a.gone||b.gone)continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<1.9&&d>.001&&Math.abs(a.y-b.y)<1.3){const nx=dx/d,nz=dz/d,o=(1.9-d)/2,wa=a.ctl==='remote'?0:b.ctl==='remote'?2:1,wb=2-wa;a.x-=nx*o*wa;a.z-=nz*o*wa;b.x+=nx*o*wb;b.z+=nz*o*wb;if(wa){a.vx-=nx*1.6;a.vz-=nz*1.6}if(wb){b.vx+=nx*1.6;b.vz+=nz*1.6}
      if(a.star>0||a.auto>0)hitKart(b,'Flattened by '+a.name+'!');if(b.star>0||b.auto>0)hitKart(a,'Flattened by '+b.name+'!')}}
    for(const b of boxes){if(b.t>0){b.t-=dt;if(b.t<=0)b.m.visible=true;continue}b.m.rotation.y+=dt*2;b.m.rotation.x+=dt;b.m.position.y=1.15+Math.sin(raceT*3+b.x)*.12;for(const k of karts){if(!k.gone&&k.y<2.2&&Math.abs(k.x-b.x)<1.5&&Math.abs(k.z-b.z)<1.5){b.t=4;b.m.visible=false;if(k.ctl!=='remote'&&!k.item&&k.roul<=0){k.roul=k.view?1.1:.8;ks(k,'pick')}burst(b.x,1.1,b.z,10,[0xffd23f,0xff7a59,0xb05cff],9);break}}}
    for(const o of obst){if(o.fly>0){o.fly-=dt;o.vy-=20*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;if(o.y<0){o.y=0;o.vy*=-.3;o.vx*=.6;o.vz*=.6}o.m.position.set(o.x,o.y,o.z);o.m.rotation.x+=dt*5;o.m.rotation.z+=dt*3;if(o.fly<=0){o.x=o.hx;o.z=o.hz;o.y=0;o.m.position.set(o.x,0,o.z);o.m.rotation.set(0,0,0)}continue}
      for(const k of karts){if(k.gone)continue;const dx=k.x-o.x,dz=k.z-o.z;if(k.y<1.2&&dx*dx+dz*dz<2.4){o.fly=3.5;o.vx=k.vx*.9+(Math.random()-.5)*4;o.vz=k.vz*.9+(Math.random()-.5)*4;o.vy=8;if(k.ctl!=='remote'&&k.shield<=0&&k.boost<=0&&k.star<=0){const f=k.st.heavy?.85:.5;k.vx*=f;k.vz*=f}ks(k,'bump');if(k.view)k.view.shake=.3;break}}}
    for(const m of movers){const lat=Math.sin(raceT*m.sp+m.ph)*(TR.hw-1.9),p=TR.P[m.i],q=TR.Nn[m.i];const ox=m.x;m.x=p.x+q.x*lat;m.z=p.z+q.z*lat;m.m.position.set(m.x,0,m.z);if(TR.def.theme==='office'||TR.def.theme==='server')m.m.rotation.y+=dt*3;else m.m.rotation.y=Math.atan2(q.x,q.z)+(Math.cos(raceT*m.sp+m.ph)<0?Math.PI:0);for(const k of karts){const dx=k.x-m.x,dz=k.z-m.z;if(!k.gone&&k.y<.9&&dx*dx+dz*dz<3.2)hitKart(k,'Run over!')}}
    for(const g of gates){const on=Math.sin(raceT*1.5+g.ph)>-.1;g.m.children[0].visible=g.m.children[1].visible=on;if(!on)continue;for(const k of karts){if(k.gone||k.onShort||k.y>1.6)continue;let di=k.mi-g.i;if(Math.abs(di)>1)continue;const d=(k.x-g.x)*TR.T[g.i].x+(k.z-g.z)*TR.T[g.i].z;if(Math.abs(d)<.9&&latOf(k)*g.s>.2)hitKart(k,'Zapped by the firewall!')}}
    for(let i=projs.length-1;i>=0;i--){const p=projs[i];p.life-=dt;p.fi+=(p.type==='plane'?52:p.type==='audit'?72:60)*spMul*dt/TR.sp;const ii=Math.floor(p.fi)%N,c=TR.P[ii],q=TR.Nn[ii];
      if(p.tg&&!p.tg.onShort){const tl=latOf(p.tg);p.lat+=clamp(tl-p.lat,-9*dt,9*dt)}
      p.x=c.x+q.x*p.lat;p.z=c.z+q.z*p.lat;p.m.position.set(p.x,p.type==='audit'?2.2+Math.sin(raceT*8)*.2:.9,p.z);p.m.rotation.y=Math.atan2(TR.T[ii].x,TR.T[ii].z);if(p.type==='staple')p.m.rotation.z+=dt*12;
      let dead=p.life<=0;
      if(p.type==='audit'){const t=p.tg;if(!t||t.gone||t.finished)dead=true;else{const dx=t.x-p.x,dz=t.z-p.z;if(Math.random()<.5)spark(p.x,2.2,p.z,0,1,0,0xff2d55,.4,.5);if(dx*dx+dz*dz<9){burst(t.x,1.2,t.z,40,[0xff2d55,0xffd23f,0xffffff],16);if(AC)sfx.hit();for(const k of karts){const ex=k.x-t.x,ez=k.z-t.z;if(!k.gone&&ex*ex+ez*ez<40&&k!==p.owner)hitKart(k,'AUDITED!')}for(const v of views)v.shake=.5;dead=true}}}
      else for(const k of karts){if(k===p.owner||k.gone)continue;const dx=k.x-p.x,dz=k.z-p.z;if(k.y<2&&dx*dx+dz*dz<3.6){const h=hitKart(k,p.type==='plane'?'Paper plane to the face!':'Stapled!');if(h||k.ctl==='remote')say(p.owner,'Direct hit on '+k.name+'!');burst(p.x,1,p.z,8,[0xffffff,0xe2452f],8);dead=true;break}}
      if(dead){scene.remove(p.m);projs.splice(i,1)}}
    for(let i=puddles.length-1;i>=0;i--){const p=puddles[i];p.life-=dt;p.arm-=dt;let dead=p.life<=0;if(p.arm<=0)for(const k of karts){if(k.gone)continue;const dx=k.x-p.x,dz=k.z-p.z;if(k.y<.8&&dx*dx+dz*dz<3.4){hitKart(k,'Slipped on wet floor!');dead=true;break}}if(dead){scene.remove(p.m);puddles.splice(i,1)}}
    standings().forEach((k,i)=>k.rank=i+1);
    if(state==='done'){doneT-=dt;if(doneT<=0&&!resultsOpen())showResults()}
  }
  for(const k of karts)kartVisual(k,dt);
  if(TR.padTex)TR.padTex.offset.y-=dt*2;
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
function pack(k){return[r2(k.x),r2(k.z),r2(k.y),r2(k.h),r2(k.vx),r2(k.vz),(k.drifting?1:0)|(k.dDir>0?2:0)|(k.boost>0?4:0)|(k.spin>0?8:0)|(k.shield>0?16:0)|(k.slow>0?32:0)|(k.finished?64:0)|(lvl(k.dCharge)<<7)|(k.star>0?512:0)|(k.auto>0?1024:0),k.lap,r2(k.idx),r2(k.time),RC.id]}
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
      else if((e.k==='staple'||e.k==='plane'||e.k==='audit')&&Number.isFinite(d[0])&&Number.isFinite(d[1])){const tg=karts[d[2]|0]&&d[2]>=0?karts[d[2]|0]:null;spawnProj(e.k,o,clamp(d[0]|0,0,TR.N-1),clamp(d[1],-TR.hw,TR.hw),tg);if(e.k==='audit'&&tg&&tg.view)viewFx(tg.view,'audit')}
      else if(e.k==='storm')applyStorm(o)}
    NET.seen[p.peer]=seen}}
function netSend(dt){NET.sendT-=dt;if(NET.sendT>0||!NET.nr)return;NET.sendT=.066;const me=views[0]&&views[0].kart;if(!me)return;const bots=karts.filter(k=>k.bot);
  netPres({st:NET.st,k:pack(me),bots:bots.length&&bots[0].ctl==='ai'?bots.map(pack):null,ev:NET.ev})}

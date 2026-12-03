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
    mi:i,si:0,onShort:false,safeI:i,fall:0,stun:0,dM:0,lap:0,maxLap:0,lapStart:0,bestLap:0,idx:i,prog:i,finished:false,time:0,rank:slot+1,latT:lat,latC:lat,latTimer:1+Math.random()*3,cornerT:0,stuck:0,wrong:0,aiMul:1,vr:1+((RC&&CLASSES[RC.cls]&&CLASSES[RC.cls].vs)||.06)*(Math.random()-.5),steerS:0,bob:Math.random()*6,lastSteer:0,
    st:{top:ch.top,acc:ch.acc*(dr.perk==='Low Profile'?1.1:dr.perk==='Rock Solid'?.94:1),turn:ch.turn,drift:ch.drift*(dr.perk==='Corner Office'?1.25:1),boostMul:dr.perk==='Caffeinated'?1.2:1,spinMul:(dr.perk==='Firewall'?.8:dr.perk==='Unsettling Calm'?.88:1)*(ch.ab==='spinmaster'?.75:1),mass:(ch.mass||1)*(dr.perk==='Mud Tires'?1.25:dr.perk==='Low Profile'?.85:1),ab:ch.ab,driftBoost:ch.ab==='rgb'?1.2:1,driftRew:1+(ch.drift-1)*.5,jump:ch.ab==='bounce'?1.25:ch.ab==='pump'?1.2:1,land:ch.ab==='bounce'?1.4:1,padK:ch.ab==='bounce'?1.3:1,cushion:ch.ab==='cushion',float:ch.ab==='float',lucky:dr.perk==='Lucky Streak',heavy:dr.perk==='Heavy Duty',show:dr.perk==='Showboat'?1.5:1,smooth:dr.perk==='Smooth Talker',whale:dr.perk==='Whale Song',mud:dr.perk==='Mud Tires',slim:dr.perk==='Low Profile',rock:dr.perk==='Rock Solid',classified:dr.perk==='Classified',deadline:dr.perk==='Deadline',calm:dr.perk==='Unsettling Calm'}};
  k.mail=makeMail();k.mail.visible=false;mesh.add(k.mail);k.item2=null;k.dropT=0;k.abT=({flush:9+Math.random()*5,openbar:10+Math.random()*4,feetup:12,broadside:9+Math.random()*5})[ch.ab]||0;k.abMax=({flush:16,openbar:17,feetup:24,broadside:18})[ch.ab]||0;k.hold=0;k.hist=[];
  if(dr.perk==='Firewall')k.shield=7;if(ch.ab==='gold'&&RC.mode!=='tt'){k.item=['coffee','staple','shield','puddle','coffee'][Math.floor(Math.random()*5)];k.hist=[k.item]}return k}
function resetToTrack(k){const i=k.onShort?Math.round(k.idx)%TR.N:k.mi,p=TR.P[i];k.x=p.x;k.z=p.z;k.y=TR.H[i];k.gH=TR.H[i];k.hbP=null;k.vy=0;k.vx=k.vz=0;k.h=Math.atan2(TR.T[i].x,TR.T[i].z);k.onShort=false;k.mi=i;k.grounded=true;k.drifting=false;k.stuck=0;k.inv=1.5;k.fall=0}
/* open (railless) tracks: is the kart over a gap in the deck; where it last stood safely; put it back after a fall */
function inGap(k){const N=TR.N;for(const g of TR.gaps){const d=((k.mi-g.a)%N+N)%N;if(d<g.len)return true}return false}
function pastGap(k){const N=TR.N;for(const g of TR.gaps){const d=((k.mi-g.b)%N+N)%N;if(d<30)return true}return false}
function nearGap(m){const N=TR.N;for(const g of TR.gaps){const d=((m-(g.a-30))%N+N)%N;if(d<g.len+34)return true}return false}
function fallRecover(k){k.mi=k.safeI;k.onShort=false;resetToTrack(k);k.inv=2.4;k.stun=.9;k.boost=0;k.spin=0;k.dCharge=0;k.padT=0;say(k,'Back on the deck!');ks(k,'hit')}
function latOf(k){const p=TR.P[k.mi],q=TR.Nn[k.mi];return(k.x-p.x)*q.x+(k.z-p.z)*q.z}
/* one consistent hit: spin, then a grace period (blinking). Shield pop gives a short grace too. A kart can be spun at most 3 times in 10 s and a second hit inside 6 s is shorter. */
function hazOk(k,key){return raceT-((k.hz&&k.hz[key])||-99)>3.5}
function hazMark(k,key){(k.hz||(k.hz={}))[key]=raceT}
/* Smooth Talker (Evan): the first hit / prank of every lap is ignored; a shield is used first and keeps the perk for later */
function smoothTalk(k){if(!k.st.smooth||k.smoothLap===k.lap||(k.smoothAt!=null&&raceT-k.smoothAt<32))return false;k.smoothLap=k.lap;k.smoothAt=raceT;k.inv=Math.max(k.inv,.6);k.evSmooth=raceT;say(k,'Smooth Talker: shrugged it off!');ks(k,'shield');return true}
/* Whale Song (Coulton): blocks one prank per race (shield first). Classified (Alex): off the homing radar for 2.5 s after using an item (the victim's own client decides, so it is online-safe). */
function whaleBlock(k){if(!k.st.whale||k.whaleUsed)return false;k.whaleUsed=1;k.inv=Math.max(k.inv,.6);k.evWhale=raceT;say(k,'Whale Song: the whale blocked it!');ks(k,'shield');return true}
const hid=o=>!!(o.st.classified&&o.hideT>0&&o.ctl!=='remote');
function hitKart(k,why,mul,by,hom){if(k.ctl==='remote'||k.inv>0||k.star>0||k.auto>0)return false;if(hom&&k.st.classified&&k.hideT>0)return false;if(k.shield>0){k.shield=0;k.feet=false;k.inv=Math.max(k.inv,.6);ks(k,'shield');say(k,'Shield popped!');return false}if(smoothTalk(k)){k.vx*=.72;k.vz*=.72;return false}/* a wobble, not a spin */
  const hl=k.hl||(k.hl=[]);while(hl.length&&raceT-hl[0]>10)hl.shift();if(hl.length>=3)return false;const quick=hl.length>0&&raceT-hl[hl.length-1]<6;hl.push(raceT);
  k.ht=(k.ht||0)+1;k.evHit=raceT;if(by&&by!==k)by.hd=(by.hd||0)+1;k.spinDur=k.spin=1.15*k.st.spinMul*(mul||1)*(quick?.75:1);k.hitT=1;if(k.st.ab==='openbar'&&by&&by!==k&&!/spilled/.test(why||''))dropPuddle(k,2,true);k.inv=k.spin+(quick?2.2:1.6);k.drifting=false;k.boost=0;ks(k,'hit');say(k,why||'Wipeout!');if(k.view)viewFx(k.view,'hit');return true}
function pushOut(k,c,lim,dt){const dx=k.x-c.x,dz=k.z-c.z,d=Math.hypot(dx,dz)||1,nx=dx/d,nz=dz/d;k.x=c.x+nx*lim;k.z=c.z+nz*lim;const vo=k.vx*nx+k.vz*nz;if(vo>0){k.vx-=nx*vo*1.25;k.vz-=nz*vo*1.25;if(vo>9){if(k.drifting)k.dCharge*=.5;const f=k.st.cushion||k.st.rock?.97:k.st.recov?.9:k.st.heavy?.985:.82;k.vx*=f;k.vz*=f;ks(k,'bump');if(k.view)k.view.shake=.25}}const f=Math.exp(-.5*dt);k.vx*=f;k.vz*=f}
/* collision matches the drawn barrier: the wall face is at hw+.25 (b.js wallMesh), a kart is a disc of radius KR, so its centre may reach hw+.25-KR.
   Distances are to the nearest centre-line SEGMENT (not the nearest 1.5 m sample) and a push-out goes along the true wall normal. */
const KR=.75,WOFF=.25;
function nearSeg(P,i,x,z,closed){const n=P.length;let bd=1e9,cx=P[i].x,cz=P[i].z,ba=i,bb=i,bt=0;for(let o=-1;o<=0;o++){let a=i+o,b=a+1;if(closed){a=(a+n)%n;b%=n}else if(a<0||b>=n)continue;const A=P[a],B=P[b],dx=B.x-A.x,dz=B.z-A.z,l=dx*dx+dz*dz||1,t=clamp(((x-A.x)*dx+(z-A.z)*dz)/l,0,1),px=A.x+dx*t,pz=A.z+dz*t,d=Math.hypot(x-px,z-pz);if(d<bd){bd=d;cx=px;cz=pz;ba=a;bb=b;bt=t}}return{d:bd,x:cx,z:cz,a:ba,b:bb,t:bt}}
function constrain(k,dt){const S=TR.S,limM=TR.hw+WOFF-KR;let dS=1e9,si=0,sg=null;if(S){si=nearList(S.P,k.x,k.z);sg=nearSeg(S.P,si,k.x,k.z,false);dS=sg.d}const limS=S?S.hw+WOFF-KR:0;
  if(!k.onShort){const mi=nearMain(k.x,k.z,k.mi,16),mg=nearSeg(TR.P,mi,k.x,k.z,true),dM=mg.d;k.mi=mi;k.dM=dM;k.gH=segH(TR.H,mg);if(dM>limM){if(S&&dS<=limS){k.onShort=true;k.si=si}else if(k.fall||TR.open&&!TR.rail[mi]){if(TR.open&&dM>TR.hw-.25&&!k.fall&&k.grounded&&k.y<.6){k.fall=1;k.grounded=false;k.vy=0;k.airT=0}}else pushOut(k,mg,limM,dt)}}
  else{k.gH=segH(S.H,sg);if(dS<=limS)k.si=si;else{const g=nearList(TR.P,k.x,k.z),mg=nearSeg(TR.P,g,k.x,k.z,true);if(mg.d<=limM){k.onShort=false;k.mi=g}else pushOut(k,sg,limS,dt)}}
  const prev=k.idx,N=TR.N;k.idx=k.onShort?S.a+(k.si/(S.P.length-1))*(S.b-S.a):k.mi;
  if(prev>N*.75&&k.idx<N*.25)k.lap++;else if(prev<N*.25&&k.idx>N*.75)k.lap--;k.prog=k.lap*N+k.idx}
const lvl=c=>c>2.5?3:c>1.4?2:c>.55?1:0;
/* drift tuning: charge rate, sideways grip while drifting (normal 9), share of slide energy kept as speed, boost seconds per tier */
const DR={rate:.8,grip:5.2,keep:.6,boost:[0,.65,1.2,1.9]};

/* ---------- air tricks: in the air, left/right = spin, brake = back flip, gas (re-pressed) = front flip, drift key = grab. A finished trick adds to the landing boost (capped);
   landing in the middle of one, or sideways, is a small stumble. State for animation: k.trick (null|kind), k.trickT (0..1), k.trickDir (+1/-1), k.trickN (done this jump), k.trickPts, k.lastTrick, k.evTrick/evLand/evStumble */
const TK=['','spinL','spinR','flipF','flipB','grab'],TDUR={spinL:.5,spinR:.5,flipF:.55,flipB:.55,grab:.4},TPTS={spinL:1,spinR:1,flipF:1.3,flipB:1.3,grab:.8};
function trickTick(k,dt,inp){const air=!k.grounded&&!k.fall&&k.y-(k.gH||0)>.25;
  if(air&&!k.tAir){k.tAir=true;k.trick=null;k.trickT=0;k.trickN=0;k.trickPts=0;if(!k.view){const sk=RC.cls!=null&&CLASSES[RC.cls]?CLASSES[RC.cls].sk:.5;k.aiPlan=Math.random()<.25+.6*sk?1+(Math.random()<sk*.7?1:0)+(Math.random()<sk*.4?1:0):0}}
  const tp=k.tp||(k.tp={l:0,r:0,g:0,b:0,d:0}),sr=inp.sraw!=null?inp.sraw:inp.steer,cur={l:sr>.5?1:0,r:sr<-.5?1:0,g:inp.gas?1:0,b:inp.brake?1:0,d:inp.drift?1:0};if(Math.abs(sr)<.2)k.tNeu=(k.tNeu||0)+dt;else if(!(cur.l&&!tp.l)&&!(cur.r&&!tp.r))k.tNeu=0;
  if(k.fall)k.trick=null;
  if(air&&!k.trick&&k.airT>.1&&k.spin<=0&&k.stun<=0&&!(k.meet>0)){let kind=inp.trick||null;
    if(!kind){if(cur.d&&!tp.d)kind='grab';else if(cur.b&&!tp.b)kind='flipB';else if(cur.g&&!tp.g)kind='flipF';else if(cur.l&&!tp.l&&k.tNeu>.2)kind='spinL';else if(cur.r&&!tp.r&&k.tNeu>.2)kind='spinR'}
    if(kind&&TDUR[kind]){k.trick=kind;k.trickT=0;k.trickDir=kind==='spinL'||kind==='flipF'?1:-1}}
  k.tp=cur;
  if(k.trick){k.trickT+=dt/TDUR[k.trick];if(k.trickT>=1){k.trickN++;k.trickPts+=TPTS[k.trick];k.lastTrick=k.trick;k.evTrick=raceT;say(k,['','Trick!','Double!','Triple!','QUAD!'][Math.min(4,k.trickN)]);ks(k,'pick');k.trick=null;k.trickT=0}}}
function trickLand(k){const mid=!!k.trick,N=k.trickN|0,side=Math.hypot(k.vx,k.vz)>8&&Math.abs(angd(Math.atan2(k.vx,k.vz),k.h))>.55;
  if(mid||(N&&side)){const f=mid&&k.trickT<.5?.9:.82;k.vx*=f;k.vz*=f;k.evStumble=raceT;say(k,mid?'Landed mid-trick!':'Sideways landing!');ks(k,'bump')}
  else if(N>0){const b=Math.min(1.4,(.2+.25*k.trickPts)*(1+.15*(N-1)));k.boost=Math.min(2.6,k.boost+b*k.st.boostMul*k.st.show);k.evTrickBoost=raceT;say(k,N>1?'Trick boost x'+N+'!':'Trick boost!');ks(k,'boost')}
  k.trick=null;k.trickT=0;k.tAir=false;k.evLand=raceT}
function aiTrick(k){if(k.grounded||k.fall||k.trick||k.y-(k.gH||0)<.3||k.airT<.12||!(k.trickN<(k.aiPlan|0)))return null;const rem=(k.vy+Math.sqrt(Math.max(0,k.vy*k.vy+2*TR.g*Math.max(k.y-(k.gH||0),0))))/TR.g;if(rem<.7)return null;return['spinL','spinR','flipF','flipB','grab'][Math.floor(Math.random()*5)]}
function simKart(k,dt,inp){
  const st=k.st;if(k.inv>0)k.inv-=dt;if(k.hideT>0)k.hideT-=dt;if(st.calm){const e=dt*.6;for(const q of['swap','drill','lag','popSlow','inkT','tslow'])if(k[q]>0)k[q]-=e;if(k.view&&k.view.popEnd)k.view.popEnd-=e}if(k.shield>0)k.shield-=dt;if(k.star>0)k.star-=dt;if(k.padT>0)k.padT-=dt;
  {const bz=fxBusy(k);if(k.fxWas&&!bz)k.fxImm=3.5;k.fxWas=bz;if(k.fxImm>0)k.fxImm-=dt;if(k.inkT>0)k.inkT=Math.max(0,k.inkT-dt);if(k.inkT<0)k.inkT=0}/* SGP-034: the toner timer ends at exactly 0 (never -0.01) */
  if(k.auto>0){k.auto-=dt;const a=aiInput(k,dt,true);inp={steer:a.steer,gas:1,brake:0,drift:0,use:0};k.boost=Math.max(k.boost,.2)}
  if(k.spin>0){k.spin-=dt;inp={steer:0,gas:0,brake:0,drift:0,use:0};if(k.spin<=0&&st.ab==='recover')k.boost=Math.max(k.boost,.6)}
  abTick(k,dt);
  if(k.stun>0){k.stun-=dt;inp={steer:0,gas:0,brake:0,drift:0,use:0}}
  if(k.poachWait>0){k.poachWait-=dt;if(k.poachWait<=0&&k.poachPend){k.poachPend=false;useFallback(k,'Nothing to poach: small boost')}}if(!k.item&&k.item2){k.item=k.item2;k.item2=null}if(k.weave>0)k.weave-=dt;if(k.drill>0)k.drill-=dt;
  if(k.swap>0){k.swap-=dt;inp=Object.assign({},inp,{steer:-inp.steer*(k.view?1:.4)})}
  if(k.meet>0){k.meet-=dt;if(k.view&&inp.brake&&!k.brkH)declineMeet(k);else if(k.meetDecline&&k.meet<2.1)declineMeet(k);else if(k.meet<=0){k.stun=1.5;k.inv=Math.max(k.inv,2.6);k.vx*=.2;k.vz*=.2;say(k,'Pulled into a meeting!');ks(k,'hit');if(k.view&&typeof popClear==='function')popClear(k.view,'meeting')}}
  k.brkH=!!inp.brake;
  if(inp.use&&!k.useHeld&&k.view&&typeof viewPops==='function'&&viewPops(k.view)){viewPopClose(k.view);k.useHeld=true;inp=Object.assign({},inp,{use:0})}
  const zf=zoneFx(k);if(zf.b&&k.boost<.15)k.boost=.15;/* speed strip */
  let maxS=BASE*spMul*st.top*k.aiMul;if(st.rock)maxS*=1.02;/* Rock Solid: slow to wind up, unstoppable once going */if(st.deadline)maxS*=1+.004*clamp(raceT/120,0,1)+(k.lap>=RC.laps&&state==='race'?.012:0);/* Deadline (Michael) */const boosting=k.boost>0;if(boosting){k.tBoost=(k.tBoost||0)+dt;maxS*=k.auto>0?1.62:1.38;k.boost-=dt}if(k.star>0)maxS*=1.22;k.slipOn=false;if(st.ab==='slip'&&k.grounded){const sx=Math.sin(k.h),sz=Math.cos(k.h);for(const o of karts){if(o===k||o.gone)continue;const ax=o.x-k.x,az=o.z-k.z,al=ax*sx+az*sz,lt=Math.abs(ax*sz-az*sx);if(al>1.6&&al<14&&lt<2.6){k.slipOn=true;k.slipK=o.st.calm?.5:1;k.vx+=sx*4*dt*k.slipK;k.vz+=sz*4*dt*k.slipK;break}}}if(st.ab==='slip'){k.slipT=clamp((k.slipT||0)+(k.slipOn?dt*1.4*k.slipK:-dt*2),0,1);maxS*=1+.06*k.slipT}if(k.slow>0){maxS*=.6;k.slow-=dt}if(k.popSlow>0){maxS*=.9;k.popSlow-=dt}if(k.feet)maxS*=.95;maxS*=st.mud&&zf.m<1?1-(1-zf.m)*.5:zf.m;/* slow zone (wet cement); Mud Tires halve it */if(k.onShort&&TR.def&&TR.def.short&&TR.def.short.ssp)maxS*=TR.def.short.ssp;/* SGP-058: shortcut surface speed factor (a.js TRACKS short.ssp) keeps the gain at 1-2 s */
  if(k.bungee){const bu=k.bungee,bt=bu.tg;bu.t-=dt;if(bu.t<=0||!bt||bt.gone)k.bungee=null;else{const bx=bt.x-k.x,bz=bt.z-k.z,bd=Math.hypot(bx,bz);if(bd>3){k.vx+=bx/bd*40*dt;k.vz+=bz/bd*40*dt}}}
  let fx=Math.sin(k.h),fz=Math.cos(k.h),vF=k.vx*fx+k.vz*fz,turn,grip;const B0=BASE*spMul;
  if(!inp.drift)k.dGr=0;else if(!k.dHeld)k.dGr=.22;else if(k.dGr>0)k.dGr-=dt;/* steer and drift pressed together (touch, thumbs) still starts a drift: .22 s grace after the press */
  if(inp.drift&&(!k.dHeld||k.dGr>0)&&!k.drifting&&k.grounded&&vF>B0*.42&&Math.abs(inp.steer)>.3){k.drifting=true;k.dDir=Math.sign(inp.steer);k.dCharge=0;k.dBl=0;k.dT=0}
  k.dHeld=!!inp.drift;
  if(k.drifting&&(!inp.drift||vF<B0*.3||!k.grounded&&k.airT>.25)){const lv=lvl(k.dCharge);if(lv&&(k.grounded||st.ab==='lumbar')){k.drifted=(k.drifted||0)+1;k.boost=Math.max(k.boost,DR.boost[lv]*st.boostMul*st.driftBoost*st.driftRew);if(lv===3&&st.ab==='broadside')fireCannon(k);ks(k,'boost');say(k,['','Mini boost','Super boost!','ULTRA BOOST!!'][lv])}k.drifting=false}
  /* drift: a blended (0.28 s in, 0.16 s out) arc. Steer into it to tighten (up to 1.3x a full normal turn), steer out to widen (0.7x). Sideways grip is reduced, never lost. */
  k.dBl=k.drifting?Math.min(1,(k.dBl||0)+dt/.28):Math.max(0,(k.dBl||0)-dt/.16);const nt=inp.steer*TURN*st.turn;
  if(k.drifting){const inn=inp.steer*k.dDir,dsp=k.dDir*TURN*(1+(st.turn-1)*.5)*(.75+.5*inn);turn=nt+(dsp-nt)*k.dBl;k.dT+=dt;const b=lvl(k.dCharge);k.dCharge+=dt*DR.rate*st.drift*(.9+.15*inn);if(lvl(k.dCharge)>b&&k.view)tone(500+b*250,.1,'square',.06)}
  else turn=nt;
  grip=(k.dBl>0?9-(9-DR.grip)*k.dBl:(k.drill>0?2.2:9))*zf.g;/* ice / wet zones */
  const tf=clamp(Math.abs(vF)/9,0,1)*(vF<0?-1:1);k.h+=turn*tf*dt*(k.grounded?1:.35);
  fx=Math.sin(k.h);fz=Math.cos(k.h);const lx=fz,lz=-fx;vF=k.vx*fx+k.vz*fz;let vS=k.vx*lx+k.vz*lz;
  if(k.grounded){
    if(boosting){if(vF<maxS)vF+=42*dt}else if(inp.gas&&vF<maxS)vF+=ACC*spMul*st.acc*dt*(1.25-vF/maxS*.5);
    if(inp.brake)vF-=(vF>0?46:14)*dt;if(vF<-9)vF=-9;
    if(!inp.gas&&!inp.brake&&!boosting)vF-=vF*.9*dt;
    if(vF>maxS)vF-=(vF-maxS)*2.6*dt;
    if(k.spin>0)vF-=vF*2.4*dt;
    {const e0=vS*vS;vS*=Math.exp(-grip*dt);if(k.dBl>0&&vF>0)vF=Math.sqrt(vF*vF+(e0-vS*vS)*DR.keep*k.dBl)}
  }
  k.vx=fx*vF+lx*vS;k.vz=fz*vF+lz*vS;k.speed=vF;k.x+=k.vx*dt;k.z+=k.vz*dt;if(zf.cx||zf.cz){k.x+=zf.cx*dt;k.z+=zf.cz*dt}k.zc=zf.cx*fx+zf.cz*fz;/* conveyor / wind carry */k.lastSteer=inp.steer;
  const lapB=k.lap,pp=k.prog;constrain(k,dt);wedgeNudge(k,dt,inp);/* ext.js: eases a nose-in kart along the wall */
  if(k.lap>k.maxLap){k.maxLap=k.lap;if(k.lap>=2){const lt=raceT-k.lapStart;if(!k.bestLap||lt<k.bestLap)k.bestLap=lt;if(k.view&&k.lap<=RC.laps){ks(k,'lap');say(k,k.lap===RC.laps?'FINAL LAP!':'Lap '+fmt(lt));if(k.lap===RC.laps&&views[0]===k.view)MUS.rate=1.12}}k.lapStart=raceT}
  trickTick(k,dt,inp);
  // wrong way
  const ti=TR.T[k.mi];if(!k.onShort&&fx*ti.x+fz*ti.z<-.4&&vF>4)k.wrong+=dt;else k.wrong=0;
  // ramps
  const hb=k.gH||0;let gy=hb;if(!k.onShort)for(const r of TR.ramps){let di=k.mi-r.i;if(di<-TR.N/2)di+=TR.N;if(Math.abs(di)>6)continue;const d=(k.x-r.x)*r.tx+(k.z-r.z)*r.tz;if(d>0&&d<5.2){gy=hb+d*.22;if(d>4.3&&k.grounded&&vF>12){k.grounded=false;k.vy=(5+vF*.22)*(TR.open?Math.min(st.jump,1.1):st.jump);k.y=gy;k.airT=0}}else if(TR.open&&d>=5.2&&d<9&&k.grounded&&!k.fall&&vF>12&&TR.gaps.length){k.grounded=false;k.vy=(5+vF*.22)*(TR.open?Math.min(st.jump,1.1):st.jump);k.y=1.1;k.airT=0}}
  if(TR.open){if(k.grounded&&!k.fall&&TR.gaps.length&&!k.onShort&&inGap(k)){k.grounded=false;k.vy=0;k.airT=0;k.fall=1}
    if(!k.grounded&&!k.fall&&k.y<=gy&&k.vy<0&&(inGap(k)||k.dM>TR.hw-.25))k.fall=1;
    if(k.grounded&&!k.fall&&!k.onShort&&k.y<.5&&k.dM<TR.hw-1&&!nearGap(k.mi))k.safeI=k.mi}
  if(k.grounded&&k.hbP!=null&&hb-k.hbP<-7*dt&&k.y-hb<.6){k.grounded=false;k.vy=-2;k.airT=0}/* road surface falls away faster than 7 m/s (cliff / drop): leave the ground */
  k.hbP=hb;
  if(k.grounded)k.y=gy;else{k.vy-=TR.g*(st.float?(TR.open?.85:.5):1)*((TR.open&&!k.fall&&k.y<5&&TR.gaps.length&&pastGap(k)&&k.dM<TR.hw)?3:1)*dt;k.y+=k.vy*dt;k.airT+=dt;if(k.fall){if(k.y<-26){fallRecover(k);return}}else if(k.y<=gy&&k.vy<0){k.y=gy;k.grounded=true;if(k.airT>.6){k.boost=Math.max(k.boost,.55*st.boostMul*st.show*st.land);say(k,'Air time!');ks(k,'boost')}trickLand(k);if(st.ab==='pump'&&k.airT>.5)stomp(k,true);if(k.view)k.view.shake=.2}}
  // boost pads
  if(k.grounded&&k.padT<=0)for(const p of pads){if(Math.abs((k.gH||0)-(p.h||0))<2.5&&HIT.pad(p,k.x,k.z,k.y-(p.h||0))){/*HIT: the drawn 3.6 x 6 plate*/k.boost=Math.max(k.boost,.95*st.boostMul*st.show*st.padK);k.padT=1;ks(k,'pad');break}}
  // items
  if(k.roul>0){k.roul-=dt;if(k.roul<=0){let it=pickItem(k);if(it==='coffee3'){it='coffee';k.stock=2}if(k.item&&k.st.ab==='dual')k.item2=it;else k.item=it;k.itemT=.8+Math.random()*1.6;k.hold=0;k.evItem=raceT}}
  if(inp.use&&!k.useHeld&&k.item)useItem(k);k.useHeld=!!inp.use;
  if(k.boost>0&&!k.bPrev&&k.view&&typeof popClear==='function')popClear(k.view,'notes');k.bPrev=k.boost>0;
  if(!k.finished&&k.lap>RC.laps)markFinish(k,dt,pp);
}
function netKart(k,dt){abTick(k,dt,true);if(k.trick){k.trickT=Math.min(1,k.trickT+dt/(TDUR[k.trick]||.5))}if(k.shred>0)k.shred-=dt;if(k.turV>0)k.turV-=dt;if(k.clockOwn>0)k.clockOwn-=dt;const n=k.net;if(k.spin>0)k.spin-=dt;if(k.boost>0)k.boost-=dt;if(k.slow>0)k.slow-=dt;if(k.star>0)k.star-=dt;if(k.shield>0)k.shield-=dt;if(!n)return;
  /*NET*/{const lost=(performance.now()-n.t)/1000;k.netLostT=lost;if(!k.bot&&!k.finished){if(lost>1.5){if(!k.netTag){k.netTag=1}if(lost>2.5&&!k.netToast&&views[0]&&typeof viewSay==='function'){k.netToast=1;viewSay(views[0],k.name+' reconnecting…')}}else if(lost<.8){k.netTag=0;k.netToast=0}}}
  const age=Math.min(.35,(performance.now()-n.t)/1000),tx=n.x+n.vx*age,tz=n.z+n.vz*age,far=Math.abs(tx-k.x)+Math.abs(tz-k.z)>40,a=far?1:Math.min(1,dt*12);
  k.x+=(tx-k.x)*a;k.z+=(tz-k.z)*a;k.y+=(n.y-k.y)*a;k.h+=angd(n.h,k.h)*a;k.vx=n.vx;k.vz=n.vz;k.speed=Math.hypot(n.vx,n.vz);if(TR.hasElev){k.mi=nearMain(k.x,k.z,k.mi,/*NET*/far||age>.3?160:24);k.gH=TR.H[k.mi]}k.grounded=k.y-(k.gH||0)<.15;if(k.grounded)k.trickN=0}
function kartVisual(k,dt){
  const m=k.mesh,b=m.body,vF=k.speed,fx=Math.sin(k.h),fz=Math.cos(k.h),lx=fz,lz=-fx,steer=k.lastSteer||0,boosting=k.boost>0;
  m.position.set(k.x,k.y,k.z);m.rotation.y=k.h;k.bob+=dt*(3+Math.abs(vF)*.45);
  const ty=k.spin>0?(1-k.spin/k.spinDur)*Math.PI*4:k.drifting?k.dDir*.5:0;b.rotation.y=k.spin>0?ty:b.rotation.y+(ty-b.rotation.y)*Math.min(1,dt*10);
  b.rotation.z+=((k.drifting?-k.dDir*.2:-steer*.13)-b.rotation.z)*Math.min(1,dt*8);b.rotation.x+=((boosting?-.16:!k.grounded?-.25:0)-b.rotation.x)*Math.min(1,dt*6);
  b.position.y=Math.abs(Math.sin(k.bob))*.03*clamp(Math.abs(vF)/10,0,1);
  if(k.trick){const e=k.trickT*k.trickT*(3-2*k.trickT),T=Math.PI*2;if(k.trick==='spinL'||k.trick==='spinR')b.rotation.y=k.trickDir*T*e;else if(k.trick==='flipF'||k.trick==='flipB')b.rotation.x=-k.trickDir*T*e;else{b.rotation.z=k.trickDir*.5*Math.sin(Math.PI*k.trickT);b.rotation.x=-.3*Math.sin(Math.PI*k.trickT)}}
  poseRacer(m,dt,k.bob,clamp(Math.abs(vF)/(BASE*.8),0,1),k.spin>0?2:(boosting||!k.grounded)?1:k.drifting?3:0,k.dDir);
  if(m.head)m.head.rotation.y+=((k.drifting?k.dDir*.5:steer*.4)-m.head.rotation.y)*Math.min(1,dt*8);
  const sc=k.slow>0?.62:k.star>0?1.12+Math.sin(raceT*14)*.05:1;m.scale.x+=(sc-m.scale.x)*Math.min(1,dt*8);m.scale.y=m.scale.z=m.scale.x;
  k.sh.position.set(k.x,.04+(k.gH||0),k.z);k.sh.visible=k.y>-.3/*NET*/&&!k.gone;const ss=clamp(1.1-k.y*.08,.4,1.1);k.sh.scale.set(ss,ss,ss);k.sm.visible=k.shield>0;
  k.gl.visible=k.star>0;if(k.star>0)k.gl.material.color.setHSL((raceT*1.5)%1,1,.55);
  m.visible=!k.gone&&!(k.inv>0&&k.spin<=0&&Math.floor(k.inv*12)%2);
  if(k.mail){const on=k.auto>0;k.mail.visible=on;m.body.visible=!on;if(on){k.mail.rotation.z=Math.sin(raceT*14+k.slot)*.03;k.mail.position.y=Math.abs(Math.sin(raceT*11+k.slot))*.04}}
  if(k.ctl==='remote'&&k.bungee){k.bungee.t-=dt;if(k.bungee.t<=0)k.bungee=null}
  if(k.bungee&&k.bungee.tg){if(!k.cord){k.cord=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,1,6),new THREE.MeshBasicMaterial({color:0xe2762f}));scene.add(k.cord)}const t=k.bungee.tg,dx=t.x-k.x,dz=t.z-k.z,dy=(t.y-k.y),L=Math.hypot(dx,dz,dy)||1;k.cord.visible=true;k.cord.position.set((k.x+t.x)/2,.9+(k.y+t.y)/2,(k.z+t.z)/2);k.cord.scale.set(1,L,1);k.cord.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,dy,dz).normalize())}else if(k.cord)k.cord.visible=false;
  if(k.gone)return;
  itemVisuals(k,dt,fx,fz,lx,lz);
  if(k.drifting&&k.grounded){const c=[0xcfd3da,0x4db8ff,0xff9d2e,0xff4dd8][lvl(k.dCharge)];for(let s=-1;s<=1;s+=2)if(Math.random()<.7)spark(k.x-fx*.9+lx*s*.5,.15,k.z-fz*.9+lz*s*.5,-k.vx*.1+(Math.random()-.5)*4,2+Math.random()*3,-k.vz*.1+(Math.random()-.5)*4,c,.4,lvl(k.dCharge)?.5:.35)}
  if(boosting&&Math.random()<.9)spark(k.x-fx*1.1,.7+Math.random()*.5,k.z-fz*1.1,-fx*7+(Math.random()-.5)*2,Math.random()*2,-fz*7+(Math.random()-.5)*2,trailCol(k),.35,.7);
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
  if(mini)g.scale.set(.75,.75,.75);scene.add(g);projs.push({m:g,type,mini:!!mini,fit:type==='audit'?null:HIT.fit(g),owner,fi,lat,life:type==='staple'?4.5:type==='jam'?3.8:type==='cannon'?3.6:type==='plane'?9:16,tg,x:owner.x,z:owner.z})}
function spawnPuddle(x,z,kind,owner){kind=kind|0;if(puddles.length>36){const o=puddles.shift();scene.remove(o.m)}const g=new THREE.Group(),col=[0x6b4423,0x4a2c14,0x9a6a2a][kind]||0x6b4423,c=new THREE.Mesh(new THREE.CircleGeometry(kind===1?1.25:1.5,18),MB(col,{transparent:true,opacity:kind===0?.85:.8}));c.rotation.x=-Math.PI/2;c.position.y=.05;g.add(c);
  if(kind===0)add(g,geo('wf',()=>new THREE.ConeGeometry(.5,1.2,4)),M(0xd9b23a),0,.6,0);else if(kind===2){add(g,gCyl(.09,.09,.5,8),MP(0x2f6b3f,90),.3,.25,.2).rotation.z=1.2;add(g,gCyl(.1,.07,.18,8),MP(0xdfeff2,90),-.4,.09,-.3)}
  {const ix=nearList(TR.P,x,z),hh=TR.H[ix]||0;g.position.set(x,hh,z);scene.add(g);puddles.push({m:g,h:hh,x,z,life:[20,3.5,5][kind]||5,arm:kind===0?.6:.12,kind,owner:owner||null,imm:3,idx:ix,lat:(x-TR.P[ix].x)*TR.Nn[ix].x+(z-TR.P[ix].z)*TR.Nn[ix].z})}}
function dropPuddle(k,kind,force){if(k.dropT>0&&!force)return false;k.dropT=kind===1?.6:.5;const fx=Math.sin(k.h),fz=Math.cos(k.h),x=k.x-fx*2.3,z=k.z-fz*2.3;spawnPuddle(x,z,kind,k);return true}
function stomp(k,send){burst(k.x,.3,k.z,16,[0xdddddd,0xb5bcc6,0xffffff],10);if(AC&&k.view)sfx.bump();for(const o of karts)if(o!==k&&!o.gone&&o.ctl!=='remote'){const dx=o.x-k.x,dz=o.z-k.z;if(o.y<1.5&&dx*dx+dz*dz<HIT.R.stomp*HIT.R.stomp)hitKart(o,'Shockwave from '+k.name+'!',.6,k)}HIT.fx(k.x,k.gH||0,k.z,HIT.R.stomp,0xffffff,.5);/*HIT: the ring is the radius*/if(send)netEv(k,'stomp',[Math.round(k.x*10)/10,Math.round(k.z*10)/10])}
function fireCannon(k){const fi=Math.round(k.idx)%TR.N,lat=clamp(k.onShort?0:latOf(k),-TR.hw+1,TR.hw-1);spawnProj('cannon',k,fi,lat,null);netEv(k,'cannon',[fi,Math.round(lat*10)/10,-1]);say(k,'Broadside!');ks(k,'use')}
/* chair abilities that tick every frame (local + AI karts fully; remote karts only the bits that affect local karts) */
function abTick(k,dt,rem){const st=k.st,ab=st.ab;if(k.dropT>0)k.dropT-=dt;
  if(ab==='flush'){if(k.flushT>0){k.flushT-=dt;if(k.grounded)dropPuddle(k,1)}if(!rem){k.abT-=dt;if(k.abT<=0&&state==='race'){k.abT=k.abMax;k.flushT=1.2;k.boost=Math.max(k.boost,1.1*st.boostMul);netEv(k,'flush',[]);say(k,'Royal Flush!');ks(k,'boost');for(let i=0;i<16;i++)spark(k.x,.6,k.z,(Math.random()-.5)*8,Math.random()*5,(Math.random()-.5)*8,[0x9fd8ff,0xe0f4ff][i&1],.7,.6)}}}
  else if(rem)return;
  else if(ab==='openbar'){k.abT-=dt;if(k.abT<=0&&state==='race'){k.abT=k.abMax=16+Math.random()*3;dropPuddle(k,2);say(k,'The Open Bar is open!')}}
  else if(ab==='feetup'){if(k.shield>0){}else{k.feet=false;k.abT-=dt;if(k.abT<=0&&state==='race'){k.abT=k.abMax;k.shield=7;k.feet=true;say(k,'Feet up: shield! (slower while up)');ks(k,'shield')}}}
  else if(ab==='broadside'){k.abT-=dt;if(k.abT<.8&&k.abT+dt>=.8&&state==='race'){burst(k.x,1.1,k.z,8,[0xffb347,0xffffff],6);if(k.view&&AC)tone(180,.2,'sawtooth',.06,.5)}if(k.abT<=0&&state==='race'){k.abT=k.abMax;fireCannon(k)}}}
function applyStorm(owner){let n=0;for(const o of karts)if(o!==owner&&o.prog>owner.prog&&!o.finished&&!o.gone){n++;if(o.ctl==='remote'||o.star>0||o.auto>0)continue;if(o.shield>0){o.shield=0;continue}if(whaleBlock(o)||smoothTalk(o))continue;o.slow=2.4;say(o,'Buried in Reply-Alls!');ks(o,'hit');if(o.view)viewFx(o.view,'storm')}return n}
/* rule: pressing the item key always resolves; an item with nothing to act on becomes a small boost and the slot is freed */
function useFallback(k,msg){k.boost=Math.max(k.boost,.45*k.st.boostMul);k.evFallback=raceT;say(k,msg||'No target: small boost');ks(k,'boost')}
function useItem(k){const it=k.item;k.item=null;k.evUse=raceT;if(k.st.classified){k.hideT=2.5;say(k,'Classified: off the radar')}const fx=Math.sin(k.h),fz=Math.cos(k.h);ks(k,'use');const fi=Math.round(k.idx)%TR.N,lat=clamp(k.onShort?0:latOf(k),-TR.hw+1,TR.hw-1);
  if(it==='coffee'){k.boost=Math.max(k.boost,1.7*k.st.boostMul);ks(k,'boost');if(k.stock>0){k.stock--;k.item='coffee'}}
  else if(it==='shield'){k.shield=10}
  else if(it==='star'){k.star=6.5;say(k,'CRUNCH TIME!');if(k.view)viewFx(k.view,'star')}
  else if(it==='rocket'){const rr=(k.rank-1)/Math.max(1,karts.length-1);k.auto=2.6+2.6*rr;k.drifting=false;say(k,'Special delivery!');ks(k,'boost')}
  else if(it==='virus'||it==='notes'){const n=fxAhead(k,it);netEv(k,it,[]);if(n)say(k,(it==='virus'?'Pop-Up Virus':'Sticky Notes')+' sent to '+n+'!');else useFallback(k,'Nobody ahead: small boost')}
  else if(it==='meeting'||it==='swap'){const t=ahead1(k);if(t){const ok=applyFx(t,it,k)||t.ctl==='remote';netEv(k,it,[]);say(k,ok?(it==='meeting'?'Meeting invite sent to ':'Keyboard swapped for ')+t.name+'!':t.name+' shrugged it off!')}else useFallback(k,'Nobody ahead: small boost')}
  else if(it==='drill'){let n=0;for(const o of karts)if(o!==k&&!o.gone&&!o.finished){n++;applyFx(o,'drill',k)}netEv(k,'drill',[]);say(k,'Fire drill! Sprinklers on.')}
  else if(it==='poach'){const t=ahead1(k);if(!t||!t.item&&t.ctl!=='remote'){useFallback(k,'Nothing to poach: small boost');if(!k.item&&k.item2){k.item=k.item2;k.item2=null}return}
    if(t.ctl==='remote'){k.poachWait=4;k.poachPend=true;netEv(k,'poach',[t.slot]);say(k,'Poaching from '+t.name+'...')}else{const key=t.item,st=t.stock;t.item=null;t.stock=0;if(t.shield>=0)say(t,'Poached by '+k.name+'!');k.item=key;k.stock=key==='coffee'?st:0;say(k,'Stole '+ITEMS[key].name+'!');ks(k,'pick')}}
  else if(it==='jam'){spawnJam(k,fi,lat);netEv(k,'jam',[fi,Math.round(lat*10)/10]);say(k,'Paper jam!')}
  else if(it==='bungee'){const t=ahead1(k);if(t){k.bungee={t:3,tg:t};netEv(k,'bungee',[t.slot]);say(k,'Bungee locked on '+t.name+'!')}else useFallback(k,'Nobody ahead: small boost')}

  else if(it==='shred'){k.shred=4.2;netEv(k,'shred',[]);say(k,'SHREDDER ON!');if(AC&&k.view)tone(240,.4,'sawtooth',.08,2)}
  else if(it==='ink'){const bi=((fi-Math.round(5/TR.sp))%TR.N+TR.N)%TR.N,l=(Math.random()*2-1)*TR.hw*.28;spawnCloud(bi,l,k);netEv(k,'ink',[bi,Math.round(l*10)/10]);say(k,'Toner cloud dropped!')}
  else if(it==='wall'){const bi=((fi-Math.round(6/TR.sp))%TR.N+TR.N)%TR.N,l=(Math.random()<.5?-1:1)*TR.hw*.5;spawnWall(bi,l,k);netEv(k,'wall',[bi,Math.round(l*10)/10]);say(k,'Whiteboard wall!')}
  else if(it==='clock'){for(const o of karts)if(o!==k&&!o.gone&&!o.finished)applyFx(o,'clock',k);k.clockOwn=2;netEv(k,'clock',[]);say(k,'OVERTIME! Everyone else slows down')}
  else if(it==='run'){spawnRun(fi,lat,k);netEv(k,'run',[fi,Math.round(lat*10)/10]);say(k,'Coffee Run! Grab the pads')}
  else if(it==='turret'){turretStart(k)}
  else if(it==='promo'){promoStart(k)}
  else if(it==='muzak'){const n=fxAhead(k,'muzak');netEv(k,'muzak',[]);if(n)say(k,'Elevator music sent to '+n+'!');else useFallback(k,'Nobody ahead: small boost')}
  else if(it==='puddle'){const x=k.x-fx*2.8,z=k.z-fz*2.8;spawnPuddle(x,z);netEv(k,'puddle',[Math.round(x*10)/10,Math.round(z*10)/10])}
  else if(it==='staple'||it==='plane'||it==='audit'){let tg=null;const want=it==='plane'?k.rank-1:1;for(let w=want;w<=karts.length&&!tg;w++){for(const o of karts)if(o.rank===w&&o!==k&&!o.gone&&!hid(o))tg=o;if(it==='plane')break}if(it==='audit'&&!tg){k.boost=1;return}
    spawnProj(it,k,fi,lat,tg);netEv(k,it,[fi,Math.round(lat*10)/10,tg?tg.slot:-1]);if(tg&&tg.view&&it==='audit'){viewFx(tg.view,'audit')}}
  else if(it==='storm'){const n=applyStorm(k);netEv(k,'storm',[]);if(n)say(k,'Reply-All sent to '+n+'!');else useFallback(k,'Nobody ahead: small boost')}
  if(!k.item&&k.item2){k.item=k.item2;k.item2=null}
}
/* ----- office-prank item effects: the victim's own client decides (ctl!=='remote'); AI victims get a smaller version ----- */
function ahead1(k){let t=null;for(const o of karts)if(o.rank===k.rank-1&&o!==k&&!o.gone&&!o.finished&&!hid(o))t=o;return t}
function fxAhead(k,type){let n=0;for(const o of karts)if(o!==k&&!o.gone&&!o.finished&&o.prog>k.prog){n++;applyFx(o,type,k)}return n}
function applyFx(o,type,from){if(o.ctl==='remote'||o.gone||o.finished||o.star>0||o.auto>0)return false;
  /* after one prank ends there is a short immunity to the next one (no stacking screen-blockers) */
  if(SCRFX.has(type)&&(fxBusy(o)||o.fxImm>0)){if(o.view)say(o,'Prank deflected!');return false}
  if(o.shield>0&&type!=='ink'){if(type==='drill')return false;o.shield=0;o.feet=false;o.inv=Math.max(o.inv,.6);ks(o,'shield');say(o,'Shield popped!');return false}
  if(hid(o)&&(type==='meeting'||type==='swap'))return false;
  if(whaleBlock(o)||smoothTalk(o))return false;
  const hu=!!o.view;
  if(type==='virus'){if(hu&&typeof popFx==='function')popFx(o.view,'virus');else{o.weave=3;o.slow=Math.max(o.slow,1.0)}say(o,'Pop-Up Virus!')}
  else if(type==='meeting'){o.meet=3;o.meetDecline=!hu&&Math.random()<.6;if(hu&&typeof popFx==='function')popFx(o.view,'meeting')}
  else if(type==='swap'){o.swap=3;if(hu&&typeof popFx==='function')popFx(o.view,'swap');say(o,'KEYBOARD SWAPPED!')}
  else if(type==='notes'){if(hu&&typeof popFx==='function')popFx(o.view,'notes');else o.slow=Math.max(o.slow,1.6);say(o,'Sticky notes!')}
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
  if(!pure){k.avT=(k.avT||0)-dt;if(k.avT<=0){k.avT=.2;k.avoid=Math.random()<.4+.55*skill?aiAvoid(k):null}if(k.avoid!=null)k.latT=k.avoid;const hl=aiHaz(k);if(hl!=null){k.latT=hl;k.avoid=hl}}
  k.latC+=(k.latT-k.latC)*Math.min(1,dt*(!pure&&k.avoid!=null?2.4:.7));
  const p=TR.P[ti],q=TR.Nn[ti],tx=p.x+q.x*k.latC,tz=p.z+q.z*k.latC,d=angd(Math.atan2(tx-k.x,tz-k.z),k.h);
  if(pure)return{steer:clamp(d*3,-1,1)};
  const a=TR.T[k.mi],b=TR.T[(k.mi+look+8)%N],curv=Math.acos(clamp(a.x*b.x+a.z*b.z,-1,1)),cdir=(a.z*b.x-a.x*b.z)>0?1:-1,steer=clamp(d*3+(k.weave>0?Math.sin(raceT*7+k.slot)*.8:0),-1,1);
  /* drift boosts: pick per corner whether to drift it (skill by class), hold through the bend, release on the exit */
  let drift=0;
  if(curv>.7){if(!k.cSeen){k.cSeen=true;k.aiWill=Math.random()<(.45+.5*skill)*(window.__aiP==null?1:window.__aiP)}}else if(curv<.3)k.cSeen=false;
  if(k.aiD){k.aiDT+=dt;if(curv<.35||k.aiDT>2.8||!k.grounded||k.speed<BASE*spMul*.3||k.auto>0||k.dM>TR.hw-1.5||(k.aiDT>.3&&!k.drifting))k.aiD=false;else if(k.dCharge>2.55&&curv<.4)k.aiD=false;else drift=1}
  else if(k.aiWill&&curv>.7&&!k.drifting&&k.grounded&&k.auto<=0&&k.speed>BASE*spMul*.6&&Math.abs(steer)>.4&&Math.sign(steer)===cdir&&!k.dHeld){k.aiD=true;k.aiDT=0;k.aiWill=false;drift=1}
  let use=0;if(k.item){if(k.item!==k.hIt){k.hIt=k.item;k.hold=0}k.hold+=dt;if(k.hold>=k.itemT&&aiWantUse(k,curv))use=1}
  if((state==='race'||state==='done')&&Math.abs(k.speed)<3){k.stuck+=dt;if(k.stuck>2.2)resetToTrack(k)}else k.stuck=0;
  /*REL: no-progress rescue. The old rescue only fires below 3 m/s; a kart held at speed by a wall/obstacle (seen once online: pinned near the grid at 12 m/s for 155 s) never got reset. 12 s without 6 m of net forward progress puts a local, grounded, racing kart back on the track.*/
  if(state==='race'&&!k.finished&&!k.gone&&k.ctl!=='remote'&&k.grounded&&!(k.auto>0)&&!(k.fall>0)){k.pgT=(k.pgT||0)+dt;if(k.pgRef==null||k.prog>k.pgRef+4){k.pgRef=k.prog;k.pgT=0}else if(k.pgT>12){k.pgT=0;k.pgRef=null;k.pgRescues=(k.pgRescues||0)+1;resetToTrack(k)}}else{k.pgT=0;k.pgRef=null}
  return{steer,gas:1,brake:(Math.abs(d)>1.1&&k.speed>14&&!k.aiD)||aiBarBrake(k)||aiCornerBrake(k)?1:0,drift,use,trick:aiTrick(k)}}

/* ---------- input ---------- */
const K={},Tc={};let touchMode=false;
function gpad(i){try{const g=navigator.getGamepads?navigator.getGamepads():[];let n=0;for(const p of g){if(!p)continue;if(n++===i)return p}}catch(e){}return null}
function playerInput(v,dt){let s=0,g=0,b=0,d=0,u=0;const two=views.length>1,p=v.i;
  if(!two||p===0){if(K.KeyA)s+=1;if(K.KeyD)s-=1;g=g||K.KeyW;b=b||K.KeyS;d=d||K.Space||(two&&K.ShiftLeft);u=u||K.KeyE||K.KeyQ||(!two&&(K.ShiftLeft||K.KeyX))}
  if(!two||p===1){if(K.ArrowLeft)s+=1;if(K.ArrowRight)s-=1;g=g||K.ArrowUp;b=b||K.ArrowDown;if(two){d=d||K.ShiftRight||K.Slash;u=u||K.Enter||K.Period}else u=u||K.ShiftRight||K.Enter}
  if(!two){if(Tc.l)s+=1;if(Tc.r)s-=1;g=g||(touchMode&&!Tc.b);b=b||Tc.b;d=d||Tc.d||Tc.dL;u=u||Tc.i||Tc.iL;Tc.dL=Tc.iL=false/*REL: a tap shorter than one frame still counts*/}
  const gp=gpad(p);if(gp){const B=i=>gp.buttons[i]&&gp.buttons[i].pressed,ax=gp.axes[0]||0;if(Math.abs(ax)>.18)s=-ax;if(B(14))s=1;if(B(15))s=-1;if(B(7)||B(0))g=1;if(B(6))b=1;if(B(5)||B(2))d=1;if(B(1)||B(3)||B(4))u=1}
  const k=v.kart;k.steerS+=(clamp(s,-1,1)-k.steerS)*Math.min(1,dt*9);return{steer:k.steerS,sraw:clamp(s,-1,1),gas:g?1:0,brake:b?1:0,drift:d?1:0,use:u?1:0,rawGas:!!g}}

/* ---------- race step ---------- */
/* ---------- finishing: ONE rule for the true crossing order ----------
   time = interpolated moment the kart crossed the line (sub-step), never modified afterwards; ties fall back to the order the crossing was seen, then slot.
   Offline: all calls are made after every kart of the step has moved, sorted by crossing time. Online: each client's race clock starts at its own GO, so the rule is
   "race time since own GO as reported (rounded to 0.01 s, identical on every client)"; the local call-out waits until every racer has a result (max 3.5 s). */
const FIN={rc:null,n:0,q:[]};
function finReset(){if(FIN.rc!==RC){FIN.rc=RC;FIN.n=0;FIN.q=[]}}
function markFinish(k,dt,pp){finReset();/* geometric crossing: signed distance past the line plane (start/finish at P[0]); the lap counter flips at the nearest-sample boundary, up to ~0.75 m either side of it */
  const P0=TR.P[0],T0=TR.T[0],sd=(k.x-P0.x)*T0.x+(k.z-P0.z)*T0.z,vT=k.vx*T0.x+k.vz*T0.z;let t=raceT-(Math.abs(sd)<8?sd/Math.max(vT,3):0);t=Math.max(.01,Math.min(t,raceT+.3));if(RC.online)t=Math.round(t*100)/100;k.finished=true;k.time=t;k.fOrd=++FIN.n;k.fEvT=raceT;if(k.view)FIN.q.push(k)}
function onFinish(v){const k=v.kart;if(AC)sfx.fin();const r=standings().indexOf(k)+1;k.place=r;viewSay(v,r===1?'YOU WIN!':'Finished '+r+ord(r)+'!');if(views.every(x=>x.kart.finished)&&!FIN.q.length){state='done';doneT=2.8;MUS.rate=1}}
function finishCalls(dt){if(FIN.rc!==RC||!FIN.q.length)return;FIN.q.sort((a,b)=>a.time-b.time||a.fOrd-b.fOrd);
  for(const k of FIN.q.slice()){if(raceT-k.fEvT<.12)continue;if(RC.online){k.finWait=(k.finWait||0)+dt;if(!(karts.every(o=>o.finished||o.gone)||k.finWait>3.5))continue}
    FIN.q.splice(FIN.q.indexOf(k),1);onFinish(k.view)}
  if(!FIN.q.length&&state==='race'&&views.length&&views.every(x=>x.kart.finished)){state='done';doneT=2.8;MUS.rate=1}}
function standings(){return karts.slice().sort((a,b)=>(a.gone?1:0)-(b.gone?1:0)||(a.finished?0:1)-(b.finished?0:1)||(a.finished&&b.finished?(a.time-b.time||(a.fOrd||0)-(b.fOrd||0)||a.slot-b.slot):b.prog-a.prog||a.slot-b.slot))}
function updateCam(v,dt){const k=v.kart,cam=v.cam;if(k.finished)v.orbit+=dt*.5;const sl=k.dBl>0&&Math.hypot(k.vx,k.vz)>8?angd(Math.atan2(k.vx,k.vz),k.h)*.6*k.dBl:0,want=k.h+sl+v.orbit;v.camH+=angd(want,v.camH)*Math.min(1,dt*5.5);const fx=Math.sin(v.camH),fz=Math.cos(v.camH);
  const tx=k.x-fx*6.8,gh=k.gH||0,ty=gh+Math.max(k.y-gh,-3)*.7+3.4,tz=k.z-fz*6.8,a=Math.min(1,dt*12);
  if(dt>=1)cam.position.set(tx,ty,tz);else{cam.position.x+=(tx-cam.position.x)*a;cam.position.y+=(ty-cam.position.y)*a;cam.position.z+=(tz-cam.position.z)*a}
  if(v.shake>0){v.shake-=dt;const sk=typeof A11Y!=="undefined"?A11Y.shake():1;cam.position.x+=(Math.random()-.5)*v.shake*sk;cam.position.y+=(Math.random()-.5)*v.shake*sk}
  cam.lookAt(k.x+fx*5,gh+Math.max(k.y-gh,-3)*.6+1.5,k.z+fz*5);{const rt=views.length>1||k.finished?0:(k.drifting&&k.grounded?-k.dDir*(.022+.016*Math.min(1,k.dCharge/2.5)):0);v.roll=(v.roll||0)+(rt-(v.roll||0))*Math.min(1,dt*4);if(Math.abs(v.roll)>1e-4)cam.rotateZ(v.roll)}const f=k.boost>0||k.star>0?86:70;if(Math.abs(cam.fov-f)>.2){cam.fov+=(f-cam.fov)*Math.min(1,dt*5);cam.updateProjectionMatrix()}}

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
      if(k.ctl==='remote'){netKart(k,dt);if(k.shred>0&&typeof shredTick==='function')shredTick(k,dt,true)/*SGP-059*/;continue}
      if(k.ctl==='ai')k.aiMul=aiBase*k.vr+(window.__sim?0:rubber(k,lead));
      let inp=(k.view&&!k.finished&&!window.__auto)?playerInput(k.view,dt):aiInput(k,dt);
      if(k.view){k.aiMul=k.finished?.9:window.__auto?aiBase*k.vr:1}/* autopilot (attract mode, balance sims) races at the same class pace as the CPU karts; a person gets 1 */
      inp=lagInput(k,inp,dt);fKart(k,dt);const ts=k.tslow>0?.5:1;if(ts<1)k.tslow-=dt;
      simKart(k,dt*ts,inp);
    }
    finishCalls(dt);
    for(let i=0;i<karts.length;i++)for(let j=i+1;j<karts.length;j++){const a=karts[i],b=karts[j];if(a.gone||b.gone)continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<1.9&&d>.001&&Math.abs(a.y-b.y)<1.3){const nx=dx/d,nz=dz/d,o=(1.9-d)/2,wa=a.ctl==='remote'?0:b.ctl==='remote'?2:1,wb=2-wa,ma=a.st.mass,mb=b.st.mass;let fa=2*mb/(ma+mb),fb=2*ma/(ma+mb),da=fa,db=fb;
      /* Rock Solid (Spinny) cannot be shoved: the other kart takes the whole separation */
      if(a.st.rock&&!b.st.rock){fa=da=0;fb=Math.min(fb,1.5);db=wb?2/wb:0}else if(b.st.rock&&!a.st.rock){fb=db=0;fa=Math.min(fa,1.5);da=wa?2/wa:0}
      a.x-=nx*o*wa*da;a.z-=nz*o*wa*da;b.x+=nx*o*wb*db;b.z+=nz*o*wb*db;if(wa){a.vx-=nx*1.6*fa;a.vz-=nz*1.6*fa}if(wb){b.vx+=nx*1.6*fb;b.vz+=nz*1.6*fb}
      if(a.star>0||a.auto>0)hitKart(b,'Flattened by '+a.name+'!',0,a);if(b.star>0||b.auto>0)hitKart(a,'Flattened by '+b.name+'!',0,b)}}
    for(const b of boxes){if(b.t>0){b.t-=dt;if(b.t<=0)b.m.visible=true;continue}b.m.rotation.y+=dt*2;b.m.rotation.x+=dt;b.m.position.y=1.15+(b.h||0)+Math.sin(raceT*3+b.x)*.12;for(const k of karts){if(!k.gone&&HIT.box(b,k.x,k.z,k.y-(b.h||0))){/*HIT: pickup zone = the drawn cube swept by a 12% generous kart radius*/b.t=4;b.m.visible=false;if(k.ctl!=='remote'&&(!k.item||k.st.ab==='dual'&&!k.item2)&&k.roul<=0){k.roul=k.view?1.1:.8;ks(k,'pick')}burst(b.x,1.1,b.z,10,[0xffd23f,0xff7a59,0xb05cff],9);break}}}
    for(const o of obst){if(o.fly>0){o.fly-=dt;o.vy-=20*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;if(o.y<(o.h||0)){o.y=o.h||0;o.vy*=-.3;o.vx*=.6;o.vz*=.6}o.m.position.set(o.x,o.y,o.z);o.m.rotation.x+=dt*5;o.m.rotation.z+=dt*3;if(o.fly<=0){o.x=o.hx;o.z=o.hz;o.y=o.h||0;o.m.position.set(o.x,o.y,o.z);o.m.rotation.set(0,0,0)}continue}
      for(const k of karts){if(k.gone)continue;if(HIT.obst(o,k.x,k.z,k.y-(o.h||0))){/*HIT: the obstacle's own mesh footprint*/burst(HIT.cx,(o.h||0)+HIT.cy,HIT.cz,6,[0xffffff,0xffd23f],7);o.fly=3.5;o.vx=k.vx*.9+(Math.random()-.5)*4;o.vz=k.vz*.9+(Math.random()-.5)*4;o.vy=8;if(k.ctl!=='remote'&&k.shield<=0&&k.boost<=0&&k.star<=0){const f=k.st.cushion?.9:k.st.rock?.8:k.st.heavy?.85:.5;k.vx*=f;k.vz*=f}ks(k,'bump');if(k.view)k.view.shake=.3;break}}}
    for(const m of movers){const lat=Math.sin(hzT()*m.sp+m.ph)*(TR.hw-1.9),p=TR.P[m.i],q=TR.Nn[m.i];const ox=m.x;m.x=p.x+q.x*lat;m.z=p.z+q.z*lat;m.m.position.set(m.x,m.h||0,m.z);if(TR.def.theme==='office'||TR.def.theme==='server')m.m.rotation.y+=dt*3;else m.m.rotation.y=Math.atan2(q.x,q.z)+(Math.cos(hzT()*m.sp+m.ph)<0?Math.PI:0);/*HIT: heading follows the same clock as the position*/for(const k of karts){if(!k.gone&&HIT.mover(m,k.x,k.z,k.y-(m.h||0))&&hitKart(k,'Run over!'))HIT.spark(m.h||0,k)}}
    for(const g of gates){const on=Math.sin(hzT()*1.5+g.ph)>-.1;g.m.children[0].visible=g.m.children[1].visible=on;if(!on)continue;for(const k of karts){if(k.gone||k.onShort)continue;if(Math.abs(k.mi-g.i)>2)continue;if(HIT.gate(g,k.x,k.z,k.y-(g.h||0))&&hitKart(k,'Zapped by the firewall!'))HIT.spark(g.h||0,k)}}/*HIT: beams as drawn*/
    hazTick();/* ext.js: timed hazards, pure function of raceT */
    for(let i=projs.length-1;i>=0;i--){const p=projs[i];p.life-=dt;p.fi+=(p.type==='plane'?52:p.type==='audit'?72:p.type==='cannon'?78:60)*spMul*dt/TR.sp;const ii=Math.floor(p.fi)%N,c=TR.P[ii],q=TR.Nn[ii];
      if(p.tg&&!p.tg.onShort){const tl=latOf(p.tg);p.lat+=clamp(tl-p.lat,-9*dt,9*dt)}
      if(p.n){p.px=p.x;p.pz=p.z}p.n=1;p.x=c.x+q.x*p.lat;p.z=c.z+q.z*p.lat;p.h=TR.H[ii];p.m.position.set(p.x,p.h+(p.type==='audit'?2.2+Math.sin(raceT*8)*.2:.9),p.z);p.m.rotation.y=Math.atan2(TR.T[ii].x,TR.T[ii].z);if(p.type==='staple')p.m.rotation.z+=dt*12;if(p.type==='cannon')p.m.rotation.x+=dt*9;
      let dead=p.life<=0;
      if(p.type==='audit'){const t=p.tg;if(!t||t.gone||t.finished)dead=true;else{const dx=t.x-p.x,dz=t.z-p.z;if(Math.random()<.5)spark(p.x,2.2+(p.h||0),p.z,0,1,0,0xff2d55,.4,.5);if(dx*dx+dz*dz<(HIT.harm+.8)*(HIT.harm+.8)){burst(t.x,1.2,t.z,40,[0xff2d55,0xffd23f,0xffffff],16);HIT.fx(t.x,t.gH||0,t.z,HIT.R.blast,0xff2d55,.7);if(AC)sfx.hit();for(const k of karts){const ex=k.x-t.x,ez=k.z-t.z;if(!k.gone&&ex*ex+ez*ez<HIT.R.blast*HIT.R.blast&&k!==p.owner)hitKart(k,'AUDITED!',0,p.owner,k===t)}for(const v of views)v.shake=.5;dead=true}}}
      else for(const k of karts){if(k===p.owner||k.gone)continue;if(HIT.proj(p,k.x,k.z,k.y-(p.h||0),k.st.slim)){/*HIT: shot footprint swept along its path*/const h=hitKart(k,p.type==='plane'?'Paper plane to the face!':p.type==='cannon'?'Cannonball!':p.type==='jam'?'Paper jam!':'Stapled!',p.type==='jam'?.45:p.mini?.6:p.type==='cannon'?.85:0,p.owner,p.tg===k);if(h||k.ctl==='remote')say(p.owner,'Direct hit on '+k.name+'!');burst(HIT.cx,(p.h||0)+HIT.cy,HIT.cz,8,[0xffffff,0xe2452f],8);dead=true;break}}
      if(dead){scene.remove(p.m);projs.splice(i,1)}}
    for(let i=puddles.length-1;i>=0;i--){const p=puddles[i];p.life-=dt;p.arm-=dt;let dead=p.life<=0;p.imm-=dt;if(p.arm<=0){const hk=(p.owner?p.owner.slot:'x')+':'+p.kind;for(const k of karts){if(k.gone||(p.owner===k&&p.imm>0))continue;const dx=k.x-p.x,dz=k.z-p.z;if(HIT.pud(p,k.x,k.z,k.y-(p.h||0))){/*HIT: the drawn disc*/if(!hazOk(k,hk))continue;hazMark(k,hk);hitKart(k,['Slipped on wet floor!','Slipped on the Porcelain Throne trail!','Slipped on The Open Bar spill!'][p.kind]||'Slipped!',p.kind?.65:1,p.owner);dead=true;break}}}if(dead){scene.remove(p.m);puddles.splice(i,1)}}
    standings().forEach((k,i)=>{const pr=k.rank;k.rank=i+1;if(state==='race'&&pr&&!k.finished){if(k.rank<pr)k.evPass=raceT;else if(k.rank>pr)k.evPassed=raceT}if(k.finished)k.place=i+1});itemWorldTick(dt);
    for(const v of views){const k=v.kart;if(k.lastRank&&k.rank!==k.lastRank&&state==='race'&&raceT>3&&raceT-(k.lastCall||-9)>1.4&&typeof rankCall==='function'){k.lastCall=raceT;rankCall(v,k.lastRank,k.rank)}k.lastRank=k.rank}
    if(state==='done'){doneT-=dt;if(doneT<=0&&!resultsOpen())showResults()}
  }
  if(window.__fast){return}
  for(const k of karts)kartVisual(k,dt);
  if(TR.padTex)TR.padTex.offset.y-=dt*2;if(TR.anim)TR.anim(dt);extVisual(dt);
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
  NET.code=code;NET.err='';NET.st='lobby';NET.unsub=NET.nr.onPeers(ch=>netPeers(ch.peers),()=>{NET.err='Connection to the room was lost.';NET.nr=null;NET.list=[];/*NET*/try{if(RC&&RC.online)for(const k of karts){if(k.view)continue;if(k.bot&&k.ctl==='remote')k.ctl='ai';else if(!k.bot&&!k.finished)netGone(k)}}catch(e){}try{if(RC&&RC.online&&(state==='race'||state==='count')&&views[0])say(views[0].kart,'Room closed: finish the race solo')}catch(e){}if(typeof lobbyRefresh==='function')lobbyRefresh()});
  netLobbyPres();return true}
function netLobbyPres(){netPres({v:3,nick:cleanNick(SAVE.nick),d:cfg.d[0],c:cfg.c[0],st:NET.st,set:NET.set,race:NET.race||null,k:null,bots:null,ev:null})}
async function netLeave(){if(NET.nr){try{if(NET.unsub)NET.unsub();await NET.nr.leave()}catch(e){}}NET.nr=null;NET.list=[];NET.code='';NET.race=null}
function netIsHost(){return NET.list.length>0&&NET.list[0].peer===NET.me}
function netPeers(peers){const me=peers.find(p=>p.isMe&&p.sameTab);NET.me=me?me.peer:NET.me;
  NET.list=peers.filter(p=>p.kind==='viewer'&&p.presence&&p.presence.v===3).slice().sort((a,b)=>a.peer<b.peer?-1:a.peer>b.peer?1:0);
  for(const p of NET.list){const r=p.presence.race;if(r&&typeof r==='object'&&Number.isFinite(r.id)&&r.id!==NET.lastRace&&Array.isArray(r.roster)&&r.roster.includes(NET.me)&&(state==='menu'||(RC&&RC.online&&resultsOpen()))){NET.lastRace=r.id;startOnline(r);return}}
  if(typeof lobbyRefresh==='function')lobbyRefresh()}
function netHostStart(){if(!netIsHost())return;const roster=NET.list.filter(p=>p.presence.st!=='race').slice(0,NETMAX).map(p=>p.peer);if(!roster.includes(NET.me))roster[roster.length<NETMAX?roster.length:NETMAX-1]=NET.me;
  const s=NET.set;NET.race={id:Math.floor(Math.random()*1e9)+1,t:s.t,cls:s.cls,laps:s.laps,bots:s.bots?Math.max(0,NR-roster.length):0,roster};netLobbyPres();NET.lastRace=NET.race.id;startOnline(NET.race)}
function startOnline(r){const roster=r.roster.filter(x=>typeof x==='string').slice(0,NETMAX);
  startRace({mode:'online',online:true,id:r.id,track:clamp(r.t|0,0,TRACKS.length-1),cls:clamp(r.cls|0,0,2),laps:clamp(r.laps|0,1,5),roster,bots:clamp(r.bots|0,0,Math.max(0,NR-roster.length))})}
function netPeer(peer){for(const p of NET.list)if(p.peer===peer)return p;return null}
const r2=v=>Math.round(v*100)/100;
function pack(k){return[r2(k.x),r2(k.z),r2(clamp(k.y,0,40)),r2(k.h),r2(k.vx),r2(k.vz),(k.drifting?1:0)|(k.dDir>0?2:0)|(k.boost>0?4:0)|(k.spin>0?8:0)|(k.shield>0?16:0)|(k.slow>0?32:0)|(k.finished?64:0)|(lvl(k.dCharge)<<7)|(k.star>0?512:0)|(k.auto>0?1024:0)|((k.trick?TK.indexOf(k.trick):0)<<11),k.lap,r2(k.idx),r2(k.time),RC.id,r2(raceT)]}
function unpack(k,a){if(!Array.isArray(a)||a.length<11||k.lastA===a||a[10]!==RC.id)return;k.seenRace=true;for(let i=0;i<10;i++)if(!Number.isFinite(a[i]))return;k.lastA=a;if(a.length>11&&Number.isFinite(a[11])&&k.peer&&NET.list[0]&&k.peer===NET.list[0].peer&&NET.list[0].peer!==NET.me){HZ.tgt=clamp(a[11],0,3600)-raceT;if(HZ.n++===0||Math.abs(HZ.tgt-HZ.off)>1.5)HZ.off=HZ.tgt}
  k.net={x:a[0],z:a[1],y:clamp(a[2],0,40),h:a[3],vx:clamp(a[4],-80,80),vz:clamp(a[5],-80,80),t:performance.now()};const f=a[6]|0;
  k.drifting=!!(f&1);k.dDir=f&2?1:-1;k.boost=f&4?.25:0;if(f&8){if(k.spin<=0)k.spinDur=k.spin=1.1}k.shield=f&16?.4:0;k.slow=f&32?.4:0;k.dCharge=[0,.6,1.5,2.6][(f>>7)&3];k.star=f&512?.4:0;k.auto=f&1024?.4:0;{const tk=TK[(f>>11)&7]||null;if(tk!==k.trick){if(!tk&&k.trick&&!k.grounded)k.trickN=(k.trickN|0)+1;k.trick=tk;k.trickT=0}}
  k.lap=clamp(a[7]|0,0,99);k.idx=clamp(a[8],0,TR.N-1);k.mi=Math.floor(k.idx);k.prog=k.lap*TR.N+k.idx;if(f&64&&!k.finished){finReset();k.finished=true;k.time=Math.round(clamp(a[9],1,3600)*100)/100;k.fOrd=++FIN.n}}
function netEv(k,kind,d){if(!RC||!RC.online)return;NET.ev.push({n:++NET.evn,r:RC.id,o:k.slot,k:kind,d});if(NET.ev.length>8)NET.ev.shift()}
/*NET*/function netGone(k){if(k.gone)return;k.gone=true;k.netGone=1;k.mesh.visible=false;k.sh.visible=false;if(!k.bot&&views[0]&&typeof viewSay==='function')viewSay(views[0],k.name+' left')}
/*NET*/function netBack(k){k.gone=false;k.netGone=0;k.absAt=0;k.mesh.visible=true;if(!k.bot&&views[0]&&typeof viewSay==='function')viewSay(views[0],k.name+' is back')}
function netApply(){if(!NET.nr)return;if(HZ.tgt!=null&&state==='race'&&!netIsHost())HZ.off+=(HZ.tgt-HZ.off)*.05;let owner=null;for(const peer of RC.roster)if(netPeer(peer)){owner=peer;break}const mine=owner===NET.me||!owner;
  const op=owner&&netPeer(owner),ob=op&&Array.isArray(op.presence.bots)?op.presence.bots:null;let bi=0;
  for(const k of karts){if(k.bot){const j=bi++;if(mine)k.ctl='ai';else{k.ctl='remote';if(ob)unpack(k,ob[j])}}
    /*NET*/else if(!k.view){const p=netPeer(k.peer),nw=performance.now();if(!p||(k.seenRace&&p.presence.st!=='race'&&!k.finished)){if(!k.gone&&!k.finished){if(!k.absAt)k.absAt=nw;if(nw-k.absAt>(p?600:1500))netGone(k)}}else{k.absAt=0;if(k.gone&&k.netGone)netBack(k);unpack(k,p.presence.k)}}}
  for(const p of NET.list){if(p.peer===NET.me)continue;const ev=p.presence.ev;if(!Array.isArray(ev))continue;let seen=NET.seen[p.peer]||0;
    for(const e of ev){if(!e||e.r!==RC.id||!Number.isFinite(e.n)||e.n<=seen)continue;seen=e.n;const o=karts[e.o|0],d=Array.isArray(e.d)?e.d:[];if(!o||o.ctl!=='remote')continue;
      if(e.k==='puddle'&&Number.isFinite(d[0])&&Number.isFinite(d[1]))spawnPuddle(d[0],d[1]);
      else if((e.k==='staple'||e.k==='plane'||e.k==='audit'||e.k==='cannon')&&Number.isFinite(d[0])&&Number.isFinite(d[1])){const tg=karts[d[2]|0]&&d[2]>=0?karts[d[2]|0]:null;spawnProj(e.k,o,clamp(d[0]|0,0,TR.N-1),clamp(d[1],-TR.hw,TR.hw),tg,e.k==='staple'&&d[3]===1);if(e.k==='audit'&&tg&&tg.view)viewFx(tg.view,'audit')}
      else if(e.k==='stomp'&&Number.isFinite(d[0])&&Number.isFinite(d[1])){for(const q of karts)if(q!==o&&!q.gone&&q.ctl!=='remote'){const dx=q.x-d[0],dz=q.z-d[1];if(q.y<1.5&&dx*dx+dz*dz<23)hitKart(q,'Shockwave from '+o.name+'!',.6,o)}}
      else if(e.k==='virus'||e.k==='notes'){for(const q of karts)if(q!==o&&q.ctl!=='remote'&&q.prog>o.prog)applyFx(q,e.k,o)}
      else if(e.k==='meeting'||e.k==='swap'){for(const q of karts)if(q!==o&&q.ctl!=='remote'&&q.rank===o.rank-1)applyFx(q,e.k,o)}
      else if(e.k==='drill'){for(const q of karts)if(q!==o&&q.ctl!=='remote')applyFx(q,'drill',o)}
      else if(e.k==='poach'&&Number.isFinite(d[0])){const q=karts[d[0]|0];if(q&&q!==o&&q.ctl!=='remote'&&q.item&&typeof q.item==='string'){const key=q.item,st=q.stock;q.item=null;q.stock=0;say(q,'Poached by '+o.name+'!');netEv(q,'poached',[o.slot,key,st|0])}}
      else if(e.k==='poached'&&Number.isFinite(d[0])&&typeof d[1]==='string'&&Object.prototype.hasOwnProperty.call(ITEMS,d[1])){const t=karts[d[0]|0];if(t&&t.ctl!=='remote'&&t.poachWait>0&&!t.item){t.poachWait=0;t.poachPend=false;t.item=d[1];t.stock=d[1]==='coffee'?clamp(d[2]|0,0,2):0;say(t,'Stole '+ITEMS[d[1]].name+'!')}}
      else if(e.k==='jam'&&Number.isFinite(d[0])&&Number.isFinite(d[1]))spawnJam(o,clamp(d[0]|0,0,TR.N-1),clamp(d[1],-TR.hw,TR.hw))
      else if(e.k==='bungee'&&Number.isFinite(d[0])&&karts[d[0]|0]&&karts[d[0]|0]!==o)o.bungee={t:3,tg:karts[d[0]|0]}
      else if(e.k==='storm')applyStorm(o)
      else if(e.k==='ink'&&Number.isFinite(d[0])&&Number.isFinite(d[1]))spawnCloud(clamp(d[0]|0,0,TR.N-1),clamp(d[1],-TR.hw,TR.hw),o)
      else if(e.k==='wall'&&Number.isFinite(d[0])&&Number.isFinite(d[1]))spawnWall(clamp(d[0]|0,0,TR.N-1),clamp(d[1],-TR.hw,TR.hw),o)
      else if(e.k==='wallx'&&Number.isFinite(d[0])&&Number.isFinite(d[1])){/*HIT: a board was smashed on its owner's client: remove the same one here*/for(const w of walls)if(w.idx===(d[0]|0)&&Math.abs(w.lat-d[1])<.35){burst(w.x,1.2,w.z,18,[0xffffff,0xc9d1e4,0x2a3b66],12);killObj(walls,w);break}}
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

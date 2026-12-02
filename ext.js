'use strict';
/* ===== Swivel GP — track extensions (M2): elevation, surface zones, timed hazards, AI awareness, wedge assist =====
   1. ELEVATION   def.elev=[[f,h],..]  periodic monotone-cubic height profile. TR.H[i] = road height at centre-line sample i, k.gH = road height under a kart (segment-accurate).
                  A kart's absolute y stays k.y; "height above the road" is k.y-k.gH. Crossovers need no special case: the nearest-sample search is hinted by k.mi
                  (window +-16 samples) so a kart stays on its own level, and the validator enforces >=5.2 m of separation at every declared crossing.
   2. ZONES       def.zones=[{a,b,kind,v,g,m,lat,on,lap}]  surface / force strips: conv (carry along the road), side (carry across the road = wind), slow, ice, boost.
   3. HAZARDS     def.haz=[{f,kind,...}]  swing / spin arms, barrier gates ("bar"), strikes ("impact" with a warning ring). Pure functions of raceT and the kart's lap phase.
   Everything is a pure function of (raceT, lap phase, kart position): online clients need no new message. Hits are decided by the victim's own client, like movers and gates.
   Lap windows are written for a 3-lap race: phase 1 = lap 1, phase 3 = the last lap, phase 2 = every lap in between (so 2..5 lap races still show every state). */

/* ---------- elevation ---------- */
function elevProfile(keys,N,len){const out=new Float32Array(N);if(!keys||!keys.length)return out;
  const K=keys.slice().sort((a,b)=>a[0]-b[0]),n=K.length,xs=[],ys=[];for(let r=-1;r<=1;r++)for(let i=0;i<n;i++){xs.push(K[i][0]+r);ys.push(K[i][1])}
  const m=xs.length,d=[],mt=new Array(m).fill(0);for(let i=0;i<m-1;i++)d.push((ys[i+1]-ys[i])/((xs[i+1]-xs[i])*len));
  for(let i=1;i<m-1;i++)mt[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);          /* Fritsch-Carlson: never overshoots a key */
  for(let s=0;s<N;s++){const x=s/N;let j=0;while(j<m-2&&xs[j+1]<=x)j++;const h=(xs[j+1]-xs[j])*len,t=(x-xs[j])*len/h,t2=t*t,t3=t2*t;
    out[s]=(2*t3-3*t2+1)*ys[j]+(t3-2*t2+t)*h*mt[j]+(-2*t3+3*t2)*ys[j+1]+(t3-t2)*h*mt[j+1]}
  return out}
/* height of the road under a segment hit from nearSeg() (a,b = sample indices, t = 0..1) */
function segH(H,sg){return H[sg.a]+(H[sg.b]-H[sg.a])*sg.t}
/* height array that belongs to a centre-line array (used by ribbon/wall builders) */
function hOf(L){if(TR&&TR.noH)return null;return TR&&L===TR.P?TR.H:(TR&&TR.S&&L===TR.S.P?TR.S.H:null)}
function relY(k){return k.y-(k.gH||0)}

/* ---------- lap phases and timers ---------- */
const EXT={zones:[],haz:[],vis:[],on:false};
/* shared hazard clock: offline = raceT; online = raceT + HZ.off, where HZ.off slews toward the host's announced race clock (see c.js netApply) so every client sees the same phase */
const HZ={off:0,n:0};function hzT(){return raceT+HZ.off}
const frac1=v=>((v%1)+1)%1;
function phaseOf(lap){const L=(typeof RC!=='undefined'&&RC&&RC.laps)||3;return lap<=1?1:lap>=L?3:2}
function inWin(w,lap){if(!w)return true;const p=phaseOf(lap);return p>=w[0]&&p<=w[1]}
function barClosed(h,t){return frac1(t/h.period+h.phase)<h.duty}
function swingAng(h,t){return h.kind==='spin'?6.2832*(t/h.period+h.phase):h.amp*Math.sin(6.2832*(t/h.period+h.phase))}
function impactPhase(h,t){const tc=frac1(t/h.period+h.phase)*h.period;return tc<h.warn?tc/h.warn:tc<h.warn+.4?2:-1}   /* 0..1 warning, 2 = striking, -1 idle */
function zoneActive(z,t,lap){if(!inWin(z.lap,lap))return false;if(z.on&&!(frac1(t/z.on[0]+z.on[2])<z.on[1]))return false;return true}

/* ---------- surface zones under a kart ---------- */
/* grounded kart on the main strand. Returns {g: grip multiplier, m: top-speed multiplier, cx,cz: carry velocity (m/s), b: 1 = speed strip} */
const _zf={g:1,m:1,cx:0,cz:0,b:0};
function zoneFx(k){const o=_zf;o.g=1;o.m=1;o.cx=0;o.cz=0;o.b=0;if(!EXT.zones.length||k.onShort||!k.grounded||k.gone)return o;
  const mi=k.mi,lat=latOf(k),lap=k.lap,t=hzT();
  for(const z of EXT.zones){if(mi<z.ia||mi>z.ib||lat<z.lo||lat>z.hi||!zoneActive(z,t,lap))continue;
    switch(z.kind){case'conv':o.cx+=TR.T[mi].x*z.v;o.cz+=TR.T[mi].z*z.v;break;case'side':o.cx+=TR.Nn[mi].x*z.v;o.cz+=TR.Nn[mi].z*z.v;break;case'slow':if(z.m<o.m)o.m=z.m;break;case'ice':if(z.g<o.g)o.g=z.g;break;case'boost':o.b=1;break}}
  return o}

/* ---------- timed hazards ---------- */
function armHit(px,pz,dx,dz,len,x,z,r){const ax=x-px,az=z-pz,t=clamp(ax*dx+az*dz,0,len),ex=ax-dx*t,ez=az-dz*t;return ex*ex+ez*ez<r*r}
/* called once per step; only locally simulated karts are tested (the victim's own client decides, like movers and gates) */
function hazTick(){if(!EXT.haz.length)return;const N=TR.N,t=hzT();
  for(const h of EXT.haz){const closed=h.kind==='bar'?barClosed(h,t):true,ang=(h.kind==='swing'||h.kind==='spin')?swingAng(h,t):0,ph=h.kind==='impact'?impactPhase(h,t):0;
    if(h.kind==='bar'&&!closed)continue;if(h.kind==='impact'&&ph!==2)continue;
    let dx=0,dz=0;if(h.kind==='swing'||h.kind==='spin'){const c=Math.cos(ang),s=Math.sin(ang);dx=h.bx*c-h.bz*s;dz=h.bx*s+h.bz*c}
    for(const k of karts){if(k.gone||k.ctl==='remote'||k.onShort||k.finished)continue;if(!inWin(h.lap,k.lap))continue;let di=k.mi-h.i;if(di>N/2)di-=N;if(di<-N/2)di+=N;if(Math.abs(di)>14)continue;
      const gh=k.gH||0;if(Math.abs(gh-h.h)>2.6)continue;const kh=k.y-gh;if(kh>1.7)continue;let hit=false,msg='';
      if(h.kind==='bar'){const d=(k.x-h.x)*h.tx+(k.z-h.z)*h.tz;hit=Math.abs(d)<1.1;msg=h.msg||'Barrier arm!'}
      else if(h.kind==='swing'){hit=armHit(h.x,h.z,dx,dz,h.len,k.x,k.z,1.35);msg=h.msg||'Swatted!'}
      else if(h.kind==='spin'){hit=armHit(h.x,h.z,dx,dz,h.len,k.x,k.z,1.35)||armHit(h.x,h.z,-dx,-dz,h.len,k.x,k.z,1.35);msg=h.msg||'Chopped by a fan!'}
      else if(h.kind==='impact'){const ex=k.x-h.x,ez=k.z-h.z;hit=ex*ex+ez*ez<h.r*h.r;msg=h.msg||'Meteor!'}
      if(hit){if(hitKart(k,msg,h.kind==='bar'?.55:.7)&&h.kind==='bar'){k.vx*=.3;k.vz*=.3}}}}}

/* ---------- AI ---------- */
/* slow down for a barrier arm that will be closed when we get there */
function aiBarBrake(k){if(!EXT.haz.length||k.speed<12)return 0;const N=TR.N,sp=TR.sp;for(const h of EXT.haz){if(h.kind!=='bar')continue;if(!inWin(h.lap,k.lap)||Math.abs((k.gH||0)-h.h)>2.6)continue;const di=(h.i-k.mi+N)%N;if(di<2||di>34)continue;const ta=di*sp/Math.max(k.speed,6);
    if(barClosed(h,hzT()+ta)||barClosed(h,hzT()+ta+.35)||barClosed(h,hzT()+ta-.25))return di*sp<42?1:0}return 0}
/* swing / spin arms and strikes: pick a free lane (the arms always leave one) and, for a strike that will land on us, brake. Skill decides how well. Returns lateral target or null. */
function aiHaz(k){if(!EXT.haz.length||k.onShort)return null;const N=TR.N,hwl=TR.hw-1.45;let lat=null;
  for(const h of EXT.haz){if(h.kind==='bar'||!inWin(h.lap,k.lap)||Math.abs((k.gH||0)-h.h)>2.6)continue;const di=(h.i-k.mi+N)%N;if(di<2||di>(h.kind==='impact'?34:30))continue;
    const sk=RC.cls!=null&&CLASSES[RC.cls]?CLASSES[RC.cls].sk:.5;if(((k.slot*7+h.i*3)%10)/10>.35+.65*sk)continue;
    if(h.kind==='swing'){lat=-h.side*hwl}
    else if(h.kind==='spin'){const gap=h.len+1.45,s=(k.latC||0)>=h.lat?1:-1;lat=clamp(h.lat+s*(gap+.65),-hwl,hwl);if(Math.abs(lat-h.lat)<gap)lat=clamp(h.lat-s*(gap+.65),-hwl,hwl)}
    else if(h.kind==='impact'){const ta=di*TR.sp/Math.max(k.speed,6),arr=hzT()+ta;let danger=false;for(let q=-.5;q<=.5;q+=.5){if(impactPhase(h,arr+q)>=0){danger=true;break}}if(!danger)continue;
      const r=h.r+1.6,a=clamp(h.lat+r,-hwl,hwl),b=clamp(h.lat-r,-hwl,hwl),da=Math.abs(a-h.lat),db=Math.abs(b-h.lat);
      if(da>=r-.2||db>=r-.2)lat=(da>=r-.2&&(db<r-.2||Math.abs(a-(k.latC||0))<=Math.abs(b-(k.latC||0))))?a:b}}
  return lat}
/* corner speed control. The kart turns at about 2 rad/s (x chair turn, x1.25 while drifting), so a bend of centre-line radius R can be taken at v <= 2*(R+.45*hw).
   Look 6..45 m ahead; if braking (about 29 m/s^2 net with the gas held) would not bring us down to the bend's limit in time, brake now.
   Carry from a conveyor counts toward our ground speed (k.zc). The old tracks have no bend under R=12 m, so they never trigger it. */
function aiCornerBrake(k){if(k.speed<12||!k.grounded)return 0;const N=TR.N,sp=TR.sp,v=k.speed+(k.zc||0),tf=(k.aiD||k.drifting?1.25:1)*k.st.turn*2*1.04;
  for(let m=6;m<=45;m+=6){const j=(k.mi+Math.round(m/sp))%N,a=TR.T[(j+N-2)%N],b=TR.T[(j+2)%N],th=Math.acos(clamp(a.x*b.x+a.z*b.z,-1,1));if(th<.08)continue;
    const R=4*sp/th,vT=tf*(R+.45*TR.hw);if(v>vT+1&&(v*v-vT*vT)/58>m-7)return 1}
  return 0}

/* ---------- nose-in wedge assist ----------
   A kart pinned against a wall with the gas held (heading into it) barely moves. After about 1 s below 2 m/s it is eased along the wall in the direction of travel:
   the heading turns toward the road and a little forward push is added. AI always; a human only at half strength and after 1.3 s, so it feels like a scrape, not a rescue. */
function wedgeNudge(k,dt,inp){const lim=TR.hw+WOFF-KR,near=k.dM>lim-.55;
  if(!k.grounded||k.fall||k.onShort||k.spin>0||k.stun>0||state!=='race'||!(inp&&inp.gas>0)||!near){k.wedge=Math.max(0,(k.wedge||0)-dt*2);k.wedgeOn=false;return}
  const human=!!k.view&&k.ctl!=='ai',need=human?1.3:1,T=TR.T[k.mi],th=Math.atan2(T.x,T.z),err=angd(th,k.h);
  if(!k.wedgeOn){if(Math.abs(k.speed)<2)k.wedge=(k.wedge||0)+dt;else k.wedge=Math.max(0,(k.wedge||0)-dt*2);if(k.wedge<need)return;k.wedgeOn=true}
  else if(Math.abs(err)<.25||k.speed>9){k.wedgeOn=false;k.wedge=0;return}/* keeps easing until the kart is pointing along the road again, not just until it creeps past 2 m/s */
  k.h+=err*Math.min(1,dt*(human?2.2:5)*(1+Math.min(2,k.wedge-need)));const f=Math.sin(k.h),g=Math.cos(k.h);k.vx+=f*(human?7:16)*dt;k.vz+=g*(human?7:16)*dt;k.wedge+=dt}

/* ---------- build: called from buildWorld (heights already in TR.H) ---------- */
const HSKIN={},ZSKIN={};/* art registers skins here (m2.js) */
function zoneTex(kind,v,cem){return ctex(64,128,(g,w,h)=>{
  const dark={conv:'#2a3140',side:'#3a2f66',slow:cem?'#8c8c9c':'#6b5236',ice:'#a9dcf2',boost:'#3b2a6a'}[kind]||'#333',lite={conv:'#7dffb0',side:'#e0ccff',slow:'#3b2a14',ice:'#ffffff',boost:'#ffd23f'}[kind]||'#fff';
  g.fillStyle=dark;g.fillRect(0,0,w,h);
  if(kind==='conv'||kind==='boost'||kind==='side'){const up=v<0,col=lite;/* hazard-stripe edges */
    if(kind!=='side'){for(let y=-h;y<h*2;y+=22){g.fillStyle='#ffd23f';g.beginPath();g.moveTo(0,y);g.lineTo(9,y);g.lineTo(9,y+11);g.lineTo(0,y+22);g.closePath();g.fill();g.beginPath();g.moveTo(w,y);g.lineTo(w-9,y);g.lineTo(w-9,y+11);g.lineTo(w,y+22);g.closePath();g.fill()}}
    for(let r=0;r<2;r++){const yy=h*(.28+.5*r);g.lineJoin='round';for(const [lw,c] of [[16,'#171027'],[9,col]]){g.strokeStyle=c;g.lineWidth=lw;g.beginPath();if(up){g.moveTo(12,yy-14);g.lineTo(w/2,yy+10);g.lineTo(w-12,yy-14)}else{g.moveTo(12,yy+14);g.lineTo(w/2,yy-10);g.lineTo(w-12,yy+14)}g.stroke()}}}
  else if(kind==='ice'){g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=3;const r=rng(4);for(let i=0;i<7;i++){const x=r()*w,y=r()*h;g.beginPath();g.moveTo(x-9,y+9);g.lineTo(x+9,y-9);g.moveTo(x-9,y-9);g.lineTo(x+9,y+9);g.stroke()}g.fillStyle='rgba(120,190,230,.35)';for(let i=0;i<4;i++)g.fillRect((i*29)%w,(i*47)%h,24,10)}
  else if(kind==='slow'&&cem){const r=rng(11);for(let i=0;i<5;i++){g.strokeStyle=i&1?'#5e5e72':'#b8b8c8';g.lineWidth=3;g.beginPath();g.ellipse(r()*w,r()*h,8+r()*14,4+r()*6,0,0,7);g.stroke()}g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<4;i++)g.fillRect(r()*w,r()*h,22,3);g.strokeStyle='#ffd23f';g.lineWidth=5;g.setLineDash([12,10]);g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.stroke()}
  else if(kind==='slow'){const r=rng(7);for(let i=0;i<26;i++){g.fillStyle=i%3?'#58411f':'#8a6a3a';g.beginPath();g.arc(r()*w,r()*h,3+r()*7,0,7);g.fill()}g.strokeStyle='#2b1d0a';g.lineWidth=3;for(let i=0;i<3;i++){g.beginPath();g.arc(r()*w,r()*h,10,0,6);g.stroke()}}
  g.strokeStyle='#171027';g.lineWidth=4;g.strokeRect(2,0,w-4,h)})}
const _ztx={};
function zoneTexC(kind,v,label){const cem=/cement/.test(label||''),key=kind+'|'+(v<0?'n':'p')+'|'+Math.round(Math.abs(v)/3)+(cem?'c':'');return _ztx[key]||(_ztx[key]=zoneTex(kind,v,cem))}
function zoneBuild(def){const N=TR.N,P=TR.P,Nn=TR.Nn,H=TR.H,hw=TR.hw;
  for(const z of def.zones||[]){const ia=Math.floor(z.a*N),ib=Math.floor(z.b*N);if(ib<=ia)continue;const lo=z.lat?z.lat[0]:-hw,hi2=z.lat?z.lat[1]:hw,
    o={ia,ib,kind:z.kind,v:z.v||0,g:z.g==null?1:z.g,m:z.m==null?1:z.m,lo:z.lat?z.lat[0]:-1e9,hi:z.lat?z.lat[1]:1e9,on:z.on||null,lap:z.lap||null,h:H[Math.floor((ia+ib)/2)],mesh:null,label:z.label||''};EXT.zones.push(o);
    const pos=[],uv=[],idx=[];let sl=0;const mid=(lo+hi2)/2,wd=hi2-lo,side=z.kind==='side',tw=wd/Math.max(1,Math.round(wd/6.6)),uu=wd/2/tw;
    for(let i=ia;i<=ib+1;i++){const a=i%N,p=P[a],q=Nn[a];if(i>ia)sl+=TR.sp;const y=H[a]+.05;pos.push(p.x+q.x*(mid+wd/2),y,p.z+q.z*(mid+wd/2),p.x+q.x*(mid-wd/2),y,p.z+q.z*(mid-wd/2));
      if(side)uv.push(sl/6.6,uu,sl/6.6,-uu);else uv.push(.5+uu,sl/9,.5-uu,sl/9);
      if(i<ib+1){const k=(i-ia)*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
    const tx=zoneTexC(z.kind,o.v,z.label);if(side){}/* sideways chevrons: the same tile, rotated by the UV swap above */
    const mat=new THREE.MeshBasicMaterial({map:tx,transparent:true,opacity:.92,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,side:THREE.DoubleSide}),me=new THREE.Mesh(g,mat);me.frustumCulled=false;scene.add(me);o.mesh=me;o.tx=tx;o.mat=mat;o.side=side}}
function hazBuild(def){const N=TR.N,P=TR.P,Nn=TR.Nn,T=TR.T,H=TR.H,hw=TR.hw,SK=def.hazSkin||{};
  for(const h of def.haz||[]){const i=Math.floor(h.f*N)%N,side=h.side||1,lat=h.kind==='spin'||h.kind==='impact'?(h.lat||0):side*hw,p=P[i],q=Nn[i];
    const hz={kind:h.kind,skin:h.skin||SK[h.kind]||null,label:h.label||'',i,x:p.x+q.x*lat,z:p.z+q.z*lat,h:H[i],tx:T[i].x,tz:T[i].z,nx:q.x,nz:q.z,side,lat:h.lat||0,len:h.len||hw*1.2,amp:h.amp||1.1,period:h.period||3,phase:h.phase||0,duty:h.duty||.25,r:h.r||3.5,warn:1.4,lap:h.lap||null,m:null,anim:null};
    hz.bx=h.kind==='spin'?hz.nx:-side*hz.nx;hz.bz=h.kind==='spin'?hz.nz:-side*hz.nz;
    const g=new THREE.Group();g.position.set(hz.x,hz.h,hz.z);hz.m=g;scene.add(g);
    const sk=hz.skin&&HSKIN[hz.skin];if(!(sk&&sk(hz,g,def)))hazDefault(hz,g);
    EXT.haz.push(hz)}}
const _hm={};const hmat=(c,e)=>{const k=c+(e?'e':'');return _hm[k]||(_hm[k]=e?MB(c):M(c))};
function stripeTex(c1,c2){return ctex(64,16,(g,w,h)=>{g.fillStyle=c1;g.fillRect(0,0,w,h);g.fillStyle=c2;for(let x=-h;x<w+h;x+=16){g.beginPath();g.moveTo(x,h);g.lineTo(x+8,h);g.lineTo(x+8+h,0);g.lineTo(x+h,0);g.closePath();g.fill()}})}
function hazDefault(hz,g){const hw=TR.hw,st=hz.stripe||(hz.stripe=new THREE.MeshBasicMaterial({map:stripeTex('#ffd23f','#171027')}));
  if(hz.kind==='swing'||hz.kind==='spin'){const pivot=new THREE.Group(),arm=new THREE.Mesh(gBox(hz.len,.5,.6),st);arm.position.set(hz.len/2,.9,0);pivot.add(arm);add(pivot,gBox(.9,.9,.9),hmat(0xff3d5a),hz.len,.9,0);
    if(hz.kind==='spin'){const a2=arm.clone();a2.position.x=-hz.len/2;pivot.add(a2);add(pivot,gBox(.9,.9,.9),hmat(0xff3d5a),-hz.len,.9,0)}
    add(g,gCyl(.55,.7,1.3,12),hmat(0x2b3140),0,.65,0);g.add(pivot);hz.pivot=pivot;
    hz.anim=(t)=>{pivot.rotation.y=-(Math.atan2(hz.bz,hz.bx)+swingAng(hz,t))}}
  else if(hz.kind==='bar'){const bar=new THREE.Mesh(gBox(.5,.5,hw*2),st);bar.position.y=3;g.add(bar);for(const s of[-1,1])add(g,gBox(.8,3.6,.8),hmat(0x2b3140),0,1.8,s*(hw+.5));g.rotation.y=Math.atan2(hz.nx,hz.nz);
    hz.anim=(t,dt)=>{const c=barClosed(hz,t);bar.position.y+=((c?.9:3.4)-bar.position.y)*Math.min(1,dt*10)}}
  else if(hz.kind==='impact'){strikeParts(hz,g,0xff3d5a,0xffa43a)}}
/* shared strike visuals: pulsing ring + disc on the ground, a falling object during the warning, a flash on impact */
function strikeParts(hz,g,col,col2,bolt){const ring=new THREE.Mesh(new THREE.RingGeometry(hz.r*.9,hz.r,32),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.1;
  const disc=new THREE.Mesh(new THREE.CircleGeometry(hz.r,28),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide}));disc.rotation.x=-Math.PI/2;disc.position.y=.09;
  const inner=new THREE.Mesh(new THREE.RingGeometry(hz.r*.42,hz.r*.5,24),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));inner.rotation.x=-Math.PI/2;inner.position.y=.1;
  g.add(ring,disc,inner);let obj;
  if(bolt){obj=new THREE.Mesh(new THREE.CylinderGeometry(.18,.5,60,6),new THREE.MeshBasicMaterial({color:col2,transparent:true,opacity:.95}));obj.position.y=30}
  else{obj=new THREE.Mesh(new THREE.DodecahedronGeometry(1.25,0),M(col2));obj.castShadow=false}
  obj.visible=false;g.add(obj);hz.ring=ring;hz.disc=disc;hz.obj=obj;
  hz.anim=(t,dt)=>{const ph=impactPhase(hz,t),on=ph>=0;ring.visible=disc.visible=inner.visible=on;if(!on){obj.visible=false;return}
    const s=ph>=0&&ph<=1?1.4-.4*ph:1;ring.scale.set(s,s,s);inner.scale.set(1+(ph<=1?ph:1)*.0,1,1);disc.material.opacity=ph===2?.75:.12+.28*Math.min(1,Math.max(0,ph));ring.material.opacity=ph===2?1:.55+.4*(Math.floor(t*(4+6*Math.min(1,ph)))%2);
    if(bolt){obj.visible=ph===2;obj.position.y=30}else{obj.visible=ph>=0&&ph<=1||ph===2;obj.position.y=ph===2?.9:(1-ph)*(1-ph)*26+.9;obj.rotation.x=t*4;obj.rotation.z=t*3}}}
/* supports and a visible slab under every raised stretch of road; the slab edge also gives drops a face to fall off */
function deckBuild(def){if(!TR.hasElev)return;const N=TR.N,P=TR.P,T=TR.T,H=TR.H,hw=TR.hw,pal=def.deck||{};const slab=pal.slab||0x59606e,col=pal.col||0x474d5a,cap=pal.cap||0xe8e3d4;
  const SB=new Batch(70).opt({ao:.62,jit:.07});let any=false;
  const cross=new Uint8Array(N);/* samples where another stretch of road passes close underneath: no column there */
  for(let i=0;i<N;i++){if(H[i]<.7)continue;for(let j=0;j<N;j+=2){let d=Math.abs(j-i);if(d>N/2)d=N-d;if(d<45)continue;const dx=P[j].x-P[i].x,dz=P[j].z-P[i].z;if(dx*dx+dz*dz<(hw*2+3)*(hw*2+3)){cross[i]=1;break}}}
  for(let i=0;i<N;i+=2){const h=H[i];if(h<.5)continue;any=true;const p=P[i],ry=Math.atan2(T[i].x,T[i].z);
    const sl=(H[(i+1)%N]-H[(i+N-1)%N])/(2*TR.sp),pr=-Math.atan(sl);SB.at(p.x,0,p.z,ry).box(hw*2+.9,.62,3.3,slab,0,h-.4,0,0,pr);SB.box(hw*2+1.1,.14,3.3,cap,0,h-.06,0,0,pr);
    if(i%10===0&&!cross[i]&&h>1.2){for(const s of[-1,1]){SB.box(.9,h-.7,.9,col,s*(hw-.5),(h-.7)/2,0);SB.box(1.5,.35,1.5,slab,s*(hw-.5),.17,0)}SB.box(hw*2-.2,.5,.9,col,0,h-.95,0)}}
  if(any){const m=SB.mesh(false,.8,0,null);if(m)scene.add(m)}}
function extBuild(def,hi){EXT.zones=[];EXT.haz=[];EXT.on=!!(def.zones&&def.zones.length||def.haz&&def.haz.length||def.elev&&def.elev.length);
  deckBuild(def);zoneBuild(def);hazBuild(def)}
/* ---------- per-frame visuals ---------- */
function extVisual(dt){if(!EXT.on)return;const t=hzT();let laps=[];for(const v of views)if(v.kart)laps.push(Math.max(1,v.kart.lap));if(!laps.length)laps=[1];
  const vis=w=>laps.some(l=>inWin(w,l)),act=z=>laps.some(l=>zoneActive(z,t,l));
  const adv=new Map();
  for(const o of EXT.zones){const ok=vis(o.lap);o.mesh.visible=ok;if(!ok)continue;const a=act(o);o.mat.opacity=o.on?(a?.95:.28):.92;
    if(a&&(o.kind==='conv'||o.kind==='boost'||o.kind==='side'))adv.set(o.tx,Math.min(1.4,Math.abs(o.v||8)/9)*dt*1.5*Math.sign(o.v||1))}
  for(const [tx,sp] of adv)tx.offset.y-=sp;/* a texture shared by several zones moves once per frame */
  for(const h of EXT.haz){const ok=vis(h.lap);h.m.visible=ok;if(ok&&h.anim)h.anim(t,dt)}
  for(const f of EXT.vis)f(t,dt,laps)}

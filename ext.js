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
function zoneFx(k){const o=_zf;o.g=1;o.m=1;o.cx=0;o.cz=0;o.b=0;if(k.onShort||!k.grounded||k.gone)return o;
  if(EXT.wx&&EXT.wx.rain&&inWin(EXT.wx.rain,k.lap))o.g=EXT.wx.grip||.86;/*TRK rain: slightly lower grip on the rainy laps (a ground-only effect, pure function of the lap phase)*/
  if(!EXT.zones.length)return o;
  const mi=k.mi,lat=latOf(k),lap=k.lap,t=hzT();
  for(const z of EXT.zones){if(mi<z.ia||mi>z.ib||lat<z.lo||lat>z.hi||!zoneActive(z,t,lap))continue;
    switch(z.kind){case'conv':o.cx+=TR.T[mi].x*z.v;o.cz+=TR.T[mi].z*z.v;break;case'side':o.cx+=TR.Nn[mi].x*z.v;o.cz+=TR.Nn[mi].z*z.v;break;case'slow':if(z.m<o.m)o.m=z.m;break;case'ice':if(z.g<o.g)o.g=z.g;break;case'boost':o.b=1;break}}
  return o}

/* ---------- timed hazards ---------- */
function armHit(px,pz,dx,dz,len,x,z,r){const ax=x-px,az=z-pz,t=clamp(ax*dx+az*dz,0,len),ex=ax-dx*t,ez=az-dz*t;return ex*ex+ez*ez<r*r}
/* called once per step; only locally simulated karts are tested (the victim's own client decides, like movers and gates) */
function hazTick(){if(!EXT.haz.length)return;const N=TR.N,t=hzT();
  for(const h of EXT.haz){const sh=HIT.hzShapes(h,t);if(!sh.length)continue;/*HIT*/
    for(const k of karts){if(k.gone||k.ctl==='remote'||k.onShort||k.finished)continue;if(!inWin(h.lap,k.lap))continue;let di=k.mi-h.i;if(di>N/2)di-=N;if(di<-N/2)di+=N;if(Math.abs(di)>16)continue;
      const gh=k.gH||0;if(Math.abs(gh-h.h)>2.6)continue;if(!HIT.test(sh,k.x,k.z,k.y-h.h,HIT.harm))continue;/*HIT: the shape is the drawn arm / tram / disc at this clock time; contact point is on it*/
      const msg=h.msg||(h.kind==='bar'?'Barrier arm!':h.kind==='swing'?'Swatted!':h.kind==='spin'?'Chopped by a fan!':'Meteor!');
      if(hitKart(k,msg,h.kind==='bar'?.55:.7)){if(h.kind==='bar'){k.vx*=.3;k.vz*=.3}HIT.spark(h.h,k)}}}}

/*HIT*/ /* ===================================================================================================================
   HIT ZONES (0.13.0-beta). One rule for every collision with a thing that is drawn: the zone IS the drawn footprint, swept by the kart's body radius.
   - A shape is {p:[x0,z0,x1,z1,..] convex polygon} or {c:[x,z],r} (ground disc), plus y0..y1 = the height band it fills (metres above the object's base).
   - Polygons are fitted from the real meshes (HIT.fit: every triangle clipped to the kart's body band 0..KH, convex hull of what is left), so a different skin or a
     GLB model changes the hit zone with it. Moving things keep the fit in their own frame and are posed with the same function that poses the mesh.
   - A kart (centre x,z; feet kh above the object's base; body KH tall) is hit when its centre is closer than a contact radius to the shape:
       harmful things: HIT.harm = .9*KR (a visible overlap of at least 7.5 cm before it counts, never larger than the drawn footprint swept by KR)
       solid things (whiteboard): KR   pickups (boxes, boost pads, run pads): HIT.pick = 1.12*KR (a little generous)
   - Timed hazards are pure functions of the shared clock hzT(): barLift/tramC/swingAng/impactPhase drive BOTH the mesh animation (m2.js) and the shape, no per-frame easing.
   Debug: window.__hit=1 draws every active shape (white = drawn footprint, red/green/orange = the zone a kart centre must enter). Nothing here sends a network message. */
const HIT={KR:KR,KH:1.9,harm:KR*.9,pick:KR*1.12,qx:0,qz:0,cx:0,cz:0,cy:0,BAR_DN:.55,BAR_UP:.35,R:{stomp:4.8,blast:6.3,shred:5.5}};
HIT.hull=function(pts){pts=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const u=[];for(const p of pts){const l=u[u.length-1];if(l&&Math.abs(l[0]-p[0])<1e-6&&Math.abs(l[1]-p[1])<1e-6)continue;u.push(p)}if(u.length<3)return u;
  const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[];for(const p of u){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=1e-9)lo.pop();lo.push(p)}
  const up=[];for(let i=u.length-1;i>=0;i--){const p=u[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=1e-9)up.pop();up.push(p)}lo.pop();up.pop();return lo.concat(up)};
/* distance from (x,z) to a flat convex polygon (0 inside); the nearest point is left in HIT.qx/qz */
HIT.dp=function(p,x,z){const n=p.length>>1;let best=1e18,qx=p[0],qz=p[1],ins=n>=3,sg=0;
  for(let i=0;i<n;i++){const j=i+1===n?0:i+1,ax=p[2*i],az=p[2*i+1],ex=p[2*j]-ax,ez=p[2*j+1]-az,l2=ex*ex+ez*ez;let t=l2>1e-12?((x-ax)*ex+(z-az)*ez)/l2:0;t=t<0?0:t>1?1:t;const cx=ax+ex*t,cz=az+ez*t,d=(x-cx)*(x-cx)+(z-cz)*(z-cz);if(d<best){best=d;qx=cx;qz=cz}
    if(ins){const c=ex*(z-az)-ez*(x-ax);if(c>1e-9||c<-1e-9){const s=c>0?1:-1;if(!sg)sg=s;else if(s!==sg)ins=false}}}
  if(ins){HIT.qx=x;HIT.qz=z;return 0}HIT.qx=qx;HIT.qz=qz;return Math.sqrt(best)};
HIT.ds=function(s,x,z){if(s.c){const dx=x-s.c[0],dz=z-s.c[1],d=Math.hypot(dx,dz);if(d<=s.r){HIT.qx=x;HIT.qz=z;return 0}const u=s.r/d;HIT.qx=s.c[0]+dx*u;HIT.qz=s.c[1]+dz*u;return d-s.r}return HIT.dp(s.p,x,z)};
/* first shape of the list a kart (feet kh above the shape base) touches with contact radius kr; the contact point (on the shape) is left in HIT.cx/cy/cz */
HIT.test=function(L,x,z,kh,kr){for(let i=0;i<L.length;i++){const s=L[i];if(kh>=s.y1||kh+HIT.KH<=s.y0)continue;if(HIT.ds(s,x,z)<kr){HIT.cx=HIT.qx;HIT.cz=HIT.qz;HIT.cy=Math.max(s.y0,Math.min(s.y1,kh+.9));return s}}return null};
/* fit polygons to the meshes under root, in root's own frame (root must be in the scene and posed as it will be at rest) */
HIT.fit=function(root,o){o=o||{};let top=root;while(top.parent&&top.parent!==scene)top=top.parent;top.updateMatrixWorld(true);const _p=new THREE.Vector3(),_q=new THREE.Quaternion(),_s=new THREE.Vector3();root.matrixWorld.decompose(_p,_q,_s);const inv=new THREE.Matrix4().compose(_p,_q,new THREE.Vector3(1,1,1)).invert(),M=new THREE.Matrix4(),out=[],KH=HIT.KH;let reach=0;
  root.traverse(m=>{if(!m.isMesh||!m.geometry||m.visible===false||(o.skip&&o.skip(m)))return;const g=m.geometry,pa=g.attributes.position;if(!pa)return;m.updateMatrixWorld(true);M.multiplyMatrices(inv,m.matrixWorld);
    const ix=g.index,nT=Math.floor((ix?ix.count:pa.count)/3),st=Math.max(1,Math.floor(nT/1500)),pts=[];let y0=1e9,y1=-1e9;const V=i=>new THREE.Vector3().fromBufferAttribute(pa,ix?ix.getX(i):i).applyMatrix4(M);
    for(let t=0;t<nT;t+=st){let poly=[V(t*3),V(t*3+1),V(t*3+2)];
      for(const [bd,ge] of[[0,true],[KH,false]]){const o2=[];for(let i=0;i<poly.length;i++){const A=poly[i],B=poly[(i+1)%poly.length],ia=ge?A.y>=bd:A.y<=bd,ib=ge?B.y>=bd:B.y<=bd;if(ia)o2.push(A);if(ia!==ib){const u=(bd-A.y)/(B.y-A.y);o2.push(new THREE.Vector3(A.x+(B.x-A.x)*u,bd,A.z+(B.z-A.z)*u))}}poly=o2;if(!poly.length)break}
      for(const q of poly){pts.push([q.x,q.z]);if(q.y<y0)y0=q.y;if(q.y>y1)y1=q.y}}
    if(!pts.length)return;const h=HIT.hull(pts);if(!h.length)return;const flat=[];for(const q of h){flat.push(q[0],q[1]);reach=Math.max(reach,Math.hypot(q[0],q[1]))}out.push({p:flat,y0,y1})});
  out.reach=reach;return out};
/* a fit posed at (px,pz) with the mesh's rotation.y = rot (three.js Y rotation): world = pos + R(rot)*local */
HIT.fitHit=function(F,px,pz,rot,x,z,kh,kr){const c=Math.cos(rot),s=Math.sin(rot),dx=x-px,dz=z-pz,lx=c*dx-s*dz,lz=s*dx+c*dz;
  for(let i=0;i<F.length;i++){const f=F[i];if(kh>=f.y1||kh+HIT.KH<=f.y0)continue;if(HIT.dp(f.p,lx,lz)<kr){const qx=HIT.qx,qz=HIT.qz;HIT.cx=px+qx*c+qz*s;HIT.cz=pz-qx*s+qz*c;HIT.cy=Math.max(f.y0,Math.min(f.y1,kh+.9));return true}}return false};
HIT.world=function(F,px,pz,rot,out,dy){const c=Math.cos(rot),s=Math.sin(rot);for(const f of F){const p=[];for(let i=0;i<f.p.length;i+=2){const lx=f.p[i],lz=f.p[i+1];p.push(px+lx*c+lz*s,pz-lx*s+lz*c)}out.push({p,y0:f.y0+(dy||0),y1:f.y1+(dy||0)})}return out};
/* an axis-aligned rectangle in a frame (origin ox,oz; unit axes ax,az for "a" and bx,bz for "b") */
HIT.rect=function(ox,oz,ax,az,bx,bz,a0,a1,b0,b1,y0,y1,out){const P=(a,b)=>[ox+ax*a+bx*b,oz+az*a+bz*b],q=[P(a0,b0),P(a1,b0),P(a1,b1),P(a0,b1)],p=[];for(const v of q)p.push(v[0],v[1]);out.push({p,y0,y1})};

/* ---- timed hazards: the one clock/easing for drawing and hitting ---- */
/* lift of a boom arm: 1 = raised (clear), 0 = lowered (closed). Lowers over BAR_DN s before the closed window, holds for duty*period, rises over BAR_UP s. */
function barLift(h,t){const P=h.period,fr=frac1(t/P+h.phase),dn=HIT.BAR_DN/P,up=HIT.BAR_UP/P;if(fr<h.duty)return 0;if(fr<h.duty+up)return smooth01((fr-h.duty)/up);if(fr>=1-dn)return 1-smooth01((fr-(1-dn))/dn);return 1}
/* tram car: lateral centre c (m from the road centre line) and whether it exists. In from one side during the last 16% of the cycle, parked while closed, out during the next 10% */
function tramC(h,t){const hw=TR.hw,L=hw*2+9,far=L/2+hw+3,fr=frac1(t/h.period+h.phase);if(fr>=.84){const u=(fr-.84)/.16;return{c:-far*(1-smooth01(u)),vis:true}}if(fr<h.duty)return{c:0,vis:true};if(fr<h.duty+.1){const u=(fr-h.duty)/.1;return{c:far*smooth01(u),vis:true}}return{c:0,vis:false}}
HIT.barShapes=function(h,t,o){const hw=TR.hw,bm=h.bm;
  const R=(l0,l1,a0,a1,y0,y1)=>HIT.rect(h.x,h.z,h.nx,h.nz,h.tx,h.tz,l0,l1,a0,a1,y0,y1,o);
  if(bm==='arm'){const lift=barLift(h,t);if(lift>=.999)return;const ph=1.35*lift,c=Math.cos(ph),sn=Math.sin(ph),L=h.armL,s=h.bs,lp=s*h.pivL,n=20;
    for(let j=0;j<n;j++){const w0=L*j/n,w1=L*(j+1)/n,l0=lp-s*w0*c,l1=lp-s*w1*c;R(Math.min(l0,l1),Math.max(l0,l1),-.14,.14,1.5+w0*sn-.15*c,1.5+w1*sn+.15*c)}}
  else if(bm==='curtain'){if(barClosed(h,t))R(-hw,hw,h.ta0,h.ta1,.1,3.5)}
  else if(bm==='car'){const q=tramC(h,t);if(q.vis){const L=hw*2+9;R(q.c-L/2,q.c+L/2,-1.45,1.45,.5,3.3)}}
  else{const y=.9+2.5*barLift(h,t);R(-hw,hw,-.25,.25,y-.25,y+.25)}};
HIT.hzShapes=function(h,t){if(h._ht===t&&h._hs)return h._hs;const o=[];
  if(h.kind==='swing'||h.kind==='spin'){if(h.fit)HIT.world(h.fit,h.x,h.z,-(Math.atan2(h.bz,h.bx)+swingAng(h,t)),o)}
  else if(h.kind==='impact'){if(impactPhase(h,t)===2)o.push({c:[h.x,h.z],r:h.r,y0:0,y1:1.7})}
  else if(h.kind==='bar')HIT.barShapes(h,t,o);
  h._ht=t;h._hs=o;return o};
HIT.hz=(h,t,x,z,kh)=>!!HIT.test(HIT.hzShapes(h,t),x,z,kh,HIT.harm);
/* is a bar hazard solid (low enough to touch a kart) at clock time t? used by the AI */
HIT.barOn=function(h,t){const o=[];HIT.barShapes(h,t,o);for(const s of o)if(s.y0<HIT.KH)return true;return false};
/* the lateral target (m) of the free lane of a boom arm with a gap */
HIT.gapLat=function(h){const hw=TR.hw,s=h.bs,tip=s*(h.pivL-h.armL),a=tip-s*(HIT.harm+.25),b=-s*(hw-.5);return(a+b)/2};
HIT.spark=function(base,k){const x=HIT.cx,y=base+HIT.cy,z=HIT.cz;burst(x,y,z,10,[0xffd23f,0xff7a1a,0xffffff],9);if(k&&k.view&&typeof VFX!=='undefined')VFX.pop('CLONK!',x,y+.6,z,'#ffd23f')};

/* ---- world objects: obstacles, movers, gates, item boxes, boost pads ---- */
HIT.obst=(o,x,z,kh)=>o.fit?HIT.fitHit(o.fit,o.x,o.z,0,x,z,kh,HIT.harm):false;
HIT.mover=(m,x,z,kh)=>m.fit?HIT.fitHit(m.fit,m.x,m.z,m.m.rotation.y,x,z,kh,HIT.harm):false;
HIT.gateShapes=function(g,o){const T=TR.T[g.i],Q=TR.Nn[g.i],hw=TR.hw,s=g.s,P=TR.P[g.i];HIT.rect(P.x,P.z,Q.x,Q.z,T.x,T.z,s>0?.25:-(hw-.05),s>0?hw-.05:-.25,-.07,.07,.73,1.57,o);HIT.rect(P.x,P.z,Q.x,Q.z,T.x,T.z,s>0?0:-.3,s>0?.3:0,-.15,.15,0,2,o);return o};
HIT.gate=function(g,x,z,kh){if(!g.m.children[0].visible)return false;return!!HIT.test(HIT.gateShapes(g,[]),x,z,kh,HIT.harm)};
HIT.boxShape=b=>b._sh||(b._sh=[{c:[b.x,b.z],r:.65,y0:.23,y1:2.07}]);
HIT.box=(b,x,z,kh)=>!!HIT.test(HIT.boxShape(b),x,z,kh,HIT.pick);
HIT.padShape=p=>p._sh||(p._sh=(()=>{const o=[];HIT.rect(p.x,p.z,-p.tz,p.tx,p.tx,p.tz,-1.8,1.8,-3,3,-.1,.6,o);return o})());
HIT.pad=(p,x,z,kh)=>!!HIT.test(HIT.padShape(p),x,z,kh,HIT.pick);
HIT.tpadShape=p=>p._sh||(p._sh=(()=>{const T=TR.T[p.idx],o=[{c:[p.x,p.z],r:2.25,y0:-.1,y1:.6}];HIT.rect(p.x,p.z,T.z,-T.x,T.x,T.z,-1.5,1.5,-2.3,2.3,-.1,.6,o);return o})());
HIT.tpad=(p,x,z,kh)=>!!HIT.test(HIT.tpadShape(p),x,z,kh,HIT.pick);

/* ---- item objects ---- */
HIT.projShapes=function(p,x,z,o){if(!p.fit)return o;HIT.world(p.fit,x,z,p.m.rotation.y,o,.9+(p.type==='audit'?1.3:0));return o};
/* a projectile moves 1 m or so per frame: test the pose now, half a step back and at the previous position */
HIT.proj=function(p,x,z,kh,slim){const kr=HIT.harm*(slim?.82:1),F=p.fit;if(!F)return false;const rot=p.m.rotation.y,py=.9;const lo=[];for(const f of F)lo.push({p:f.p,y0:f.y0+py,y1:f.y1+py});
  for(const q of[0,.5,1]){const px=p.x+(p.px==null?0:(p.px-p.x))*q,pz=p.z+(p.px==null?0:(p.pz-p.z))*q;if(HIT.fitHit(lo,px,pz,rot,x,z,kh,kr))return true}return false};
HIT.pudShape=p=>p._sh||(p._sh=[{c:[p.x,p.z],r:p.kind===1?1.25:1.5,y0:0,y1:.5}]);
HIT.pud=(p,x,z,kh)=>!!HIT.test(HIT.pudShape(p),x,z,kh,HIT.harm);
HIT.wallShape=w=>w._sh||(w._sh=(()=>{const o=[];HIT.rect(w.x,w.z,w.nx,w.nz,w.tx,w.tz,-(w.half+.15),w.half+.15,-.1,.1,.5,2.4,o);return o})());
HIT.wall=(w,x,z,kh)=>!!HIT.test(HIT.wallShape(w),x,z,kh,HIT.KR);
HIT.cloudShape=c=>c._sh||(c._sh=[{c:[c.x,c.z],r:c.R*.85,y0:0,y1:3.2}]);
HIT.cloud=(c,x,z,kh)=>!!HIT.test(HIT.cloudShape(c),x,z,kh,HIT.harm);
/* the visible blast / stomp / shredder rings: one flat ring mesh per effect, radius = the radius the test uses */
HIT.fx=function(x,y,z,r,col,life){if(typeof scene==='undefined'||!scene)return;if(HIT.fxSc!==scene){HIT.fxSc=scene;HIT.fxL=[]}
  const m=new THREE.Mesh(new THREE.RingGeometry(r*.94,r,40),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(x,y+.12,z);m.renderOrder=38;scene.add(m);HIT.fxL.push({m,t:life||.6,T:life||.6})};
HIT.fxTick=function(dt){if(!HIT.fxL)return;for(let i=HIT.fxL.length-1;i>=0;i--){const f=HIT.fxL[i];f.t-=dt;if(f.t<=0){scene.remove(f.m);f.m.geometry.dispose();f.m.material.dispose();HIT.fxL.splice(i,1)}else f.m.material.opacity=.8*f.t/f.T}};

/* ---- debug overlay: window.__hit=1 ---- */
HIT.draw=function(dt){if(!HIT.lines||HIT.lsc!==scene){const g=new THREE.BufferGeometry(),N=9000;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*6),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(N*6),3));
    const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,depthTest:false,transparent:true}));m.frustumCulled=false;m.renderOrder=999;scene.add(m);HIT.lines=m;HIT.lsc=scene;HIT.cap=N}
  const L=HIT.lines,pa=L.geometry.attributes.position.array,ca=L.geometry.attributes.color.array;let n=0;const cap=HIT.cap;
  const seg=(x0,y0,z0,x1,y1,z1,c)=>{if(n>=cap)return;const i=n*6;pa[i]=x0;pa[i+1]=y0;pa[i+2]=z0;pa[i+3]=x1;pa[i+4]=y1;pa[i+5]=z1;ca[i]=ca[i+3]=c[0];ca[i+1]=ca[i+4]=c[1];ca[i+2]=ca[i+5]=c[2];n++};
  const loop=(pts,y,c)=>{for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];seg(a[0],y,a[1],b[0],y,b[1],c)}};
  const circ=(x,z,r,y,c)=>{const pts=[];for(let i=0;i<28;i++)pts.push([x+Math.cos(i/28*6.2832)*r,z+Math.sin(i/28*6.2832)*r]);loop(pts,y,c)};
  /* the swept zone of a polygon: the polygon grown by kr (rounded corners) */
  const swept=(p,kr)=>{const n2=p.length>>1;if(n2<3)return null;let A=0;for(let i=0;i<n2;i++){const j=(i+1)%n2;A+=p[2*i]*p[2*j+1]-p[2*j]*p[2*i+1]}const idx=[];for(let i=0;i<n2;i++)idx.push(i);if(A<0)idx.reverse();
    const out=[];for(let q=0;q<n2;q++){const v=idx[q],pv=idx[(q+n2-1)%n2],nx=idx[(q+1)%n2],e0x=p[2*v]-p[2*pv],e0z=p[2*v+1]-p[2*pv+1],e1x=p[2*nx]-p[2*v],e1z=p[2*nx+1]-p[2*v+1],a0=Math.atan2(-e0x,e0z),a1=Math.atan2(-e1x,e1z);
      /* outward normal of edge (dx,dz) of a CCW polygon is (dz,-dx): angle atan2(-dx,dz) */let d=((a1-a0)%6.2832+6.2832)%6.2832;const st=Math.max(1,Math.ceil(d/.6));for(let s=0;s<=st;s++){const a=a0+d*s/st;out.push([p[2*v]+Math.cos(a)*kr,p[2*v+1]+Math.sin(a)*kr])}}return out};
  const shape=(s,base,kr,col)=>{const y=base+Math.max(.15,Math.min(s.y1,s.y0+.2));if(s.c){circ(s.c[0],s.c[1],s.r,y,[1,1,1]);if(kr)circ(s.c[0],s.c[1],s.r+kr,y,col);return}
    const pts=[];for(let i=0;i<s.p.length;i+=2)pts.push([s.p[i],s.p[i+1]]);loop(pts,y,[1,1,1]);if(kr){const w=swept(s.p,kr);if(w)loop(w,y,col)}};
  const RED=[1,.2,.25],GRN=[.3,1,.4],ORG=[1,.65,.1],CY=[.2,1,1];const t=hzT();
  for(const h of EXT.haz){if(!h.m.visible)continue;for(const s of HIT.hzShapes(h,t))shape(s,h.h,HIT.harm,RED)}
  for(const o of obst){if(o.fly>0||!o.fit)continue;for(const f of HIT.world(o.fit,o.x,o.z,0,[],0))shape(f,o.h||0,HIT.harm,ORG)}
  for(const m of movers){if(!m.fit)continue;for(const f of HIT.world(m.fit,m.x,m.z,m.m.rotation.y,[],0))shape(f,m.h||0,HIT.harm,RED)}
  for(const g of gates){if(!g.m.children[0].visible)continue;for(const s of HIT.gateShapes(g,[]))shape(s,g.h||0,HIT.harm,RED)}
  for(const b of boxes){if(b.t>0)continue;for(const s of HIT.boxShape(b))shape(s,b.h||0,HIT.pick,GRN)}
  for(const p of pads)for(const s of HIT.padShape(p))shape(s,p.h||0,HIT.pick,GRN);
  for(const p of tpads)for(const s of HIT.tpadShape(p))shape(s,p.h||0,HIT.pick,GRN);
  for(const p of projs){const o=[];HIT.projShapes(p,p.x,p.z,o);for(const s of o)shape(s,p.h||0,HIT.harm,RED)}
  for(const p of puddles)for(const s of HIT.pudShape(p))shape(s,p.h||0,HIT.harm,RED);
  for(const w of walls)for(const s of HIT.wallShape(w))shape(s,w.h||0,HIT.KR,ORG);
  for(const c of clouds)for(const s of HIT.cloudShape(c))shape(s,c.h||0,HIT.harm,RED);
  for(const k of karts){if(k.gone)continue;circ(k.x,k.z,HIT.KR,(k.gH||0)+.2,CY)}
  L.geometry.setDrawRange(0,n*2);L.geometry.attributes.position.needsUpdate=true;L.geometry.attributes.color.needsUpdate=true;L.visible=true};
{const _ev=extVisual;extVisual=function(dt){_ev(dt);HIT.fxTick(dt);if(window.__hit)HIT.draw(dt);else if(HIT.lines)HIT.lines.visible=false}}

/* ---------- AI ---------- */
/* slow down for a barrier arm that will be closed when we get there */
function aiBarBrake(k){if(!EXT.haz.length||k.speed<12)return 0;const N=TR.N,sp=TR.sp;for(const h of EXT.haz){if(h.kind!=='bar'||h.bm==='arm')continue;/*HIT: a boom arm leaves a lane (aiHaz steers into it); curtains and trams are timing gates*/if(!inWin(h.lap,k.lap)||Math.abs((k.gH||0)-h.h)>2.6)continue;const di=(h.i-k.mi+N)%N;if(di<2||di>34)continue;const ta=di*sp/Math.max(k.speed,6);
    if(HIT.barOn(h,hzT()+ta)||HIT.barOn(h,hzT()+ta+.35)||HIT.barOn(h,hzT()+ta-.25))return di*sp<42?1:0}return 0}
/* swing / spin arms and strikes: pick a free lane (the arms always leave one) and, for a strike that will land on us, brake. Skill decides how well. Returns lateral target or null. */
function aiHaz(k){if(k.onShort)return null;{const tl=trkAiLat(k);if(tl!=null)return tl}if(!EXT.haz.length)return null;const N=TR.N,hwl=TR.hw-1.45;let lat=null;
  for(const h of EXT.haz){if(!inWin(h.lap,k.lap)||Math.abs((k.gH||0)-h.h)>2.6)continue;if(h.kind==='bar'&&h.bm!=='arm')continue;const di=(h.i-k.mi+N)%N;if(di<2||di>(h.kind==='impact'?34:30))continue;
    const sk=RC.cls!=null&&CLASSES[RC.cls]?CLASSES[RC.cls].sk:.5;if(((k.slot*7+h.i*3)%10)/10>.35+.65*sk)continue;
    if(h.kind==='bar'){const ta=di*TR.sp/Math.max(k.speed,6),T0=hzT();if(HIT.barOn(h,T0+ta)||HIT.barOn(h,T0+ta+.4)||HIT.barOn(h,T0+ta-.3)||barLift(h,T0+ta+.7)<.9)lat=clamp(HIT.gapLat(h),-hwl,hwl)}/*HIT: steer into the free lane at the end of the arm*/
    else if(h.kind==='swing'){lat=-h.side*hwl}
    else if(h.kind==='spin'){const gap=(h.reach||h.len+.6)+.85,s=(k.latC||0)>=h.lat?1:-1;lat=clamp(h.lat+s*(gap+.65),-hwl,hwl);if(Math.abs(lat-h.lat)<gap)lat=clamp(h.lat-s*(gap+.65),-hwl,hwl)}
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
  for(const h of def.haz||[]){const i=Math.floor(h.f*N)%N,side=h.side||1,lat=h.kind==='spin'||h.kind==='impact'?(h.lat||0):h.kind==='bar'?0/*HIT: gates are built round the road centre line; the old lat=side*hw drew every one of them half a road off to one side*/:side*hw,p=P[i],q=Nn[i];
    const hz={kind:h.kind,skin:h.skin||SK[h.kind]||null,label:h.label||'',i,x:p.x+q.x*lat,z:p.z+q.z*lat,h:H[i],tx:T[i].x,tz:T[i].z,nx:q.x,nz:q.z,side,lat:h.lat||0,len:h.len||hw*1.2,amp:h.amp||1.1,period:h.period||3,phase:h.phase||0,duty:h.duty||.25,r:h.r||3.5,warn:1.4,lap:h.lap||null,m:null,anim:null,
      bs:h.kind==='bar'?(EXT.haz.filter(q=>q.kind==='bar').length%2?1:-1):0,bm:null,armL:0,pivL:0,ta0:-.05,ta1:.05,fit:null,reach:0};/*HIT: bs = side of the boom's pivot (alternates), bm = hit model*/
    hz.bx=h.kind==='spin'?hz.nx:-side*hz.nx;hz.bz=h.kind==='spin'?hz.nz:-side*hz.nz;
    const g=new THREE.Group();g.position.set(hz.x,hz.h,hz.z);hz.m=g;scene.add(g);
    const sk=hz.skin&&HSKIN[hz.skin];if(!(sk&&sk(hz,g,def)))hazDefault(hz,g);
    if(hz.kind==='bar'&&!hz.bm)hz.bm='plank';
    if((hz.kind==='swing'||hz.kind==='spin')&&hz.pivot){const pv=hz.pivot,r0=pv.rotation.y;pv.rotation.y=0;hz.fit=HIT.fit(pv);pv.rotation.y=r0;hz.reach=hz.fit.reach}/*HIT: hit zone = the arm meshes themselves*/
    EXT.haz.push(hz)}}
const _hm={};const hmat=(c,e)=>{const k=c+(e?'e':'');return _hm[k]||(_hm[k]=e?MB(c):M(c))};
function stripeTex(c1,c2){return ctex(64,16,(g,w,h)=>{g.fillStyle=c1;g.fillRect(0,0,w,h);g.fillStyle=c2;for(let x=-h;x<w+h;x+=16){g.beginPath();g.moveTo(x,h);g.lineTo(x+8,h);g.lineTo(x+8+h,0);g.lineTo(x+h,0);g.closePath();g.fill()}})}
function hazDefault(hz,g){const hw=TR.hw,st=hz.stripe||(hz.stripe=new THREE.MeshBasicMaterial({map:stripeTex('#ffd23f','#171027')}));
  if(hz.kind==='swing'||hz.kind==='spin'){const pivot=new THREE.Group(),arm=new THREE.Mesh(gBox(hz.len,.5,.6),st);arm.position.set(hz.len/2,.9,0);pivot.add(arm);add(pivot,gBox(.9,.9,.9),hmat(0xff3d5a),hz.len,.9,0);
    if(hz.kind==='spin'){const a2=arm.clone();a2.position.x=-hz.len/2;pivot.add(a2);add(pivot,gBox(.9,.9,.9),hmat(0xff3d5a),-hz.len,.9,0)}
    add(g,gCyl(.55,.7,1.3,12),hmat(0x2b3140),0,.65,0);g.add(pivot);hz.pivot=pivot;
    hz.anim=(t)=>{pivot.rotation.y=-(Math.atan2(hz.bz,hz.bx)+swingAng(hz,t))}}
  else if(hz.kind==='bar'){const bar=new THREE.Mesh(gBox(.5,.5,hw*2),st);bar.position.y=3;g.add(bar);for(const s of[-1,1])add(g,gBox(.8,3.6,.8),hmat(0x2b3140),0,1.8,s*(hw+.5));g.rotation.y=Math.atan2(hz.nx,hz.nz);
    hz.bm='plank';hz.anim=(t)=>{bar.position.y=.9+2.5*barLift(hz,t)}}/*HIT: pure function of the clock, same as the hit shape*/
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
function extBuild(def,hi){EXT.zones=[];EXT.haz=[];EXT.on=!!(def.zones&&def.zones.length||def.haz&&def.haz.length||def.elev&&def.elev.length||def.bounce||def.cannon||def.panels||def.tunnel||def.weather||def.crowd||def.short&&def.short.split);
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

/* ===================================================================================================================
   0.13.0-beta TRACK MECHANICS: bounce pads, launch cannons, collapsing panels, tunnels, weather, crowds, split routes.
   Everything here is a pure function of the shared hazard clock hzT() (= raceT + HZ.off), the kart's lap phase and its own position, so online clients agree
   with no new message: each client simulates only its own kart (bounce / cannon / panel falls are decided on the kart's own client; remote karts just
   show the position / height they send). The art lives in m2.js (m4Build). Hooks into c.js: none, simKart / updateCam are wrapped at the bottom of this file.
   =================================================================================================================== */
/* per-track data (merged into TRACKS at load; ids come from a.js). f = lap fraction, lat = metres across the road (+ = Nn side) */
const TRK_DATA={
 'terminal-velocity':{boxes:[.0329,.2618,.4688,.922],cannon:[{f:.826,to:.905,lat:0,lat1:0,w:4.2,h:7,T:3,label:'BAGGAGE LAUNCHER',col:'#2f9dff'}],crowd:[{f:0,side:0},{f:.905,side:1}]},
 'downtown-dash':{bounce:[{f:.205,lat:-3.4,label:'AWNING'},{f:.205,lat:3.4}],tunnel:[{a:.703,b:.742,label:'HARBOUR TUNNEL',col:0xffb02e,roof:7.2}],weather:{rain:[3,3],grip:.86},crowd:[{f:0,side:0},{f:.668,side:0}],
   /* ZIGZAG ALLEY is now a true split: the old narrow cut is replaced by a second, full-width alley that mirrors the first (west alley = main strand, east alley = second strand) */
   short:{split:true,hw:7,label:'East Alley',board:'EAST ALLEY',mid:[[-89.4,104.6],[-87.8,102.2],[-85.4,100.6],[-85.0,100.0],[-84.0,100.0],[-82.0,99.5],[-80.5,98.0],[-80.0,96.0],[-80.0,49.0],[-80.5,47.0],[-82.0,45.5],[-84.0,45.0],[-85.0,45.0],[-85.4,44.4],[-87.8,42.8],[-89.4,40.4]]}},
 'server-farm':{tunnel:[{a:.797,b:.858,label:'CABLE TUNNEL',col:0x2de2e6,roof:7}],weather:{wind:true},crowd:[{f:0,side:0},{f:.163,side:1}]},
 'topping-out':{bounce:[{f:.808,lat:-3,label:'NET'},{f:.808,lat:3}],weather:{rain:[2,3],grip:.88},crowd:[{f:0,side:0},{f:.578,side:1}]},
 'lunar-lunchbreak':{boxes:[.0057,.369,.795,.8598],cannon:[{f:.700,to:.775,lat:0,lat1:0,w:4.4,h:11,T:2.6,label:'MOON CANNON',col:'#ff9a3c'}],crowd:[{f:0,side:0},{f:.09,side:1}]},
 'cloud-nine-skyway':{panels:[{a:.690,b:.752,lanes:3,rowLen:5,period:8,warn:1.1,duty:[.2,.27,.32],stag:.012,label:'TILE WALK'}],weather:{rain:[3,3],grip:.88,wind:true},crowd:[{f:0,side:1}]}
};
for(const t of TRACKS){const d=TRK_DATA[t.id];if(!d)continue;for(const k in d){if(k==='short'&&t.short)Object.assign(t.short,d.short);else t[k]=d[k]}}

/* ---------- runtime tables (built by trkInit from b.js right after TR/S exist, before the road is built) ---------- */
EXT.bounce=[];EXT.cannon=[];EXT.pf=[];EXT.tun=[];EXT.wx=null;EXT.split=null;
const smooth01=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
function trkInit(def){const N=TR.N,sp=TR.sp,P=TR.P,Nn=TR.Nn,H=TR.H;EXT.wx=def.weather||null;EXT.wind=null;
  EXT.bounce=(def.bounce||[]).map(b=>{const i=Math.floor(b.f*N)%N;return{i,x:P[i].x+Nn[i].x*b.lat,z:P[i].z+Nn[i].z*b.lat,h:H[i],lat:b.lat,vy:b.vy||14,r:2.5,t0:-99,label:b.label||'',ry:Math.atan2(TR.T[i].x,TR.T[i].z)}});
  EXT.cannon=(def.cannon||[]).map(c=>{const i0=Math.floor(c.f*N)%N,i1=Math.floor(c.to*N)%N;return{i0,i1,D:(i1-i0+N)%N,lat:c.lat||0,lat1:c.lat1==null?(c.lat||0):c.lat1,w:c.w||4,h:c.h||8,T:c.T||2,vx:c.vx||31,label:c.label||'CANNON',col:c.col||'#ffd23f',h0:H[i0],t0:-99}});
  EXT.pf=(def.panels||[]).map(p=>{const ia=Math.floor(p.a*N),ib=Math.floor(p.b*N),rows=Math.max(1,Math.round((ib-ia)*sp/(p.rowLen||5)));return{ia,ib,rows,rs:(ib-ia)/rows,lanes:p.lanes||3,lw:TR.hw*2/(p.lanes||3),period:p.period||8,warn:p.warn||1.1,duty:p.duty||[.2,.27,.32],stag:p.stag||.03,phase:p.phase||0,safe:(ia-30+N)%N,label:p.label||''}});
  EXT.tun=(def.tunnel||[]).map(t=>({ia:Math.floor(t.a*N),ib:Math.floor(t.b*N),roof:t.roof||7,col:t.col||0xffb02e,label:t.label||'',mix:0}));
  EXT.split=def.short&&def.short.split?{a:TR.S.a,b:TR.S.b}:null}
/* panel tile state: pure function of the shared clock t, the tile and the kart's lap phase */
function tileU(pf,r,c,t){return frac1(t/pf.period+c/pf.lanes+r*pf.stag+pf.phase)}
function tileGone(pf,r,c,t,ph){return tileU(pf,r,c,t)<pf.duty[ph-1]}
function tileWarn(pf,r,c,t,ph){const u=tileU(pf,r,c,t);return u>=pf.duty[ph-1]&&u>1-pf.warn/pf.period}
function tileOf(pf,mi,lat){if(mi<pf.ia||mi>=pf.ib||Math.abs(lat)>=TR.hw)return null;const r=Math.min(pf.rows-1,Math.floor((mi-pf.ia)/pf.rs)),c=Math.min(pf.lanes-1,Math.max(0,Math.floor((lat+TR.hw)/pf.lw)));return{r,c}}

/* ---------- float-index point on the centre line (cannon flight) ---------- */
const _pf={x:0,z:0,y:0,tx:0,tz:0,nx:0,nz:0};
function pAtF(fi){const N=TR.N;fi=((fi%N)+N)%N;const a=Math.floor(fi),b=(a+1)%N,u=fi-a,P=TR.P,T=TR.T,Nn=TR.Nn,o=_pf;
  o.x=P[a].x+(P[b].x-P[a].x)*u;o.z=P[a].z+(P[b].z-P[a].z)*u;o.y=TR.H[a]+(TR.H[b]-TR.H[a])*u;let tx=T[a].x+(T[b].x-T[a].x)*u,tz=T[a].z+(T[b].z-T[a].z)*u;const l=Math.hypot(tx,tz)||1;o.tx=tx/l;o.tz=tz/l;o.nx=Nn[a].x+(Nn[b].x-Nn[a].x)*u;o.nz=Nn[a].z+(Nn[b].z-Nn[a].z)*u;return o}

/* ---------- per-kart tick (runs after the normal simKart, only for karts this client simulates) ---------- */
function bounceTick(k){if(!k.grounded||k.fall||k.onShort||k.cn||raceT-(k.bnT||-9)<.9)return;
  for(const b of EXT.bounce){const dx=k.x-b.x,dz=k.z-b.z;if(dx*dx+dz*dz>b.r*b.r||Math.abs((k.gH||0)-b.h)>2.5)continue;
    k.grounded=false;k.vy=b.vy*Math.min(k.st.jump,1.12);k.y=(k.gH||0)+.2;k.airT=0;k.bnT=raceT;k.drifting=false;k.dCharge=0;b.t0=raceT;
    if(k.view&&typeof VFX!=='undefined'){VFX.pop('BOING!',k.x,k.y+1.2,k.z,'#7dffd9');VFX.ring(k.x,k.z,4,0x7dffd9)}say(k,'BOING!');ks(k,'pad');return}}
function cannonTick(k,dt){const N=TR.N;
  if(k.cn){const f=k.cn,c=f.c;if(k.grounded||k.fall||k.gone){k.cn=null;return}
    f.t+=dt;const u=Math.min(1,f.t/c.T),fi=c.i0+c.D*u,p=pAtF(fi),lat=f.lat0+(c.lat1-f.lat0)*smooth01(u*1.6),y=p.y+.2+4*c.h*u*(1-u),ox=f.px==null?k.x:f.px,oz=f.pz==null?k.z:f.pz,oy=f.py==null?k.y:f.py;
    k.x=p.x+p.nx*lat;k.z=p.z+p.nz*lat;k.y=y;k.grounded=false;k.airT=Math.max(k.airT,f.t);k.drifting=false;k.dCharge=0;k.fall=0;
    const th=Math.atan2(p.tx,p.tz);k.h+=angd(th,k.h)*Math.min(1,dt*10);const iv=1/Math.max(dt,1e-3);k.vx=(k.x-ox)*iv;k.vz=(k.z-oz)*iv;k.vy=(y-oy)*iv;f.px=k.x;f.pz=k.z;f.py=y;
    if(u>=1){k.cn=null;const v=c.vx;k.vx=p.tx*v;k.vz=p.tz*v;k.vy=-4;k.y=Math.max(p.y+.3,k.y);c.t0=raceT;if(k.view&&typeof VFX!=='undefined')VFX.ring(k.x,k.z,5,0xffd23f)}
    return}
  if(!k.grounded||k.fall||k.onShort||k.speed<9||raceT-(k.cnT||-9)<2.5)return;
  for(const c of EXT.cannon){const di=((k.mi-c.i0)%N+N)%N;if(di>3||Math.abs((k.gH||0)-c.h0)>2.5)continue;const lat=latOf(k);if(Math.abs(lat-c.lat)>c.w)continue;
    k.cn={c,t:0,lat0:lat};k.cnT=raceT;k.grounded=false;k.vy=6;k.airT=0;k.trick=null;k.drifting=false;k.dCharge=0;c.t0=raceT;
    if(k.view&&typeof VFX!=='undefined'){VFX.pop('FWOOMP!',k.x,k.y+1.4,k.z,'#ffd23f');VFX.burst(k.x,1.2,k.z,10,[0xffd23f,0xff7a3a,0xffffff],9)}say(k,c.label+'!');ks(k,'boost');return}}
function panelTick(k){const t=hzT(),ph=phaseOf(k.lap);if(k.pfWas&&!k.fall)k.pfSafe=1;k.pfWas=k.fall>0;/* after a fall the kart crosses the rest of the field on solid tiles (no drop-fall-drop loop) */
  for(const pf of EXT.pf){if(k.pfSafe&&k.mi>=pf.ib&&k.mi<pf.ib+60)k.pfSafe=0;if(k.mi>=pf.ia-30&&k.mi<=pf.ib+10)k.safeI=pf.safe;/* a fall in or just before the field restarts before it, never on a tile that is about to go */
    if(!k.grounded||k.fall||k.onShort||k.pfSafe)continue;const tl=tileOf(pf,k.mi,latOf(k));if(tl&&tileGone(pf,tl.r,tl.c,t,ph)){k.grounded=false;k.vy=0;k.airT=0;k.fall=1;k.drifting=false;say(k,'The floor gave way!')}}}
function trkPost(k){if(k.ctl==='remote'||k.gone)return;if(EXT.cannon.length)cannonTick(k,_trkDt);if(k.cn)return;if(EXT.bounce.length)bounceTick(k);if(EXT.pf.length)panelTick(k)}
let _trkDt=1/60;
{const _sk=simKart;simKart=function(k,dt,inp){_trkDt=dt;_sk(k,dt,inp);if(EXT.on)trkPost(k)}}

/* ---------- AI: pads, cannons, panels, wind, split route. Returns a lateral target (metres) or null ---------- */
function trkAiLat(k){if(!EXT.on||k.view&&!window.__auto)return null;const N=TR.N,sk=RC.cls!=null&&CLASSES[RC.cls]?CLASSES[RC.cls].sk:.5,hwl=TR.hw-1.6;
  if(k.cn)return null;
  /* collapsing panels: pick the lane whose tiles stay solid when we get there (skill decides how carefully) */
  for(const pf of EXT.pf){const di=pf.ia-k.mi;if(di>46||k.mi>=pf.ib)continue;const sp=Math.max(k.speed,8),t=hzT(),ph=phaseOf(k.lap);
    if(((k.slot*7+Math.floor(raceT/3)*3)%10)/10>.9+.1*sk)continue;
    const r0=Math.max(0,Math.floor((k.mi-pf.ia)/pf.rs)),cl=clamp(Math.floor((latOf(k)+TR.hw)/pf.lw),0,pf.lanes-1),dng=[],best={c:-1,s:1e9};
    for(let c=0;c<pf.lanes;c++){let bad=0;for(let r=r0;r<Math.min(pf.rows,r0+7);r++){const m=(pf.ia+r*pf.rs-k.mi)*TR.sp,ta=Math.max(0,m)/sp;for(const q of[-.25,0,.35]){const tt=t+ta+q;bad+=(tileGone(pf,r,c,tt,ph)?3:tileWarn(pf,r,c,tt,ph)?1:0)*(r-r0<3?3:1)}}dng.push(bad)}
    for(let c=0;c<pf.lanes;c++){let sc=dng[c]*10+Math.abs(c-cl)*3;for(let q=Math.min(c,cl)+1;q<Math.max(c,cl);q++){/* lanes we would cross on the way */let cr=0;for(let r=r0;r<Math.min(pf.rows,r0+2);r++)for(const dtq of[0,.5])if(tileGone(pf,r,q,t+dtq,ph))cr+=1;sc+=cr*40}
      if(c===k.pfLane)sc-=6;if(sc<best.s){best.s=sc;best.c=c}}
    if(best.c>=0)k.pfLane=best.c;
    if(best.c>=0)return clamp(-TR.hw+(best.c+.5)*pf.lw,-hwl,hwl)}
  /* wind: lean into an active gust so it carries us toward the middle, not off the edge */
  for(const z of EXT.zones){if(z.kind!=='side'||k.mi<z.ia-24||k.mi>z.ib)continue;const t=hzT(),ta=Math.max(0,z.ia-k.mi)*TR.sp/Math.max(k.speed,8);if(zoneActive(z,t+ta,k.lap)||zoneActive(z,t+ta+.8,k.lap))return clamp(-Math.sign(z.v)*TR.hw*.42,-hwl,hwl)}
  /* cannons and pads: take them when skill and a per-lap roll say so */
  for(let ci=0;ci<EXT.cannon.length;ci++){const c=EXT.cannon[ci],di=((c.i0-k.mi)%N+N)%N;if(di<2||di>34)continue;if(((k.slot*7+k.lap*3+ci*5)%10)/10<.5+.5*sk)return clamp(c.lat,-hwl,hwl)}
  for(let bi=0;bi<EXT.bounce.length;bi++){const b=EXT.bounce[bi],di=((b.i-k.mi)%N+N)%N;if(di<2||di>30)continue;if(((k.slot*5+k.lap*3+Math.floor(b.i/9))%10)/10<.4+.4*sk){let bl=b.lat,bd=1e9;for(const o of EXT.bounce)if(Math.abs(o.i-b.i)<3){const d=Math.abs(o.lat-(k.latC||0));if(d<bd){bd=d;bl=o.lat}}return clamp(bl,-hwl,hwl)}}
  /* split route: each CPU kart commits to one alley per lap before the fork (about half take each) */
  if(EXT.split){const di=((TR.S.a-k.mi)%N+N)%N;if(di>2&&di<40){const S=TR.S,sp=S.P[Math.min(4,S.P.length-1)],sd=((sp.x-TR.P[S.a].x)*TR.Nn[S.a].x+(sp.z-TR.P[S.a].z)*TR.Nn[S.a].z)>0?1:-1,east=((k.slot*3+k.lap*5)%7)<3.5;return clamp((east?sd:-sd)*(TR.hw-2.6),-hwl,hwl)}}
  return null}

/* ---------- camera: flight FOV kick and a roof clamp inside tunnels (wraps updateCam, c.js untouched) ---------- */
function tunAt(x,z,hint){if(!EXT.tun.length)return null;const mi=nearMain(x,z,hint,40);if(nd>TR.hw+3)return null;for(const t of EXT.tun)if(mi>=t.ia-1&&mi<=t.ib+1)return t;return null}
{const _uc=updateCam;updateCam=function(v,dt){_uc(v,dt);if(!EXT.on)return;const k=v.kart,cam=v.cam;
  if(k.cn){cam.fov+=(90-cam.fov)*Math.min(1,dt*7);cam.updateProjectionMatrix()}
  if(EXT.tun.length){const t=tunAt(cam.position.x,cam.position.z,k.mi);if(t&&cam.position.y>(TR.H[k.mi]||0)+t.roof-.55){cam.position.y=(TR.H[k.mi]||0)+t.roof-.55;const fx=Math.sin(v.camH),fz=Math.cos(v.camH),gh=k.gH||0;cam.lookAt(k.x+fx*5,gh+Math.max(k.y-gh,-3)*.6+1.5,k.z+fz*5);if(v.roll)cam.rotateZ(v.roll)}}}}

'use strict';
/* ===== Swivel GP — drivers: original stylised toon characters, built in code =====
   Each driver is one skinned body mesh (clothes as separate volumes standing off the body, sculpted hair, chunky 4-part hands),
   one face mesh (eyes with lids, brows, six mouth shapes; no ink hull so features never blob at distance) and its own ink hull,
   on a 44-bone rig. Bind pose has identity rotations, so every part is modelled directly in its bone's frame; limbs bend through
   blended weights at elbows/knees plus a joint ball. No asset files: nothing to fail loading.
   Pose: per-chair seat anchors (CAST.SEAT) + analytic two-bone IK, blended between scoot / boost / spin / drift / air and the
   gesture overlays v.js writes to m.fx (up, out, slump, flinch, wave, throw, drop, drink, lean, shake, trick, sig ...). */
const CAST={SOLID:[.06,.97]};
(function(){
const T=THREE,V3=(x,y,z)=>new T.Vector3(x||0,y||0,z||0),Q=()=>new T.Quaternion(),cl=(v,a,b)=>v<a?a:v>b?b:v;
const sm=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const M4=(x,y,z,rx,ry,rz,sx,sy,sz)=>new T.Matrix4().compose(V3(x,y,z),Q().setFromEuler(new T.Euler(rx||0,ry||0,rz||0,'YXZ')),V3(sx==null?1:sx,sy==null?(sx==null?1:sx):sy,sz==null?(sx==null?1:sx):sz));

/* ---------- shared texture atlas: white texel for flat parts, Dejevan's loud shirt print, badge ---------- */
CAST.atlas=function(){if(this._at)return this._at;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),INK='#171027';
  g.fillStyle='#fff';g.fillRect(0,0,256,256);
  /* print (v 0..0.5 -> canvas y 128..256): tangerine base, teal palm leaves, sunny dots, cream zigzags */
  g.save();g.beginPath();g.rect(0,128,256,128);g.clip();g.fillStyle='#ff6a3a';g.fillRect(0,128,256,128);
  const R=rng(17);for(let i=0;i<14;i++){const x=(i%7)*38+(i>6?19:4),y=140+(i>6?62:6)+R()*20;
    g.save();g.translate(x,y);g.rotate(R()*6);g.fillStyle='#1fc8b4';g.strokeStyle=INK;g.lineWidth=2.5;g.beginPath();g.ellipse(0,0,14,6,0,0,7);g.fill();g.stroke();g.beginPath();g.moveTo(-12,0);g.lineTo(12,0);g.stroke();g.restore();
    g.fillStyle=i%2?'#ffd23f':'#fff4de';g.beginPath();g.arc(x+18,y+26,5+R()*3,0,7);g.fill();g.lineWidth=2;g.strokeStyle=INK;g.stroke()}
  g.strokeStyle='#fff4de';g.lineWidth=3;for(let r=0;r<3;r++){g.beginPath();for(let x=0;x<=256;x+=10)g.lineTo(x,170+r*40+(x/10%2?5:-5));g.stroke()}g.restore();
  /* badge (u .5..1, v .75..1 -> canvas x 128..256, y 0..64) */
  g.fillStyle='#fffdf2';g.fillRect(128,0,128,64);g.fillStyle='#e8352e';g.fillRect(128,0,128,20);g.fillStyle='#fff';g.font='900 15px Impact,"Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('VISITOR',192,11);
  g.fillStyle=INK;g.font='900 22px Impact,"Arial Black",sans-serif';g.fillText('DEJEVAN',192,42);g.lineWidth=5;g.strokeStyle=INK;g.strokeRect(130,2,124,60);
  /* intern card (u .5..1, v .5..75 -> x 128..256, y 64..128) */
  g.fillStyle='#fffdf2';g.fillRect(128,64,128,64);g.fillStyle='#3a7bff';g.fillRect(128,64,128,22);g.fillStyle='#fff';g.font='900 15px Impact,"Arial Black",sans-serif';g.fillText('INTERN',192,76);g.fillStyle='#c9c2d8';g.fillRect(140,94,30,28);g.fillStyle=INK;g.fillRect(178,98,64,6);g.fillRect(178,110,46,6);g.lineWidth=5;g.strokeStyle=INK;g.strokeRect(130,66,124,60);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;t.keep=1;return this._at=t};
CAST.mat=function(){if(this._m)return this._m;const m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,map:this.atlas(),skinning:true});m.userData.keep=1;return this._m=m};

/* ---------- geometry kit (bone-local; all generated, indexed, smooth) ---------- */
function weld(g){const pa=g.attributes.position,na=g.attributes.normal,m=new Map(),k=i=>Math.round(pa.getX(i)*2e3)+','+Math.round(pa.getY(i)*2e3)+','+Math.round(pa.getZ(i)*2e3);
  for(let i=0;i<pa.count;i++){const q=k(i);let a=m.get(q);if(!a)m.set(q,a=[0,0,0]);a[0]+=na.getX(i);a[1]+=na.getY(i);a[2]+=na.getZ(i)}
  for(let i=0;i<pa.count;i++){const a=m.get(k(i)),l=Math.hypot(a[0],a[1],a[2])||1;na.setXYZ(i,a[0]/l,a[1]/l,a[2]/l)}return g}
/* loft: rings [y, rx, rz, cz, cx] (top to bottom or bottom to top), n around; caps close ends whose radius is 0 automatically */
function loft(R,n,a0,a1){const P=[],U=[],I=[],full=a0==null;a0=a0||0;a1=a1==null?Math.PI*2:a1;const N=n+1;
  R.forEach((r,j)=>{for(let i=0;i<N;i++){const a=a0+(a1-a0)*i/n;P.push((r[4]||0)+Math.sin(a)*r[1],r[0],(r[3]||0)+Math.cos(a)*r[2]);U.push(i/n,j/(R.length-1))}});
  for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){const a=j*N+i,b=a+N;if(R[j][0]>R[j+1][0])I.push(a,b,a+1,a+1,b,b+1);else I.push(a,a+1,b,a+1,b+1,b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return weld(g)}
const sph=(ws,hs)=>new T.SphereGeometry(1,ws,hs);
/* deformable sphere: f(d) -> position */
function blob(ws,hs,f){const g=new T.SphereGeometry(1,ws,hs),pa=g.attributes.position,d=V3();for(let i=0;i<pa.count;i++){d.fromBufferAttribute(pa,i).normalize();const p=f(d);pa.setXYZ(i,p.x,p.y,p.z)}g.computeVertexNormals();return weld(g)}
/* tube through points with radius r(t) and squash */
function tube(pts,r,n,ns,sq){const cu=new T.CatmullRomCurve3(pts),P=[],I=[],U=[];let nx=V3(1,0,0);
  for(let i=0;i<=ns;i++){const t=i/ns,c=cu.getPoint(t),tg=cu.getTangent(t),b=V3().crossVectors(tg,nx);if(b.lengthSq()<1e-4)b.set(0,0,1);b.normalize();const nn=V3().crossVectors(b,tg).normalize(),rr=r(t);
    for(let j=0;j<=n;j++){const a=j/n*Math.PI*2,d=nn.clone().multiplyScalar(Math.cos(a)).addScaledVector(b,Math.sin(a)*(sq||1));P.push(c.x+d.x*rr,c.y+d.y*rr,c.z+d.z*rr);U.push(j/n,t)}}
  for(let i=0;i<ns;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;I.push(a,b,a+1,a+1,b,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return weld(g)}

/* ---------- mesh builder: rigid or two-bone blended skin weights ---------- */
function Bld(bp){this.bp=bp;this.p=[];this.n=[];this.c=[];this.u=[];this.si=[];this.sw=[];this.i=[]}
Bld.prototype.put=function(geo,mtx,bone,col,o){o=o||{};const pa=geo.attributes.position,na=geo.attributes.normal,ua=geo.attributes.uv,base=this.p.length/3,nm=new T.Matrix3().getNormalMatrix(mtx),v=V3(),w=V3(),bp=this.bp[bone],C=typeof col==='number'?lin(col):col;
  for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(mtx);w.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();this.p.push(v.x+bp.x,v.y+bp.y,v.z+bp.z);this.n.push(w.x,w.y,w.z);
    let cc=C;if(o.vc)cc=o.vc(v,w)||C;this.c.push(cc.r,cc.g,cc.b);
    if(o.uv&&ua){const s=o.uv;this.u.push(s[0]+ua.getX(i)*s[2],s[1]+ua.getY(i)*s[3])}else this.u.push(CAST.SOLID[0],CAST.SOLID[1]);
    if(o.wf){const r=o.wf(v);this.si.push(r[0],r[1],0,0);this.sw.push(1-r[2],r[2],0,0)}
    else if(o.bl){const t=sm(o.bl[1],o.bl[2],-v.y);this.si.push(bone,o.bl[0],0,0);this.sw.push(1-t,t,0,0)}
    else{this.si.push(bone,0,0,0);this.sw.push(1,0,0,0)}}
  if(geo.index){const ix=geo.index.array;for(let i=0;i<ix.length;i++)this.i.push(ix[i]+base)}else for(let i=0;i<pa.count;i++)this.i.push(base+i)};
Bld.prototype.geo=function(){if(!this.i.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.sw,4));g.setIndex(this.i.length>65535?new T.Uint32BufferAttribute(this.i,1):new T.Uint16BufferAttribute(this.i,1));
  g.boundingSphere=new T.Sphere(V3(0,.15,.15),1.25);g.boundingBox=new T.Box3(V3(-1,-1,-1),V3(1,1.4,1.4));return g};

/* ---------- the cast: original designs (colours, build, outfit, hair, face) ---------- */
CAST.STY={};/* 0.12.0-cast: the old seven designs were removed with the old roster; the code-built fallback for the new cast derives its look from the DRIVERS palette fields (shirt, pants, hair, skin, style, accessories) */
/* 0.12.x-cast v3: per-driver fallback looks (right main colours + one identifying shape each, matching the kit's rear-view hooks).
   Merged over the generic palette look below, so a missing key can never break the build; topC always follows dr.shirt (Outfit). */
CAST.STY={
 bdog:{hairS:'short',hair:0x2a1d16,skin:0xe7c0a0,top:'shirt',top2:0xf6f6f2,shirt0:0xf6f6f2,sleeve:'long',sleeveC:0x1d1f22,pants:0x23324f,glasses:0x3a3e46,beard:0x3d2c21,hat:'plunger',hatC:0xd02a35,hat2:0xd8a764},
 jordan:{hair:0x1f1612,skin:0xdcab88,top:'tee',shirt0:0x1b1b20,sleeve:'short',pants:0x2e4872,beard:0x22180f,hat:'cone',hatC:0xff4fa0,hat2:0xffd23a},
 ben:{top:'tee',shirt0:0xd9ef6a,sleeve:'short',hairS:'pony',hair:0x221813,skin:0xecc7a6,pants:0x8fb1d6,beard:0x2a1d15},
 hassan:{top:'shirt',top2:0x27473a,shirt0:0x1b3326,pants:0x1b3326,sleeve:'long',hairS:'short',skin:0xdcab88,hat:'wrap',hatC:0x2b2f8e,hat2:0x3c43b4},
 evan:{top:'tee',shirt0:0xf4f4f0,sleeve:'short',hat:'capB',hatC:0xd62b2b,hat2:0xb52222,hair:0xa8622c,beard:0xb0602a,skin:0xf0c6a6,pants:0xc9b48a,badge:0},
 coulton:{top:'hoodie',top2:0x9a9ea4,shirt0:0x75787f,sleeve:'long',sleeveC:0x55585f,hat:'cap',hatC:0x18181c,hat2:0x18181c,whale:0x2fb6ff,pants:0x1e2433},
 zero:{top:'polo',top2:0xf5c431,sleeve:'short',hairS:'spiky',hair:0x8a3cff,headset:0xd22b2b},
 vessey:{top:'tee',shirt0:0x1d1d23,sleeve:'long',hair:0xe9d28e,skin:0xf1d0b2,pants:0x5e7a3e,glasses:0xd7ae4f},
 taylor:{top:'shirt',top2:0xf4f2ea,sleeve:'short',hat:'cap',hatC:0x26375e,hat2:0xf6f3ea,mullet:0x7a5232},
 yakob:{top:'bomber',top2:0xffd23a,sleeve:'long',hat:'beanie',hatC:0xffd23a,hat2:0xe23a8a},
 spinny:{top:'shirt',top2:0xc4c4c0,sleeve:'long',hairS:'short',hair:0xb8b8b4,iris:0x9d9d9b},
 alex:{top:'blazer',top2:0xf0f0ec,brooch:0x4d6bff,sleeve:'long',hat:'fedora',hatC:0x24262e,hat2:0x4d6bff,glasses:0x15151a},
 michael:{top:'tee',shirt0:0x1c1c22,sleeve:'long',hairS:'tousled',hair:0x3b2616,skin:0xeccbb0,pants:0x2a2a30,hat:'mask',hatC:0xf1ece0},
 mason:{top:'shirt',top2:0xf2efe6,sleeve:'short',hairS:'short',sweater:0xe0a82a}};
CAST.sty=function(dr){const ov=(dr&&(this.STY[dr.id]||this.STY[dr.name]))||null;const b=this.sty0(dr);if(ov)for(const k in ov)if(ov[k]!=null&&k!=='topC')b[k]=ov[k];
  /* v4: the default top colour of the photographed drivers lives in STY.shirt0; an equipped Outfit (dr.shirt differs from the DRIVERS entry) still wins */
  if(ov&&ov.shirt0!=null){let d0=null;try{d0=typeof DRIVERS!=='undefined'&&DRIVERS.find(x=>x.id===dr.id)}catch(e){}if(!d0||dr.shirt==null||dr.shirt===d0.shirt)b.topC=ov.shirt0}return b};
CAST.sty0=function(dr){
  return{H:1,sw:1,hw:1,hs:1,jaw:.22,top:'shirt',topC:dr.shirt||0x4a6fa5,top2:0xfff4de,sleeve:'short',pants:dr.pants||0x2b3140,shoe:0x222228,sole:0xfff4de,hair:dr.hair||0x2a1a14,hairS:{pony:'pony',spiky:'spiky',bob:'bob',bun:'bun',hardhat:'hardhat',tousled:'tousled'}[dr.style]||'short',eyes:[.027,.034],iris:0x2a1a10,brow:[0,0],mouth:0,lid:.1,sig:'guns',glasses:dr.glasses?0x23232b:0,beard:dr.beard?(dr.hair||0x2a1a14):0,headset:dr.headset?0x23d5c2:0,badge:dr.badge?1:0,watch:dr.watch?0xffc93a:0,tie:0,scrunch:dr.acc||0xe0527a}};

/* rig: [name, parent, x, y, z] (identity rotations at bind) */
function rigDef(s){const H=s.H,sw=s.sw,hw=s.hw,L=[['hips',null,0,0,0],['spine','hips',0,.09*H,0],['chest','spine',0,.11*H,0],['neck','chest',0,.17*H,-.008],['head','neck',0,.075*H,.008]];
  for(const[sd,x]of[['L',1],['R',-1]]){L.push(['sh'+sd,'chest',x*.165*sw,.125*H,-.004],['el'+sd,'sh'+sd,0,-.23*H,0],['wr'+sd,'el'+sd,0,-.215*H,0],['fi'+sd,'wr'+sd,0,-.07,-.012],['ix'+sd,'wr'+sd,0,-.07,.026],['tb'+sd,'wr'+sd,-x*.01,-.02,.032],
    ['hp'+sd,'hips',x*.092*hw,-.03,0],['kn'+sd,'hp'+sd,0,-.44*H,0],['an'+sd,'kn'+sd,0,-.47*H,0])}
  L.push(['hair1','head',0,0,0],['hair2','hair1',0,0,0],['hang','chest',0,.12*H,.1],['prop','wrR',0,-.06,.02]);
  return L}
CAST.MOUTHS=['smile','grin','O','grit','smirk','frown'];

CAST.build=function(dr,ch,lo){
  const s=this.sty(dr),q=lo?.36:.76,hs=s.hs,H=s.H,def=rigDef(s),bi={},bones=[],bp=[];
  /* extra face bones depend on head geometry */
  const hc=V3(0,.14*hs,.012),ax=.138*hs,ay=.152*hs,az=.135*hs,jaw=s.jaw;
  const headPt=(d,k)=>{const p=V3(d.x*ax*k,d.y*ay*k,d.z*az*k);if(p.y<0){const t=-p.y/(ay*k);p.x*=1-jaw*t*t;p.z*=1+.12*t-.16*t*t;p.z+=.014*t*k}return p.add(hc)};
  const surf=(x,y,o)=>{const yy=y/ay;let xx=x;if(yy<0)xx=x/(1-jaw*yy*yy);const zz=Math.sqrt(Math.max(.02,1-(xx/ax)*(xx/ax)-yy*yy))*az*(yy<0?1-.12*yy-.16*yy*yy:1)+(yy<0?-.014*yy:0);
    const nrm=V3(xx/(ax*ax),yy/ay/ay*ay/ay,zz/(az*az)).normalize();return{p:V3(x,y,zz).add(hc).addScaledVector(nrm,o||0),n:nrm}};
  const fw=s.beard?.016:0,ey=-.004*hs+(s.eyeY||0),ex=.052*hs,my=-.078*hs;
  const eL=surf(ex,ey,.002),eR=surf(-ex,ey,.002),bL=surf(ex*.98,ey+.058*hs,.004),bR=surf(-ex*.98,ey+.058*hs,.004),mo=surf(0,my,.004+fw);
  /* features face the front more than the surface does, so they read from cameras above face height */
  for(const f of[eL,eR])f.n.lerp(V3(0,0,1),.25).normalize();for(const f of[bL,bR])f.n.lerp(V3(0,.2,1).normalize(),.35).normalize();mo.n.lerp(V3(0,.15,1).normalize(),.6).normalize();mo.p.z+=.004;
  const fb=[['eyL','head',eL.p],['eyR','head',eR.p],['puL','eyL',null],['puR','eyR',null],['lidL','eyL',null],['lidR','eyR',null],['brL','head',bL.p],['brR','head',bR.p]];
  CAST.MOUTHS.forEach((m,i)=>fb.push(['m'+i,'head',mo.p]));
  for(const d of def){bi[d[0]]=bones.length;const b=new T.Bone();b.name=d[0];bones.push(b);b.position.set(d[2],d[3],d[4]);if(d[1])bones[bi[d[1]]].add(b)}
  for(const d of fb){bi[d[0]]=bones.length;const b=new T.Bone();b.name=d[0];bones.push(b);if(d[2])b.position.copy(d[2]);bones[bi[d[1]]].add(b)}
  /* hair pivots / hangers */
  const pony=s.hairS==='pony',bun=s.hairS==='bun';
  if(pony){bones[bi.hair1].position.set(0,hc.y+.115*hs,hc.z-.12*hs);bones[bi.hair2].position.set(0,-.12,-.035)}
  else if(bun){bones[bi.hair1].position.set(0,hc.y+.15*hs,hc.z-.07*hs);bones[bi.hair2].position.set(0,.04,0)}
  else{bones[bi.hair1].position.copy(hc);bones[bi.hair2].position.set(0,0,0)}
  const root=new T.Group();root.add(bones[0]);root.updateMatrixWorld(true);
  bones.forEach((b,i)=>{const w=V3();b.getWorldPosition(w);bp[i]=w});
  const inv=bp.map(p=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z)),skel=new T.Skeleton(bones,inv);
  const B=new Bld(bp),F=new Bld(bp),HB=new Bld(bp),b=n=>bi[n];
  /* pass 1 builds the body + face; pass 2 rebuilds the big shapes coarser for the ink hull */
  let A,Fc,N;
  const pass=(qq,hull)=>{N=k=>Math.max(hull?4:5,Math.round(k*qq));A=hull?(geo,mtx,bone,col,o)=>{if(!(o&&o.nh))HB.put(geo,mtx,b(bone),col,o)}:(geo,mtx,bone,col,o)=>B.put(geo,mtx,b(bone),col,o);Fc=hull?()=>{}:(geo,mtx,bone,col,o)=>F.put(geo,mtx,b(bone),col,o);parts()};
  const parts=()=>{
  const SK=s.skin||dr.skin,skC=lin(SK),dark=(c,k)=>lin(c).multiplyScalar(k),SKD=dark(SK,.82),PAT=s.top==='print'?[0,0,1,.5]:null;
  /* ---- torso (hips / spine / chest blend) ---- */
  const tw=(v)=>{const y=v.y;if(y<.05)return[b('hips'),b('spine'),sm(-.02,.1,y)*.0];if(y<.13)return[b('hips'),b('spine'),sm(.03,.13,y)];if(y<.19)return[b('spine'),b('chest'),0];return[b('spine'),b('chest'),sm(.17,.26,y)]};
  const sw=s.sw,bu=s.bust||0,be=s.belly?1:0,TN=N(18);
  const torsoR=(k,cut)=>{k=k||0;return[[-.075,.158+k,.118+k,be*.035],[-.06,.16+k,.12+k,be*.04],[.0,.153+k+be*.03,.116+k+be*.04,be*.06],[.08,.148+k+be*.035,.112+k+be*.05,.004+be*.06],[.16,.158*sw+k+be*.015,.118+k+bu*.012+be*.03,.012+bu*.012+be*.03],[.24,.172*sw+k,.122+k+bu*.02,.012+bu*.016],[.3,.176*sw+k,.118+k,.006],[.335,.165*sw+k,.105+k,-.004],[.36,.135*sw+k,.088+k,-.008],[.378,.085+k,.062+k,-.008],[.385,.05,.045,-.008]].slice(0,cut||11)};
  const closeB=R=>R.concat([[R[R.length-1][0]+.002,.0,.0,R[R.length-1][3]]]);
  const topC=s.topC,pat=PAT?{uv:PAT}:{};
  A(loft([[-.08,0,0,be*.03]].concat(torsoR()),TN),new T.Matrix4(),'hips',topC,Object.assign({wf:tw},pat));
  /* pelvis / trousers seat */
  const PC=s.pants;A(loft([[.06,.145,.108,be*.03],[.0,.155,.118,be*.03],[-.05,.158,.12,.0],[-.08,.135,.105,0],[-.095,.07,.06,0],[-.1,0,0,0]],TN),new T.Matrix4(),'hips',PC);
  /* outfit layers on the chest */
  const chestM=(x,y,z,rx,ry,rz,sx,sy,sz)=>M4(x,y-.2*H,z,rx,ry,rz,sx,sy,sz);
  const T2=s.top2;
  if(s.top==='shirt'||s.top==='print'||s.top==='polo'||s.top==='work'){
    /* collar points + placket */
    const cc=s.top==='shirt'?T2:topC,cuv=s.top==='print'?pat:{};
    for(const x of[-1,1])A(new T.BoxGeometry(.07,.012,.06),chestM(x*.045,.375,.06,-.6,x*.5,x*.35),'chest',cc,Object.assign({nh:1},cuv));
    A(new T.BoxGeometry(.024,.2,.01),chestM(0,.22,.118+bu*.02,-.06,0,0),'chest',s.top==='print'?0xfff4de:dark(topC,.82),{nh:1});
    if(s.top==='print'){A(loft([[.39,.065,.05,.0],[.33,.08,.062,.012],[.29,.03,.03,.06]],N(10)),new T.Matrix4(),'chest',0xfff4de,{nh:1})}}
  if(s.pens){A(new T.BoxGeometry(.06,.05,.008),chestM(.07,.25,.122+bu*.02,-.08,.1,0),'chest',dark(topC,.82),{nh:1});for(let i=0;i<2;i++)A(new T.CylinderGeometry(.006,.006,.06,5),chestM(.055+i*.018,.285,.124+bu*.02,-.08,0,0),'chest',i?0xe0353f:0x171027,{nh:1})}
  if(s.top==='hoodie'){/* hood lump behind the neck, kangaroo pocket, drawstrings */
    A(new T.TorusGeometry(.085,.042,N(8),N(14),Math.PI*1.25),chestM(0,.385,-.045,Math.PI/2+.35,0,Math.PI*-.125*0+Math.PI*.375*0,1.1,1,.8),'chest',T2);
    A(loft([[.0,.11,.03,.105+be*.03],[.06,.12,.032,.108],[.1,.1,.028,.105]],N(12),-1.1,1.1),new T.Matrix4(),'spine',T2,{nh:0});
    for(const x of[-1,1])A(new T.CylinderGeometry(.006,.005,.12,5),chestM(x*.03,.31,.123,-.15,0,x*.05),'chest',0xfff4de,{nh:1})}
  if(s.top==='blazer'){/* blouse V, lapels, brooch */
    A(new T.CylinderGeometry(.075,.012,.17,3,1),chestM(0,.3,.106,-.12,Math.PI,0,1,1,.35),'chest',T2,{nh:1});
    for(const x of[-1,1]){A(new T.BoxGeometry(.06,.2,.018),chestM(x*.062,.285,.118,-.14,x*-.25,x*-.38),'chest',dark(topC,.68))}
    A(sph(8,6),chestM(.075,.27,.13,0,0,0,.016,.016,.01),'chest',s.brooch,{nh:1});
}
  if(s.top==='bomber'){/* roll neck, ribbed hem, zip */
    A(loft([[.43,.06,.055,0],[.37,.074,.068,0],[.35,.08,.07,0]],N(14)),new T.Matrix4(),'chest',T2);
    A(loft([[-.03,.165*1.0,.125,0],[-.075,.162,.122,0],[-.09,.15,.112,0],[-.092,0,0,0]],TN),new T.Matrix4(),'hips',T2,{wf:tw});
    A(new T.BoxGeometry(.012,.3,.01),chestM(0,.19,.122+bu*.02,-.04,0,0),'chest',T2,{nh:1})}
  if(s.vest){/* hi-vis vest: shell over the shirt, two reflective bands, orange trim */
    const vR=torsoR(.012).slice(0,8).map(r=>r.slice());vR[0][0]=-.04;vR[vR.length-1][1]*=.85;vR.unshift([-.045,0,0,.04]);A(loft(vR,TN),new T.Matrix4(),'hips',s.vest,{wf:tw});
    for(const y of[.06,.17])A(loft([[y+.022,.16*sw*(y>.1?1.02:1)+.02,.128+.02,.055],[y-.022,.16*sw*(y>.1?1.02:1)+.02,.128+.02,.055]],TN),new T.Matrix4(),'hips',0xe8eef2,{wf:tw,nh:1});
    A(new T.BoxGeometry(.014,.32,.012),chestM(0,.16,.18,0,0,0),'chest',0xff8a1f,{nh:1});
    A(loft([[.0,.08,.03,.18],[.09,.08,.03,.17]],N(8),-.9,.9),new T.Matrix4(),'spine',0xff8a1f,{nh:1})}
  if(s.top==='polo'||s.top==='work'){const cc=s.top==='polo'?T2:topC;A(loft([[.4,.07,.056,0],[.37,.085,.07,.008],[.355,.088,.072,.008]],N(14)),new T.Matrix4(),'chest',cc)}
  /* neck */
  A(loft([[-.01,.052,.048,0],[.09,.049,.045,.004],[.13,.046,.042,.006]],N(10)),new T.Matrix4(),'neck',SK);
  /* ---- arms ---- */
  const SL=s.sleeveC||topC,cuff=s.cuff||SL;
  for(const[sd,x]of[['L',1],['R',-1]]){const sh='sh'+sd,el='el'+sd,wr='wr'+sd,au=.23*H,af=.215*H;
    A(sph(N(12),N(9)),M4(0,-.005,0,0,0,0,s.top==='blazer'?.082:.072,.072,.072),sh,SL,pat);
    if(s.sleeve==='long'){A(loft([[.0,.068,.068],[-.1,.064,.062],[-.2,.058,.056],[-au-.06,.054,.052],[-au-af+.03,.05,.05],[-au-af+.015,.056,.056]],N(12)),new T.Matrix4(),sh,SL,Object.assign({bl:[b(el),au-.05,au+.05]},pat));
      A(sph(N(10),N(8)),M4(0,-au,0,0,0,0,.055,.055,.055),sh,SL,pat);
      A(loft([[-au-af+.03,.057,.057],[-au-af,.058,.058],[-au-af-.008,.052,.052]],N(12)),new T.Matrix4(),sh,cuff,{bl:[b(el),au-.05,au+.05]})}
    else{A(loft([[.0,.072,.072],[-.07,.071,.069],[-.13,.077,.075],[-.135,.07,.068]],N(12)),new T.Matrix4(),sh,SL,pat);
      A(loft([[-.03,.047,.047],[-.2,.044,.044],[-au-.05,.041,.041],[-au-af+.03,.034,.034],[-au-af,.032,.032]],N(10)),new T.Matrix4(),sh,SK,{bl:[b(el),au-.045,au+.045]});
      A(sph(N(9),N(7)),M4(0,-au,0,0,0,0,.043,.043,.043),sh,SK)}
    /* chunky hand: palm, 3-finger block, index, thumb (gloves for Lou) */
    const HC=s.gloves||SK;
    A(sph(N(12),N(9)),M4(-x*.002,-.038,0,0,0,0,.029,.047,.044),wr,HC);
    A(sph(N(10),N(8)),M4(0,-.026,0,0,0,0,.024,.04,.031),'fi'+sd,HC);
    A(sph(N(9),N(7)),M4(0,-.028,0,0,0,0,.02,.04,.016),'ix'+sd,HC,{nh:1});
    A(sph(N(9),N(7)),M4(0,-.022,.008,.55,0,0,.022,.04,.021),'tb'+sd,HC,{nh:1});
    if(s.gloves)A(loft([[.004,.04,.05],[-.025,.04,.05]],N(10)),new T.Matrix4(),wr,dark(s.gloves,.8),{nh:1});
    if(s.watch&&x>0){A(loft([[.0,.043,.043],[-.028,.043,.043]],N(12)),M4(0,-au-af+.035,0),sh,0x171027,{bl:[b(el),au-.05,au+.05],nh:1});A(new T.CylinderGeometry(.026,.026,.02,N(12)),M4(0,-au-af+.022,.0,0,0,Math.PI/2+0,1,1,1).premultiply(M4(.04,0,0)),sh,s.watch,{bl:[b(el),au-.05,au+.05],nh:1})}
  }
  /* ---- legs ---- */
  for(const[sd,x]of[['L',1],['R',-1]]){const hp='hp'+sd,kn='kn'+sd,an='an'+sd,lt=.44*H,ls=.47*H,wide=s.wide?1.25:1,PCd=PC;
    if(s.shorts){A(loft([[.07,.088,.088],[0,.087,.087],[-.16,.082,.08],[-.22,.086,.084],[-.225,.06,.06]],N(14)),new T.Matrix4(),hp,PCd);
      A(loft([[-.12,.064,.064],[-lt+.04,.052,.052],[-lt-.08,.05,.05],[-lt-ls+.14,.042,.042],[-lt-ls+.02,.04,.04]],N(10)),new T.Matrix4(),hp,SK,{bl:[b(kn),lt-.05,lt+.05]});
      A(sph(N(10),N(8)),M4(0,-lt,0,0,0,0,.054,.054,.054),hp,SK);
      A(loft([[-lt-ls+.16,.046,.046],[-lt-ls+.02,.045,.045]],N(10)),new T.Matrix4(),hp,s.sock,{bl:[b(kn),lt-.05,lt+.05],nh:1});
      A(loft([[-lt-ls+.16,.047,.047],[-lt-ls+.135,.047,.047]],N(10)),new T.Matrix4(),hp,0x3a7bff,{bl:[b(kn),lt-.05,lt+.05],nh:1})}
    else{A(loft([[.07,.088,.088],[0,.088,.088],[-.2,.076,.074],[-lt+.04,.066,.066],[-lt-.06,.062,.062],[-lt-ls*.6,.058*wide,.058*wide],[-lt-ls+.035,.064*wide,.064*wide],[-lt-ls+.03,.05,.05]],N(14)),new T.Matrix4(),hp,PCd,{bl:[b(kn),lt-.06,lt+.06]});
      A(sph(N(11),N(8)),M4(0,-lt,0,0,0,0,.066,.066,.066),hp,PCd)}
    /* shoe */
    const SH=s.shoe,SO=s.sole;
    if(s.heel){A(sph(N(12),N(8)),M4(0,-.04,.05,0,0,0,.042,.04,.1),an,SH);A(new T.BoxGeometry(.03,.06,.03),M4(0,-.06,-.03),an,SO,{nh:1});A(new T.BoxGeometry(.08,.012,.15),M4(0,-.076,.06),an,SO,{nh:1})}
    else{const big=s.top==='work'?1.12:1;A(rbox(.1*big,.075*big,.2*big,.032),M4(0,-.035,.045),an,SH);A(sph(N(10),N(7)),M4(0,-.04,.12*big,0,0,0,.05*big,.04*big,.05*big),an,SH);A(rbox(.108*big,.022,.215*big,.01),M4(0,-.07,.048),an,SO,{nh:1});
      if(!s.shorts)A(loft([[.0,.05,.05],[-.02,.052,.052]],N(10)),new T.Matrix4(),an,SH,{nh:1})}
  }
  /* ---- head ---- */
  A(blob(N(26),N(18),d=>headPt(d,1)),new T.Matrix4(),'head',SK);
  for(const x of[-1,1])A(sph(N(9),N(7)),M4(x*.135*hs,hc.y+.0,hc.z-.01,0,0,0,.022,.036,.03),'head',SK,{nh:1});
  A(sph(N(10),N(7)),(()=>{const n=surf(0,-.03*hs,.0);return M4(n.p.x,n.p.y,n.p.z,0,0,0,.022*(s.nose||1),.02,.024)})(),'head',SKD,{nh:1});
  /* ---- hair ---- */
  const HC=s.hair,el=d=>Math.asin(cl(d.y,-1,1)),azm=d=>Math.atan2(d.x,d.z);
  const hR=d=>headPt(d,1).sub(hc).length();
  const shell=(cover,th,res)=>blob(N(res||30),N((res||30)*.7),d=>{const c=cover(d),t=th(d),r=hR(d);return d.clone().multiplyScalar(c>0?r*(1+.02*c)+Math.max(0,t)*c-(1-c)*.02:r*.9).add(hc)});
  const line=(d,f,sd,bk)=>{const a=Math.abs(azm(d))/Math.PI,c=Math.cos(azm(d));return c>0?sd+(f-sd)*Math.pow(c,1.2):sd+(bk-sd)*Math.pow(-c,1)};
  const cov=(f,sd,bk,soft)=>d=>sm(-(soft||.06),.02,el(d)-line(d,f,sd,bk));
  const hst=s.hairS;
  if(hst==='pony'){const side=d=>d.x>0?.06:-.04;
    A(shell(d=>cov(.62+side(d)*1.6,-.05,-.35)(d),d=>.02+.012*sm(.3,1,el(d))+.02*sm(.1,.5,d.x)*sm(.2,.8,el(d))*sm(0,.6,d.z)),new T.Matrix4(),'head',HC);
    /* side-swept fringe from a deep part */
    A(blob(N(14),N(9),d=>V3(d.x*.1,d.y*.04,d.z*.06)),M4(hc.x+.045*hs,hc.y+.1*hs,hc.z+.095*hs,-.55,.35,-.42),'head',HC);
    /* ponytail in two blended links */
    const pt=[V3(0,0,0),V3(0,-.01,-.04),V3(0,-.07,-.065),V3(0,-.14,-.062),V3(0,-.22,-.04),V3(0,-.28,-.01)];
    A(tube(pt,t=>.036*(1-.75*t)*(1+.45*Math.sin(Math.min(1,t*1.6)*3.1)),N(10),N(14),.8),new T.Matrix4(),'hair1',HC,{bl:[b('hair2'),.08,.16]});
    A(new T.TorusGeometry(.03,.012,N(6),N(12)),M4(0,-.004,-.03,.6,0,0),'hair1',s.scrunch,{nh:1})}
  else if(hst==='spiky'){A(shell(cov(.45,-.12,-.4),d=>.018+.012*sm(0,1,el(d))),new T.Matrix4(),'head',HC);
    const R=rng(11);for(let i=0;i<19;i++){const row=i<7?0:i<13?1:2,k=row===0?i:row===1?i-7:i-13,n=[7,6,6][row],a=(k/(n-1)-.5)*[1.9,2.4,2.6][row],e=[.95,.6,.2][row],d=V3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)+[.25,-.3,-.8][row]).normalize(),base=headPt(d,1.0),
      dir=d.clone().add(V3(0,.5,-.55-row*.1)).normalize(),L=(.075+R()*.03)*(row===0?1.15:1),c=new T.ConeGeometry(.032,L,N(6),1);c.translate(0,L/2,0);
      A(c,new T.Matrix4().compose(base,Q().setFromUnitVectors(V3(0,1,0),dir),V3(1,1,.7)),'head',HC)}}
  else if(hst==='short'){A(shell(cov(.48,-.1,-.4),d=>.014+.02*sm(.4,.9,d.z)*sm(.6,1.1,el(d))+.008*sm(.4,1,el(d))),new T.Matrix4(),'head',HC)}
  else if(hst==='tousled'){A(shell(cov(.42,-.08,-.38),d=>.032+.016*Math.sin(d.x*14+d.z*5)*Math.sin(d.y*9+d.x*3)+.016*sm(.3,1,el(d))),new T.Matrix4(),'head',HC);
    const R=rng(5);for(let i=0;i<7;i++){const a=-1.1+i*.37+R()*.1,e=.55+R()*.25,d=V3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)),p=headPt(d,1.12);
      A(sph(N(9),N(7)),new T.Matrix4().compose(p,Q().setFromUnitVectors(V3(0,1,0),d.clone().add(V3(0,0,.6)).normalize()),V3(.045,.03,.04)),'head',HC,{nh:i%2})}}
  else if(hst==='bob'){/* silver bob: helmet that hangs to the jaw with a clean cut, deep side part, swoop over one brow */
    A(blob(N(32),N(24),d=>{const e=el(d),a=azm(d),c=Math.cos(a),r0=hR(d);const front=c>.2?sm(.2,.55,c):0;
      const cut=-.62+.1*front,face=front*sm(-.05,.08,.34-e+(d.x>0?.14:0)*front);let R=Math.max(r0*1.04,.178*hs-.02*Math.max(0,e))+.01*sm(0,1,e);
      const k=sm(cut-.04,cut+.06,e)*(1-face);const pR=k>0?R*k+r0*.9*(1-k):r0*.9;const p=d.clone().multiplyScalar(pR);if(e<cut+.12&&k>0)p.y-=.008;return p.add(hc)}),new T.Matrix4(),'head',HC);
    A(blob(N(12),N(8),d=>V3(d.x*.09,d.y*.04,d.z*.05)),M4(hc.x+.045*hs,hc.y+.105*hs,hc.z+.105*hs,-.6,.25,-.5),'head',HC,{nh:1})}
  else if(hst==='bun'){A(shell(cov(.52,-.05,-.3),d=>.016+.006*sm(0,1,el(d))),new T.Matrix4(),'head',HC);
    A(blob(N(16),N(12),d=>V3(d.x*.085,d.y*.075,d.z*.082).add(V3(0,.06,0))),new T.Matrix4(),'hair1',HC);
    A(new T.TorusGeometry(.06,.014,N(6),N(14)),M4(0,.0,0,Math.PI/2,0,0),'hair1',0xffc93a,{nh:1});
    A(new T.CylinderGeometry(.009,.009,.24,6),M4(.01,.07,0,.2,0,1.2),'hair1',0xffd23f,{nh:1});A(new T.CylinderGeometry(.009,.002,.03,6),M4(-.1,.124,.022,.2,0,1.2+Math.PI),'hair1',0xf2d2a8,{nh:1});A(new T.CylinderGeometry(.0095,.0095,.025,6),M4(.12,.023,-.02,.2,0,1.2),'hair1',0xff5a8a,{nh:1})}
  else if(hst==='hardhat'){A(shell(cov(-.1,-.2,-.42),d=>.012),new T.Matrix4(),'head',HC);
    const hy=hc.y+.03*hs;A(blob(N(22),N(12),d=>V3(d.x*.168*hs,Math.max(0,d.y)*.15*hs,d.z*.168*hs)),M4(0,hy,hc.z-.005),'head',s.hat);
    A(new T.CylinderGeometry(.19*hs,.195*hs,.016,N(24)),M4(0,hy,hc.z+.012,0,0,0,1,1,1.08),'head',s.hat);A(rbox(.05,.03,.3*hs,.014),M4(0,hy+.14*hs,hc.z,0,0,0),'head',dark(s.hat,.85),{nh:1})}
  if(s.beard){/* boxed beard: jaw, chin and sideburns; the mouth sits on top of it, cheeks and upper lip stay clear */
    A(blob(N(22),N(16),d=>{const p=headPt(d,1.0).sub(hc);const e=el(d),c=Math.cos(azm(d)),fr=sm(.3,.85,c);
      const top=-.62*fr+(-.05)*(1-fr);const k=sm(top+.03,top-.1,e)*sm(-.45,0,c);return p.multiplyScalar(k>0?1+.15*k:.9).add(hc)}),new T.Matrix4(),'head',s.beard);
    A(blob(N(12),N(8),d=>V3(d.x*.058,d.y*.016,d.z*.026)),(()=>{const n=surf(0,my+.026,.004);return M4(n.p.x,n.p.y,n.p.z,-.2,0,0)})(),'head',s.beard,{nh:1})}
  /* accessories on the head */
  if(s.headset){const C=s.headset;A(new T.TorusGeometry(.168*hs,.014,N(6),N(18),Math.PI),M4(0,hc.y+.0,hc.z-.02,-.15,0,0,1,1.02,1),'head',0x1d1c26,{nh:1});
    for(const x of[-1,1])A(new T.CylinderGeometry(.05,.05,.035,N(14)),M4(x*.155*hs,hc.y-.0,hc.z-.0,0,0,Math.PI/2),'head',C);
    A(tube([V3(.16*hs,hc.y-.02,hc.z+.02),V3(.14*hs,hc.y-.08,hc.z+.09),V3(.06*hs,hc.y-.1*hs,hc.z+.135*hs)],()=>.006,5,6),new T.Matrix4(),'head',0x1d1c26,{nh:1});
    A(sph(8,6),M4(.05*hs,hc.y-.1*hs,hc.z+.138*hs,0,0,0,.014,.014,.014),'head',C,{nh:1})}
  if(s.hoops)for(const x of[-1,1])A(new T.TorusGeometry(.03,.005,5,14),M4(x*.14*hs,hc.y-.06,hc.z,0,Math.PI/2,0),'head',s.hoops,{nh:1});
  if(s.hairS==='bob')for(const x of[-1,1])A(sph(6,5),M4(x*.142*hs,hc.y-.035,hc.z+.005,0,0,0,.011,.011,.011),'head',0xfff4de,{nh:1});
  /* v3 fallback identity shapes (cheap primitives; a failure here only drops the accessory) */
  try{const hk=s.hat,C1=s.hatC||0x444444,C2=s.hat2||0xffffff,ax=.138*hs,ay=.152*hs,top=hc.y+ay*.8;
    if(hk==='cone'){A(new T.ConeGeometry(.08,.26,N(10)),M4(.02,top+.13,hc.z,0,0,-.15),'head',C1);A(sph(N(8),N(6)),M4(.04,top+.27,hc.z,0,0,0,.032,.032,.032),'head',C2,{nh:1})}
    else if(hk==='cap'||hk==='capB'){const bk=hk==='capB'?-1:1;A(sph(N(14),N(8)),M4(0,hc.y+.05*hs,hc.z-.005,0,0,0,ax*1.22,ay*.9,.162*hs),'head',C1);A(new T.BoxGeometry(.2*hs,.012,.11),M4(0,hc.y+.05*hs,hc.z+bk*.17*hs,bk*-.12,0,0),'head',C2)}
    else if(hk==='trapper'){A(sph(N(14),N(8)),M4(0,hc.y+.06*hs,hc.z-.005,0,0,0,ax*1.24,ay*.9,.165*hs),'head',C1);for(const x of[-1,1])A(sph(N(8),N(6)),M4(x*ax*1.15,hc.y-.03,hc.z,0,0,0,.03,.065,.055),'head',C2);A(new T.TorusGeometry(ax*1.1,.02,N(5),N(16)),M4(0,hc.y+.04*hs,hc.z,Math.PI/2,0,0),'head',C2)}
    else if(hk==='wrap'){A(sph(N(14),N(9)),M4(0,hc.y+.06*hs,hc.z-.01,0,0,0,ax*1.25,ay*.95,.16*hs),'head',C1);A(sph(N(12),N(7)),M4(0,hc.y-.075*hs,hc.z+.06*hs,0,0,0,ax*1.02,.06,.1*hs),'head',C2);A(new T.CylinderGeometry(.03,.02,.3,N(6)),M4(.12*hs,hc.y-.07,hc.z-.2,-1.1,0,.3),'head',C1)}
    else if(hk==='helmet'){A(sph(N(16),N(9)),M4(0,hc.y+.04*hs,hc.z-.005,0,0,0,ax*1.25,ay*.9,.16*hs),'head',C1);A(new T.TorusGeometry(ax*1.22,.012,N(4),N(16)),M4(0,hc.y+.06*hs,hc.z,Math.PI/2,0,0),'head',C2,{nh:1})}
    else if(hk==='fedora'){A(new T.CylinderGeometry(ax*.95,ax*1.05,.12,N(14)),M4(0,top+.03,hc.z-.005),'head',C1);A(new T.CylinderGeometry(ax*1.06,ax*1.06,.03,N(14)),M4(0,top-.012,hc.z-.005),'head',C2,{nh:1});A(new T.CylinderGeometry(.27,.27,.012,N(18)),M4(0,top-.03,hc.z-.005),'head',C1)}
    else if(hk==='hood'){A(sph(N(14),N(9)),M4(0,hc.y+.03*hs,hc.z-.03,0,0,0,ax*1.3,ay*1.15,.16*hs),'head',C1);A(new T.ConeGeometry(.05,.12,N(6)),M4(0,top+.1,hc.z-.06,-.4,0,0),'head',C1)}
    else if(hk==='beanie'){A(sph(N(14),N(9)),M4(0,hc.y+.06*hs,hc.z-.005,0,0,0,ax*1.24,ay*1.0,.165*hs),'head',C1);A(sph(N(8),N(6)),M4(0,top+.11,hc.z,0,0,0,.04,.04,.04),'head',C2)}
    else if(hk==='mask'){A(sph(N(10),N(8)),M4(0,hc.y+.01,hc.z-.17*hs,0,0,0,.055,.07,.022),'head',C1)}/* v4: Michael's blank mask worn on the back of the head */
    else if(hk==='plunger'){A(new T.CylinderGeometry(.04,.058,.05,N(10)),M4(0,hc.y+.04,hc.z-.17*hs,-Math.PI/2-.4,0,0),'head',C1);A(new T.CylinderGeometry(.013,.013,.3,N(6)),M4(0,hc.y+.16,hc.z-.27*hs,-.55,0,0),'head',C2)}
    if(s.mullet)A(sph(N(10),N(7)),M4(0,hc.y-.1*hs,hc.z-.12*hs,0,0,0,.1,.1,.05),'head',s.mullet);
    if(s.whale){A(sph(N(12),N(8)),chestM(-.2,.44,-.01,0,0,0,.1,.09,.12),'chest',s.whale);A(sph(N(8),N(6)),chestM(-.2,.42,.03,0,0,0,.075,.04,.08),'chest',0xe6f6ff,{nh:1})}
    if(s.sweater)A(new T.TorusGeometry(.15*sw,.045,N(6),N(16)),chestM(0,.37,0,Math.PI/2,0,0,1,1.15,.9),'chest',s.sweater);
    if(s.lei)for(let i=0;i<10;i++){const a=i/10*Math.PI*2;A(sph(N(6),N(5)),chestM(Math.sin(a)*.12,.36-.05*Math.max(0,Math.cos(a)),Math.cos(a)*.11,0,0,0,.025,.022,.025),'chest',[0xff4fa0,0xffd23a,0x3fd6e8,0xff8a2a,0xfff4f8][i%5],{nh:1})}
  }catch(e){}
  /* lanyard / visitor badge (swing from the chest) */
  if(s.lanyard||s.badge){const LC=s.lanyard||0xe8352e;for(const x of[-1,1])A(tube([V3(x*.07,.03,-.11),V3(x*.07,.0,-.02),V3(x*.04,-.07,.01),V3(x*.012,-.15,.012)],()=>.007,4,8,.4),new T.Matrix4(),'hang',LC,{nh:1});
    A(rbox(.07,.09,.008,.008),M4(0,-.2,.014),'hang',0xfffdf2,{nh:1,uv:s.badge?[.5,.75,.5,.25]:[.5,.5,.5,.25],vc:()=>lin(0xffffff)});A(rbox(.078,.098,.006,.008),M4(0,-.2,.009),'hang',0x171027,{nh:1})}
  if(s.top==='blazer'){A(new T.CylinderGeometry(.018,.03,.14,4),M4(0,-.1,.005,0,Math.PI/4,0,1,1,.35),'hang',0x2a1a3a,{nh:1});A(new T.CylinderGeometry(.016,.018,.025,4),M4(0,-.022,.0,0,Math.PI/4,0,1,1,.5),'hang',0x2a1a3a,{nh:1})}
  /* props: coffee cup (drink) */
  A(new T.CylinderGeometry(.03,.025,.07,N(10)),M4(0,0,0),'prop',0xfff4de,{nh:1});A(new T.CylinderGeometry(.031,.031,.022,N(10)),M4(0,-.004,0),'prop',0xc9763a,{nh:1});A(new T.CylinderGeometry(.032,.031,.01,N(10)),M4(0,.037,0),'prop',0x5a3a2a,{nh:1});
  /* ---- face features (no hull) ---- */
  const orient=n=>Q().setFromUnitVectors(V3(0,0,1),n),at=(f,x,y,z,sx,sy,sz,rz,abs)=>{const o=orient(f.n);return new T.Matrix4().compose(V3(x,y,z).applyQuaternion(o).add(abs?f.p:V3()),o.multiply(Q().setFromEuler(new T.Euler(0,0,rz||0))),V3(sx,sy,sz))};
  const E=s.eyes,IR=s.iris,WH=0xfffaf2;
  for(const[sd,f]of[['L',eL],['R',eR]]){const x=sd==='L'?1:-1;
    Fc(sph(N(11),N(8)),at(f,0,0,0,E[0],E[1],.012),'ey'+sd,WH);
    Fc(sph(N(9),N(6)),at(f,0,0,.008,E[0]*.62,E[1]*.66,.008),'pu'+sd,IR);
    Fc(sph(N(8),N(5)),at(f,0,0,.0125,E[0]*.38,E[1]*.4,.005),'pu'+sd,0x120c1c);
    Fc(sph(5,4),at(f,E[0]*.22,E[1]*.28,.016,.0058,.0068,.003),'pu'+sd,0xffffff);
    /* ink rim with a heavier upper lash (squashes to a line on blinks), and an upper lid for focused / smug looks */
    Fc(new T.TorusGeometry(1,.17,4,N(18)),at(f,0,0,.003,E[0]*1.02,E[1]*1.02,.03),'ey'+sd,0x1c1222);
    Fc(new T.TorusGeometry(1,.3,4,N(10),Math.PI*.8),at(f,0,.002,.004,E[0]*1.06,E[1]*1.05,.03,Math.PI*.1+(x>0?.08:-.08)),'ey'+sd,0x1c1222);
    Fc(sph(N(10),N(6)),at(f,0,-E[1]*1.0,.008,E[0]*1.02,E[1]*1.0,.016),'lid'+sd,SK)}
  const BC=s.beard?dark(s.beard,.8):s.hairS==='bob'?lin(0x8a8496):dark(s.hair,.8),bw=s.brow||[0,0];
  for(const[sd,f]of[['L',bL],['R',bR]])Fc(rbox(.058,.02+(s.beard?.004:0),.012,.008),at(f,0,0,0,1,1,1),'br'+sd,BC);
  if(s.freck)for(const x of[-1,1])for(let i=0;i<3;i++){const f=surf(x*(.055+i*.012),ey-.04-((i%2)*.008),.002);Fc(sph(5,4),at(f,0,0,0,.004,.004,.002,0,1),'head',0xb0602e)}
  if(s.blush||s.lips)for(const x of[-1,1]){const f=surf(x*.075,ey-.045,.001);Fc(sph(8,6),at(f,0,0,0,.02,.011,.003,0,1),'head',dark(SK,.9).lerp(lin(0xff7a8a),.35))}
  /* mouths: smile, grin, O, grit, smirk, frown */
  const MI=0x3a1224,LP=s.lips||null;
  {const t=new T.TorusGeometry(.04,.0075,5,N(14),Math.PI);Fc(t,at(mo,0,.016,0,1,.75,.5,Math.PI),'m0',MI)}
  {const g=new T.SphereGeometry(1,N(14),N(8),0,Math.PI*2,Math.PI/2,Math.PI/2);Fc(g,at(mo,0,.012,0,.05,.044,.006),'m1',MI);Fc(new T.SphereGeometry(1,N(12),N(6),0,Math.PI*2,Math.PI/2,Math.PI/2),at(mo,0,.012,.002,.044,.013,.006),'m1',0xfffaf2);Fc(sph(N(10),6),at(mo,0,-.02,.002,.024,.011,.004),'m1',0xe8606a)}
  Fc(sph(N(12),N(8)),at(mo,0,-.004,0,.019,.026,.006),'m2',MI);
  {Fc(rbox(.068,.032,.006,.01),at(mo,0,0,0,1,1,1),'m3',MI);Fc(rbox(.058,.022,.006,.008),at(mo,0,0,.002,1,1,1),'m3',0xfffaf2);Fc(new T.BoxGeometry(.056,.003,.004),at(mo,0,0,.0055,1,1,1),'m3',MI)}
  {const t=new T.TorusGeometry(.032,.0072,5,N(12),Math.PI*.8);Fc(t,at(mo,.01,.014,0,1,.7,.5,Math.PI+.3),'m4',MI)}
  {const t=new T.TorusGeometry(.03,.007,5,N(12),Math.PI);Fc(t,at(mo,0,-.014,0,1,.6,.5,0),'m5',MI)}
  if(LP){/* lipstick: tint every mouth shape's line colour */}
  /* glasses on the face mesh (coloured frames, no lenses: never a dark mask) */
  if(s.glasses){for(const[sd,f]of[['L',eL],['R',eR]]){const x=sd==='L'?1:-1;Fc(new T.TorusGeometry(.036,.0055,5,N(16)),at(f,0,.002,.022,1.12,.88,1,0,1),'head',s.glasses);
      Fc(new T.BoxGeometry(.006,.006,.12),M4(x*.137*hs,f.p.y+.008,f.p.z-.07,0,x*.08,0),'head',s.glasses)}
    const br=surf(0,ey+.008,.035);Fc(new T.BoxGeometry(.03,.006,.006),M4(br.p.x,br.p.y,br.p.z),'head',s.glasses)}
  };
  pass(q,false);pass(lo?.22:.46,true);
  bones[bi.lidL].position.y+=s.eyes[1]*1.02;bones[bi.lidR].position.y+=s.eyes[1]*1.02;
  /* ---- meshes ---- */
  const mat=this.mat(),gB=B.geo(),gF=F.geo();
  const body=new T.SkinnedMesh(gB,mat);body.name='drvBody';body.userData.noHull=1;body.castShadow=true;body.bind(skel,new T.Matrix4());
  const face=new T.SkinnedMesh(gF,mat);face.name='drvFace';face.userData.noHull=1;face.bind(skel,new T.Matrix4());
  root.add(body,face);let hull=null;
  if(HB){const hg=TOON.smoothGeo(HB.geo(),true);{const pa=hg.attributes.position,na=hg.attributes.normal,k=lo?.006:.0045;for(let i=0;i<pa.count;i++)pa.setXYZ(i,pa.getX(i)+na.getX(i)*k,pa.getY(i)+na.getY(i)*k,pa.getZ(i)+na.getZ(i)*k)}hg.boundingSphere=gB.boundingSphere;hull=new T.SkinnedMesh(hg,TOON.hullMaterial(true));hull.bind(skel,new T.Matrix4());hull.userData.isHull=1;hull.castShadow=false;hull.renderOrder=-1;root.add(hull)}
  const R={root,bones,bi,skel,body,face,hull,s,dr,ch,lo:!!lo,len:{au:.23*H,af:.215*H,lt:.44*H,ls:.47*H},bp,eye:s.eyes,tri:(gB.index.count+gF.index.count+(hull?hull.geometry.index.count:0))/3};
  R.rest=bones.map(b=>b.position.clone());
  return R};

/* ---------- seat anchors per chair model (chair space, before the racer's x1.4) ----------
   hy/hz: hip joint; lean: recline (rad, + = back); pel: pelvis tilt; ft: feet {x,y(ankle),z,kind floor|ring|rest|plate|dangle|deck};
   hd: hands {kind arm|knee|rail|wheel|ball|bag|mail, x,y,z}; arm: armrest box for clearance {x,y}; push: how scooting looks */
CAST.SEAT={
 office:{hy:.72,hz:-.07,lean:.1,pel:0,ft:{x:.15,y:.075,z:.36,kind:'floor'},hd:{kind:'knee'},push:'floor'},
 stool:{hy:1.12,hz:0,lean:-.04,pel:0,ft:{x:.11,y:.505,z:.235,kind:'ring'},hd:{kind:'knee'},push:'ring'},
 bean:{hy:.54,hz:-.06,lean:.38,pel:-.12,ft:{x:.2,y:.31,z:.4,kind:'deck'},hd:{kind:'bag',x:.36,y:.5,z:.02},push:'floor2'},
 ball:{hy:.85,hz:0,lean:-.02,pel:0,ft:{x:.21,y:.075,z:.3,kind:'floor'},hd:{kind:'ball',x:.3,y:.86,z:.12},push:'floor',bounce:1},
 recliner:{hy:.74,hz:-.08,lean:.36,pel:-.1,ft:{x:.1,y:.55,z:.64,kind:'rest'},hd:{kind:'arm',x:.42,y:.835,z:.12},arm:{x:.43,y:.82},push:'none'},
 draft:{hy:1.18,hz:0,lean:-.04,pel:0,ft:{x:.1,y:.585,z:.22,kind:'ring'},hd:{kind:'knee'},push:'ring'},
 bdog:{hy:.81,hz:.05,lean:.0,pel:0,ft:{x:.16,y:.075,z:.44,kind:'floor'},hd:{kind:'knee'},push:'floor'},
 jordan:{hy:.87,hz:-.02,lean:0,pel:0,ft:{x:.13,y:.3,z:.5,kind:'dangle'},hd:{kind:'rail',x:.38,y:.665,z:.16},arm:{x:.47,y:.66},push:'swing'},
 captain:{hy:.71,hz:-.06,lean:.06,pel:0,ft:{x:.15,y:.075,z:.36,kind:'floor'},hd:{kind:'wheel'},arm:{x:.33,y:.79},push:'floor'},
 trolley:{hy:.62,hz:-.06,lean:.08,pel:0,ft:{x:.12,y:.36,z:.64,kind:'dangle'},hd:{kind:'rail',x:.31,y:.64,z:.12},arm:{x:.35,y:.63},push:'swing',knee:.72},
 barber:{hy:.78,hz:-.07,lean:.2,pel:0,ft:{x:.12,y:.4,z:.52,kind:'plate'},hd:{kind:'arm',x:.42,y:.84,z:.14},arm:{x:.43,y:.82},push:'none'},
 lawn:{hy:.67,hz:-.04,lean:.2,pel:0,ft:{x:.15,y:.075,z:.38,kind:'floor'},hd:{kind:'arm',x:.29,y:.805,z:.15},arm:{x:.3,y:.79},push:'floor'},
 mail:{hy:.99,hz:.5,lean:.1,pel:0,ft:{x:.13,y:.52,z:.86,kind:'dangle'},hd:{kind:'mail',x:.4,y:.93,z:.52},push:'swing'}
};
CAST.seat=function(ch){const b=this.SEAT[ch.model]||this.SEAT.office;if(ch.model!=='office')return b;const s=Object.assign({},b);
  if(ch.arms){s.hd={kind:'arm',x:.34*ch.w,y:.81,z:.12};s.arm={x:.34*ch.w+.01,y:.79}}s.lean=.08+(ch.back>.8?.04:0);return s};

/* ---------- pose solver ---------- */
const _v=[];for(let i=0;i<40;i++)_v.push(V3());const _q=[];for(let i=0;i<16;i++)_q.push(Q());
const _m=new T.Matrix4(),_e=new T.Euler();
function qBasis(out,x,y,z){_m.makeBasis(x,y,z);return out.setFromRotationMatrix(_m)}
CAST.attach=function(g,b,dr,ch){const R=this.build(dr,ch,!SAVE.opt.gfx),S=this.seat(ch);R.S=S;R.sc=1;R.root.position.set(0,S.hy,S.hz);b.add(R.root);g.rig=R;g.drv=R.root;
  R.t=Math.random()*20;R.mw=[1,0,0,0];R.sdir=0;R.knee=[V3(.1,-.03,.38),V3(-.1,-.03,.38)];R.hand=[null,null];R.foot=[null,null];R.curl=[.4,.4];R.ix=[.4,.4];R.tb=[.3,.3];
  R.mouth=CAST.MOUTHS.map((m,i)=>i===R.s.mouth?1:0);R.blink=0;R.nb=2+Math.random()*3;R.brow=[0,0,0];R.lid=R.s.lid;R.wide=1;R.look=[0,0];
  R.spr=[{ax:0,az:0,vx:0,vz:0},{ax:0,az:0,vx:0,vz:0},{ax:0,az:0,vx:0,vz:0}];R.wp=null;R.wv=V3();R.helm=0;R.bob=0;
  R.WQ=R.bones.map(()=>Q());R.WP=R.bones.map(()=>V3());return R};
/* root-space FK helpers */
function fk(R,i,qLocal){const b=R.bones[i],p=R.par[i];b.quaternion.copy(qLocal);
  if(p<0){R.WQ[i].copy(qLocal);R.WP[i].copy(b.position)}else{R.WQ[i].copy(R.WQ[p]).multiply(qLocal);R.WP[i].copy(b.position).applyQuaternion(R.WQ[p]).add(R.WP[p])}}
function setW(R,i,qW){const b=R.bones[i],p=R.par[i];const ql=_q[15].copy(R.WQ[p]).invert().multiply(qW);fk(R,i,ql)}
/* two-bone IK in root space; leg=true bends the other way; writes upper/lower bones; returns end position */
function ik(R,iu,il,Tg,L1,L2,pole,leg){{const p=R.par[iu];R.WP[iu].copy(R.bones[iu].position).applyQuaternion(R.WQ[p]).add(R.WP[p])}const S=R.WP[iu],d=_v[0].copy(Tg).sub(S);let D=d.length();const Dm=cl(D,Math.abs(L1-L2)+1e-3,(L1+L2)*.998);d.normalize();
  const a=(L1*L1-L2*L2+Dm*Dm)/(2*Dm),h=Math.sqrt(Math.max(0,L1*L1-a*a)),pp=_v[1].copy(pole).addScaledVector(d,-pole.dot(d));if(pp.lengthSq()<1e-6)pp.set(0,leg?0:-1,leg?1:0).addScaledVector(d,-d.y*(leg?0:1));pp.normalize();
  const E=_v[2].copy(S).addScaledVector(d,a).addScaledVector(pp,h),Tc=_v[3].copy(S).addScaledVector(d,Dm);
  const y=_v[4].copy(S).sub(E).normalize(),u=_v[5].copy(y).negate(),f=_v[6].copy(Tc).sub(E).normalize(),z=_v[7].copy(f).addScaledVector(u,-f.dot(u));
  if(z.lengthSq()<1e-5)z.copy(pp).multiplyScalar(-1);z.normalize();if(leg)z.negate();const x=_v[8].crossVectors(y,z).normalize();z.crossVectors(x,y);
  setW(R,iu,qBasis(_q[0],x,y,z));
  const y2=_v[9].copy(E).sub(Tc).normalize(),z2=_v[10].crossVectors(x,y2).normalize(),x2=_v[11].crossVectors(y2,z2);
  setW(R,il,qBasis(_q[1],x2,y2,z2));return Tc}
const _e2=new T.Euler();
const lerpV=(o,t,k)=>o.lerp(t,k),E3=(x,y,z,o)=>(o||_v[30]).set(x,y,z);
CAST.pose=function(g,dt,ph,spd,mode,dir){const R=g.rig;if(!R)return;dt=Math.min(dt,.05);
  const S=R.S,st=R.s,bi=R.bi,bn=R.bones,len=R.len,F=g.fx||{},t=(R.t+=dt),k=1-Math.exp(-dt*12);
  if(!R.par)R.par=R.bones.map(b=>b.parent&&b.parent.isBone?R.bones.indexOf(b.parent):-1);
  const mail=!!g.mailOn,SS=mail?CAST.SEAT.mail:S;R.root.position.set(0,SS.hy+(R.lift||0),SS.hz);
  /* blend weights: scoot 0, boost 1, spin 2, drift 3 */
  const MW=R.mw,kw=1-Math.exp(-dt*7);let ws=0;for(let m=0;m<4;m++){MW[m]+=((m===mode?1:0)-MW[m])*kw;ws+=MW[m]}for(let m=0;m<4;m++)MW[m]/=ws;
  R.sdir+=((mode===3?dir:0)-R.sdir)*(1-Math.exp(-dt*6));const sd=R.sdir;
  const air=F.air>0?1:0,AW=R.aw=(R.aw||0)+((air?1:0)-(R.aw||0))*(1-Math.exp(-dt*8)),BW=MW[1]*(1-AW),act=cl(spd*3,0,1),trk=F.trick||null,tt=F.trickT||0;
  const tk=R.tk=(R.tk||0)+((trk?1:0)-(R.tk||0))*(1-Math.exp(-dt*(trk?20:8)));
  /*SEAT*/ R.lift=mail?0:(AW*.03+tk*.06)*(S.liftK==null?1:S.liftK);R.root.position.y=SS.hy+R.lift;/* air pops the pelvis off the seat; tricks lift higher so tucked legs clear the cushion (chair space) */
  const sig=F.sig||0,breath=Math.sin(t*2.3);
  /* torso angles (x = lean forward, y = twist, z = roll toward -x) */
  let lean=-SS.lean+BW*.3+MW[0]*act*.06*(1+Math.sin(ph*2))+MW[3]*.1+AW*-.05+(F.lean||0)+(F.slump||0)*.18+(F.flinch||0)*.12,roll=-sd*.24*MW[3],tw=sd*.12*MW[3];
  roll+=MW[2]*Math.sin(ph*4)*.2;tw+=MW[2]*Math.sin(ph*3.3)*.25;lean+=MW[2]*Math.sin(ph*5.3)*.12;
  if(S.bounce)lean+=Math.sin(t*3.1)*.03,roll+=Math.sin(t*2.3)*.05*(1-MW[3]);
  roll+=Math.sin(t*.7)*.02*(1-act);tw+=Math.sin(t*.53)*.03*(1-act);
  /* trick body shapes */
  let tuck=0,spinT=0,grab=0,open=0;if(trk){const e=sm(0,.18,tt)*(1-sm(.8,1,tt));if(/flip/.test(trk))tuck=e;else if(/spin/.test(trk))spinT=e;else grab=e;open=sm(.78,1,tt)*(1-sm(.95,1,tt))}
  lean+=tuck*.55+spinT*.1+grab*-.15;roll+=grab*.25;
  const shk=F.shake||0;
  /* hips */
  R.bob=MW[0]*act*Math.abs(Math.sin(ph))*.012+(sig&&st.sig==='hype'?Math.abs(Math.sin(t*6))*.02*sig:0)+(S.bounce?Math.abs(Math.sin(t*3.1))*.012:0);
  bn[0].position.set(0,R.bob-tuck*.03,0);
  fk(R,0,_q[2].setFromEuler(_e.set(SS.pel+lean*.25,tw*.3,roll*.1,'YXZ')));/*SEAT pelvis stays level on the pad*/
  fk(R,bi.spine,_q[2].setFromEuler(_e.set(lean*.35+breath*.006,tw*.35,roll*.5,'YXZ')));
  bn[bi.chest].position.y=R.rest[bi.chest].y+breath*.002;
  fk(R,bi.chest,_q[2].setFromEuler(_e.set(lean*.4+breath*.01,tw*.35,roll*.35,'YXZ')));
  /* head look */
  const yawIn=g.head?g.head.rotation.y:0,taunt=F.wave||0;let hy=yawIn*1.1+taunt*(st.sig==='power'?.5:1.1)*(R.tSide||1)+shk*Math.sin(t*28)*.35+MW[2]*Math.sin(ph*4.4)*.4+spinT*Math.sin(tt*Math.PI*2)*-.5;
  let hp=-(lean+SS.pel)*.8-(lean>0?lean*.1:0)+(st.sig==='power'?-.12*(sig+.4):0)+(F.slump||0)*.35+tuck*.4-BW*.12+(F.drink||0)*-.35+AW*-.08,hr=-roll*.4+(sig?Math.sin(t*1.3)*.08*sig:0)+taunt*.12;
  if(sig&&st.sig==='guns')hr+=.15*sig;if(sig&&st.sig==='frame')hr+=-.22*sig,hy+=.25*sig;
  fk(R,bi.neck,_q[2].setFromEuler(_e.set(hp*.4,hy*.4,hr*.4,'YXZ')));fk(R,bi.head,_q[2].setFromEuler(_e.set(hp*.6,hy*.6,hr*.6,'YXZ')));
  /* chair-space -> root-space */
  const rs=1/R.sc,rp=R.root.position,toR=(x,y,z,o)=>(o||_v[31]).set((x-rp.x)*rs,(y-rp.y)*rs,(z-rp.z)*rs);
  /* ---- legs ---- */
  const ft=SS.ft;
  for(let i=0;i<2;i++){const s=i?-1:1,side=i?'R':'L',u=ph+(i?Math.PI:0);
    let X=s*ft.x,Y=ft.y,Z=ft.z;
    const dng=ft.kind==='dangle';/*SEAT*/
    if(!mail){if((S.push==='floor'||S.push==='floor2')&&!dng){const a=(S.push==='floor2'?.1:.13)*act*MW[0],cu=Math.cos(u);Z+=a*(cu>0?cu:.4*cu);/*SEAT short back-stroke: the shin stays clear of the seat front and the star base*/Y+=act*MW[0]*Math.max(0,Math.sin(u))*.07;if(S.push==='floor2'){Y=Y+(.075-Y)*act*MW[0];Z+=.18*act*MW[0]}}
      else if(S.push==='swing'||S.push==='ring'||dng){Z+=Math.sin(u*.8)*.04*act*MW[0];Y+=(S.push==='swing'?Math.max(0,Math.sin(u*.8))*.05*act:0)*MW[0]}}
    /* boost: feet up off the floor */
    const fl=ft.kind==='floor'||ft.kind==='deck'||ft.kind==='toe',/*SEAT*/lift=fl?.2:ft.kind==='dangle'?.12:.03;
    X+=s*.03*BW;Y+=lift*BW;Z+=(fl?.1:.06)*BW;
    /* drift: inside foot drags out to the side, outer foot tucks */
    const ins=s*sd>0?Math.abs(sd):0,out=s*sd<0?Math.abs(sd):0;
    if(fl){X+=s*.1*ins;Z+=.1*ins;Y+=.02*ins+.06*out;Z+=-.03*out}else{X+=s*.04*ins;Y+=.04*out}
    /* air: legs dangle and kick */
    X+=s*.06*AW;Y+=(fl?.1:.02)*AW+Math.sin(t*9+i*2)*.03*AW;Z+=.04*AW+Math.cos(t*9+i*2)*.03*AW;
    /* spin: flail */
    X+=MW[2]*.08*Math.sin(ph*3.1+i*2)*s;Y+=MW[2]*(.12+.1*Math.sin(ph*4+i*3));Z+=MW[2]*(.06+.06*Math.cos(ph*3.7+i));/*SEAT flail forward of the seat front*/
    /* celebration bounce / slump */
    Y+=(F.up||0)*Math.max(0,Math.sin(t*9+i*Math.PI))*.07;Z+=(F.slump||0)*.08;
    const rst=ft.kind==='rest'||ft.kind==='plate',tkL=rst?.2:1;/*SEAT footrest chairs: tricks keep the feet on / over the rest*/if(rst)Y+=.1*Math.max(tuck,spinT,grab);
    let tg=toR(X,Y,Z,_v[20+i]);
    /* trick shapes in root space */
    if(tuck>0)tg.lerp(E3(s*.08,-.02,.4,_v[24]),tuck*tkL);/*SEAT trick feet stay in front of the seat*/
    if(spinT>0)tg.lerp(E3(s*.07,-.16,.44,_v[24]),spinT*tkL);
    if(grab>0)tg.lerp(E3(s*.1+.22,-.3,.44,_v[24]),grab*tkL);
    if(MW[1]>0&&!fl&&ft.kind==='rest')tg.y+=.0;
    const cur=R.foot[i]||(R.foot[i]=tg.clone());cur.lerp(tg,1-Math.exp(-dt*(16+10*MW[2]+12*tk)));
    const pole=E3(s*(.12+.25*ins+.1*AW),.6,1,_v[25]);
    ik(R,bi['hp'+side],bi['kn'+side],cur,len.lt,len.ls,pole,true);R.knee[i].copy(R.WP[bi['kn'+side]]);
    /* foot orientation: flat on floor/ring/plate, relaxed when dangling, toes up on a footrest */
    const shin=_v[26].copy(R.WP[bi['an'+side]]).sub(R.WP[bi['kn'+side]]).normalize(),z=_v[27].set(s*.12,0,1).normalize(),rel=_v[28].copy(z).addScaledVector(shin,-z.dot(shin)).normalize();
    const flat=(ft.kind==='dangle'||ft.kind==='rest'||mail?0:1)*(1-AW*.7)*(1-BW*.6)*(1-tk);const fp=mail?0:(ft.pitch||0)*(1-MW[2]);/*SEAT toes down to the floor*/z.set(s*.12,-.03-Math.sin(fp),Math.cos(fp)).normalize().lerp(rel,1-flat);
    if(ft.kind==='rest'&&!mail)z.lerp(_v[29].set(s*.2,.7,.5).normalize(),.6*(1-tk));
    z.normalize();const y=_v[29].copy(shin).negate().lerp(E3(0,Math.cos(fp),Math.sin(fp),_v[32]),flat).normalize(),x=_v[33].crossVectors(y,z).normalize();y.crossVectors(z,x);
    setW(R,bi['an'+side],qBasis(_q[3],x,y,z))}
  /* ---- arms ---- */
  const hd=SS.hd,ar=SS.arm;
  /* captain's helm turns with steering */
  R.helm+=((-yawIn*2.6)-R.helm)*k;if(g.helm)g.helm.rotation.z=R.helm;
  const headW=R.WP[bi.head],headQ=R.WQ[bi.head];
  const hpt=(x,y,z,o)=>(o||_v[34]).set(x,y,z).applyQuaternion(headQ).add(headW);
  for(let i=0;i<2;i++){const s=i?-1:1,side=i?'R':'L',sh=R.WP[bi['sh'+side]],
      rel=(x,y,z,o)=>(o||_v[35]).set(x*s,y,z).add(sh);
    const tg=_v[12+i].set(0,0,0),fd=_v[14+i],pn=_v[16+i],pole=_v[18+i];let curl=.4,ix=.4,tb=.3;
    /* base: chair grip */
    if(hd.kind==='arm'||hd.kind==='rail'){toR(s*hd.x,hd.y,hd.z,tg);fd.set(0,-.35,1);pn.set(hd.kind==='rail'?s*.25:0,-1,0);if(hd.kind==='arm'){fd.set(0,-.12,1);curl=.3;ix=.2;tb=.25}else{curl=1.15;ix=1.1;tb=.5}}/*SEAT palms rest flat on armrests*/
    else if(hd.kind==='wheel'&&g.helm){const wc=g.helmC,a=(i?-.75:.75)+R.helm;toR(-Math.sin(a)*.15,wc.y+Math.cos(a)*.15,wc.z-.03,tg);fd.set(-Math.sin(a)*.4,.8,.3).normalize();pn.set(0,.1,1);curl=1.4;ix=1.4;tb=.9}
    else if(hd.kind==='ball'){toR(s*hd.x,hd.y+Math.sin(t*2.1+i*1.7)*.03,hd.z,tg);fd.set(s*.8,-.2,.6);pn.set(0,-1,0);curl=.15;ix=.1;tb=.3}
    else if(hd.kind==='bag'){toR(s*hd.x,hd.y,hd.z,tg);fd.set(s*.4,-.4,1);pn.set(s*.3,-1,0);curl=.5;ix=.5}
    else if(hd.kind==='mail'){toR(s*hd.x,hd.y,hd.z,tg);fd.set(0,-.6,1);pn.set(0,-1,0);curl=1.2;ix=1.2}
    else{const kn=R.knee[i],hp=R.WP[bi['hp'+side]];tg.copy(hp).lerp(kn,.72);tg.x+=-s*.012;tg.y+=.075;fd.set(-s*.2,-.5,1);pn.set(s*.2,-1,0);curl=.5;ix=.4}
    if(mail){toR(s*CAST.SEAT.mail.hd.x,CAST.SEAT.mail.hd.y,CAST.SEAT.mail.hd.z,tg);fd.set(0,-.6,1);pn.set(0,-1,0);curl=1.2;ix=1.2}
    pole.set(s*.6,-.6,-1);
    /* scoot without armrests: arms pump a little with the stride */
    if(hd.kind==='knee')tg.z+=Math.sin(ph+(i?Math.PI:0))*.02*act*MW[0];
    /* boost: grip tighter, elbows out */
    if(BW>0){if(hd.kind==='knee'){tg.lerp(rel(.1,-.24,.24,_v[36]),BW*.5)}curl+=(1.4-curl)*BW;ix+=(1.4-ix)*BW;pole.x+=s*.4*BW}
    /* drift: outside arm flung out for balance, inside hand grips */
    const outA=s*sd<0?Math.abs(sd)*MW[3]:0;if(outA>0){tg.lerp(rel(.42,.08,.12,_v[36]),outA);fd.lerp(E3(s,0,.3,_v[37]),outA);pn.lerp(E3(0,-1,0,_v[37]),outA);curl+=(.15-curl)*outA;ix+=(.1-ix)*outA;pole.lerp(E3(s*.2,-1,-.4,_v[37]),outA)}
    /* air: arms out and up for balance */
    if(AW>0){tg.lerp(rel(.36,.22+Math.sin(t*7+i)*.04,.1,_v[36]),AW*(1-tk));fd.lerp(E3(s,.5,.2,_v[37]),AW);pn.lerp(E3(0,-1,0,_v[37]),AW);curl+=(.2-curl)*AW;ix+=(.1-ix)*AW}
    /* spin-out: windmill */
    if(MW[2]>0){const a=ph*5+i*2.4;tg.lerp(rel(.26+.22*Math.cos(a),.12+.3*Math.sin(a),.18+.15*Math.cos(a+1),_v[36]),MW[2]);fd.lerp(E3(s*Math.cos(a),Math.sin(a),.4,_v[37]),MW[2]);curl+=(.1-curl)*MW[2];ix+=(.05-ix)*MW[2]}
    /* gesture overlays from v.js */
    const ov=(w,x,y,z,f,p,c,ii,tb2,pl)=>{if(w<=0)return;tg.lerp(rel(x,y,z,_v[36]),w);if(f)fd.lerp(_v[37].set(f[0]*s,f[1],f[2]),w);if(p)pn.lerp(_v[37].set(p[0]*s,p[1],p[2]),w);if(c!=null)curl+=(c-curl)*w;if(ii!=null)ix+=(ii-ix)*w;if(tb2!=null)tb+=(tb2-tb)*w;if(pl)pole.lerp(_v[37].set(pl[0]*s,pl[1],pl[2]),w)};
    ov(F.out||0,.46,.06+Math.sin(t*9)*.02,.1,[1,0,.3],[0,-1,0],.15,.1,.4,[.2,-1,-.4]);
    if(F.slump>0){const kn=R.knee[i],hq=R.WP[bi['hp'+side]];const lp=_v[36].copy(hq).lerp(kn,.55);lp.y+=.085;lp.x-=s*.03;tg.lerp(lp,F.slump);fd.lerp(E3(-s*.25,-.6,.8,_v[37]),F.slump);pn.lerp(E3(0,-1,0,_v[37]),F.slump);curl+=(.25-curl)*F.slump;ix+=(.15-ix)*F.slump}/*SEAT hands slump onto the thighs (any chair, knees up or down)*/
    if(F.up>0){const pump=Math.sin(t*12+i*Math.PI)*.06;ov(F.up,.14,.42+pump,.06,[0,1,.1],[-1,0,0],1.6,1.6,.2,[.8,-.2,-.3])}
    ov(F.flinch||0,.07,.24,.24,[0,1,.2],[0,0,1],.1,.05,.6,[.6,-1,-.2]);
    if(i===1){/* right hand gestures */
      if(F.wave>0){const f=hpt(-.11,.2,.13,_v[38]);tg.lerp(f.applyMatrix4?f:f,F.wave);fd.lerp(E3(-.5,.8,.2,_v[37]),F.wave);pn.lerp(E3(0,0,1,_v[37]),F.wave);curl+=(1.6-curl)*F.wave;ix+=(0-ix)*F.wave;pole.lerp(E3(-1,-.2,-.2,_v[37]),F.wave)}
      if(F.throwW>0){const p2=F.throw||0,wz=p2<.35?-.25*(p2/.35):-.25+.85*sm(.35,.7,p2);ov(F.throwW,.25,.28+.2*Math.sin(Math.min(1,p2)*Math.PI),wz,[0,.3,1],[0,-1,0],p2<.5?1.5:.05,p2<.5?1.5:.0,.3,[.8,-.4,-.6])}
      if(F.drop>0)ov(F.drop,.36,-.3,-.22,[.3,-1,-.3],[0,0,-1],.1,.05,.4,[.8,0,.3]);
      if(F.drink>0){const m=hpt(-.03,.03,.17,_v[38]);tg.lerp(m,F.drink);fd.lerp(E3(-.9,.1,.2,_v[37]),F.drink);pn.lerp(E3(1,0,0,_v[37]),F.drink);curl+=(1.2-curl)*F.drink;ix+=(1.2-ix)*F.drink;pole.lerp(E3(-.8,-1,0,_v[37]),F.drink)}}
    /* signature idles */
    if(sig>0){const ss=st.sig,cyc=(t*.55)%4;
      if(ss==='glasses'){if(i===1){const w=sig*sm(.2,.5,cyc)*(1-sm(1.3,1.6,cyc));const m=hpt(-.12,.15,.13,_v[38]);tg.lerp(m,w);fd.lerp(E3(.1,1,.3,_v[37]),w);pn.lerp(E3(0,0,1,_v[37]),w);ix+=(0-ix)*w;curl+=(1.6-curl)*w;pole.lerp(E3(-1,-.5,-.3,_v[37]),w)}}
      else if(ss==='hype'){const w=sig*(Math.sin(t*3.1+i*Math.PI)>.2?1:.3);ov(w,.16,.3+Math.abs(Math.sin(t*6.2))*.06,.12,[0,1,.2],[-1,0,0],1.6,1.6,.2,[.9,-.3,-.3])}
      else if(ss==='headset'){if(i===1){const m=hpt(-.2,.12,.03,_v[38]);tg.lerp(m,sig);fd.lerp(E3(.3,1,.2,_v[37]),sig);pn.lerp(E3(1,0,0,_v[37]),sig);curl+=(.6-curl)*sig;pole.lerp(E3(-1,-.4,-.2,_v[37]),sig)}else{ov(sig,.1,-.25,.3+Math.sin(t*14)*.01,[-.2,-.5,1],[0,-1,0],.3,Math.sin(t*16)>0?.1:.5,.3)}}
      else if(ss==='power'){ov(sig,-.06,-.06,.17,[-1,.1,.2],[0,-1,0],.9,.9,.6,[.9,-.4,-.2]);tg.y+=i?.03*sig:0}
      else if(ss==='thumbs'){if(i===1)ov(sig,.18,.1+Math.sin(t*2)*.02,.3,[0,0,1],[-1,0,0],1.6,1.6,0,[1,-.3,-.3]);else{const w=sig*sm(.3,.6,cyc)*(1-sm(1.4,1.7,cyc));const m=hpt(.1,.22,.15,_v[38]);tg.lerp(m,w);fd.lerp(E3(0,1,.4,_v[37]),w);curl+=(.3-curl)*w}}
      else if(ss==='frame'){if(i===0){const m=hpt(.07,.23,-.06,_v[38]);tg.lerp(m,sig);fd.lerp(E3(-.6,.3,-.4,_v[37]),sig);pn.lerp(E3(-.3,-.2,-1,_v[37]),sig);curl+=(.5-curl)*sig;pole.lerp(E3(1,.6,.2,_v[37]),sig)}else ov(sig,.2,-.3,.12,[-.2,-.8,.4],[1,-.3,0],.6,.6,.4,[1,-.2,-.6])}
      else if(ss==='guns'){const rec=Math.max(0,Math.sin(t*4+i*1.3))**8*.05;ov(sig,.12,.14+rec,.36-rec,[0,.1,1],[-1,0,0],1.6,0,0,[.9,-.5,-.2])}}
    /* tricks */
    if(tk>0&&trk){if(tuck>0)ov(tuck,.05,-.24,.34,[0,-.5,1],[-1,0,0],1.3,1.3,.6,[.8,-.3,-.5]);
      if(spinT>0)ov(spinT,-.1,-.05,.16,[-1,.2,.1],[0,0,-1],1.0,1.0,.6,[.7,-1,-.2]);
      if(grab>0){if(i===1)ov(grab,ar?.06:.2,ar?-.36:-.42,ar?.3:.1,[0,-1,.3],[1,0,0],1.4,1.4,.6,[.8,0,-.4]);/*SEAT armchairs: grab in front of the knee, not down through the armrest*/else ov(grab,.2,.45,0,[.2,1,0],[0,0,1],.2,.1,.4,[.9,-.2,-.3])}
      if(open>0)ov(open,.44,.2,.05,[1,.3,0],[0,-1,0],0,0,.4,[.2,-1,-.4])}
    /* armrest / frame clearance: arms outside the frame stay above it */
    if(ar){const ax=(ar.x+.03)*rs,ay=(ar.y-rp.y)*rs+.08;if(Math.abs(tg.x)>ax-.05&&tg.y<ay)tg.y+=(ay-tg.y)*sm(ax-.05,ax+.02,Math.abs(tg.x))}
    const cur=R.hand[i]||(R.hand[i]=tg.clone());cur.lerp(tg,1-Math.exp(-dt*(14+12*MW[2]+10*tk)));
    if(ar){const ax=(ar.x+.03)*rs,ay=(ar.y-rp.y)*rs+.08;if(Math.abs(cur.x)>ax-.05&&cur.y<ay)cur.y+=(ay-cur.y)*sm(ax-.05,ax+.02,Math.abs(cur.x))}/*SEAT the smoothed hand clears the armrest too*/
    ik(R,bi['sh'+side],bi['el'+side],cur,len.au,len.af,pole,false);
    /* hand frame: y = -fingers, x = -s * palm normal */
    const y=_v[22].copy(fd).normalize().negate(),x=_v[23].copy(pn).multiplyScalar(-s);x.addScaledVector(y,-x.dot(y));if(x.lengthSq()<1e-5)x.set(1,0,0);x.normalize();const z=_v[24].crossVectors(x,y);
    setW(R,bi['wr'+side],qBasis(_q[4],x,y,z));
    R.curl[i]+=(curl-R.curl[i])*k;R.ix[i]+=(ix-R.ix[i])*k;R.tb[i]+=(tb-R.tb[i])*k;
    fk(R,bi['fi'+side],_q[5].setFromAxisAngle(E3(0,0,1,_v[38]),-s*R.curl[i]*1.05));fk(R,bi['ix'+side],_q[5].setFromAxisAngle(E3(0,0,1,_v[38]),-s*R.ix[i]*1.05));
    fk(R,bi['tb'+side],_q[5].setFromEuler(_e.set(-.3+R.tb[i]*.9,0,-s*(.2+R.tb[i]*.5),'XYZ')))}
  /* prop: coffee cup while drinking */
  const pv=(F.drink||0)>.3?1:0;bn[bi.prop].scale.setScalar(Math.max(.0001,pv));bn[bi.prop].rotation.set(0,0,-1.3);
  /* ---- face ---- */
  CAST.face(R,g,F,dt,MW,AW,BW,tk,trk);
  /* ---- secondary motion: hair / ponytail / lanyard springs driven by world motion and gravity ---- */
  CAST.springs(R,g,dt,spd);
};
/* expressions: mouth shape, brows, lids, eye size, pupils, blink */
CAST.face=function(R,g,F,dt,MW,AW,BW,tk,trk){const st=R.s,bi=R.bi,bn=R.bones,t=R.t;
  const shock=Math.max(F.flinch||0,(F.shake||0),MW[2],F.stum||0),lv=F.lv||0,drift=MW[3]*(lv>0?1:.4);
  let m=st.mouth,brY=0,brA=0,lid=st.lid,wide=1,one=0;
  if(F.slump>.3){m=5;brA=-.5;lid=.45;brY=.006}
  else if(F.up>.3||F.taunt2){m=1;brY=.01;lid=0}
  if(BW>.4){m=1;brY=.012;brA=-.12;lid=0;wide=1.08}
  if(AW>.4){m=trk?1:2;brY=.012;lid=0;wide=1.12}
  if(drift>.5){m=3;brA=.55;brY=-.006;lid=.3}
  if((F.wave||0)>.3){m=4;lid=.5;brA=.2;one=1}
  if((F.slow||0)>.3){m=2;brA=-.55;brY=.012;wide=1.15}
  if(shock>.3){m=2;brY=.022;brA=-.2;lid=0;wide=1.3}
  if(F.sig>.3){if(st.sig==='frame'){m=4;one=Math.sin(t*1.3)>.5?2:0;brA=.12}else if(st.sig==='guns'){m=1;one=Math.sin(t*4)>.6?2:0}else if(st.sig==='power'){m=4;lid=.42;brA=.15}else if(st.sig==='hype'){m=1;brY=.01}}
  if(trk==='grab'&&tk>.5){m=1;one=2}
  if(F.drink>.5){m=2;lid=.6}
  /* mouth pop: snappy swap */
  const mk=1-Math.exp(-dt*28);for(let i=0;i<6;i++){R.mouth[i]+=((i===m?1:0)-R.mouth[i])*mk;const sc=R.mouth[i]<.02?1e-4:R.mouth[i];bn[bi['m'+i]].scale.set(sc*(i===m?1:1),sc,1)}
  /* brows */
  const bk=1-Math.exp(-dt*16);R.brow[0]+=(brY-R.brow[0])*bk;R.brow[1]+=(brA-R.brow[1])*bk;
  const bw=st.brow||[0,0];for(const[sd,x]of[['L',1],['R',-1]]){const b=bn[bi['br'+sd]],r0=R.rest[bi['br'+sd]];b.position.set(r0.x,r0.y+R.brow[0]+bw[0]+(one===1&&x>0?.016:0),r0.z);b.rotation.z=x*(R.brow[1]+bw[1])-(one===1&&x>0?.3:0)}
  /* blink */
  R.nb-=dt;if(R.nb<=0){R.blink=.14;R.nb=1.8+Math.random()*3.5;if(Math.random()<.2)R.nb=.25}
  R.blink=Math.max(0,R.blink-dt);const bl=R.blink>0?Math.sin(R.blink/.14*Math.PI):0;
  R.lid+=(lid-R.lid)*bk;R.wide+=(wide-R.wide)*bk;
  for(const[sd,x]of[['L',1],['R',-1]]){const wk=one===2&&x>0?1:0,sq=Math.max(bl,wk);bn[bi['lid'+sd]].scale.set(1,Math.max(1e-4,R.lid*(1-sq)),1);bn[bi['ey'+sd]].scale.set(R.wide*(1+.1*sq),R.wide*(1-.86*sq),1)}
  /* pupils look toward travel / glance */
  const ly=cl((g.head?g.head.rotation.y:0)*.02+(F.wave||0)*.008,-.008,.008);R.look[0]+=(ly-R.look[0])*bk;
  for(const sd of['L','R']){const b=bn[bi['pu'+sd]];b.position.set(R.look[0],-.002*(F.slump||0),0)}};
const _w=new T.Vector3(),_wq=new T.Quaternion(),_g=new T.Vector3();
CAST.springs=function(R,g,dt,spd){const bi=R.bi,bn=R.bones;R.root.updateWorldMatrix(true,false);R.root.matrixWorld.decompose(_w,_wq,_v[39]);
  if(!R.wp){R.wp=_w.clone();R.wv.set(0,0,0)}const v=_v[38].copy(_w).sub(R.wp).divideScalar(Math.max(dt,1e-3));if(v.length()>60)v.set(0,0,0);const a=_v[37].copy(v).sub(R.wv).divideScalar(Math.max(dt,1e-3));R.wv.lerp(v,.5);R.wp.copy(_w);
  const iq=_q[6].copy(_wq).invert();a.applyQuaternion(iq);const vl=_v[36].copy(v).applyQuaternion(iq);
  /* gravity in the head frame */
  const hq=_q[7].copy(_wq).multiply(R.WQ[bi.head]).invert();_g.set(0,-1,0).applyQuaternion(hq);
  const cq=_q[8].copy(_wq).multiply(R.WQ[bi.chest]).invert(),gc=_v[35].set(0,-1,0).applyQuaternion(cq);
  const step=(sp,tx,tz,K,C)=>{sp.vx+=((tx-sp.ax)*K-sp.vx*C)*dt;sp.vz+=((tz-sp.az)*K-sp.vz*C)*dt;sp.ax+=sp.vx*dt;sp.az+=sp.vz*dt;sp.ax=cl(sp.ax,-1.6,1.6);sp.az=cl(sp.az,-1.4,1.4)};
  const hs=R.s.hairS,drag=cl(vl.z*.02,-.6,.9);
  if(hs==='pony'||hs==='bun'){const sp=R.spr[0],gx=Math.atan2(-_g.z,-_g.y),gz=Math.atan2(_g.x,-_g.y),K=hs==='pony'?70:160;
    step(sp,(hs==='pony'?gx+drag-a.z*.004:-a.z*.002+drag*.15),(hs==='pony'?gz:0)+a.x*.004,K,hs==='pony'?6:12);
    bn[bi.hair1].rotation.set(sp.ax*(hs==='pony'?1:.3),0,sp.az*(hs==='pony'?1:.3));
    if(hs==='pony'){const s2=R.spr[1];step(s2,sp.vx*.06+drag*.3,sp.vz*.06,90,7);bn[bi.hair2].rotation.set(s2.ax*.8,0,s2.az*.8)}}
  {const sp=R.spr[2],gx=Math.atan2(-gc.z,-gc.y),gz=Math.atan2(gc.x,-gc.y);step(sp,cl(gx+drag*.8-a.z*.003,-.2,1.6),gz+a.x*.003,60,5);bn[bi.hang].rotation.set(Math.max(-.2,sp.ax),0,sp.az)}};

/* ---------- Low/High switch at runtime (hulls only; geometry stays) ---------- */
CAST.gfx=function(g,on){if(g.rig&&g.rig.hull)g.rig.hull.visible=on};
})();

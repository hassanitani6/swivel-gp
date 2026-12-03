'use strict';
/* ===== Swivel GP — world: track geometry and themed scenery ===== */
let scene=null,TR=null,sun=null,boxes=[],obst=[],movers=[],gates=[],pads=[],mapBg=null,mapTf=null;
let nd=0;const TX={};
function nearMain(x,z,hint,win){const P=TR.P,N=TR.N;let b=hint,bd=1e12;for(let o=-win;o<=win;o++){const i=((hint+o)%N+N)%N,p=P[i],d=(p.x-x)*(p.x-x)+(p.z-z)*(p.z-z);if(d<bd){bd=d;b=i}}nd=Math.sqrt(bd);return b}
function nearList(L,x,z){let b=0,bd=1e12;for(let i=0;i<L.length;i++){const p=L[i],d=(p.x-x)*(p.x-x)+(p.z-z)*(p.z-z);if(d<bd){bd=d;b=i}}nd=Math.sqrt(bd);return b}
function tangents(P,closed){const n=P.length,T=[],Nn=[];for(let i=0;i<n;i++){const a=closed?P[(i+n-1)%n]:P[Math.max(0,i-1)],b=closed?P[(i+1)%n]:P[Math.min(n-1,i+1)];const t=new THREE.Vector3(b.x-a.x,0,b.z-a.z).normalize();T.push(t);Nn.push(new THREE.Vector3(t.z,0,-t.x))}return{T,Nn}}
function ribbon(P,Nn,hw,closed,mat,y,vs){const n=P.length,m=closed?n+1:n,pos=[],uv=[],nor=[],idx=[],HH=hOf(P);for(let j=0;j<m;j++){const i=j%n,p=P[i],q=Nn[i],yy=y+(HH?HH[i]:0);pos.push(p.x+q.x*hw,yy,p.z+q.z*hw,p.x-q.x*hw,yy,p.z-q.z*hw);uv.push(0,j/(vs||4),1,j/(vs||4));nor.push(0,1,0,0,1,0);if(j<m-1){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);const me=new THREE.Mesh(g,mat);me.receiveShadow=true;return me}
/* ribbon with world-scaled UVs (u across, v along) so tiling PBR textures keep their real size */
function ribbonW(P,Nn,hw,closed,mat,y,ts){const n=P.length,m=closed?n+1:n,pos=[],uv=[],nor=[],idx=[],HH=hOf(P);let sl=0;for(let j=0;j<m;j++){const i=j%n,p=P[i],q=Nn[i],yy=y+(HH?HH[i]:0);if(j>0){const a=P[(j-1)%n];sl+=Math.hypot(p.x-a.x,p.z-a.z)}pos.push(p.x+q.x*hw,yy,p.z+q.z*hw,p.x-q.x*hw,yy,p.z-q.z*hw);uv.push(hw/ts,sl/ts,-hw/ts,sl/ts);nor.push(0,1,0,0,1,0);if(j<m-1){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);const me=new THREE.Mesh(g,mat);me.receiveShadow=true;return me}
function scaleUV(g,k){const a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*k,a.getY(i)*k);a.needsUpdate=true;return g}
/* PBR floor material from a loaded texture set (High: colour+normal+roughness, Low: colour only, lit by Lambert) */
function floorMat(set,hi,th,o){const base=Object.assign({map:set.c,side:THREE.DoubleSide},o||{});if(hi&&set.o)base.aoMap=set.o;
  if(!hi)return new THREE.MeshLambertMaterial(base);
  const m=new THREE.MeshStandardMaterial(Object.assign(base,{roughness:1,metalness:th.fmetal||0,roughnessMap:set.r||null,normalMap:set.n||null}));if(set.n)m.normalScale.set(th.nrm||1,th.nrm||1);return m}
function wallMesh(P,Nn,hw,closed,skip,cA,cB,y0,y1,basic,th,set,hi,ts){const n=P.length,pos=[],col=[],uv=[],A=lin(cA),B=lin(cB),t=th||0,HH=hOf(P);ts=ts||3;let cum=0;
  for(const s of[1,-1]){cum=0;for(let j=0;j<(closed?n:n-1);j++){const i2=(j+1)%n,ax=P[j].x+Nn[j].x*s*hw,az=P[j].z+Nn[j].z*s*hw,bx=P[i2].x+Nn[i2].x*s*hw,bz=P[i2].z+Nn[i2].z*s*hw,sl=Math.hypot(bx-ax,bz-az),u0=cum/ts,u1=(cum+sl)/ts;cum+=sl;if(skip(ax,az)||skip(bx,bz))continue;{const cdx=P[i2].x-P[j].x,cdz=P[i2].z-P[j].z,cl=Math.hypot(cdx,cdz)||1;if((bx-ax)*cdx+(bz-az)*cdz<.2*cl*(sl||1)||sl<.3*cl)continue}
    const ha=HH?HH[j]:0,hb=HH?HH[i2]:0,quad=(ax,az,bx,bz,ua,ub)=>{pos.push(ax,y0+ha,az,bx,y0+hb,bz,bx,y1+hb,bz,ax,y0+ha,az,bx,y1+hb,bz,ax,y1+ha,az);uv.push(ua,y0/ts,ub,y0/ts,ub,y1/ts,ua,y0/ts,ub,y1/ts,ua,y1/ts)};quad(ax,az,bx,bz,u0,u1);let nq=1;
    if(t){const cx=P[j].x+Nn[j].x*s*(hw+t),cz=P[j].z+Nn[j].z*s*(hw+t),dx=P[i2].x+Nn[i2].x*s*(hw+t),dz=P[i2].z+Nn[i2].z*s*(hw+t);quad(cx,cz,dx,dz,u0,u1);pos.push(ax,y1+ha,az,bx,y1+hb,bz,dx,y1+hb,dz,ax,y1+ha,az,dx,y1+hb,dz,cx,y1+ha,cz);uv.push(u0,0,u1,0,u1,t/ts,u0,0,u1,t/ts,u0,t/ts);nq=3}
    const h=Math.sin(j*12.9898)*43758.5453,jt=1+((h-Math.floor(h))-.5)*.16,c=(j>>2)&1?A:B;
    // baked ambient occlusion: darker where the wall meets the floor, per-segment brightness variation
    const k=nq===3?[.62,.62,1,.62,1,1,.62,.62,1,.62,1,1,1,1,1,1,1,1]:[.62,.62,1,.62,1,1];for(let q=0;q<k.length;q++){const f=(basic?1:k[q])*jt;col.push(c.r*f,c.g*f,c.b*f)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('uv2',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  let mat;if(basic)mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  else if(set)mat=floorMat(set,hi,{nrm:1,fmetal:0},{vertexColors:true,color:0xffffff,side:THREE.DoubleSide});
  else mat=VM(.5,.05,{side:THREE.DoubleSide});
  const m=new THREE.Mesh(g,mat);if(!basic){m.castShadow=true;m.receiveShadow=true}return m}
function speck(g,w,h,n,cols,seed,sz){const r=rng(seed||5);n=Math.floor(n/14);for(let i=0;i<n;i++){g.fillStyle=cols[Math.floor(r()*cols.length)];const s=2+r()*(sz||2)*2;g.fillRect(r()*w,r()*h,s,s)}}
/* painted-look helpers: flat shapes, no photo noise */
function kerb(g,w,h,x,wd,c1,c2,n){const s=h/(n||4);for(let i=0;i<(n||4);i++){g.fillStyle=i&1?c2:c1;g.fillRect(x,i*s,wd,s+1)}}
function dash(g,w,h,c){g.fillStyle=c;g.fillRect(w/2-5,h*.08,10,h*.4)}
const INK='#171027';
const THEMES={
 office:{sky:[0xffe7c2,0xffe7c2],fog:[110,420],hemi:[0xfff4e6,0x7a62b8,.9],sun:[.9,0xffe6bf],wall:[0xff8a5b,0xffc857,0x2b2347,1.15],exp:1.0,ceilK:10,gts:7,rts:15,gtint:0xffffff,rtint:0xffffff,nrm:1,envI:1.0,hemiK:.45,sunK:1.5,
  toon:{shadow:0x6a4fb0,mid:0xb59be0,rim:0xffd9a8,ink:0x1c1233,shK:.6},
  marks:()=>ctex(256,128,(g,w,h)=>{kerb(g,w,h,0,14,'#ff6b4a','#fff4de');kerb(g,w,h,w-14,14,'#ff6b4a','#fff4de');dash(g,w,h,'rgba(255,255,255,.95)')}),
  ground:()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#5d57c9';g.fillRect(0,0,w,h);g.fillStyle='#6f69dc';g.fillRect(0,0,w/2,h/2);g.fillRect(w/2,h/2,w/2,h/2);g.strokeStyle='#4a43aa';g.lineWidth=3;g.strokeRect(0,0,w,h)}),
  road:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#f6e6c0';g.fillRect(0,0,w,h);g.fillStyle='#efd9a6';g.fillRect(0,h/2,w,h/2);kerb(g,w,h,0,14,'#ff6b4a','#fff4de');kerb(g,w,h,w-14,14,'#ff6b4a','#fff4de');dash(g,w,h,'#ffffff')})},
 city:{sky:[0x2fa8ff,0xffefc4],fog:[170,560],hemi:[0xe4f2ff,0x7c6cb8,.95],sun:[1.0,0xfff0cc],wall:[0xff5a5f,0xf6efe2,0x2b2347,.5],exp:.95,gts:10,rts:13,gtint:0xffffff,rtint:0xffffff,nrm:1,envI:1.0,hemiK:.5,sunK:1.5,
  toon:{shadow:0x5a4fb0,mid:0xa9a2e0,rim:0xfff0b8,ink:0x1a1030,shK:.62},
  marks:()=>ctex(256,128,(g,w,h)=>{kerb(g,w,h,6,12,'#ffffff','#ff5a5f');kerb(g,w,h,w-18,12,'#ffffff','#ff5a5f');dash(g,w,h,'#ffd23f')}),
  ground:()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#e4d8c4';g.fillRect(0,0,w,h);g.fillStyle='#d9ccb4';g.fillRect(0,0,w/2,h/2);g.fillRect(w/2,h/2,w/2,h/2);g.strokeStyle='#bfae92';g.lineWidth=3;g.strokeRect(0,0,w,h)}),
  road:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#4f5778';g.fillRect(0,0,w,h);g.fillStyle='#585f82';g.fillRect(0,0,w,h/2);kerb(g,w,h,6,12,'#ffffff','#ff5a5f');kerb(g,w,h,w-18,12,'#ffffff','#ff5a5f');dash(g,w,h,'#ffd23f')})},
 server:{sky:[0x0b0720,0x2a0f5c],fog:[60,340],hemi:[0xa58cff,0x1a0f4a,.95],sun:[.55,0xb89cff],wall:[0x3a2a8c,0x2a1f66,0x2de2e6,1.0],exp:1.1,gts:12,rts:12,gtint:0xffffff,rtint:0xffffff,nrm:1,envI:.5,hemiK:.9,sunK:1.6,neon:1,gEnvK:.2,
  toon:{shadow:0x1a0f5a,mid:0x5a3fc0,rim:0x2de2e6,ink:0x07031a,shK:.55,rimK:.8},
  marks:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#2de2e6';g.fillRect(0,0,12,h);g.fillRect(w-12,0,12,h);g.fillStyle='#ff3d9a';g.fillRect(w/2-5,h*.08,10,h*.4)}),
  ground:()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#1b1148';g.fillRect(0,0,w,h);g.fillStyle='#231760';g.fillRect(0,0,w/2,h/2);g.fillRect(w/2,h/2,w/2,h/2);g.strokeStyle='#1f8fa8';g.lineWidth=1.5;g.strokeRect(0,0,w,h)}),
  road:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#2a1f66';g.fillRect(0,0,w,h);g.fillStyle='#33277a';g.fillRect(0,0,w,h/2);g.fillStyle='#2de2e6';g.fillRect(0,0,12,h);g.fillRect(w-12,0,12,h);g.fillStyle='#ff3d9a';g.fillRect(w/2-5,h*.08,10,h*.4)})},
 moon:{sky:[0x07061a,0x1a1040],fog:null,hemi:[0xd6ccff,0x4a3f7a,.8],sun:[1.0,0xfff8ee],wall:[0xff9a3c,0xf2efe9,0x2b2347,.75],exp:1.0,gts:14,rts:11,gtint:0xffffff,rtint:0xffffff,nrm:1,envI:.35,hemiK:.7,sunK:1.6,
  toon:{shadow:0x4a3f9a,mid:0x9a8ad8,rim:0xffc89a,ink:0x0e0820,shK:.55},
  marks:()=>ctex(256,128,(g,w,h)=>{kerb(g,w,h,0,14,'#ff9a3c','#f2efe9');kerb(g,w,h,w-14,14,'#ff9a3c','#f2efe9');dash(g,w,h,'#f2efe9')}),
  ground:()=>ctex(256,256,(g,w,h)=>{g.fillStyle='#7f74a6';g.fillRect(0,0,w,h);const r=rng(9);for(let i=0;i<9;i++){const x=r()*w,y=r()*h,s=14+r()*30;g.fillStyle='#6a5f92';g.beginPath();g.arc(x,y,s,0,7);g.fill();g.strokeStyle='#a99ed0';g.lineWidth=4;g.stroke()}}),
  road:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#6f6890';g.fillRect(0,0,w,h);g.fillStyle='#78719a';g.fillRect(0,0,w,h/2);kerb(g,w,h,0,14,'#ff9a3c','#f2efe9');kerb(g,w,h,w-14,14,'#ff9a3c','#f2efe9');dash(g,w,h,'#f2efe9')})}
};

THEMES.sky={sky:[0x13123a,0x5a3aa8],fog:[160,900],hemi:[0xb8a8ff,0x20206a,.8],sun:[.8,0xd8ccff],wall:[0x4a3a98,0x3a2f7a,0x7dffd9,.85],exp:1.15,gts:0,rts:9,gtint:0xffffff,rtint:0xffffff,nrm:.8,envI:.6,hemiK:.8,sunK:1.5,neon:1,noGround:1,
  toon:{shadow:0x24206a,mid:0x6a58c8,rim:0x7dffd9,ink:0x0a0722,shK:.55,rimK:.7},
  marks:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#7dffd9';g.fillRect(4,0,10,h);g.fillRect(w-14,0,10,h);g.fillStyle='rgba(255,255,255,.8)';g.fillRect(w/2-4,h*.1,8,h*.35)}),
  ground:()=>ctex(16,16,(g,w,h)=>{g.fillStyle='#0a1020';g.fillRect(0,0,w,h)}),
  road:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#2b2a5c';g.fillRect(0,0,w,h);g.fillStyle='#35346e';g.fillRect(0,0,w,h/2);g.fillStyle='#7dffd9';g.fillRect(0,0,12,h);g.fillRect(w-12,0,12,h)})};
/* M2 looks: palette sets for the three new tracks (their scenery lives in m2.js). Base theme (office / city) still picks the GLB pack, deco fallback and gameplay tables. */
THEMES.garage=Object.assign({},THEMES.office,{sky:[0x2c2a70,0xf2a07c],fog:[90,380],hemi:[0xffe6cc,0x6a52b0,.92],sun:[.95,0xffc48c],wall:[0xcdc6da,0xb2abc4,0xffc83a,.95],exp:1,gts:8,rts:12,ceilK:0,
  toon:{shadow:0x4a3a8c,mid:0xa08ad8,rim:0xffc89a,ink:0x1a1030,shK:.6},
  marks:()=>ctex(256,128,(g,w,h)=>{kerb(g,w,h,0,14,'#ffd23f','#171027');kerb(g,w,h,w-14,14,'#ffd23f','#171027');g.fillStyle='rgba(255,255,255,.95)';g.fillRect(w/2-5,h*.1,10,h*.35)}),
  ground:()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#8c88ac';g.fillRect(0,0,w,h);g.fillStyle='#9a96ba';g.fillRect(0,0,w/2,h/2);g.fillRect(w/2,h/2,w/2,h/2);g.strokeStyle='#6e6a90';g.lineWidth=3;g.strokeRect(0,0,w,h);g.strokeStyle='#ffd23f';g.lineWidth=3;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h*.4);g.stroke()}),
  road:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#4d5072';g.fillRect(0,0,w,h);g.fillStyle='#565a7e';g.fillRect(0,0,w,h/2);g.fillStyle='rgba(255,255,255,.18)';for(let i=0;i<5;i++)g.fillRect(30+i*46,h*.55,4,h*.4);kerb(g,w,h,0,14,'#ffd23f','#171027');kerb(g,w,h,w-14,14,'#ffd23f','#171027');g.fillStyle='#ffffff';g.fillRect(w/2-5,h*.08,10,h*.4)})});
THEMES.airport=Object.assign({},THEMES.office,{sky:[0x3fa9ff,0xdff4ff],fog:[150,620],hemi:[0xeaf6ff,0x8a7fc8,.95],sun:[1.0,0xfff4dc],wall:[0x2f7dd1,0xf6efe2,0xffd23f,.85],exp:.98,gts:9,rts:13,ceilK:0,
  toon:{shadow:0x4a55b8,mid:0xa9b4ee,rim:0xcfeaff,ink:0x16183a,shK:.6},
  marks:()=>ctex(256,128,(g,w,h)=>{kerb(g,w,h,0,14,'#ffd23f','#171027');kerb(g,w,h,w-14,14,'#ffd23f','#171027');g.fillStyle='#ffffff';g.fillRect(w/2-5,h*.1,10,h*.4)}),
  ground:()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#4e5678';g.fillRect(0,0,w,h);g.fillStyle='#565f84';g.fillRect(0,0,w/2,h/2);g.fillRect(w/2,h/2,w/2,h/2);g.strokeStyle='#ffd23f';g.lineWidth=2;g.setLineDash([10,10]);g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke()}),
  road:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#8696c4';g.fillRect(0,0,w,h);g.fillStyle='#7c8cbc';g.fillRect(0,0,w/2,h/2);g.fillRect(w/2,h/2,w/2,h/2);g.strokeStyle='#6a7aaa';g.lineWidth=2;g.strokeRect(0,0,w,h);kerb(g,w,h,0,14,'#ffd23f','#171027');kerb(g,w,h,w-14,14,'#ffd23f','#171027');g.fillStyle='#ffffff';g.fillRect(w/2-4,h*.08,8,h*.4)})});
THEMES.rooftop=Object.assign({},THEMES.city,{sky:[0x5576e0,0xffc58e],fog:[130,760],hemi:[0xfff0d8,0x7058b8,.92],sun:[1.05,0xffd9a0],wall:[0xff8a1f,0xf6efe2,0x2b2347,.9],exp:1,gts:10,rts:12,noGround:1,
  toon:{shadow:0x6a3f9a,mid:0xc29ae0,rim:0xffd9a8,ink:0x1c1030,shK:.6},
  marks:()=>ctex(256,128,(g,w,h)=>{kerb(g,w,h,0,14,'#ff8a1f','#171027');kerb(g,w,h,w-14,14,'#ff8a1f','#171027');g.fillStyle='#ffd23f';g.fillRect(w/2-5,h*.08,10,h*.4)}),
  ground:()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#b4a6a4';g.fillRect(0,0,w,h);g.fillStyle='#a79a98';g.fillRect(0,0,w/2,h/2);g.fillRect(w/2,h/2,w/2,h/2);g.strokeStyle='#8a7e84';g.lineWidth=3;g.strokeRect(0,0,w,h)}),
  road:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#6d6672';g.fillRect(0,0,w,h);g.fillStyle='#766f7c';g.fillRect(0,0,w,h/2);kerb(g,w,h,0,14,'#ff8a1f','#171027');kerb(g,w,h,w-14,14,'#ff8a1f','#171027');g.fillStyle='#ffd23f';g.fillRect(w/2-5,h*.08,10,h*.4)})});
const SHIRT=[0x2f7dd1,0xf2a516,0x27a567,0xc0344d,0x7a5cc4,0xe86aa6,0xf4f4f4,0x444a58];

/* ===== atmosphere helpers: everything below is High graphics, single view only (TR.fxs runs from the render loop) ===== */
function fxAdd(f){(TR.fxs=TR.fxs||[]).push(f)}
function fxOn(){return !!TX.hi&&!(typeof RC!=='undefined'&&RC&&RC.mode==='2p')}
/* world-fixed floating motes that wrap around the camera */
function dustField(o){if(!fxOn())return;const n=o.n,bx=o.box[0],by=o.box[1],bz=o.box[2],r=rng(o.seed||3),P=new Float32Array(n*3),V=[];
  for(let i=0;i<n;i++){P[i*3]=(r()-.5)*bx;P[i*3+1]=o.y0+r()*by;P[i*3+2]=(r()-.5)*bz;V.push([(r()-.5)*o.sp,(r()-.5)*o.sp*.35,(r()-.5)*o.sp,r()*6.3])}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));const m=new THREE.Points(g,new THREE.PointsMaterial({color:o.col,size:o.size,sizeAttenuation:true,transparent:true,opacity:o.op,depthWrite:false}));m.frustumCulled=false;scene.add(m);let t=0;
  fxAdd(dt=>{const c=views[0].cam.position,a=g.attributes.position.array;t+=dt;
    for(let i=0;i<n;i++){const v=V[i];let x=a[i*3]+v[0]*dt,y=a[i*3+1]+(v[1]+Math.sin(t*.5+v[3])*.03)*dt,z=a[i*3+2]+v[2]*dt;
      x=c.x+((x-c.x+bx/2)%bx+bx)%bx-bx/2;z=c.z+((z-c.z+bz/2)%bz+bz)%bz-bz/2;if(y>o.y0+by)y=o.y0;if(y<o.y0)y=o.y0+by;a[i*3]=x;a[i*3+1]=y;a[i*3+2]=z}
    g.attributes.position.needsUpdate=true})}
/* suspended ceiling: 600 mm tiles on a T-bar grid, recessed 1200x600 light panels (glowing, picked up by bloom on High), one texture period = 4.8 m */
const CEIL_P=4.8,CEIL_PV=1-224/512;
function ceilTex(panel){return ctex(512,512,(g,W,H)=>{if(!panel){g.fillStyle='#e4e4df';g.fillRect(0,0,W,H);const r=rng(11);for(let i=0;i<1800;i++){const v=222+Math.floor(r()*12);g.fillStyle='rgb('+v+','+v+','+(v-3)+')';g.fillRect(r()*W,r()*H,2,2)}
      g.fillStyle='#c4c5c2';for(let i=0;i<=8;i++){g.fillRect(i*64-1.5,0,3,H);g.fillRect(0,i*64-1.5,W,3)}g.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<=8;i++){g.fillRect(i*64+1.5,0,1,H);g.fillRect(0,i*64+1.5,W,1)}
      g.fillStyle='#b9bbbf';g.fillRect(190,190,132,68);g.fillStyle='#d6d8dc';g.fillRect(193,193,126,62)}
    g.clearRect(0,0,0,0)});}
function lightPanelTex(){return ctex(512,512,(g,W,H)=>{g.fillStyle='#000';g.fillRect(0,0,W,H);const gr=g.createLinearGradient(0,192,0,256);gr.addColorStop(0,'#fff6e8');gr.addColorStop(.5,'#ffffff');gr.addColorStop(1,'#f4f8ff');g.fillStyle=gr;g.fillRect(196,196,120,56);g.fillStyle='rgba(120,128,150,.55)';for(const x of[236,276])g.fillRect(x,196,2,56)})}
function officeCeiling(x0,x1,z0,z1){const w=x1-x0,dp=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,Y=10,mk=(tx,mat)=>{const cg=new THREE.PlaneGeometry(w,dp),ua=cg.attributes.uv;for(let i=0;i<ua.count;i++)ua.setXY(i,ua.getX(i)*w/CEIL_P,ua.getY(i)*dp/CEIL_P);tx.anisotropy=TX.hi?8:2;const m=new THREE.Mesh(cg,mat);m.rotation.x=Math.PI/2;m.position.set(cx,Y,cz);scene.add(m);return m};
  const base=ceilTex(false);base.minFilter=THREE.LinearMipmapLinearFilter;
  if(TX.hi){const m=mk(base,new THREE.MeshBasicMaterial({map:base,color:new THREE.Color(.93,.93,.92)}));
    const pt=lightPanelTex();const p=mk(pt,new THREE.MeshBasicMaterial({map:pt,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:new THREE.Color(1,1,1).multiplyScalar(TR.post?2.6:1.15)}));p.position.y=Y-.02}
  else{const bt=ceilTex(false),pt=ctex(512,512,(g,W,H)=>{});mk(bt,new THREE.MeshBasicMaterial({map:bt,color:0xdadad6}));
    /* Low: panels baked into one texture, no extra pass */
    const c=bt.image.getContext?bt.image:null;if(c){const g=c.getContext('2d');const gr=g.createLinearGradient(0,192,0,256);gr.addColorStop(0,'#fff6e8');gr.addColorStop(1,'#f4f8ff');g.fillStyle=gr;g.fillRect(196,196,120,56);bt.needsUpdate=true}}}
function lightShafts(){if(!fxOn())return;const P=TR.P,N=TR.N,bb=TR.bb,x0=bb.minX-46,z0=bb.minZ-46,geo=new THREE.CylinderGeometry(.5,2.1,9.6,14,1,true),col=[],pa=geo.attributes.position;
  for(let i=0;i<pa.count;i++){const t=Math.min(1,Math.max(0,1-(pa.getY(i)+4.8)/9.6)),v=Math.pow(1-t,1.6)*.9;col.push(v,v*.98,v*.93)}geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.085,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),R=rng(9),step=Math.max(8,Math.round(34/TR.sp)),seen=new Set();
  for(let i=Math.floor(R()*step);i<N;i+=step){const s=(i/step)&1?1:-1,o=TR.hw+4+R()*7,x=P[i].x+TR.Nn[i].x*s*o,z=P[i].z+TR.Nn[i].z*s*o,px=x0+CEIL_P*(Math.round((x-x0)/CEIL_P-.5)+.5),pz=z0+CEIL_P*(Math.round((z-z0)/CEIL_P-CEIL_PV)+CEIL_PV),k=px+','+pz;if(seen.has(k))continue;seen.add(k);
    const m=new THREE.Mesh(geo,mat);m.position.set(px,5.2,pz);scene.add(m)}}
function decoOffice(B,E,R,free,bb,BS){
  const mod=!!GFX.lib('desk'),x0=bb.minX-46,x1=bb.maxX+46,z0=bb.minZ-46,z1=bb.maxZ+46,pcs=[0x8fa3bf,0xb7a98f,0x9fb59a,0xb08f9f],scr=[0x7fd6ff,0xb8f5c0,0xffffff,0xffe08a];
  for(let x=x0+5;x<x1-4;x+=7.2)for(let z=z0+5;z<z1-4;z+=7.2){const d=free(x,z);if(d<TR.hw+4.4||d>64)continue;const k=R(),ry=Math.floor(R()*4)*Math.PI/2,near=mod&&d<9;B.at(x,0,z,ry);E.at(x,0,z,ry);
    if(k<.6){const pc=pcs[Math.floor(R()*4)],sc=scr[Math.floor(R()*4)];B.box(3.4,1.5,.12,pc,0,.75,-1.6).box(.12,1.5,3.2,pc,-1.7,.75,0).box(3.4,.06,.16,0x4a5568,0,1.52,-1.6).box(.16,.06,3.2,0x4a5568,-1.7,1.52,0);
      if(near){const two=R()<.7;
        B.model('desk',-.74,0,-1.18,2.05,2.05,2.05,0).model('desk',.74,0,-1.18,2.05,2.05,2.05,0);
        B.model('computerScreen',-.74,.78,-1.3,2.1,2.1,2.1,0);E.box(.62,.4,.01,sc,-.74,1.12,-1.2);
        if(two){B.model('computerScreen',.74,.78,-1.3,2.1,2.1,2.1,0);E.box(.62,.4,.01,scr[Math.floor(R()*4)],.74,1.12,-1.2)}
        B.model('computerKeyboard',-.74,.78,-.92,2,2,2,0).model('computerMouse',-.2,.78,-.92,2,2,2,0);
        if(R()<.5)B.model('laptop',.74,.78,-1.0,2,2,2,.3);else B.model('books',.9,.78,-1.2,2,2,2,R()*3);
        if(R()<.6)B.model('plantSmall'+(1+Math.floor(R()*2)),1.3,.78,-1.55,2.4,2.4,2.4,R()*6);
        B.model('chairDesk',.1,0,-.25,2.1,2.1,2.1,Math.PI+(R()-.5)*.9,[0xd9d9e0,0xffffff,0xc0c8e0][Math.floor(R()*3)]);
        if(R()<.4)B.model('trashcan',1.4,0,-.9,2.6,2.6,2.6,0)}
      else{B.box(2.9,.08,1.1,0xd9b98a,0,.78,-.95).box(.08,.78,1,0x9aa0aa,-1.35,.39,-.95).box(.08,.78,1,0x9aa0aa,1.35,.39,-.95);
      B.box(.85,.52,.06,0x1b1d24,-.2,1.28,-1.2).box(.08,.22,.08,0x1b1d24,-.2,.93,-1.2);E.box(.76,.43,.01,sc,-.2,1.28,-1.165);
      B.box(.5,.03,.18,0x2b3140,-.2,.84,-.75).box(.3,.02,.4,0xffffff,.8,.83,-.9,R());if(R()<.5)B.cyl(.06,.13,SHIRT[Math.floor(R()*6)],1.1,.88,-.6);
      B.cyl(.3,.09,0x3a3f4a,.1,.52,.1).box(.5,.55,.08,0x3a3f4a,.1,.88,.4).cyl(.035,.45,0x8a8f99,.1,.26,.1).cyl(.28,.04,0x23262d,.1,.04,.1)}}
    else if(k<.68){B.box(1.3,1.1,.9,0xe6e6ea,0,.55,0).box(1.1,.25,.8,0xd0d2da,0,1.2,0).box(.9,.02,.5,0xffffff,0,1.34,0);E.box(.2,.08,.01,0x57ff7a,.4,.9,.455)}
    else if(k<.78){if(!(near&&B.model('pottedPlant',0,0,0,4.6,4.6,4.6,R()*6))){B.cone(.5,.7,0xa8623a,0,.35,0).sph(.8,0x3f9d4c,0,1.4,0).sph(.55,0x57b862,.3,1.95,.1).sph(.5,0x34883f,-.35,1.8,-.2)}}
    else if(k<.84){if(near){B.model('sideTable',0,0,0,3.2,3.2,3.2,0).model('kitchenCoffeeMachine',0,1.2,0,3.4,3.4,3.4,.3)}else{B.box(.5,1.1,.5,0xe6e6ea,0,.55,0).cyl(.24,.5,0x9fd8ff,0,1.35,0).cyl(.2,.04,0x7fb8e0,0,1.62,0)}}
    else if(k<.92){for(let i=0;i<3;i++){if(near){B.model(R()<.7?'bookcaseClosed':'bookcaseOpen',(i-1)*1.1,0,0,2.7,2.7,2.7,0)}else{B.box(1,2,.9,[0x8a8f99,0x9a9fa9,0x7f848e][i],(i-1)*1.05,1,0);for(let j=0;j<4;j++)B.box(.5,.05,.04,0x44474f,(i-1)*1.05,.35+j*.48,.46)}}}
    else if(k<.96){if(near){B.model('rugRectangle',0,.01,.6,2.6,1,2.4,0,0x8a96b8).model('loungeSofa',0,0,-.5,2.5,2.5,2.5,0,[0xe2452f,0x3d6fd6,0x27a567][Math.floor(R()*3)]).model('tableCoffee',0,0,1.1,2.4,2.4,2.4,0)}else B.box(2.4,.5,1,[0xe2452f,0x3d6fd6,0x27a567][Math.floor(R()*3)],0,.4,0).box(2.4,.7,.25,0x2b3140,0,.9,-.4).box(.25,.3,1,0x2b3140,-1.1,.75,0).box(.25,.3,1,0x2b3140,1.1,.75,0)}}
  for(let x=x0;x<=x1;x+=28)for(let z=z0;z<=z1;z+=28){if(free(x,z)<TR.hw+2.2)continue;TX.F.at(x,0,z,0).box(1.5,10,1.5,0xf0ece2,0,5,0);B.at(x,0,z,0).box(1.8,.4,1.8,0x4a5568,0,.2,0).box(1.7,.25,1.7,0xd8d2c4,0,9.8,0)}
  const w=x1-x0,dp=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;TX.F.at(0,0,0,0).box(w+2,10,1,0xf2eee6,cx,5,z0).box(w+2,10,1,0xf2eee6,cx,5,z1).box(1,10,dp+2,0xf2eee6,x0,5,cz).box(1,10,dp+2,0xf2eee6,x1,5,cz);B.at(0,0,0,0).box(w+2,.35,1.2,0x8a93a6,cx,.18,z0+.1).box(w+2,.35,1.2,0x8a93a6,cx,.18,z1-.1);E.at(0,0,0,0);
  for(let x=x0+8;x<x1-6;x+=11){E.box(8,4.4,.1,0x9fd4ff,x,5.2,z0+.56).box(8,4.4,.1,0x9fd4ff,x,5.2,z1-.56);B.box(.25,4.4,.2,0xffffff,x,5.2,z0+.6).box(.25,4.4,.2,0xffffff,x,5.2,z1-.6)}
  for(let z=z0+8;z<z1-6;z+=11){E.box(.1,4.4,8,0xb5dcff,x0+.56,5.2,z).box(.1,4.4,8,0xb5dcff,x1-.56,5.2,z)}
  officeCeiling(x0,x1,z0,z1);lightShafts();dustField({n:150,box:[44,9,44],y0:.4,sp:.5,size:.085,col:0xfff1da,op:.45,seed:5});
}
function decoCity(B,E,R,free,bb,BS){
  const mod=!!GFX.lib('building-a'),tex=!!(TX.X.fac&&TX.hi),bmod=mod&&!tex,LOW=['building-a','building-b','building-c','building-d','building-e','building-f','building-g','building-h'],TALL=['building-skyscraper-a','building-skyscraper-b','building-skyscraper-c','building-skyscraper-d','building-skyscraper-e'],CARS=['sedan','taxi','police','suv','van','delivery','hatchback-sports','garbage-truck'];
  const pal=[0xd9c9a8,0xc98f6b,0x9fb0c4,0xe2ddd2,0xb5694e,0x8aa39b,0xcbb9d6,0xf0d9a0];
  for(let x=bb.minX-90;x<bb.maxX+90;x+=34)for(let z=bb.minZ-90;z<bb.maxZ+90;z+=34){const d=free(x,z);if(d<TR.hw+17)continue;
    if(bmod){const tall=(d>55&&R()<.75)||R()<.2,nm=tall?TALL[Math.floor(R()*TALL.length)]:LOW[Math.floor(R()*LOW.length)],sc=(tall?12.5:13.5)+R()*3,sy=sc*(tall?1+R()*.45:.9+R()*.5),px=x+(R()-.5)*4,pz=z+(R()-.5)*4,i=nearList(TR.P,px,pz),ang=Math.round(Math.atan2(TR.P[i].x-px,TR.P[i].z-pz)/(Math.PI/2))*Math.PI/2;
      const tn=new THREE.Color(.82+R()*.3,.82+R()*.3,.82+R()*.3);B.at(px,0,pz,ang).model(nm,0,0,0,sc,sy,sc,0,tn);continue}
    const w=14+R()*9,dp=14+R()*9,h=12+Math.pow(R(),2)*(d>60?75:45),c=pal[Math.floor(R()*pal.length)],gl=R()<.5?0x2f4f72:0x3c6a8f;
    if(tex){const bx=x+(R()-.5)*4,bz=z+(R()-.5)*4,glass=h>44&&R()<.75,F2=glass?TX.FG:TX.FA,tc=[0xffffff,0xece4da,0xd9e0e8,0xf2e8d2][Math.floor(R()*4)];F2.at(bx,0,bz,0).box(w,h,dp,tc,0,h/2,0);
      B.at(bx,0,bz,0).box(w+.5,3.2,dp+.5,0x2f3338,0,1.6,0).box(w+.5,.4,dp+.5,0x5a5d63,0,3.4,0).box(w+.4,.6,dp+.4,0x4a4d54,0,h+.3,0).box(3.2,1.8,3.2,0x8a8f99,w*.2,h+1.4,-dp*.15).box(2,1.2,2.4,0x70757f,-w*.25,h+1.2,dp*.2);
      const aw=[0x8c3a30,0x2f5a46,0x34507a,0x9a6a28][Math.floor(R()*4)];B.box(w+1.6,.25,dp+1.6,aw,0,3.9,0);continue}
    B.at(x+(R()-.5)*4,0,z+(R()-.5)*4,0).box(w,h,dp,c,0,h/2,0);for(let y=4.2;y<h-1;y+=3.3)B.box(w+.14,1.6,dp+.14,gl,0,y,0);B.box(w+.4,.5,dp+.4,0x55585f,0,h+.25,0).box(3,1.6,3,0x8a8f99,w*.2,h+1,-dp*.15);
    const aw=[0xe2452f,0x27a567,0x3d6fd6,0xf2a516][Math.floor(R()*4)];B.box(w+1.6,.25,dp+1.6,aw,0,3.1,0)}
  const P=TR.P,Nn=TR.Nn,N=TR.N;
  for(let i=0;i<N;i+=9)for(const s of[1,-1]){const o=TR.hw+2.4,x=P[i].x+Nn[i].x*s*o,z=P[i].z+Nn[i].z*s*o;if(free(x,z)<TR.hw+2)continue;const k=(i/9+(s>0?0:1))%3,hd=Math.atan2(TR.T[i].x,TR.T[i].z);B.at(x,0,z,hd);E.at(x,0,z,0);
    if(k===0){if(!B.model(R()<.5?'tree-large':'tree-small',0,0,0,7.5,7.5+R()*2,7.5,R()*6)){B.cyl(.18,2.2,0x6b4a2e,0,1.1,0).sph(1.5,0x3f9d4c,0,3.2,0).sph(1.1,0x57b862,.5,4.1,.2).sph(1,0x34883f,-.6,3.9,-.3)}}
    else if(k===1){if(B.model('light-curved',0,0,0,8.5,8.5,8.5,s*Math.PI/2)){E.sph(.32,0xfff0b0,-s*Nn[i].x*1.7,5.45,-s*Nn[i].z*1.7)}else{B.cyl(.09,5.5,0x3a3f4a,0,2.75,0).box(1.6*-s,.1,.12,0x3a3f4a,-s*.8,5.5,0);E.sph(.28,0xfff0b0,0,5.35,0)}}
    else if(R()<.5){B.box(1.6,.1,.5,0x8a5a2b,0,.5,0).box(1.6,.5,.08,0x8a5a2b,0,.8,-.22).box(.1,.5,.5,0x3a3f4a,-.7,.25,0).box(.1,.5,.5,0x3a3f4a,.7,.25,0)}
    else{B.cyl(.3,.9,0x2f7d4f,0,.45,0).cyl(.33,.08,0x23262d,0,.92,0)}}
  for(let i=4;i<N;i+=13){const s=R()<.5?1:-1,o=TR.hw+5.6,x=P[i].x+Nn[i].x*s*o,z=P[i].z+Nn[i].z*s*o;if(free(x,z)<TR.hw+5)continue;const c=SHIRT[Math.floor(R()*8)],hd=Math.atan2(TR.T[i].x,TR.T[i].z);
    if(mod){const nm=CARS[Math.floor(R()*CARS.length)],tn=(nm==='taxi'||nm==='police'||nm==='garbage-truck')?_W:new THREE.Color(.8+R()*.5,.8+R()*.5,.8+R()*.5);BS.at(x,0,z,hd+(R()<.5?0:Math.PI)).model(nm,0,0,0,1.8,1.8,1.8,(R()-.5)*.06,tn);continue}
    B.at(x,0,z,hd);B.box(1.9,.7,4.3,c,0,.7,0).box(1.7,.62,2.2,0x1f2a3a,0,1.33,-.2).box(1.72,.1,2.24,c,0,1.66,-.2);for(const a of[-1,1])for(const b of[-1,1])B.cyl(.36,.3,0x15171c,a*.95,.36,b*1.35,0,Math.PI/2)}
}
function decoServer(B,E,R,free,bb,BS){
  const EL=fxOn()?[E,new Batch(70).opt({glow:TX.glow}),new Batch(70).opt({glow:TX.glow}),new Batch(70).opt({glow:TX.glow})]:[E];
  const led=[0x00ff9d,0x00e5ff,0xff3df0,0xffd23f,0x7a5cff],mod=!!GFX.lib('computer-system');
  for(let x=bb.minX-40;x<bb.maxX+40;x+=4.6)for(let z=bb.minZ-40;z<bb.maxZ+40;z+=8){const d=free(x,z);if(d<TR.hw+3.6||d>70)continue;
    if(R()<.12){if(mod&&d<45){const nm=['computer-system','computer-wide','display-wall-wide','container','computer'][Math.floor(R()*5)];B.at(x,0,z,Math.floor(R()*4)*Math.PI/2).model(nm,0,0,0,3.4,3.4,3.4,0)}continue}
    const h=3.4+Math.floor(R()*3)*.9,c=led[Math.floor(R()*5)];
    BS.at(x,0,z,0).box(1.9,h,3.2,0x182036,0,h/2,0).box(.14,h-.3,3.3,0x2b3552,-.97,h/2,0).box(.14,h-.3,3.3,0x2b3552,.97,h/2,0);B.at(x,0,z,0).box(2,.12,3.3,0x2a3350,0,h+.06,0).box(2.05,.1,3.35,0x1b2236,0,.05,0);for(const e of EL)e.at(x,0,z,0);for(let y=.5;y<h-.2;y+=.62){if(R()<.25)continue;EL[Math.floor(R()*EL.length)].box(.9+R()*.8,.07,3.24,R()<.8?c:led[Math.floor(R()*5)],(R()-.5)*.3,y,0)}}
  for(let i=0;i<TR.N;i+=24){const p=TR.P[i],h=Math.atan2(TR.T[i].x,TR.T[i].z),c=[0x00e5ff,0xff3df0][(i/24)&1];BS.at(p.x,0,p.z,h).box(.35,7,.35,0x1a2136,-TR.hw-1,3.5,0).box(.35,7,.35,0x1a2136,TR.hw+1,3.5,0).box(TR.hw*2+2.4,.35,.35,0x1a2136,0,7,0);E.at(p.x,0,p.z,h).box(TR.hw*2+1.6,.1,.12,c,0,6.8,0).box(.1,6.6,.1,c,-TR.hw-.8,3.4,0).box(.1,6.6,.1,c,TR.hw+.8,3.4,0)}
  for(let i=0;i<14;i++){const x=bb.minX+R()*(bb.maxX-bb.minX),z=bb.minZ+R()*(bb.maxZ-bb.minZ);if(free(x,z)<TR.hw+6)continue;const m=new THREE.Mesh(gCyl(1.6,1.6,60,12),new THREE.MeshBasicMaterial({color:lin(led[i%5]),transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.set(x,30,z);scene.add(m)}
  for(let k=1;k<EL.length;k++){const m=EL[k].mesh(true);if(!m)continue;scene.add(m);const mat=m.isGroup?m.children[0].material:m.material,ph=k*1.7;
    fxAdd(k===1?(dt=>{mat.color.setScalar(.45+.55*(.5+.5*Math.sin(performance.now()*.0042+ph)))}):k===2?(dt=>{mat.color.setScalar(Math.floor(performance.now()*.0045+ph)%3===0?.2:1)}):(dt=>{mat.color.setScalar(((Math.floor(performance.now()*.011)*2654435761)>>>0)%100<32?.18:1)}))}
}
function texBatches(F,FA,FG,X,hi){
  const mk=(B,set,o)=>{if(B.empty)return;const m=set?(hi?floorMat(set,hi,{nrm:1,fmetal:(o&&o.metal)||0},{vertexColors:true,color:0xffffff,side:THREE.FrontSide}):new THREE.MeshLambertMaterial({map:set.c,vertexColors:true})):VM(.8,0);const me=B.mesh(false,0,0,m);if(me)scene.add(me)};
  mk(F,X.pwall);mk(FA,X.fac);mk(FG,X.glass,{metal:.25})}

/* ===== Cloud Nine Skyway: night sky scenery - cloud sea below, moon, stars, aurora, floating light gantries ===== */
function cloudTex(seed,a0){const R=rng(seed);return ctex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<150;i++){const x=R()*w,y=R()*h,r=18+R()*46,al=(a0||.12)*(.5+R());for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);gr.addColorStop(0,'rgba(255,255,255,'+al+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x+ox-r,y+oy-r,r*2,r*2)}}})}
function decoSky(B,E,R,free,bb,BS){
  const P=TR.P,N=TR.N,hw=TR.hw,cx=(bb.minX+bb.maxX)/2,cz=(bb.minZ+bb.maxZ)/2,inGap=(i,m)=>TR.gaps.some(g=>{let d=((i-g.a)%N+N)%N;return d<g.len+m||d>N-m*2}),cyan=0x8ff6ff,pale=0xd6ecff;
  // floating light gantries: dark truss arches with glowing bars, no pylons below the deck
  for(let i=14,n=0;i<N;i+=24,n++){if(inGap(i,10))continue;const p=P[i],h=Math.atan2(TR.T[i].x,TR.T[i].z),big=n%4===0,H=big?11:8.6;
    BS.at(p.x,0,p.z,h).box(.42,H+.6,.42,0x1d2433,-hw-1,H/2-.3,0).box(.42,H+.6,.42,0x1d2433,hw+1,H/2-.3,0).box(hw*2+2.4,.46,.46,0x1d2433,0,H,0);if(big)BS.box(hw*2+2.4,.3,.3,0x1d2433,0,H+1.4,0).box(.2,1.6,.2,0x1d2433,-hw*.5,H+.7,0).box(.2,1.6,.2,0x1d2433,hw*.5,H+.7,0);
    E.at(p.x,0,p.z,h).box(hw*2+1.8,.1,.12,n&1?pale:cyan,0,H-.3,0).box(.1,H-.2,.1,cyan,-hw-1,H/2,.22).box(.1,H-.2,.1,cyan,hw+1,H/2,.22);if(big)E.box(hw*2+1.8,.08,.1,pale,0,H+1.3,.15)}
  // glowing beacons at the deck corners of railed sections
  for(let i=0;i<N;i+=6){if(!TR.rail[i]||i%12)continue;const p=P[i],q=TR.Nn[i];for(const s of[1,-1])E.at(p.x+q.x*s*(hw+.45),0,p.z+q.z*s*(hw+.45),0).sph(.17,cyan,0,1.15,0)}
  // unmistakable open-edge bollards where there is no rail: pink posts with cyan caps
  for(let i=0;i<N;i+=4){if(TR.rail[i]||inGap(i,3))continue;const p=P[i],q=TR.Nn[i];for(const s of[1,-1])E.at(p.x+q.x*s*(hw-.15),0,p.z+q.z*s*(hw-.15),0).box(.22,.75,.22,0xff5a8a,0,.4,0).sph(.2,0xfff4de,0,.9,0)}
  // under-deck glow on the clouds
  const gm=new THREE.MeshBasicMaterial({map:glowTex(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.5,side:THREE.DoubleSide}),segs=TR.segs||[[0,N]];
  for(const[a,b]of segs){const sp=subL(P,a,b),sn=subL(TR.Nn,a,b);scene.add(ribbon(sp,sn,hw*2.1,false,gm,-2.6,4))}
  // cloud sea: three drifting translucent layers + big puffs
  const layers=[];[[-24,0x8ea4cc,.92,7,.0006],[-38,0x6b7eaa,.9,5,-.0004],[-58,0x44547c,.95,4,.0003]].forEach(([y,c,op,rep,sp],k)=>{const t=cloudTex(11+k*7,.15);t.repeat.set(rep*2,rep*2);const m=new THREE.Mesh(new THREE.PlaneGeometry(5200,5200),new THREE.MeshBasicMaterial({map:t,color:lin(c),transparent:true,opacity:op,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(cx,y,cz);m.renderOrder=-3+k;scene.add(m);layers.push([t,sp])});
  {const bg=new THREE.Mesh(new THREE.PlaneGeometry(5200,5200),new THREE.MeshBasicMaterial({color:lin(0x1b2a4a)}));bg.rotation.x=-Math.PI/2;bg.position.set(cx,-75,cz);bg.renderOrder=-5;scene.add(bg)}
  const pt=ctex(128,128,(g,w,h)=>{for(let i=0;i<9;i++){const x=34+R()*60,y=44+R()*40,r=16+R()*24,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(215,228,255,.5)');gr.addColorStop(.6,'rgba(150,170,215,.22)');gr.addColorStop(1,'rgba(120,140,190,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)}});pt.wrapS=pt.wrapT=THREE.ClampToEdgeWrapping;
  {const pos=[],uv=[],idx=[];let vi=0;for(let i=0;i<120;i++){const a=R()*6.28,r=60+R()*520,s=60+R()*140,x=cx+Math.cos(a)*r*1.1,z=cz+Math.sin(a)*r*1.1;let y=-8-R()*44;if(free(x,z)<hw+14&&y>-14)y-=14;const hh=s*.28,ph=R()*3;
    for(const[dx,dz]of[[Math.cos(ph),Math.sin(ph)],[-Math.sin(ph),Math.cos(ph)]]){pos.push(x-dx*s/2,y-hh,z-dz*s/2,x+dx*s/2,y-hh,z+dz*s/2,x+dx*s/2,y+hh,z+dz*s/2,x-dx*s/2,y+hh,z-dz*s/2);uv.push(0,0,1,0,1,1,0,1);idx.push(vi,vi+1,vi+2,vi,vi+2,vi+3);vi+=4}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:pt,transparent:true,depthWrite:false,opacity:.8,side:THREE.DoubleSide}));m.renderOrder=-2;scene.add(m)}
  // stars, moon, aurora
  const sp=[],sc=[];for(let i=0;i<2200;i++){const a=R()*Math.PI*2,e=R()*1.5+.02,r=1100;sp.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r);const k=.55+R()*.45,w=R();sc.push(k*(w<.2?.8:1),k*(w<.2?.9:w>.8?.88:1),k*(w>.8?.7:1))}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));sg.setAttribute('color',new THREE.Float32BufferAttribute(sc,3));scene.add(new THREE.Points(sg,new THREE.PointsMaterial({vertexColors:true,size:2.2,sizeAttenuation:false,fog:false})));
  const mt=ctex(256,256,(g,w,h)=>{g.fillStyle='#dfe6f2';g.fillRect(0,0,w,h);const r=rng(5);for(let i=0;i<46;i++){const x=r()*w,y=r()*h,rr=4+r()*22;g.fillStyle='rgba(120,132,160,'+(.1+r()*.22)+')';g.beginPath();g.arc(x,y,rr,0,7);g.fill()}for(let i=0;i<5;i++){g.fillStyle='rgba(95,108,140,.28)';g.beginPath();g.ellipse(r()*w,r()*h,40+r()*50,30+r()*40,r(),0,7);g.fill()}});
  const moon=new THREE.Mesh(new THREE.SphereGeometry(62,32,20),new THREE.MeshBasicMaterial({map:mt,fog:false,color:POSTW(1.5)}));moon.position.set(cx-620,430,cz-820);scene.add(moon);
  const gl=ctex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,6,64,64,64);gr.addColorStop(0,'rgba(200,225,255,.55)');gr.addColorStop(.35,'rgba(150,185,255,.18)');gr.addColorStop(1,'rgba(120,160,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});gl.wrapS=gl.wrapT=THREE.ClampToEdgeWrapping;
  const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:gl,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));gs.position.copy(moon.position);gs.scale.set(700,700,1);scene.add(gs);
  const at=ctex(256,128,(g,w,h)=>{const R2=rng(3);for(let x=0;x<w;x+=2){const b=.35+.65*Math.abs(Math.sin(x*.07+Math.sin(x*.021)*3))*R2();const gr=g.createLinearGradient(0,h,0,0);gr.addColorStop(0,'rgba(60,255,170,0)');gr.addColorStop(.25,'rgba(70,255,190,'+b*.55+')');gr.addColorStop(.6,'rgba(70,200,230,'+b*.3+')');gr.addColorStop(.85,'rgba(150,110,240,'+b*.18+')');gr.addColorStop(1,'rgba(150,110,240,0)');g.fillStyle=gr;g.fillRect(x,0,2,h)}});
  const aur=[];for(let k=0;k<3;k++){const seg=48,pos=[],uv=[],idx=[],col=[],a0=k*2.1+.4,sw=1.5,rad=950+k*120;for(let j=0;j<=seg;j++){const t=j/seg,a=a0+t*sw,wv=Math.sin(t*9+k)*40,x=cx+Math.cos(a)*rad,z=cz+Math.sin(a)*rad;pos.push(x,150+wv+k*30,z,x,420+wv*2+k*40,z);uv.push(t*2,0,t*2,1);{const f=Math.pow(Math.sin(Math.PI*t),.8);col.push(f,f,f,f,f,f)}if(j<seg){const q=j*2;idx.push(q,q+1,q+2,q+1,q+3,q+2)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);const t2=at.clone();t2.needsUpdate=true;t2.wrapS=THREE.RepeatWrapping;const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t2,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false,opacity:POSTW(1)?1:.9}));scene.add(m);aur.push(t2)}
  // floating light rings far off the road + distant light beams rising from the clouds
  const rings=[],rm=new THREE.MeshBasicMaterial({color:new THREE.Color(.5,1,.95).multiplyScalar(TX.glow>1?1.8:1)});
  for(let i=0;i<16;i++){const x=bb.minX-60+R()*(bb.maxX-bb.minX+120),z=bb.minZ-60+R()*(bb.maxZ-bb.minZ+120);if(free(x,z)<hw+22)continue;const r=3+R()*5,m=new THREE.Mesh(new THREE.TorusGeometry(r,.22,8,36),rm);m.position.set(x,6+R()*34,z);m.rotation.set(R()*3,R()*3,0);scene.add(m);rings.push([m,(R()-.5)*.8])}
  const bm=new THREE.MeshBasicMaterial({color:lin(0x4a9ab0),transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false});
  for(let i=0;i<12;i++){const a=R()*6.28,r=300+R()*400,m=new THREE.Mesh(gCyl(2.2,4,260,10),bm);m.position.set(cx+Math.cos(a)*r,60,cz+Math.sin(a)*r);scene.add(m)}
  TR.anim=dt=>{layers.forEach(([t,s],k)=>{t.offset.x+=s*dt*60;t.offset.y+=s*.5*dt*60});aur.forEach((t,k)=>{t.offset.x+=dt*.012*(k+1)});for(const[m,sp]of rings){m.rotation.z+=sp*dt;m.rotation.x+=sp*.5*dt}}}
const POSTW=v=>{const k=TR&&TR.post?v:1;return new THREE.Color(k,k,k)};
function decoMoon(B,E,R,free,bb,BS){
  const mod=!!GFX.lib('rock_largeA'),RK=['rock_largeA','rock_largeB','rock','meteor','meteor_detailed','rocks_smallA','rocks_smallB'];
  for(let t=0;t<520;t++){const x=bb.minX-70+R()*(bb.maxX-bb.minX+140),z=bb.minZ-70+R()*(bb.maxZ-bb.minZ+140),d=free(x,z);if(d<TR.hw+3.5)continue;const k=R();B.at(x,0,z,R()*6.28);E.at(x,0,z,0);
    if(k<.62){const s=.5+R()*R()*3.4;if(!(mod&&B.model(RK[Math.floor(R()*RK.length)],0,-s*.08,0,s*2.1,s*(1.6+R()*1.2),s*2.1,R()*6.28,.45+R()*.25)))B.rock(s,[0x77777f,0x85858d,0x6a6a72][Math.floor(R()*3)],0,s*.3,0,R()*3)}
    else if(k<.84){const r=2+R()*5;if(!(mod&&B.model(R()<.5?'crater':'craterLarge',0,0,0,r*2.4,r*1.2,r*2.4,0,.5)))B.cyl(r,.3,0x9a9aa2,0,.12,0).cyl(r*.78,.32,0x5c5c64,0,.13,0)}
    else if(k<.9&&d>TR.hw+10){if(mod){const nm=['hangar_roundA','hangar_largeA','hangar_smallA'][Math.floor(R()*3)];B.model(nm,0,0,0,5.2,5.2,5.2,0);E.sph(.3,0xff3d3d,0,8.4,0)}else{B.dome(6,0xe8e8ee,0,0,0,.8).box(2.4,2.6,3,0xc9c9d2,0,1.3,6).cyl(6.2,.5,0x9a9aa6,0,.25,0);E.box(1.4,1.2,.1,0xfff0b0,0,1.5,7.52);E.sph(.3,0xff3d3d,0,5,0)}}
    else if(k<.95){if(!(mod&&B.model(R()<.5?'satelliteDish_large':'satelliteDish',0,0,0,7,7,7,0)))B.cyl(.12,3,0xb8bec9,0,1.5,0).box(5,.12,2.4,0x24459a,0,3.1,0,0,.5).box(5.1,.14,.1,0xdddddd,0,3.1,0,0,.5)}
    else if(k<.975){if(mod){const kk=R();if(kk<.5)B.model('craft_cargoA',0,0,0,4.6,4.6,4.6,0);else{B.model('rocket_baseA',0,0,0,4.4,4.4,4.4,0).model('rocket_sidesA',0,7,0,4.4,4.4,4.4,0).model('rocket_fuelA',0,11.4,0,4.4,4.4,4.4,0).model('rocket_topA',0,13.6,0,4.4,4.4,4.4,0);E.sph(.25,0xff3d3d,0,17.3,0)}}else{B.box(2.6,2,2.6,0xd9b23a,0,2.4,0).cyl(1,.8,0xb8bec9,0,3.8,0);for(const a of[-1,1])for(const b of[-1,1])B.box(.14,2.6,.14,0xb8bec9,a*1.7,1.2,b*1.7,0,b*.35,-a*.35);B.cyl(.05,2.4,0xdddddd,3,1.2,0).box(1.2,.7,.04,[0xe2452f,0x3d6fd6,0x27a567][Math.floor(R()*3)],3.62,2.05,0)}}
    else{if(mod){B.model('machine_wireless',0,0,0,7,7,7,0);E.sph(.25,0xff3d3d,0,4.4,0)}else{B.cyl(.1,9,0xb8bec9,0,4.5,0).dome(1.6,0xe8e8ee,0,8.2,0,.5);E.sph(.25,0xff3d3d,0,9.2,0)}}}
  if(mod)for(let t=0;t<26;t++){const x=bb.minX-40+R()*(bb.maxX-bb.minX+80),z=bb.minZ-40+R()*(bb.maxZ-bb.minZ+80),d=free(x,z);if(d<TR.hw+5||d>60)continue;const k=R();B.at(x,0,z,R()*6.28);if(k<.4)B.model('barrels',0,0,0,4,4,4,0);else if(k<.7)B.model('astronaut'+(k<.55?'A':'B'),0,0,0,3.4,3.4,3.4,R()*6);else B.model('machine_generator',0,0,0,5,5,5,0)}
  {const NS=120,P2=[],C2=[],I2=[],rr=rng(77);let h0=40;const hs=[];for(let i=0;i<NS;i++){h0+=(rr()-.5)*34;h0=Math.max(18,Math.min(95,h0));hs.push(h0)}for(let k=0;k<4;k++)for(let i=0;i<NS;i++)hs[i]=(hs[(i+NS-1)%NS]+hs[i]*2+hs[(i+1)%NS])/4;
    for(let i=0;i<=NS;i++){const a=i/NS*Math.PI*2,h=hs[i%NS],R0=1150;for(const[y,c]of[[-8,.07],[h,.2]]){P2.push(Math.cos(a)*R0,y,Math.sin(a)*R0);C2.push(c,c,c*1.06)}}
    for(let i=0;i<NS;i++){const a=i*2,b=a+2;I2.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P2,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C2,3));g.setIndex(I2);
    scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false,depthWrite:false})))}
  dustField({n:110,box:[60,7,60],y0:.2,sp:.35,size:.11,col:0xd9d6cf,op:.3,seed:8});
  const sp=[];for(let i=0;i<900;i++){const a=R()*Math.PI*2,e=R()*1.45+.03,r=900;sp.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r)}const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,fog:false})));
  const et=ctex(128,64,(g,w,h)=>{g.fillStyle='#2a66c9';g.fillRect(0,0,w,h);const r=rng(4);for(let i=0;i<22;i++){g.fillStyle=r()<.6?'#3f9d4c':'#c9b27a';g.beginPath();g.ellipse(r()*w,8+r()*(h-16),5+r()*12,3+r()*7,r()*3,0,7);g.fill()}g.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<26;i++){g.beginPath();g.ellipse(r()*w,r()*h,6+r()*14,1.5+r()*3,0,0,7);g.fill()}});
  const e=new THREE.Mesh(new THREE.SphereGeometry(70,32,20),new THREE.MeshLambertMaterial({map:et,fog:false}));e.position.set(430,300,-640);e.rotation.z=.4;scene.add(e);
}

/* sub-array of a closed loop, indices i0..i1 inclusive (wraps) */
function subL(L,i0,i1){const n=L.length,o=[];for(let i=i0;i<=i1;i++)o.push(L[((i%n)+n)%n]);return o}
/* deck slab: top is textured (world UV), skirts/underside dark metal, so a floating road has visible thickness */
function slabMesh(P,Nn,hw,y,depth,mat){const n=P.length,pos=[],uv=[],idx=[];let sl=0;const bw=hw*.78;
  for(let j=0;j<n;j++){const p=P[j],q=Nn[j];if(j>0)sl+=Math.hypot(p.x-P[j-1].x,p.z-P[j-1].z);const L=[p.x+q.x*hw,y,p.z+q.z*hw],Rr=[p.x-q.x*hw,y,p.z-q.z*hw],bL=[p.x+q.x*bw,y-depth,p.z+q.z*bw],bR=[p.x-q.x*bw,y-depth,p.z-q.z*bw];
    pos.push(...L,...bL,...bR,...Rr);const v=sl/3;uv.push(0,v,.3,v,.7,v,1,v)}
  for(let j=0;j<n-1;j++){const a=j*4,b=a+4;for(const k of[0,1,2])idx.push(a+k,a+k+1,b+k,a+k+1,b+k+1,b+k)}
  // end caps
  for(const e of[0,n-1]){const a=e*4;idx.push(a,a+1,a+2,a,a+2,a+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m}
/* thin strip of constant width along the track at lateral offset off (emissive edge lights) */
function stripMesh(P,Nn,off,w,y,mat){const n=P.length,pos=[],idx=[];for(let j=0;j<n;j++){const p=P[j],q=Nn[j];pos.push(p.x+q.x*(off+w/2),y,p.z+q.z*(off+w/2),p.x+q.x*(off-w/2),y,p.z+q.z*(off-w/2));if(j<n-1){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);return new THREE.Mesh(g,mat)}
function glowTex(){return ctex(8,64,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(120,255,240,0)');gr.addColorStop(.5,'rgba(120,255,240,.55)');gr.addColorStop(1,'rgba(120,255,240,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)})}
/* ground-contact mask helper for reading texture images drawn into a canvas */
function rampMat(G,hi){const X=G.x&&G.x.wall,haz=ctex(256,128,(g,w,h)=>{if(X&&X.c&&X.c.image&&X.c.image.width){try{g.drawImage(X.c.image,0,0,w,h)}catch(e){g.fillStyle='#777';g.fillRect(0,0,w,h)}}else{g.fillStyle='#8a8f98';g.fillRect(0,0,w,h)}
    g.globalCompositeOperation='multiply';g.fillStyle='#e6b72e';g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';g.fillStyle='rgba(18,19,22,.88)';for(let i=-2;i<8;i++){g.beginPath();g.moveTo(i*40,h);g.lineTo(i*40+20,h);g.lineTo(i*40+60,0);g.lineTo(i*40+40,0);g.fill()}
    g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;g.strokeRect(0,0,w,h)});
  if(!hi)return new THREE.MeshLambertMaterial({map:haz});const m=new THREE.MeshStandardMaterial({map:haz,roughness:.5,metalness:.55});if(X&&X.n){m.normalMap=X.n;m.normalScale.set(.7,.7)}if(X&&X.r)m.roughnessMap=X.r;return m}


/* ===== speed markers: distance posts, corner chevron boards, countdown boards before jumps and the shortcut ===== */
function boardTex(kind,n,left,acc){return ctex(128,96,(g,w,h)=>{g.fillStyle='#171027';g.fillRect(0,0,w,h);
  if(kind==='chev'){g.fillStyle=n>=3?'#ff4d6d':'#ffd23f';g.fillRect(5,5,w-10,h-10);g.save();if(left){g.translate(w,0);g.scale(-1,1)}g.fillStyle='#171027';const c=n>=3?3:n;for(let i=0;i<c;i++){const x=w/2-(c-1)*17+i*34;g.beginPath();g.moveTo(x-22,h*.16);g.lineTo(x+4,h/2);g.lineTo(x-22,h*.84);g.lineTo(x-10,h*.84);g.lineTo(x+16,h/2);g.lineTo(x-10,h*.16);g.closePath();g.fill()}g.restore()}
  else if(kind==='cd'){g.fillStyle='#fff4de';g.fillRect(5,5,w-10,h-10);for(let i=0;i<n;i++){g.fillStyle=acc;g.beginPath();g.moveTo(14+i*36,h-12);g.lineTo(40+i*36,h-12);g.lineTo(52+i*36,12);g.lineTo(26+i*36,12);g.closePath();g.fill()}g.fillStyle='#171027';g.font='900 22px Bungee,Impact,sans-serif';g.textAlign='center';g.fillText('JUMP',w/2,h/2+6)}
  else if(kind==='sc'){g.fillStyle=acc;g.fillRect(5,5,w-10,h-10);g.fillStyle='#171027';g.font='900 19px Bungee,Impact,sans-serif';g.textAlign='center';g.fillText(typeof n==='string'?n:'SHORTCUT',w/2,h*.4,w-14);g.save();if(left){g.translate(w,0);g.scale(-1,1)}g.beginPath();g.moveTo(w*.2,h*.7);g.lineTo(w*.6,h*.7);g.lineTo(w*.6,h*.58);g.lineTo(w*.85,h*.76);g.lineTo(w*.6,h*.94);g.lineTo(w*.6,h*.82);g.lineTo(w*.2,h*.82);g.closePath();g.fill();g.restore()}})}
function addMarkers(def,th,B){const H0=TR.H,P=TR.P,N=TR.N,Nn=TR.Nn,T=TR.T,hw=TR.hw,AC={office:['#ff8a5b','#ffc857'],city:['#ff5a5f','#ffffff'],server:['#2de2e6','#ff3d9a'],moon:['#ff9a3c','#f2efe9'],sky:['#7dffd9','#ff5a8a'],garage:['#ffd23f','#ff6b4a'],airport:['#2f9dff','#ffd23f'],rooftop:['#ff8a1f','#ffffff']}[def.look||def.theme]||['#ffd23f','#fff'],cache={};
  const tex=(k,n,l,a)=>{const id=k+n+l+a;return cache[id]||(cache[id]=boardTex(k,n,l,a))};
  const hex=c=>parseInt(c.slice(1),16),off=hw+2.4,board=(i,side,t,w)=>{const p=P[i],x=p.x+Nn[i].x*side*off,z=p.z+Nn[i].z*side*off,ry=Math.atan2(-T[i].x,-T[i].z);
    B.at(x,H0[i],z,ry).box(.22,2.2,.22,0x171027,-.8,1.1,0).box(.22,2.2,.22,0x171027,.8,1.1,0);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w||2.6,(w||2.6)*.75),new THREE.MeshBasicMaterial({map:t,fog:true}));m.position.set(x,2.2+H0[i],z);m.rotation.y=ry;scene.add(m)};
  /* distance posts every ~48 m, alternating sides */
  for(let i=18,n=0;i<N;i+=32,n++){const side=n&1?1:-1,p=P[i],x=p.x+Nn[i].x*side*(hw+1.3),z=p.z+Nn[i].z*side*(hw+1.3);B.at(x,H0[i],z,Math.atan2(T[i].x,T[i].z)).box(.3,1.4,.3,0x171027,0,.7,0).box(.46,.5,.12,hex(AC[n%2]),0,1.55,0).box(.46,.12,.14,hex(AC[(n+1)%2]),0,1.35,0)}
  /* corner boards: look ~34 m ahead for a heading change */
  let lastB=-99;const LA=24;
  for(let i=0;i<N;i++){const j=(i+LA)%N,cr=T[i].z*T[j].x-T[i].x*T[j].z,dp=T[i].x*T[j].x+T[i].z*T[j].z,ang=Math.atan2(cr,dp),pi=(i+N-1)%N,pj=(pi+LA)%N,pcr=T[pi].z*T[pj].x-T[pi].x*T[pj].z,pang=Math.atan2(pcr,T[pi].x*T[pj].x+T[pi].z*T[pj].z);
    if(Math.abs(ang)>.5&&Math.abs(pang)<=.5&&i-lastB>40&&(i+N-lastB)%N>40){const bi=(i+N-18)%N,left=ang<0?false:true;/* cr>0 => turning toward -Nn?? resolved below */
      const toLeft=(T[j].x*Nn[i].x+T[j].z*Nn[i].z)>0,a=Math.abs(ang),nc=a>1.25?3:a>.85?2:1;board(bi,toLeft?-1:1,tex('chev',nc,toLeft,0),2.8);board((bi+9)%N,toLeft?-1:1,tex('chev',nc,toLeft,0),2.8);lastB=i}}
  /* countdown boards 3-2-1 before each ramp */
  for(const r of TR.ramps){for(let c=3;c>=1;c--){const bi=((r.i-c*18-4)%N+N)%N;board(bi,c&1?1:-1,tex('cd',c,0,AC[0]),2.4)}}
  if(TR.S){const S=TR.S,ent=(S.a-16+N)%N,sp=S.P[Math.min(4,S.P.length-1)],sd=((sp.x-P[S.a].x)*Nn[S.a].x+(sp.z-P[S.a].z)*Nn[S.a].z)>0?1:-1;const bt=def.short&&def.short.board||0;board(ent,sd,tex('sc',bt,sd>0,AC[1]),3.0);board((ent-12+N)%N,sd,tex('sc',bt,sd>0,AC[1]),3.0)}
}

function buildWorld(def,gfx){
  const LK=def.look&&typeof LOOKS!=='undefined'&&LOOKS[def.look]||null,th=THEMES[def.look||def.theme],R=rng(def.name.length*977+11),G=GFX.get(def.theme),hi=!!gfx,env=hi&&G.env||null,X=G.x||{},open=!!def.open,POST=!!window.POSTON&&hi;GFX.curLib=G.lib;GFX._mm={};
  renderer.toneMappingExposure=th.exp||1.05;TOON.setTheme(th.toon||{});
  const glow=POST?2.3:1,sat=GFX.SAT[def.theme]||1;
  scene=new THREE.Scene();scene.background=lin(th.sky[1]);if(th.fog)scene.fog=new THREE.Fog(lin(th.sky[1]),th.fog[0],th.fog[1]);
  if(env)scene.environment=env;
  scene.add(new THREE.HemisphereLight(lin(th.hemi[0]),lin(th.hemi[1]),th.hemi[2]*.72));
  sun=new THREE.DirectionalLight(lin(th.sun[1]),th.sun[0]*.72);sun.position.set(30,60,22);scene.add(sun);scene.add(sun.target);
  if(gfx){sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);const c=sun.shadow.camera;c.left=c.bottom=-44;c.right=c.top=44;c.near=5;c.far=170;c.updateProjectionMatrix();sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;sun.shadow.radius=3}
  if(th.sky[0]!==th.sky[1]){const sg=new THREE.SphereGeometry(1400,24,12),col=[],a=lin(th.sky[0]),b=lin(th.sky[1]),pa=sg.attributes.position;for(let i=0;i<pa.count;i++){const t=clamp(pa.getY(i)/700,0,1),c=b.clone().lerp(a,Math.pow(t,.6));col.push(c.r,c.g,c.b)}sg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));scene.add(new THREE.Mesh(sg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})))}
  const curve=new THREE.CatmullRomCurve3(def.pts.map(p=>new THREE.Vector3(p[0]*def.sc,0,p[1]*def.sc)),true,'centripetal');
  const len=curve.getLength(),N=Math.round(len/1.5),P=curve.getSpacedPoints(N).slice(0,N),tn=tangents(P,true);
  TR={def,P,N,T:tn.T,Nn:tn.Nn,hw:def.hw,g:def.g,sp:len/N,S:null,ramps:[],envOn:!!env,envI:th.envI,open,rail:null,gaps:[],anim:null,post:POST};
  TR.H=elevProfile(def.elev,N,len);TR.hasElev=!!(def.elev&&def.elev.length);/* road height per sample (all zeros on flat tracks) */
  if(def.short){const s=def.short,a=nearList(P,s.from[0]*def.sc,s.from[1]*def.sc),b=nearList(P,s.to[0]*def.sc,s.to[1]*def.sc);
    const cp=[P[a].clone()].concat(s.mid.map(m=>new THREE.Vector3(m[0]*def.sc,0,m[1]*def.sc)),[P[b].clone()]);const sc=new THREE.CatmullRomCurve3(cp,false,'centripetal');const sn=Math.round(sc.getLength()/1.5),SP=sc.getSpacedPoints(sn),st=tangents(SP,false);TR.S={P:SP,Nn:st.Nn,T:st.T,hw:s.hw,a,b};{const SH=new Float32Array(SP.length),hm=s.hump||0;for(let j=0;j<SP.length;j++){const u=j/(SP.length-1);SH[j]=TR.H[a]+(TR.H[b]-TR.H[a])*(u*u*(3-2*u))+(hm?hm*Math.pow(Math.sin(Math.PI*u),.8):0)}TR.S.H=SH}}
  if(typeof trkInit==='function')trkInit(def);/* ext.js: bounce / cannon / panel / tunnel tables (needs TR, TR.H, TR.S) */
  const S=TR.S,inShort=(x,z)=>{if(!S)return false;nearList(S.P,x,z);return nd<S.hw+.4},inMain=(x,z)=>{nearList(P,x,z);return nd<TR.hw+.4};
  const free=(x,z)=>{nearList(P,x,z);let d=nd;if(S){nearList(S.P,x,z);d=Math.min(d,nd+TR.hw-S.hw)}return d};
  let minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;for(const p of P){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z)}const bb=TR.bb={minX,maxX,minZ,maxZ};
  // open (railless) tracks: rail flags per index + gaps cut into the deck behind jump ramps
  if(open){TR.rail=new Array(N).fill(false);for(const r of def.rails||[]){const a=Math.floor(r[0]*N),b=Math.floor(r[1]*N);for(let i=a;i<=b;i++)TR.rail[i%N]=true}
    for(const f of def.gaps||[]){const i=Math.floor(f*N)%N,a=i+4,b=a+Math.round((def.gapLen||16)/TR.sp);TR.gaps.push({a:a%N,b:b%N,len:b-a})}}
  const inRail=(x,z)=>TR.rail[nearList(P,x,z)];
  const skipM=open?(x,z)=>inShort(x,z)||!inRail(x,z):inShort;
  // ---- ground (PBR set when loaded, procedural canvas otherwise); the sky track has none (clouds instead)
  if(th.noGround){}
  else if(G.ground){const gg=scaleUV(new THREE.PlaneGeometry(3000,3000),3000/th.gts),gmt=floorMat(G.ground,hi,th,{color:lin(th.gtint)});gmt.userData.envK=th.gEnvK||1;const gr=new THREE.Mesh(gg,gmt);gr.rotation.x=-Math.PI/2;gr.position.y=-.03;gr.receiveShadow=true;scene.add(gr)}
  else{const gt=th.ground();gt.repeat.set(def.theme==='moon'?90:500,def.theme==='moon'?90:500);const gr=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.MeshLambertMaterial({map:gt}));gr.rotation.x=-Math.PI/2;gr.position.y=-.03;gr.receiveShadow=true;scene.add(gr)}
  if(def.theme==='city'){TR.noH=1;if(G.ground){scene.add(ribbonW(P,TR.Nn,TR.hw+4,true,floorMat(G.ground,hi,th,{color:lin(0xe4e2dc)}),0,th.gts));if(S)scene.add(ribbonW(S.P,S.Nn,S.hw+1.5,false,floorMat(G.ground,hi,th,{color:lin(0xa8a49a)}),0,th.gts))}
    else{scene.add(ribbon(P,TR.Nn,TR.hw+4,true,M(0xd6d1c6),0));if(S)scene.add(ribbon(S.P,S.Nn,S.hw+1.5,false,M(0x8f8a80),0))}TR.noH=0}
  const mkDecal=()=>{const mk=th.marks(),o={map:mk,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2};return th.neon?new THREE.MeshBasicMaterial(o):hi?new THREE.MeshStandardMaterial(Object.assign(o,{roughness:.6,metalness:0})):new THREE.MeshLambertMaterial(o)};
  let rt=null;
  const roadMat=(tint)=>G.road?floorMat(G.road,hi,th,{color:lin(tint)}):new THREE.MeshLambertMaterial({map:rt||(rt=th.road()),side:THREE.DoubleSide,color:lin(tint)});
  const road=(Pp,Nn,hw,closed,tint,y,ts,decalY)=>{const g=new THREE.Group();g.add(G.road?ribbonW(Pp,Nn,hw,closed,roadMat(tint),y,ts):ribbon(Pp,Nn,hw,closed,roadMat(tint),y,4));if(G.road)g.add(ribbon(Pp,Nn,hw,closed,mkDecal(),decalY,4));return g};
  if(open&&TR.gaps.length){ // deck split into segments between the gaps
    const gs=TR.gaps.concat(EXT.pf.map(p=>({a:p.ia,b:p.ib}))).sort((p,q)=>p.a-q.a),segs=[];for(let k=0;k<gs.length;k++){const a=gs[k].b,b=gs[(k+1)%gs.length].a,e=b<=a?b+N:b;segs.push([a,e])}
    TR.segs=segs;const dm=hi?new THREE.MeshStandardMaterial({color:lin(0x2b3448),roughness:.45,metalness:.8,map:X.wall&&X.wall.c||null,normalMap:X.wall&&X.wall.n||null,roughnessMap:X.wall&&X.wall.r||null}):new THREE.MeshLambertMaterial({color:lin(0x3a4560)});
    for(const[a,b]of segs){const sp=subL(P,a,b),sn=subL(TR.Nn,a,b);scene.add(road(sp,sn,TR.hw,false,th.rtint,.012,th.rts,.02));scene.add(slabMesh(sp,sn,TR.hw,.0,1.3,dm))}}
  else{scene.add(road(P,TR.Nn,TR.hw,true,th.rtint,.012,th.rts,.02));if(open){const dm=hi?new THREE.MeshStandardMaterial({color:lin(0x2b3448),roughness:.45,metalness:.8,normalMap:X.wall&&X.wall.n||null}):new THREE.MeshLambertMaterial({color:lin(0x3a4560)});const sp=P.concat([P[0]]),sn=TR.Nn.concat([TR.Nn[0]]);scene.add(slabMesh(sp,sn,TR.hw,0,1.3,dm))}}
  // edge lights (emissive, picked up by bloom)
  if(open){const em=new THREE.MeshBasicMaterial({color:new THREE.Color(.55,1,.95).multiplyScalar(POST?1.6:1)});const segs=TR.segs||[[0,N]];for(const[a,b]of segs){const sp=subL(P,a,b),sn=subL(TR.Nn,a,b);for(const sgn of[1,-1])scene.add(stripMesh(sp,sn,sgn*(TR.hw-.4),.7,.05,em))}}
  // barriers / rails: PBR wall texture with world-scaled UVs (3 m per tile), baked contact darkening
  const W=th.wall,wset=X.wall||null,wts=def.theme==='office'?2.4:3,WO=TR.wallOff=-.4;/* drawn wall inner face = kart-centre limit (hw-.95) + kart half width (~.55) */
  scene.add(wallMesh(P,TR.Nn,TR.hw+WO,true,skipM,W[0],W[1],0,W[3],0,th.neon?0:.22,wset,hi,wts));
  {const cap=wallMesh(P,TR.Nn,TR.hw+WO-.05,true,skipM,W[2],W[2],W[3],W[3]+.1,th.neon,.32,wset,hi,wts);if(th.neon){cap.material.color.setScalar(POST?2.2:1)}scene.add(cap)}
  if(S){scene.add(road(S.P,S.Nn,S.hw,false,0xffdf9a,.022,th.rts,.03));
    if(open){const dm=hi?new THREE.MeshStandardMaterial({color:lin(0x2b3448),roughness:.45,metalness:.8}):new THREE.MeshLambertMaterial({color:lin(0x3a4560)});scene.add(slabMesh(S.P,S.Nn,S.hw,.0,1.1,dm))}
    scene.add(wallMesh(S.P,S.Nn,S.hw+WO,false,inMain,W[1],W[0],0,W[3],0,.22,wset,hi,wts))}
  // start line + gantry
  const h0=Math.atan2(TR.T[0].x,TR.T[0].z),chk=ctex(128,16,(g)=>{for(let x=0;x<16;x++)for(let y=0;y<2;y++){g.fillStyle=(x+y)&1?'#111':'#fff';g.fillRect(x*8,y*8,8,8)}});
  const sl=new THREE.Mesh(new THREE.PlaneGeometry(TR.hw*2,2.2),new THREE.MeshBasicMaterial({map:chk,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,color:0xdddddd}));sl.rotation.x=-Math.PI/2;const slg=new THREE.Group();slg.add(sl);slg.position.set(P[0].x,.03,P[0].z);slg.rotation.y=h0;scene.add(slg);
  const CELL=70,dmat=hi&&X.wall&&X.wall.n?(()=>{const m=VM(.82,.04);m.normalMap=X.wall.n;m.normalScale.set(.9,.9);return m})():null,
    B=new Batch(CELL).opt({ut:dmat?2.4:0,ao:.62,jit:.14,sat}),E=new Batch(CELL).opt({glow}),BS=new Batch(CELL).opt({ut:dmat?2.4:0,ao:.7,jit:.1,sat});
  TX.B=B;TX.E=E;TX.BS=BS;TX.glow=glow;TX.sat=sat;TX.X=X;TX.hi=hi;TX.F=new Batch(CELL).opt({ut:3,ao:.7,jit:.1,sat});TX.FA=new Batch(CELL).opt({ut:18,ao:.8,jit:.12});TX.FG=new Batch(CELL).opt({ut:20,ao:.8,jit:.1});
  B.at(P[0].x,0,P[0].z,h0).box(.45,6,.45,0x4a505c,-TR.hw-.7,3,0).box(.45,6,.45,0x4a505c,TR.hw+.7,3,0).box(TR.hw*2+2,1.5,.5,0x1c2233,0,6.2,0).box(.7,.5,.7,0x2b303a,-TR.hw-.7,.25,0).box(.7,.5,.7,0x2b303a,TR.hw+.7,.25,0);E.at(P[0].x,0,P[0].z,h0).box(TR.hw*2+1.4,.12,.12,0xff6a3a,0,5.35,0);
  const ban=new THREE.Mesh(new THREE.PlaneGeometry(TR.hw*2+1.6,1.3),new THREE.MeshBasicMaterial({map:ctex(512,48,(g,w,h)=>{g.fillStyle='#d9b23a';g.fillRect(0,0,w,h);g.fillStyle='#10131c';g.font='bold 34px Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('SWIVEL GP  -  '+def.name.toUpperCase(),w/2,h/2+2,w-24)}),side:THREE.DoubleSide,color:0xdddddd}));ban.position.set(0,6.2,-.27);ban.rotation.y=Math.PI;const bg=new THREE.Group();bg.add(ban);bg.position.set(P[0].x,0,P[0].z);bg.rotation.y=h0;scene.add(bg);
  // ramps (brushed-metal PBR with painted hazard stripes)
  const rmat=rampMat(G,hi),rampSet=new Set((def.ramps||[]).map(f=>f));
  for(const f of def.ramps){const i=Math.floor(f*N)%N,h=Math.atan2(TR.T[i].x,TR.T[i].z),g=new THREE.Group();const w=add(g,new THREE.BoxGeometry(TR.hw*2-1,.25,5.3),rmat,0,.5,2.55);w.rotation.x=-.215;w.castShadow=true;w.receiveShadow=true;add(g,gBox(TR.hw*2-1,1.15,.3),M(0x3a3f4a),0,.55,5.05);g.position.set(P[i].x,TR.H[i],P[i].z);g.rotation.y=h;scene.add(g);TR.ramps.push({i,x:P[i].x,z:P[i].z,tx:TR.T[i].x,tz:TR.T[i].z})}
  // boost pads: dark plate with glowing chevrons (emissive map, scrolled)
  pads=[];const pt=ctex(64,128,(g,w,h)=>{g.fillStyle='#2a1a5c';g.fillRect(0,0,w,h);g.strokeStyle='#171027';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);for(let y=0;y<3;y++){const yy=h-10-y*40;g.beginPath();g.moveTo(6,yy);g.lineTo(w/2,yy-28);g.lineTo(w-6,yy);g.lineTo(w-6,yy-15);g.lineTo(w/2,yy-43);g.lineTo(6,yy-15);g.closePath();g.fillStyle=y===2?'#ff5a8a':y===1?'#ffb02e':'#ffd23f';g.fill();g.lineWidth=4;g.strokeStyle='#171027';g.stroke()}}),
    pm=hi?new THREE.MeshStandardMaterial({map:pt,emissiveMap:pt,emissive:new THREE.Color(POST?1.6:1,POST?1.6:1,POST?1.6:1),roughness:.35,metalness:.5}):new THREE.MeshBasicMaterial({map:pt});TR.padTex=pt;
  (def.pads||[]).forEach((f,n)=>{const i=Math.floor(f*N)%N,lat=(n%2?-1:1)*TR.hw*.4,m=new THREE.Mesh(new THREE.PlaneGeometry(3.6,6),pm);m.rotation.x=-Math.PI/2;const g=new THREE.Group();g.add(m);const x=P[i].x+TR.Nn[i].x*lat,z=P[i].z+TR.Nn[i].z*lat;g.position.set(x,.04+TR.H[i],z);g.rotation.y=Math.atan2(TR.T[i].x,TR.T[i].z)+Math.PI;scene.add(g);pads.push({x,z,h:TR.H[i],tx:TR.T[i].x,tz:TR.T[i].z/*HIT: plate axes*/})});
  extBuild(def,hi);/* elevation supports, surface zones, timed hazards (ext.js) */
  addMarkers(def,th,B);
  // scenery
  (LK&&LK.deco||{office:decoOffice,city:decoCity,server:decoServer,moon:decoMoon,sky:decoSky}[def.theme])(B,E,R,free,bb,BS);if(typeof m2Build==='function')m2Build(def,th,B,E,R,free,bb,BS);if(typeof m4Build==='function')m4Build(def,th,B,E,R,free,bb,BS);
  const bm=B.mesh(false,.78,0,dmat),sm2=BS.mesh(false,.3,.35,dmat&&dmat.clone()),em=E.mesh(true);if(bm)scene.add(bm);if(sm2)scene.add(sm2);if(em)scene.add(em);
  texBatches(TX.F,TX.FA,TX.FG,X,hi);
  if(def.theme==='city'&&!(LK&&LK.noCitySky))citySky(R);
  // lucky boxes: glossy tinted cube with emissive question mark
  boxes=[];const qt=ctex(64,64,(g)=>{const gr=g.createLinearGradient(0,0,64,64);gr.addColorStop(0,'#e8b94a');gr.addColorStop(.5,'#d9684a');gr.addColorStop(1,'#8f5cc4');g.fillStyle=gr;g.fillRect(0,0,64,64);g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=4;g.strokeRect(3,3,58,58);g.fillStyle='#fff';g.font='bold 46px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('?',32,35)}),
    qm=hi?new THREE.MeshStandardMaterial({map:qt,emissiveMap:qt,emissive:new THREE.Color(.55,.55,.55),transparent:true,opacity:.93,roughness:.12,metalness:.35}):new THREE.MeshBasicMaterial({map:qt,transparent:true,opacity:.92}),qg=new THREE.BoxGeometry(1.3,1.3,1.3);
  const mkBox=(x,z,h)=>{const m=new THREE.Mesh(qg,qm);m.position.set(x,1.15+(h||0),z);scene.add(m);boxes.push({m,x,z,h:h||0,t:0})};
  for(const f of def.boxes){const i=Math.floor(f*N)%N;for(let k=0;k<4;k++){const lat=(k-1.5)*(TR.hw*2-3)/3;mkBox(P[i].x+TR.Nn[i].x*lat,P[i].z+TR.Nn[i].z*lat,TR.H[i])}}
  if(S){const i=Math.floor(S.P.length/2);mkBox(S.P[i].x,S.P[i].z,S.H[i])}
  // obstacles
  obst=[];movers=[];gates=[];const bad=f=>f<.06||f>.95||def.ramps.some(r=>Math.abs(r-f)<.035)||def.boxes.some(r=>Math.abs(r-f)<.012)||(def.pads||[]).some(r=>Math.abs(r-f)<.02)||(def.gaps||[]).some(r=>f>r-.02&&f<r+.1)||(def.haz||[]).some(r=>Math.abs(r.f-f)<.02)||(def.cliff||[]).some(r=>Math.abs(r-f)<.03)||(def.zones||[]).some(z=>f>z.a-.012&&f<z.b+.012)||(def.cross||[]).some(c=>c.some(r=>Math.abs(r-f)<.02))||(def.elev||[]).some(e=>Math.abs(e[0]-f)<.012&&e[1]>.5);
  const crystal=(g,s)=>{add(g,geo('cry',()=>new THREE.OctahedronGeometry(.8,0)),new THREE.MeshStandardMaterial({color:lin(0x7fe8f0),emissive:lin(0x2a9aa8),roughness:.15,metalness:.4}),0,.9*s,0).scale.set(s,1.4*s,s)};
  for(let k=0;k<15;k++){let f=(k+.2+R()*.6)/15;if(bad(f))continue;const i=Math.floor(f*N),lat=(R()*2-1)*(TR.hw-1.8),g=new THREE.Group(),gm=(n,s,sy)=>{const m=GFX.mesh(n,s,sy,s);if(m)g.add(m);return!!m};
    if(LK&&LK.obst&&LK.obst(g,gm,R)){}
    else if(def.theme==='office'){const pl=R()<.5;if(!(pl?gm('pottedPlant',4.6):gm('cardboardBoxClosed',5.4))){if(pl){add(g,gCyl(.5,.38,.7,12),M(0xa8623a),0,.35,0);add(g,gSph(.7),M(0x3f9d4c),0,1.2,0);add(g,gSph(.45),M(0x57b862),.25,1.7,0)}else{add(g,gBox(1.1,.8,.9),M(0xc9a36b),0,.4,0);add(g,gBox(.9,.7,.8),M(0xd9b98a),.05,1.15,0).rotation.y=.4;add(g,gBox(1.12,.1,.2),M(0xe9e2d2),0,.6,0)}}}
    else if(def.theme==='city'){const cn=R()<.6;if(!(cn?gm('construction-cone',13):gm('construction-barrier',9))){if(cn){add(g,geo('cone',()=>new THREE.ConeGeometry(.4,1.1,10)),M(0xff6a1a),0,.6,0);add(g,gBox(.9,.08,.9),M(0xff6a1a),0,.04,0);add(g,gCyl(.3,.34,.2,10),M(0xffffff),0,.55,0)}else{add(g,gCyl(.45,.4,1.1,10),M(0x3a5f4a),0,.55,0);add(g,gCyl(.48,.48,.1,10),M(0x23262d),0,1.14,0)}}}
    else if(def.theme==='server'){if(!gm('container',2.3)){add(g,gBox(1.3,1.3,1.3),M(0xff8a1f),0,.65,0);add(g,gBox(1.34,.2,1.34),M(0x10131c),0,.65,0);add(g,gBox(.5,.5,.02),MB(0xffd23f),0,.75,.67)}}
    else if(def.theme==='sky'){crystal(g,.8+R()*.5)}
    else{if(!gm(R()<.5?'rock_largeA':'meteor',2.4,2.3))add(g,geo('rk',()=>new THREE.DodecahedronGeometry(.9,0)),M(0x9a9aa4,{flatShading:true}),0,.6,0)}
    g.traverse(o=>{if(o.isMesh)o.castShadow=true});const x=P[i].x+TR.Nn[i].x*lat,z=P[i].z+TR.Nn[i].z*lat;g.position.set(x,TR.H[i],z);scene.add(g);obst.push({m:g,hx:x,hz:z,x,z,y:TR.H[i],h:TR.H[i],vx:0,vy:0,vz:0,fly:0,fit:HIT.fit(g)/*HIT: footprint of this obstacle's own meshes*/})}
  for(let k=0;k<4;k++){let f=(k+.3+R()*.4)/4;if(bad(f))f+=.045;if(bad(f))continue;const i=Math.floor(f*N)%N,g=new THREE.Group(),gm=(n,s)=>{const m=GFX.mesh(n,s,s,s);if(m)g.add(m);return!!m};
    if(LK&&LK.mover&&LK.mover(g,gm,R,k)){}
    else if(def.theme==='office'){add(g,gCyl(1,1.1,.4,18),M(0x2b3140),0,.25,0);add(g,gCyl(.5,.5,.1,14),M(0x55607a),0,.5,0);add(g,gSph(.18),MB(0x57ff7a),0,.6,.6)}
    else if(def.theme==='city'){if(!gm(['taxi','delivery','police','van'][k%4],1.75)){add(g,gBox(1.5,.9,2.2),M(0xffd23f),0,.75,0);add(g,gBox(1.3,.7,1.1),M(0x1f2a3a),0,1.5,-.2);add(g,gBox(.6,.25,.3),MB(0xffffff),0,1.95,-.2);for(const a of[-1,1])for(const b of[-1,1])add(g,gCyl(.3,.3,.25,10),M(0x15171c),a*.75,.3,b*.7).rotation.z=Math.PI/2}}
    else if(def.theme==='server'){add(g,gCyl(.9,.9,.3,6),M(0x2a3350),0,1,0);add(g,gSph(.3),MB(0xff3d3d),0,1,0);for(let a=0;a<4;a++)add(g,gCyl(.4,.4,.05,10),MB(0x00e5ff,{transparent:true,opacity:.5}),Math.cos(a*1.57)*.9,1.25,Math.sin(a*1.57)*.9)}
    else if(def.theme==='sky'){add(g,gCyl(.8,.9,.35,16),M(0x2a3550,{metalness:.7,roughness:.3}),0,.9,0);add(g,gSph(.35),MB(0x9ff6ee),0,1.15,0);add(g,geo('tor',()=>new THREE.TorusGeometry(.9,.06,8,24)),MB(0x9ff6ee),0,1.15,0).rotation.x=Math.PI/2}
    else{if(!gm('rover',4.6)){add(g,gBox(1.6,.5,2.2),M(0xe8e8ee),0,.8,0);add(g,gBox(1.2,.1,1.4),M(0x24459a),0,1.5,0).rotation.x=.3;for(const a of[-1,1])for(const b of[-1,0,1])add(g,gCyl(.38,.38,.3,10),M(0x44474f),a*.95,.38,b*.85).rotation.z=Math.PI/2}}
    g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(g);movers.push({m:g,i,h:TR.H[i],ph:R()*6,sp:.9+R()*.7,x:0,z:0,fit:HIT.fit(g)/*HIT*/})}
  if(def.theme==='server'&&!(def.haz&&def.haz.length))for(const f of[.35,.58,.8]){const i=Math.floor(f*N),h=Math.atan2(TR.T[i].x,TR.T[i].z);for(const s of[1,-1]){const g=new THREE.Group(),beam=add(g,gBox(TR.hw-.3,.14,.14),MB(0xff2d55),s*(TR.hw/2+.1),.8,0);add(g,gBox(TR.hw-.3,.14,.14),MB(0xff2d55),s*(TR.hw/2+.1),1.5,0);add(g,gBox(.3,2,.3),M(0x2a3350),s*.15,1,0);g.position.set(P[i].x,0,P[i].z);g.rotation.y=h+Math.PI/2*0;scene.add(g);gates.push({m:g,i,h:TR.H[i],s:s,ph:s>0?0:Math.PI,x:P[i].x,z:P[i].z})}}
  // IBL strength for every PBR material in the scene
  applyEnv(scene,!!env,th.envI);
  // minimap
  const mc=document.createElement('canvas');mc.width=mc.height=280;const g=mc.getContext('2d'),pad=22,s=Math.min((280-pad*2)/(maxX-minX),(280-pad*2)/(maxZ-minZ)),ox=(280-(maxX-minX)*s)/2,oz=(280-(maxZ-minZ)*s)/2;
  mapTf=(x,z)=>[ox+(maxX-x)*s,oz+(maxZ-z)*s];
  const path=(L,closed,w,c)=>{g.beginPath();L.forEach((p,i)=>{const q=mapTf(p.x,p.z);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});if(closed)g.closePath();g.lineWidth=w;g.strokeStyle=c;g.lineJoin='round';g.stroke()};
  if(S)path(S.P,false,5,'#c9a94a');
  if(!TR.hasElev){path(P,true,10,'#ffffff');path(P,true,6,'#3a4460')}else{g.lineCap='round';for(const pass of[0,1]){let i=0;while(i<N){const up=TR.H[i]>=.7;if((up?1:0)!==pass){i++;continue}let j=i;while(j<N&&(TR.H[j]>=.7)===up)j++;const L=[];for(let q=Math.max(0,i-1);q<=Math.min(N-1,j);q++)L.push(P[q]);if(i===0&&!pass){L.unshift(P[N-1])}if(L.length>1){path(L,false,pass?12:10,pass?'#52d6ff':'#ffffff');path(L,false,pass?7:6,pass?'#1f5f9a':'#3a4460')}i=j}}}
  if(TR.gaps.length){g.lineCap='butt';for(const gp of TR.gaps){const L=subL(P,gp.a,gp.b);path(L,false,12,'#10131c')}}
  const q=mapTf(P[0].x,P[0].z);g.fillStyle='#ffd23f';g.fillRect(q[0]-3,q[1]-8,6,16);mapBg=mc;
}
/* soft sprite clouds + sun glow for the city sky */
function citySky(R){const ct=ctex(128,64,(g,w,h)=>{for(let i=0;i<14;i++){const x=22+R()*84,y=22+R()*20,r=12+R()*16,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)}});ct.wrapS=ct.wrapT=THREE.ClampToEdgeWrapping;
  const mat=new THREE.SpriteMaterial({map:ct,transparent:true,depthWrite:false,fog:false,opacity:.95});
  const cl=[];for(let i=0;i<26;i++){const a=R()*6.28,r=500+R()*700,sp=new THREE.Sprite(mat);sp.position.set(Math.cos(a)*r,150+R()*170,Math.sin(a)*r);const s=260+R()*340;sp.scale.set(s,s*.5,1);scene.add(sp);cl.push([sp,a,r,.0012+R()*.0016])}
  if(fxOn())fxAdd(dt=>{for(const c of cl){c[1]+=c[3]*dt;c[0].position.x=Math.cos(c[1])*c[2];c[0].position.z=Math.sin(c[1])*c[2]}})}
function trackThumb(def,size){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),cv=new THREE.CatmullRomCurve3(def.pts.map(p=>new THREE.Vector3(p[0],0,p[1])),true,'centripetal'),L=cv.getPoints(160);let a=1e9,b=-1e9,cc=1e9,d=-1e9;for(const p of L){a=Math.min(a,p.x);b=Math.max(b,p.x);cc=Math.min(cc,p.z);d=Math.max(d,p.z)}const s=(size-16)/Math.max(b-a,d-cc),ox=(size-(b-a)*s)/2,oz=(size-(d-cc)*s)/2;
  const col={office:'#7fb0ff',city:'#ffd23f',server:'#00e5ff',moon:'#ff9d2e',sky:'#8ff6ee'}[def.theme];g.lineJoin='round';for(const[w,cl]of[[7,'#fff'],[4,col]]){g.beginPath();L.forEach((p,i)=>{const x=ox+(b-p.x)*s,y=oz+(d-p.z)*s;i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();g.lineWidth=w;g.strokeStyle=cl;g.stroke()}return c}

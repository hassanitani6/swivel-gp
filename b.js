'use strict';
/* ===== Swivel GP — world: track geometry and themed scenery ===== */
let scene=null,TR=null,sun=null,boxes=[],obst=[],movers=[],gates=[],pads=[],mapBg=null,mapTf=null;
let nd=0;
function nearMain(x,z,hint,win){const P=TR.P,N=TR.N;let b=hint,bd=1e12;for(let o=-win;o<=win;o++){const i=((hint+o)%N+N)%N,p=P[i],d=(p.x-x)*(p.x-x)+(p.z-z)*(p.z-z);if(d<bd){bd=d;b=i}}nd=Math.sqrt(bd);return b}
function nearList(L,x,z){let b=0,bd=1e12;for(let i=0;i<L.length;i++){const p=L[i],d=(p.x-x)*(p.x-x)+(p.z-z)*(p.z-z);if(d<bd){bd=d;b=i}}nd=Math.sqrt(bd);return b}
function tangents(P,closed){const n=P.length,T=[],Nn=[];for(let i=0;i<n;i++){const a=closed?P[(i+n-1)%n]:P[Math.max(0,i-1)],b=closed?P[(i+1)%n]:P[Math.min(n-1,i+1)];const t=new THREE.Vector3(b.x-a.x,0,b.z-a.z).normalize();T.push(t);Nn.push(new THREE.Vector3(t.z,0,-t.x))}return{T,Nn}}
function ribbon(P,Nn,hw,closed,mat,y,vs){const n=P.length,m=closed?n+1:n,pos=[],uv=[],nor=[],idx=[];for(let j=0;j<m;j++){const i=j%n,p=P[i],q=Nn[i];pos.push(p.x+q.x*hw,y,p.z+q.z*hw,p.x-q.x*hw,y,p.z-q.z*hw);uv.push(0,j/(vs||4),1,j/(vs||4));nor.push(0,1,0,0,1,0);if(j<m-1){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);const me=new THREE.Mesh(g,mat);me.receiveShadow=true;return me}
function wallMesh(P,Nn,hw,closed,skip,cA,cB,y0,y1,basic,th){const n=P.length,pos=[],col=[],A=lin(cA),B=lin(cB),t=th||0;
  for(const s of[1,-1])for(let j=0;j<(closed?n:n-1);j++){const i2=(j+1)%n,ax=P[j].x+Nn[j].x*s*hw,az=P[j].z+Nn[j].z*s*hw,bx=P[i2].x+Nn[i2].x*s*hw,bz=P[i2].z+Nn[i2].z*s*hw;if(skip(ax,az)||skip(bx,bz))continue;
    const quad=(ax,az,bx,bz)=>{pos.push(ax,y0,az,bx,y0,bz,bx,y1,bz,ax,y0,az,bx,y1,bz,ax,y1,az)};quad(ax,az,bx,bz);let nq=1;
    if(t){const cx=P[j].x+Nn[j].x*s*(hw+t),cz=P[j].z+Nn[j].z*s*(hw+t),dx=P[i2].x+Nn[i2].x*s*(hw+t),dz=P[i2].z+Nn[i2].z*s*(hw+t);quad(cx,cz,dx,dz);pos.push(ax,y1,az,bx,y1,bz,dx,y1,dz,ax,y1,az,dx,y1,dz,cx,y1,cz);nq=3}
    const c=(j>>2)&1?A:B;for(let k=0;k<6*nq;k++)col.push(c.r,c.g,c.b)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
  const m=new THREE.Mesh(g,basic?new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}):new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));if(!basic){m.castShadow=true;m.receiveShadow=true}return m}
function speck(g,w,h,n,cols,seed,sz){const r=rng(seed||5);for(let i=0;i<n;i++){g.fillStyle=cols[Math.floor(r()*cols.length)];const s=1+r()*(sz||2);g.fillRect(r()*w,r()*h,s,s)}}

const THEMES={
 office:{sky:[0xdfe8f0,0xdfe8f0],fog:[60,260],hemi:[0xffffff,0xb0a898,.52],sun:[.42,0xfff4e0],wall:[0xb9c4d6,0x8ea2c0,0x4a5568,1.15],
  ground:()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#8b8f9c';g.fillRect(0,0,w,h);speck(g,w,h,1400,['#7e8290','#989cab','#858998'],3);g.strokeStyle='rgba(60,64,78,.5)';g.lineWidth=2;g.strokeRect(0,0,w,h)}),
  road:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#b9b1a0';g.fillRect(0,0,w,h);speck(g,w,h,900,['#b0a897','#c4bcab','#aaa290'],8,3);g.fillStyle='#f2b61c';g.fillRect(0,0,12,h);g.fillRect(w-12,0,12,h);g.fillStyle='rgba(255,255,255,.9)';g.fillRect(w/2-4,0,8,h*.55);g.strokeStyle='rgba(120,112,95,.35)';g.lineWidth=2;g.strokeRect(0,0,w,h)})},
 city:{sky:[0x4f9be8,0xcfe9ff],fog:[140,520],hemi:[0xdcecff,0x8a8f7a,.7],sun:[.95,0xfff1d0],wall:[0xe2452f,0xf4f4f4,0x9a9a9a,.5],
  ground:()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#b9b6ae';g.fillRect(0,0,w,h);speck(g,w,h,900,['#b0ada5','#c3c0b8'],4);g.strokeStyle='rgba(90,90,85,.45)';g.lineWidth=2;g.strokeRect(0,0,w/2,h/2);g.strokeRect(w/2,h/2,w/2,h/2)}),
  road:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#3d4047';g.fillRect(0,0,w,h);speck(g,w,h,1500,['#35383f','#474a52','#40434a'],9);g.fillStyle='#f4f4f4';g.fillRect(8,0,7,h);g.fillRect(w-15,0,7,h);g.fillStyle='#ffd23f';g.fillRect(w/2-4,0,8,h*.5)})},
 server:{sky:[0x05070f,0x0b1230],fog:[50,300],hemi:[0x9fc4ff,0x1a2040,.8],sun:[.4,0x8fb5ff],wall:[0x00e5ff,0x0a8fb0,0xff3df0,1.0],basicWall:1,
  ground:()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#0b0f1c';g.fillRect(0,0,w,h);g.strokeStyle='#123a55';g.lineWidth=3;g.strokeRect(0,0,w,h);g.strokeStyle='#0f2236';g.lineWidth=1;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke()}),
  road:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#161c30';g.fillRect(0,0,w,h);speck(g,w,h,500,['#1b2340','#121829'],2);g.fillStyle='#00e5ff';g.fillRect(0,0,9,h);g.fillRect(w-9,0,9,h);g.fillStyle='#ff3df0';g.fillRect(w/2-4,0,8,h*.5);g.strokeStyle='rgba(0,229,255,.18)';g.lineWidth=2;g.strokeRect(0,0,w,h)})},
 moon:{sky:[0x010206,0x05060e],fog:null,hemi:[0xcfd6ff,0x2a2a33,.4],sun:[.8,0xffffff],wall:[0xff9d2e,0xf2f2f2,0x555555,.75],
  ground:()=>ctex(256,256,(g,w,h)=>{g.fillStyle='#8a8a92';g.fillRect(0,0,w,h);speck(g,w,h,3500,['#7e7e86','#96969e','#84848c','#74747c'],6,4);const r=rng(9);for(let i=0;i<14;i++){const x=r()*w,y=r()*h,s=4+r()*12;g.fillStyle='rgba(60,60,68,.35)';g.beginPath();g.arc(x,y,s,0,7);g.fill();g.strokeStyle='rgba(190,190,200,.4)';g.lineWidth=1.5;g.stroke()}}),
  road:()=>ctex(256,128,(g,w,h)=>{g.fillStyle='#55565f';g.fillRect(0,0,w,h);speck(g,w,h,1300,['#4c4d56','#5f606a'],4);g.fillStyle='#ff9d2e';g.fillRect(0,0,10,h);g.fillRect(w-10,0,10,h);g.fillStyle='#e8e8ee';g.fillRect(w/2-4,0,8,h*.5)})}
};
const SHIRT=[0x2f7dd1,0xf2a516,0x27a567,0xc0344d,0x7a5cc4,0xe86aa6,0xf4f4f4,0x444a58];

function decoOffice(B,E,R,free,bb){
  const x0=bb.minX-46,x1=bb.maxX+46,z0=bb.minZ-46,z1=bb.maxZ+46,pcs=[0x8fa3bf,0xb7a98f,0x9fb59a,0xb08f9f],scr=[0x7fd6ff,0xb8f5c0,0xffffff,0xffe08a];
  for(let x=x0+5;x<x1-4;x+=7.2)for(let z=z0+5;z<z1-4;z+=7.2){const d=free(x,z);if(d<TR.hw+4.4||d>64)continue;const k=R(),ry=Math.floor(R()*4)*Math.PI/2;B.at(x,0,z,ry);E.at(x,0,z,ry);
    if(k<.6){const pc=pcs[Math.floor(R()*4)];B.box(3.4,1.5,.12,pc,0,.75,-1.6).box(.12,1.5,3.2,pc,-1.7,.75,0).box(3.4,.06,.16,0x4a5568,0,1.52,-1.6).box(.16,.06,3.2,0x4a5568,-1.7,1.52,0);
      B.box(2.9,.08,1.1,0xd9b98a,0,.78,-.95).box(.08,.78,1,0x9aa0aa,-1.35,.39,-.95).box(.08,.78,1,0x9aa0aa,1.35,.39,-.95);
      B.box(.85,.52,.06,0x1b1d24,-.2,1.28,-1.2).box(.08,.22,.08,0x1b1d24,-.2,.93,-1.2);E.box(.76,.43,.01,scr[Math.floor(R()*4)],-.2,1.28,-1.165);
      B.box(.5,.03,.18,0x2b3140,-.2,.84,-.75).box(.3,.02,.4,0xffffff,.8,.83,-.9,R());if(R()<.5)B.cyl(.06,.13,SHIRT[Math.floor(R()*6)],1.1,.88,-.6);
      B.cyl(.3,.09,0x3a3f4a,.1,.52,.1).box(.5,.55,.08,0x3a3f4a,.1,.88,.4).cyl(.035,.45,0x8a8f99,.1,.26,.1).cyl(.28,.04,0x23262d,.1,.04,.1)}
    else if(k<.68){B.box(1.3,1.1,.9,0xe6e6ea,0,.55,0).box(1.1,.25,.8,0xd0d2da,0,1.2,0).box(.9,.02,.5,0xffffff,0,1.34,0);E.box(.2,.08,.01,0x57ff7a,.4,.9,.455)}
    else if(k<.78){B.cone(.5,.7,0xa8623a,0,.35,0).sph(.8,0x3f9d4c,0,1.4,0).sph(.55,0x57b862,.3,1.95,.1).sph(.5,0x34883f,-.35,1.8,-.2)}
    else if(k<.84){B.box(.5,1.1,.5,0xe6e6ea,0,.55,0).cyl(.24,.5,0x9fd8ff,0,1.35,0).cyl(.2,.04,0x7fb8e0,0,1.62,0)}
    else if(k<.92){for(let i=0;i<3;i++){B.box(1,2,.9,[0x8a8f99,0x9a9fa9,0x7f848e][i],(i-1)*1.05,1,0);for(let j=0;j<4;j++)B.box(.5,.05,.04,0x44474f,(i-1)*1.05,.35+j*.48,.46)}}
    else if(k<.96){B.box(2.4,.5,1,[0xe2452f,0x3d6fd6,0x27a567][Math.floor(R()*3)],0,.4,0).box(2.4,.7,.25,0x2b3140,0,.9,-.4).box(.25,.3,1,0x2b3140,-1.1,.75,0).box(.25,.3,1,0x2b3140,1.1,.75,0)}}
  for(let x=x0;x<=x1;x+=28)for(let z=z0;z<=z1;z+=28){if(free(x,z)<TR.hw+2.2)continue;B.at(x,0,z,0).box(1.5,10,1.5,0xece7db,0,5,0).box(1.8,.4,1.8,0x4a5568,0,.2,0)}
  const w=x1-x0,dp=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;B.at(0,0,0,0).box(w+2,10,1,0xe9e3d5,cx,5,z0).box(w+2,10,1,0xe9e3d5,cx,5,z1).box(1,10,dp+2,0xe9e3d5,x0,5,cz).box(1,10,dp+2,0xe9e3d5,x1,5,cz);E.at(0,0,0,0);
  for(let x=x0+8;x<x1-6;x+=11){E.box(8,4.4,.1,0x9fd4ff,x,5.2,z0+.56).box(8,4.4,.1,0x9fd4ff,x,5.2,z1-.56);B.box(.25,4.4,.2,0xffffff,x,5.2,z0+.6).box(.25,4.4,.2,0xffffff,x,5.2,z1-.6)}
  for(let z=z0+8;z<z1-6;z+=11){E.box(.1,4.4,8,0xb5dcff,x0+.56,5.2,z).box(.1,4.4,8,0xb5dcff,x1-.56,5.2,z)}
  const ct=ctex(128,128,(g,W,H)=>{g.fillStyle='#e9e7e0';g.fillRect(0,0,W,H);g.strokeStyle='#c9c6bc';g.lineWidth=2;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,H);g.moveTo(0,i*32);g.lineTo(W,i*32);g.stroke()}g.fillStyle='#ffffff';g.fillRect(36,36,56,24);g.strokeStyle='#bdbab0';g.strokeRect(36,36,56,24)},w/6,dp/6);
  const ce=new THREE.Mesh(new THREE.PlaneGeometry(w,dp),new THREE.MeshBasicMaterial({map:ct}));ce.rotation.x=Math.PI/2;ce.position.set(cx,10,cz);scene.add(ce);
}
function decoCity(B,E,R,free,bb){
  const pal=[0xd9c9a8,0xc98f6b,0x9fb0c4,0xe2ddd2,0xb5694e,0x8aa39b,0xcbb9d6,0xf0d9a0];
  for(let x=bb.minX-90;x<bb.maxX+90;x+=27)for(let z=bb.minZ-90;z<bb.maxZ+90;z+=27){const d=free(x,z);if(d<TR.hw+17)continue;const w=14+R()*9,dp=14+R()*9,h=12+Math.pow(R(),2)*(d>60?75:45),c=pal[Math.floor(R()*pal.length)],gl=R()<.5?0x2f4f72:0x3c6a8f;
    B.at(x+(R()-.5)*4,0,z+(R()-.5)*4,0).box(w,h,dp,c,0,h/2,0);for(let y=4.2;y<h-1;y+=3.3)B.box(w+.14,1.6,dp+.14,gl,0,y,0);B.box(w+.4,.5,dp+.4,0x55585f,0,h+.25,0).box(3,1.6,3,0x8a8f99,w*.2,h+1,-dp*.15);
    const aw=[0xe2452f,0x27a567,0x3d6fd6,0xf2a516][Math.floor(R()*4)];B.box(w+1.6,.25,dp+1.6,aw,0,3.1,0)}
  const P=TR.P,Nn=TR.Nn,N=TR.N;
  for(let i=0;i<N;i+=9)for(const s of[1,-1]){const o=TR.hw+2.4,x=P[i].x+Nn[i].x*s*o,z=P[i].z+Nn[i].z*s*o;if(free(x,z)<TR.hw+2)continue;const k=(i/9+(s>0?0:1))%3;B.at(x,0,z,Math.atan2(TR.T[i].x,TR.T[i].z));E.at(x,0,z,0);
    if(k===0){B.cyl(.18,2.2,0x6b4a2e,0,1.1,0).sph(1.5,0x3f9d4c,0,3.2,0).sph(1.1,0x57b862,.5,4.1,.2).sph(1,0x34883f,-.6,3.9,-.3)}
    else if(k===1){B.cyl(.09,5.5,0x3a3f4a,0,2.75,0).box(1.6*-s,.1,.12,0x3a3f4a,-s*.8,5.5,0);E.sph(.28,0xfff0b0,0,5.35,0)}
    else if(R()<.5){B.box(1.6,.1,.5,0x8a5a2b,0,.5,0).box(1.6,.5,.08,0x8a5a2b,0,.8,-.22).box(.1,.5,.5,0x3a3f4a,-.7,.25,0).box(.1,.5,.5,0x3a3f4a,.7,.25,0)}
    else{B.cyl(.3,.9,0x2f7d4f,0,.45,0).cyl(.33,.08,0x23262d,0,.92,0)}}
  for(let i=4;i<N;i+=13){const s=R()<.5?1:-1,o=TR.hw+5.6,x=P[i].x+Nn[i].x*s*o,z=P[i].z+Nn[i].z*s*o;if(free(x,z)<TR.hw+5)continue;const c=SHIRT[Math.floor(R()*8)];B.at(x,0,z,Math.atan2(TR.T[i].x,TR.T[i].z));
    B.box(1.9,.7,4.3,c,0,.7,0).box(1.7,.62,2.2,0x1f2a3a,0,1.33,-.2).box(1.72,.1,2.24,c,0,1.66,-.2);for(const a of[-1,1])for(const b of[-1,1])B.cyl(.36,.3,0x15171c,a*.95,.36,b*1.35,0,Math.PI/2)}
  E.at(0,0,0,0);for(let i=0;i<26;i++){const a=R()*6.28,r=250+R()*500,y=130+R()*90,s=18+R()*26;for(let j=0;j<4;j++)E.add(UG.sph,0xffffff,Math.cos(a)*r+j*s*.7,y+(j%2)*5,Math.sin(a)*r+(R()-.5)*10,s*(.6+R()*.5),s*.3,s*.6)}
}
function decoServer(B,E,R,free,bb){
  const led=[0x00ff9d,0x00e5ff,0xff3df0,0xffd23f,0x7a5cff];
  for(let x=bb.minX-40;x<bb.maxX+40;x+=4.6)for(let z=bb.minZ-40;z<bb.maxZ+40;z+=8){const d=free(x,z);if(d<TR.hw+3.6||d>70)continue;if(R()<.12)continue;const h=3.4+Math.floor(R()*3)*.9,c=led[Math.floor(R()*5)];
    B.at(x,0,z,0).box(1.9,h,3.2,0x0f1422,0,h/2,0).box(2,.12,3.3,0x2a3350,0,h+.06,0);E.at(x,0,z,0);for(let y=.5;y<h-.2;y+=.62){if(R()<.25)continue;E.box(.9+R()*.8,.07,3.24,R()<.8?c:led[Math.floor(R()*5)],(R()-.5)*.3,y,0)}}
  for(let i=0;i<TR.N;i+=24){const p=TR.P[i],h=Math.atan2(TR.T[i].x,TR.T[i].z),c=[0x00e5ff,0xff3df0][(i/24)&1];B.at(p.x,0,p.z,h).box(.35,7,.35,0x1a2136,-TR.hw-1,3.5,0).box(.35,7,.35,0x1a2136,TR.hw+1,3.5,0).box(TR.hw*2+2.4,.35,.35,0x1a2136,0,7,0);E.at(p.x,0,p.z,h).box(TR.hw*2+1.6,.1,.12,c,0,6.8,0).box(.1,6.6,.1,c,-TR.hw-.8,3.4,0).box(.1,6.6,.1,c,TR.hw+.8,3.4,0)}
  for(let i=0;i<14;i++){const x=bb.minX+R()*(bb.maxX-bb.minX),z=bb.minZ+R()*(bb.maxZ-bb.minZ);if(free(x,z)<TR.hw+6)continue;const m=new THREE.Mesh(gCyl(1.6,1.6,60,12),new THREE.MeshBasicMaterial({color:lin(led[i%5]),transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.set(x,30,z);scene.add(m)}
}
function decoMoon(B,E,R,free,bb){
  for(let t=0;t<520;t++){const x=bb.minX-70+R()*(bb.maxX-bb.minX+140),z=bb.minZ-70+R()*(bb.maxZ-bb.minZ+140),d=free(x,z);if(d<TR.hw+3.5)continue;const k=R();B.at(x,0,z,R()*6.28);E.at(x,0,z,0);
    if(k<.62){const s=.5+R()*R()*3.4;B.rock(s,[0x77777f,0x85858d,0x6a6a72][Math.floor(R()*3)],0,s*.3,0,R()*3)}
    else if(k<.84){const r=2+R()*5;B.cyl(r,.3,0x9a9aa2,0,.12,0).cyl(r*.78,.32,0x5c5c64,0,.13,0)}
    else if(k<.9&&d>TR.hw+10){B.dome(6,0xe8e8ee,0,0,0,.8).box(2.4,2.6,3,0xc9c9d2,0,1.3,6).cyl(6.2,.5,0x9a9aa6,0,.25,0);E.box(1.4,1.2,.1,0xfff0b0,0,1.5,7.52);E.sph(.3,0xff3d3d,0,5,0)}
    else if(k<.95){B.cyl(.12,3,0xb8bec9,0,1.5,0).box(5,.12,2.4,0x24459a,0,3.1,0,0,.5).box(5.1,.14,.1,0xdddddd,0,3.1,0,0,.5)}
    else if(k<.975){B.box(2.6,2,2.6,0xd9b23a,0,2.4,0).cyl(1,.8,0xb8bec9,0,3.8,0);for(const a of[-1,1])for(const b of[-1,1])B.box(.14,2.6,.14,0xb8bec9,a*1.7,1.2,b*1.7,0,b*.35,-a*.35);B.cyl(.05,2.4,0xdddddd,3,1.2,0).box(1.2,.7,.04,[0xe2452f,0x3d6fd6,0x27a567][Math.floor(R()*3)],3.62,2.05,0)}
    else{B.cyl(.1,9,0xb8bec9,0,4.5,0).dome(1.6,0xe8e8ee,0,8.2,0,.5);E.sph(.25,0xff3d3d,0,9.2,0)}}
  const sp=[];for(let i=0;i<900;i++){const a=R()*Math.PI*2,e=R()*1.45+.03,r=900;sp.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r)}const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,fog:false})));
  const et=ctex(128,64,(g,w,h)=>{g.fillStyle='#2a66c9';g.fillRect(0,0,w,h);const r=rng(4);for(let i=0;i<22;i++){g.fillStyle=r()<.6?'#3f9d4c':'#c9b27a';g.beginPath();g.ellipse(r()*w,8+r()*(h-16),5+r()*12,3+r()*7,r()*3,0,7);g.fill()}g.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<26;i++){g.beginPath();g.ellipse(r()*w,r()*h,6+r()*14,1.5+r()*3,0,0,7);g.fill()}});
  const e=new THREE.Mesh(new THREE.SphereGeometry(70,24,16),new THREE.MeshLambertMaterial({map:et,fog:false}));e.position.set(430,300,-640);e.rotation.z=.4;scene.add(e);
}

function buildWorld(def,gfx){
  const th=THEMES[def.theme],R=rng(def.name.length*977+11);
  scene=new THREE.Scene();scene.background=lin(th.sky[1]);if(th.fog)scene.fog=new THREE.Fog(lin(th.sky[1]),th.fog[0],th.fog[1]);
  scene.add(new THREE.HemisphereLight(lin(th.hemi[0]),lin(th.hemi[1]),th.hemi[2]*1.6));
  sun=new THREE.DirectionalLight(lin(th.sun[1]),th.sun[0]*1.7);sun.position.set(30,60,22);scene.add(sun);scene.add(sun.target);
  if(gfx){sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const c=sun.shadow.camera;c.left=c.bottom=-42;c.right=c.top=42;c.near=5;c.far=160;c.updateProjectionMatrix();sun.shadow.bias=-.0006;sun.shadow.normalBias=.03}
  if(th.sky[0]!==th.sky[1]){const sg=new THREE.SphereGeometry(1400,24,12),col=[],a=lin(th.sky[0]),b=lin(th.sky[1]),pa=sg.attributes.position;for(let i=0;i<pa.count;i++){const t=clamp(pa.getY(i)/700,0,1),c=b.clone().lerp(a,Math.pow(t,.6));col.push(c.r,c.g,c.b)}sg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));scene.add(new THREE.Mesh(sg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})))}
  const curve=new THREE.CatmullRomCurve3(def.pts.map(p=>new THREE.Vector3(p[0]*def.sc,0,p[1]*def.sc)),true,'centripetal');
  const len=curve.getLength(),N=Math.round(len/1.5),P=curve.getSpacedPoints(N).slice(0,N),tn=tangents(P,true);
  TR={def,P,N,T:tn.T,Nn:tn.Nn,hw:def.hw,g:def.g,sp:len/N,S:null,ramps:[]};
  if(def.short){const s=def.short,a=nearList(P,s.from[0]*def.sc,s.from[1]*def.sc),b=nearList(P,s.to[0]*def.sc,s.to[1]*def.sc);
    const cp=[P[a].clone()].concat(s.mid.map(m=>new THREE.Vector3(m[0]*def.sc,0,m[1]*def.sc)),[P[b].clone()]);const sc=new THREE.CatmullRomCurve3(cp,false,'centripetal');const sn=Math.round(sc.getLength()/1.5),SP=sc.getSpacedPoints(sn),st=tangents(SP,false);TR.S={P:SP,Nn:st.Nn,T:st.T,hw:s.hw,a,b}}
  const S=TR.S,inShort=(x,z)=>{if(!S)return false;nearList(S.P,x,z);return nd<S.hw+.4},inMain=(x,z)=>{nearList(P,x,z);return nd<TR.hw+.4};
  const free=(x,z)=>{nearList(P,x,z);let d=nd;if(S){nearList(S.P,x,z);d=Math.min(d,nd+TR.hw-S.hw)}return d};
  let minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;for(const p of P){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z)}const bb=TR.bb={minX,maxX,minZ,maxZ};
  // ground + road + barriers
  const gt=th.ground();gt.repeat.set(def.theme==='moon'?90:500,def.theme==='moon'?90:500);const gr=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.MeshLambertMaterial({map:gt}));gr.rotation.x=-Math.PI/2;gr.position.y=-.03;gr.receiveShadow=true;scene.add(gr);
  if(def.theme==='city'){scene.add(ribbon(P,TR.Nn,TR.hw+4,true,M(0xd6d1c6),0));if(S)scene.add(ribbon(S.P,S.Nn,S.hw+1.5,false,M(0x8f8a80),0))}
  const rt=th.road(),rm=new THREE.MeshLambertMaterial({map:rt,side:THREE.DoubleSide});
  scene.add(ribbon(P,TR.Nn,TR.hw,true,rm,.012));
  const W=th.wall;scene.add(wallMesh(P,TR.Nn,TR.hw+.25,true,inShort,W[0],W[1],0,W[3],th.basicWall,th.basicWall?0:.22));
  if(!th.basicWall)scene.add(wallMesh(P,TR.Nn,TR.hw+.2,true,inShort,W[2],W[2],W[3],W[3]+.1,0,.32));
  if(S){const sm=new THREE.MeshLambertMaterial({map:rt,side:THREE.DoubleSide,color:lin(0xffdf9a)});scene.add(ribbon(S.P,S.Nn,S.hw,false,sm,.022));scene.add(wallMesh(S.P,S.Nn,S.hw+.25,false,inMain,W[1],W[0],0,W[3],th.basicWall,th.basicWall?0:.22))}
  // start line + gantry
  const h0=Math.atan2(TR.T[0].x,TR.T[0].z),chk=ctex(128,16,(g)=>{for(let x=0;x<16;x++)for(let y=0;y<2;y++){g.fillStyle=(x+y)&1?'#111':'#fff';g.fillRect(x*8,y*8,8,8)}});
  const sl=new THREE.Mesh(new THREE.PlaneGeometry(TR.hw*2,2.2),new THREE.MeshBasicMaterial({map:chk}));sl.rotation.x=-Math.PI/2;const slg=new THREE.Group();slg.add(sl);slg.position.set(P[0].x,.03,P[0].z);slg.rotation.y=h0;scene.add(slg);
  const B=new Batch(),E=new Batch();
  B.at(P[0].x,0,P[0].z,h0).box(.5,6,.5,0xe2452f,-TR.hw-.7,3,0).box(.5,6,.5,0xe2452f,TR.hw+.7,3,0).box(TR.hw*2+2,1.5,.5,0x1c2233,0,6.2,0);
  const ban=new THREE.Mesh(new THREE.PlaneGeometry(TR.hw*2+1.6,1.3),new THREE.MeshBasicMaterial({map:ctex(512,48,(g,w,h)=>{g.fillStyle='#ffd23f';g.fillRect(0,0,w,h);g.fillStyle='#10131c';g.font='bold 34px Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('★  SWIVEL GP  ★  '+def.name.toUpperCase()+'  ★',w/2,h/2+2,w-24)}),side:THREE.DoubleSide}));ban.position.set(0,6.2,-.27);ban.rotation.y=Math.PI;const bg=new THREE.Group();bg.add(ban);bg.position.set(P[0].x,0,P[0].z);bg.rotation.y=h0;scene.add(bg);
  // ramps
  const haz=ctex(128,64,(g,w,h)=>{g.fillStyle='#ffd23f';g.fillRect(0,0,w,h);g.fillStyle='#15171c';for(let i=-2;i<8;i++){g.beginPath();g.moveTo(i*24,h);g.lineTo(i*24+12,h);g.lineTo(i*24+36,0);g.lineTo(i*24+24,0);g.fill()}});
  for(const f of def.ramps){const i=Math.floor(f*N)%N,h=Math.atan2(TR.T[i].x,TR.T[i].z),g=new THREE.Group();const w=add(g,new THREE.BoxGeometry(TR.hw*2-1,.25,5.3),new THREE.MeshLambertMaterial({map:haz}),0,.5,2.55);w.rotation.x=-.215;w.castShadow=true;w.receiveShadow=true;add(g,gBox(TR.hw*2-1,1.15,.3),M(0x3a3f4a),0,.55,5.05);g.position.set(P[i].x,0,P[i].z);g.rotation.y=h;scene.add(g);TR.ramps.push({i,x:P[i].x,z:P[i].z,tx:TR.T[i].x,tz:TR.T[i].z})}
  // boost pads
  pads=[];const pt=ctex(64,64,(g,w,h)=>{g.fillStyle='#ff7a1a';g.fillRect(0,0,w,h);g.fillStyle='#fff3a0';for(let y=0;y<2;y++){g.beginPath();g.moveTo(8,h-y*32);g.lineTo(w/2,h-y*32-22);g.lineTo(w-8,h-y*32);g.lineTo(w-8,h-y*32-10);g.lineTo(w/2,h-y*32-32);g.lineTo(8,h-y*32-10);g.fill()}}),pm=new THREE.MeshBasicMaterial({map:pt});TR.padTex=pt;
  (def.pads||[]).forEach((f,n)=>{const i=Math.floor(f*N)%N,lat=(n%2?-1:1)*TR.hw*.4,m=new THREE.Mesh(new THREE.PlaneGeometry(3.6,6),pm);m.rotation.x=-Math.PI/2;const g=new THREE.Group();g.add(m);const x=P[i].x+TR.Nn[i].x*lat,z=P[i].z+TR.Nn[i].z*lat;g.position.set(x,.04,z);g.rotation.y=Math.atan2(TR.T[i].x,TR.T[i].z)+Math.PI;scene.add(g);pads.push({x,z})});
  // scenery
  ({office:decoOffice,city:decoCity,server:decoServer,moon:decoMoon})[def.theme](B,E,R,free,bb);
  const bm=B.mesh(false),em=E.mesh(true);if(bm)scene.add(bm);if(em)scene.add(em);
  // lucky boxes
  boxes=[];const qt=ctex(64,64,(g)=>{const gr=g.createLinearGradient(0,0,64,64);gr.addColorStop(0,'#ffd23f');gr.addColorStop(.5,'#ff7a59');gr.addColorStop(1,'#b05cff');g.fillStyle=gr;g.fillRect(0,0,64,64);g.strokeStyle='#fff';g.lineWidth=5;g.strokeRect(3,3,58,58);g.fillStyle='#fff';g.font='bold 46px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('?',32,35)}),qm=new THREE.MeshBasicMaterial({map:qt,transparent:true,opacity:.92}),qg=new THREE.BoxGeometry(1.3,1.3,1.3);
  const mkBox=(x,z)=>{const m=new THREE.Mesh(qg,qm);m.position.set(x,1.15,z);scene.add(m);boxes.push({m,x,z,t:0})};
  for(const f of def.boxes){const i=Math.floor(f*N)%N;for(let k=0;k<4;k++){const lat=(k-1.5)*(TR.hw*2-3)/3;mkBox(P[i].x+TR.Nn[i].x*lat,P[i].z+TR.Nn[i].z*lat)}}
  if(S){const i=Math.floor(S.P.length/2);mkBox(S.P[i].x,S.P[i].z)}
  // obstacles
  obst=[];movers=[];gates=[];const bad=f=>f<.06||f>.95||def.ramps.some(r=>Math.abs(r-f)<.035)||def.boxes.some(r=>Math.abs(r-f)<.012)||(def.pads||[]).some(r=>Math.abs(r-f)<.02);
  for(let k=0;k<15;k++){let f=(k+.2+R()*.6)/15;if(bad(f))continue;const i=Math.floor(f*N),lat=(R()*2-1)*(TR.hw-1.8),g=new THREE.Group();
    if(def.theme==='office'){if(R()<.5){add(g,gCyl(.5,.38,.7,12),M(0xa8623a),0,.35,0);add(g,gSph(.7),M(0x3f9d4c),0,1.2,0);add(g,gSph(.45),M(0x57b862),.25,1.7,0)}else{add(g,gBox(1.1,.8,.9),M(0xc9a36b),0,.4,0);add(g,gBox(.9,.7,.8),M(0xd9b98a),.05,1.15,0).rotation.y=.4;add(g,gBox(1.12,.1,.2),M(0xe9e2d2),0,.6,0)}}
    else if(def.theme==='city'){if(R()<.6){add(g,geo('cone',()=>new THREE.ConeGeometry(.4,1.1,10)),M(0xff6a1a),0,.6,0);add(g,gBox(.9,.08,.9),M(0xff6a1a),0,.04,0);add(g,gCyl(.3,.34,.2,10),M(0xffffff),0,.55,0)}else{add(g,gCyl(.45,.4,1.1,10),M(0x3a5f4a),0,.55,0);add(g,gCyl(.48,.48,.1,10),M(0x23262d),0,1.14,0)}}
    else if(def.theme==='server'){add(g,gBox(1.3,1.3,1.3),M(0xff8a1f),0,.65,0);add(g,gBox(1.34,.2,1.34),M(0x10131c),0,.65,0);add(g,gBox(.5,.5,.02),MB(0xffd23f),0,.75,.67)}
    else{add(g,geo('rk',()=>new THREE.DodecahedronGeometry(.9,0)),M(0x9a9aa4,{flatShading:true}),0,.6,0)}
    g.traverse(o=>{if(o.isMesh)o.castShadow=true});const x=P[i].x+TR.Nn[i].x*lat,z=P[i].z+TR.Nn[i].z*lat;g.position.set(x,0,z);scene.add(g);obst.push({m:g,hx:x,hz:z,x,z,y:0,vx:0,vy:0,vz:0,fly:0})}
  for(let k=0;k<4;k++){let f=(k+.3+R()*.4)/4;if(bad(f))f+=.045;const i=Math.floor(f*N)%N,g=new THREE.Group();
    if(def.theme==='office'){add(g,gCyl(1,1.1,.4,18),M(0x2b3140),0,.25,0);add(g,gCyl(.5,.5,.1,14),M(0x55607a),0,.5,0);add(g,gSph(.18),MB(0x57ff7a),0,.6,.6)}
    else if(def.theme==='city'){add(g,gBox(1.5,.9,2.2),M(0xffd23f),0,.75,0);add(g,gBox(1.3,.7,1.1),M(0x1f2a3a),0,1.5,-.2);add(g,gBox(.6,.25,.3),MB(0xffffff),0,1.95,-.2);for(const a of[-1,1])for(const b of[-1,1])add(g,gCyl(.3,.3,.25,10),M(0x15171c),a*.75,.3,b*.7).rotation.z=Math.PI/2}
    else if(def.theme==='server'){add(g,gCyl(.9,.9,.3,6),M(0x2a3350),0,1,0);add(g,gSph(.3),MB(0xff3d3d),0,1,0);for(let a=0;a<4;a++)add(g,gCyl(.4,.4,.05,10),MB(0x00e5ff,{transparent:true,opacity:.5}),Math.cos(a*1.57)*.9,1.25,Math.sin(a*1.57)*.9)}
    else{add(g,gBox(1.6,.5,2.2),M(0xe8e8ee),0,.8,0);add(g,gBox(1.2,.1,1.4),M(0x24459a),0,1.5,0).rotation.x=.3;for(const a of[-1,1])for(const b of[-1,0,1])add(g,gCyl(.38,.38,.3,10),M(0x44474f),a*.95,.38,b*.85).rotation.z=Math.PI/2}
    g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(g);movers.push({m:g,i,ph:R()*6,sp:.9+R()*.7,x:0,z:0})}
  if(def.theme==='server')for(const f of[.35,.58,.8]){const i=Math.floor(f*N),h=Math.atan2(TR.T[i].x,TR.T[i].z);for(const s of[1,-1]){const g=new THREE.Group(),beam=add(g,gBox(TR.hw-.3,.14,.14),MB(0xff2d55),s*(TR.hw/2+.1),.8,0);add(g,gBox(TR.hw-.3,.14,.14),MB(0xff2d55),s*(TR.hw/2+.1),1.5,0);add(g,gBox(.3,2,.3),M(0x2a3350),s*.15,1,0);g.position.set(P[i].x,0,P[i].z);g.rotation.y=h+Math.PI/2*0;scene.add(g);gates.push({m:g,i,s:s,ph:s>0?0:Math.PI,x:P[i].x,z:P[i].z})}}
  // minimap
  const mc=document.createElement('canvas');mc.width=mc.height=280;const g=mc.getContext('2d'),pad=22,s=Math.min((280-pad*2)/(maxX-minX),(280-pad*2)/(maxZ-minZ)),ox=(280-(maxX-minX)*s)/2,oz=(280-(maxZ-minZ)*s)/2;
  mapTf=(x,z)=>[ox+(maxX-x)*s,oz+(maxZ-z)*s];
  const path=(L,closed,w,c)=>{g.beginPath();L.forEach((p,i)=>{const q=mapTf(p.x,p.z);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});if(closed)g.closePath();g.lineWidth=w;g.strokeStyle=c;g.lineJoin='round';g.stroke()};
  if(S)path(S.P,false,5,'#c9a94a');path(P,true,10,'#ffffff');path(P,true,6,'#3a4460');const q=mapTf(P[0].x,P[0].z);g.fillStyle='#ffd23f';g.fillRect(q[0]-3,q[1]-8,6,16);mapBg=mc;
}
function trackThumb(def,size){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),cv=new THREE.CatmullRomCurve3(def.pts.map(p=>new THREE.Vector3(p[0],0,p[1])),true,'centripetal'),L=cv.getPoints(160);let a=1e9,b=-1e9,cc=1e9,d=-1e9;for(const p of L){a=Math.min(a,p.x);b=Math.max(b,p.x);cc=Math.min(cc,p.z);d=Math.max(d,p.z)}const s=(size-16)/Math.max(b-a,d-cc),ox=(size-(b-a)*s)/2,oz=(size-(d-cc)*s)/2;
  const col={office:'#7fb0ff',city:'#ffd23f',server:'#00e5ff',moon:'#ff9d2e'}[def.theme];g.lineJoin='round';for(const[w,cl]of[[7,'#fff'],[4,col]]){g.beginPath();L.forEach((p,i)=>{const x=ox+(b-p.x)*s,y=oz+(d-p.z)*s;i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();g.lineWidth=w;g.strokeStyle=cl;g.stroke()}return c}

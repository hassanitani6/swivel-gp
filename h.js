'use strict';
/* ===== Swivel GP — human drivers: CC0 MakeHuman base mesh (decimated, skinned) + procedural hair/accessories + IK seated pose ===== */
const HUM={st:0,geo:null,bones:null,tex:null,cache:{},TIMEOUT:14000,
  SEAT:{office:{hy:.70,hz:-.03,ay:.80,ax:.34,az:.03,fy:.15,fz:.34,lean:0},stool:{hy:1.12,hz:0,fy:.45,fz:.20,lean:0},bean:{hy:.60,hz:-.05,fy:.26,fz:.40,lean:.04},ball:{hy:.86,hz:0,fy:.32,fz:.26,lean:0},
    recliner:{hy:.73,hz:-.10,ay:.80,ax:.43,az:.0,fy:.58,fz:.50,lean:.30,up:1},draft:{hy:1.16,hz:0,fy:.52,fz:.17,lean:0},bdog:{hy:.80,hz:.0,fy:.17,fz:.32,lean:.1},jordan:{hy:.92,hz:0,fy:.26,fz:.26,lean:0},
    captain:{hy:.71,hz:-.04,ay:.80,ax:.33,az:.06,fy:.16,fz:.34,lean:0},trolley:{hy:.63,hz:-.03,ay:.65,ax:.34,az:.12,fy:.24,fz:.28,lean:0},barber:{hy:.79,hz:-.06,ay:.83,ax:.42,az:.03,fy:.56,fz:.44,lean:.16,up:1},lawn:{hy:.66,hz:-.03,fy:.15,fz:.28,lean:.06}},
  /* body shapes per driver id (name) : height, shoulders, chest, waist, hips, belly, bust(front flatten), head */
  SHAPE:{Dana:{H:.96,sh:.97,ch:1,wa:.93,hp:1.04,bl:1,br:1,hd:1},Kev:{H:1.03,sh:1.0,ch:.96,wa:.94,hp:.9,bl:.95,br:.9,hd:1.0},Sam:{H:1.0,sh:1.05,ch:1.05,wa:1.02,hp:.94,bl:1.03,br:.9,hd:1.0},Margo:{H:1.0,sh:.97,ch:1,wa:.9,hp:1.0,bl:1,br:1,hd:1},Lou:{H:.98,sh:1.08,ch:1.1,wa:1.16,hp:1.0,bl:1.18,br:.9,hd:1.02},Tess:{H:.97,sh:.93,ch:.95,wa:.86,hp:1.0,bl:.95,br:.95,hd:1}},
  EYE:{Dana:[.45,.32,.15],Kev:[.28,.5,.5],Sam:[.2,.12,.07],Margo:[.4,.5,.62],Lou:[.18,.1,.06],Tess:[.4,.28,.14]},
  SLEEVE:{Dana:'shirtL',Kev:'shirtS',Sam:'shirtS',Margo:'shirtM',Lou:'shirtS',Tess:'shirtM'},
  ok(){return this.st===1&&!!this.geo},
  load(){if(this._p)return this._p;const self=this;
    return this._p=new Promise(res=>{let done=false;const fin=v=>{if(done)return;done=true;clearTimeout(to);self.st=v?1:2;if(typeof pkey!=='undefined'&&typeof setPreview==='function'&&typeof state!=='undefined'&&state==='menu'&&v){try{const k=pkey;pkey='';const a=k.split('_');setPreview(+a[0],+a[1])}catch(e){}}res(v)},to=setTimeout(()=>fin(null),this.TIMEOUT);
      if(typeof THREE.GLTFLoader!=='function')return fin(null);
      try{new THREE.GLTFLoader().load('as_drv.glb',gl=>{try{const g={},bones=[];let sk=null;gl.scene.traverse(o=>{if(o.isSkinnedMesh){g[o.name]=o.geometry;if(!sk)sk=o.skeleton}});if(!sk||!g.skin)return fin(null);
          const bs=sk.bones,w=[];bs.forEach((b,i)=>{const p=bs.indexOf(b.parent);const l=b.position.clone();const wp=p>=0?w[p].clone().add(l):l.clone();w.push(wp);bones.push({name:b.name.replace(/([a-z0-9])([LR])$/,'$1.$2'),p:p,w:wp})});
          for(const k in g){g[k].userData.keep=1}
          self.geo=g;self.bones=bones;
          const t=typeof GFX!=='undefined'?GFX.tex('as_drv_skin.jpg',true):Promise.resolve(null);t.then(tx=>{self.tex=tx;if(tx){tx.wrapS=tx.wrapT=THREE.ClampToEdgeWrapping;tx.flipY=false}fin(true)}).catch(()=>fin(true))}catch(e){fin(null)}},undefined,()=>fin(null))}catch(e){fin(null)}})},
  /* shape function: deform a model-space point (metres, y up, face +z) */
  shapeFn(sp){const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},bump=(a,b,c,x)=>sm(a,b,x)*(1-sm(b,c,x));
    return (v)=>{let x=v.x,y=v.y,z=v.z;
      const w=1+(sp.hp-1)*bump(-.12,.04,.2,y)+(sp.wa-1)*bump(.12,.24,.36,y)+(sp.ch-1)*bump(.3,.42,.52,y)+(sp.sh-1)*bump(.44,.54,.62,y);
      const inT=Math.abs(x)<.2?1:Math.max(0,1-(Math.abs(x)-.2)/.1);
      x*=w;if(z>0)z*=1+(sp.bl-1)*bump(.05,.2,.34,y)*inT+(sp.br-1)*bump(.34,.41,.48,y)*inT;
      if(y>.58){const k=sm(.58,.64,y),s=1+(sp.hd-1)*k;x*=s;z=(z-.01)*s+.01;y=.6+(y-.6)*s}
      v.set(x*sp.H,y*sp.H,z*sp.H);return v}}
};
/* ---- build a driver rig: returns {root,H(controller)} ---- */
HUM.build=function(dr,ch,hi){
  const G=this.geo,B=this.bones,sp=this.SHAPE[dr.name]||this.SHAPE.Dana,fn=this.shapeFn(sp),T=THREE,seat=this.SEAT[ch.model]||this.SEAT.office,nb=B.length;
  const idx={};B.forEach((b,i)=>idx[b.name]=i);
  const rw=B.map(b=>fn(b.w.clone()));   // morphed rest world positions
  const root=new T.Group();root.name='human';
  const bones=B.map((b,i)=>{const o=new T.Bone();o.name=b.name;return o});
  const rl=B.map((b,i)=>b.p>=0?rw[i].clone().sub(rw[b.p]):rw[i].clone());
  B.forEach((b,i)=>{bones[i].position.copy(rl[i]);if(b.p>=0)bones[b.p].add(bones[i]);else root.add(bones[i])});
  root.updateMatrixWorld(true);
  const inv=bones.map(o=>new T.Matrix4().copy(o.matrixWorld).invert());
  const skel=new T.Skeleton(bones,inv);
  const hiG=!!SAVE.opt.gfx,skinC=lin(dr.skin),rc=GFX&&GFX.rc;
  const MS=(c,r,o)=>hiG?new T.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:0},o||{})):new T.MeshLambertMaterial(Object.assign({color:c},Object.fromEntries(Object.entries(o||{}).filter(e=>e[0]!=='envMapIntensity'&&e[0]!=='metalness'))));
  const skinM=MS(skinC,.52,{map:HUM.tex||null,skinning:true});skinM.userData={keep:0};
  const mk=(name,mat,vc)=>{const gs=G[name];if(!gs)return null;const g=gs.clone();const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const v=new T.Vector3(pa.getX(i),pa.getY(i),pa.getZ(i));fn(v);pa.setXYZ(i,v.x,v.y,v.z)}pa.needsUpdate=true;
      const m=new T.SkinnedMesh(g,mat);m.name=name;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=hiG;m.bind(skel,new T.Matrix4());root.add(m);return m};
  /* keep geometry sharing safe: clone() copies attributes so morphs do not leak */
  const clothM=(c,r)=>{const m=MS(c,r,{vertexColors:true,skinning:true});m.userData={keep:0,r:r,tex:'cloth'};if(hiG&&rc&&rc.cloth){m.normalMap=rc.cloth.n||null;if(m.normalMap)m.normalScale.set(.14,.14)}return m};
  const meshes={skin:mk('skin',skinM),shirt:mk(this.SLEEVE[dr.name]||'shirtS',clothM(lin(dr.shirt),.86)),pants:mk('pants',clothM(lin(dr.pants||0x2b3140),.88)),shoes:mk('shoes',clothM(lin(0x2a2522),.55))};
  const H=new HUMC(root,bones,skel,B,idx,rw,rl,fn,seat,dr,ch);H.meshes=meshes;{const pa=meshes.shoes.geometry.attributes.position;let mn=1e9;for(let i=0;i<pa.count;i++)mn=Math.min(mn,pa.getY(i));H.ank=Math.max(.05,rw[idx['foot.L']].y-mn)}
  HUM.accessories(H,dr,G,fn,idx,rw,bones,hiG);
  root.userData.keep=1;return H};
/* ---- controller: forward kinematics + two-bone IK, all in the rig's own (model) frame ---- */
const _V=()=>new THREE.Vector3(),_Q=()=>new THREE.Quaternion();
class HUMC{
  constructor(root,bones,skel,B,idx,rw,rl,fn,seat,dr,ch){
    const T=THREE;this.root=root;this.bones=bones;this.skel=skel;this.B=B;this.ix=idx;this.rw=rw;this.rl=rl;this.S=seat;this.dr=dr;this.ch=ch;this.n=B.length;this.par=B.map(b=>b.p);
    this.WQ=B.map(_Q);this.WP=B.map(_V);this.qL=B.map(_Q);this.s=.92;
    const d=(a,b)=>rw[idx[b]].clone().sub(rw[idx[a]]);this.len={};
    this.dirRest={};for(const sd of['L','R']){const u='uarm.'+sd,l='larm.'+sd,h='hand.'+sd,ul='uleg.'+sd,ll='lleg.'+sd,f='foot.'+sd;
      this.dirRest[u]=d(u,l).normalize();this.dirRest[l]=d(l,h).normalize();this.dirRest[h]=d(h,'f31.'+sd).normalize();this.dirRest[ul]=d(ul,ll).normalize();this.dirRest[ll]=d(ll,f).normalize();this.dirRest[f]=d(f,'toes.'+sd).normalize();
      this.len['a'+sd]=[d(u,l).length(),d(l,h).length()];this.len['l'+sd]=[d(ul,ll).length(),d(ll,f).length()];
      const s0=d('f51.'+sd,'f11.'+sd);const dd=this.dirRest[h];s0.addScaledVector(dd,-s0.dot(dd)).normalize();this['s0'+sd]=s0;this['hr'+sd]=this.frame(dd,s0)}
    this.ank=Math.max(.06,rw[idx['foot.L']].y-(this.minY||-.84));
    this.target={};['hL','hR','fL','fR'].forEach(k=>this.target[k]=null);
    this.ph=0;this.sw=[0,0,0];this.swV=[0,0,0];this.piv=[];this.ctl={lean:new T.Vector3(),hy:0,yaw:0,pit:0,curl:[.3,.3]};this.mode=0;this.t=Math.random()*10;
  }
  frame(d,s){const z=d.clone().normalize(),x=s.clone().addScaledVector(z,-s.dot(z)).normalize(),y=z.clone().cross(x);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))}
  /* world quaternion of a bone from desired (dir, side) frame relative to rest */
  place(i,Q){const p=this.par[i],q=this.qL[i];if(p>=0)q.copy(this.WQ[p]).invert().multiply(Q);else q.copy(Q);this.WQ[i].copy(Q);this.fkPos(i)}
  fkPos(i){const p=this.par[i],P=this.WP[i];if(p<0)P.copy(this.rl[i]).add(this.hipOff);else P.copy(this.rl[i]).applyQuaternion(this.WQ[p]).add(this.WP[p])}
  local(i,q){this.qL[i].copy(q);const p=this.par[i];if(p>=0)this.WQ[i].copy(this.WQ[p]).multiply(q);else this.WQ[i].copy(q);this.fkPos(i)}
  ik(S,Tg,L1,L2,pole,E,Tc){const d=Tg.clone().sub(S),D=d.length(),Dm=Math.min(Math.max(D,Math.abs(L1-L2)+1e-3),(L1+L2)*.999);d.normalize();Tc.copy(S).addScaledVector(d,Dm);
    const a=(L1*L1-L2*L2+Dm*Dm)/(2*Dm),h=Math.sqrt(Math.max(0,L1*L1-a*a)),pp=pole.clone().addScaledVector(d,-pole.dot(d));if(pp.lengthSq()<1e-6)pp.set(0,-1,0);pp.normalize();E.copy(S).addScaledVector(d,a).addScaledVector(pp,h)}
}
HUMC.prototype.limb=function(sd,kind,Tg,pole,fdir,fside,curl){
  const T=THREE,A=kind==='a',u=(A?'uarm.':'uleg.')+sd,l=(A?'larm.':'lleg.')+sd,e=(A?'hand.':'foot.')+sd,iu=this.ix[u],il=this.ix[l],ie=this.ix[e],L=this.len[(A?'a':'l')+sd];
  const S=this.WP[iu],E=_V(),Tc=_V();this.ik(S,Tg,L[0],L[1],pole,E,Tc);
  const d1=E.clone().sub(S).normalize(),d2=Tc.clone().sub(E).normalize();
  this.place(iu,_Q().setFromUnitVectors(this.dirRest[u],d1));
  this.place(il,_Q().setFromUnitVectors(this.dirRest[l],d2));
  if(A){const Q=this.frame(fdir,fside).multiply(this['hr'+sd].clone().invert());this.place(ie,Q)}
  else{const Q=this.frame(fdir,fside).multiply(this['fr'+sd].clone().invert());this.place(ie,Q)}
  return Tc};
HUMC.prototype.pose=function(g,dt,ph,spd,mode,dir){
  const T=THREE,S=this.S,s=this.s,ix=this.ix,rp=this.root.position,tt=(this.t+=dt),k=Math.min(1,dt*9),C=this.ctl,rw=this.rw,Id=_Q();
  if(!this.hipOff)this.hipOff=_V(),this.fr=null;
  if(!this['frL']){for(const sd of['L','R'])this['fr'+sd]=this.frame(this.dirRest['foot.'+sd],new T.Vector3(1,0,0))}
  const b=g.body,bz=b?b.rotation.z:0,hyaw=g.head?g.head.rotation.y:0,toM=(x,y,z)=>new T.Vector3((x-rp.x)/s,(y-rp.y)/s,(z-rp.z)/s);
  /* torso targets */
  let tz=0,tp=-S.lean*.85,ty=0,hp=-.03;
  if(mode===1){tp-=.15;hp-=.2}else if(mode===2){tz=Math.sin(ph*4)*.2;tp+=Math.sin(ph*5.3)*.15;hp+=Math.sin(ph*6)*.2;ty=Math.sin(ph*3.3)*.25}else if(mode===3){tz=dir*.13;tp+=.04}
  tp+=Math.sin(tt*1.9)*.012*(1-spd*.5);
  C.lean.x+=(tp-C.lean.x)*k;C.lean.z+=(tz-C.lean.z)*k;C.lean.y+=(ty-C.lean.y)*k;C.pit=C.pit||0;C.pit+=(hp-C.pit)*k;C.yaw+=(hyaw-C.yaw)*Math.min(1,dt*12);
  const hipB=rp.y+s*rw[0].y,act=Math.min(1,spd*3.2)*(S.up?0:1);
  /* hips + bob */
  this.hipOff.set(0,Math.sin(ph*2)*.0025*act+Math.sin(tt*1.9)*.0008,0);
  this.fkPos(0);this.local(0,Id.setFromEuler(new T.Euler(0,C.lean.y*.15,0)));
  /* legs first (they only depend on the hips) */
  const legR=(L,R,mdl)=>{};
  const reach=this.len.lL[0]+this.len.lL[1];
  const fyB=(sd,i)=>{
    const sg=sd==='L'?1:-1;let X=sg*.125,Y=S.fy,Z=S.fz;
    if(mode===0){const u=ph+(i?Math.PI:0),a=.12*act;Z+=a*Math.cos(u);const gOK=(hipB-.07-this.ank*s)<reach*s*.92;Y=Y+(gOK?(.07-Y)*act:0)+act*Math.max(0,Math.sin(u))*.09;if(S.up&&!S.hold){}}
    else if(mode===1){X=sg*.16;Y=hipB+.0;Z=.60}
    else if(mode===2){X=sg*.18+.12*Math.sin(ph*3.1+i*2);Y=hipB-.2+.16*Math.sin(ph*4+i*3);Z=.40+.18*Math.cos(ph*3.7+i)}
    else{X=sg*.17;Z=S.fz+(sg*dir>0?.12:-.1);Y=S.fy}
    if(S.up&&mode===0){X=sg*.11;Y=S.fy+Math.sin(tt*.9+i)*.004}
    return toM(X,Y+this.ank*s,Z)};
  const foot=[];['L','R'].forEach((sd,i)=>{const sg=i?-1:1,tg=fyB(sd,i),cur=this.target['f'+sd];if(!cur)this.target['f'+sd]=tg.clone();else cur.lerp(tg,Math.min(1,dt*(mode===2?20:14)));
    this.fkPos(ix['uleg.'+sd]);
    const fd=new T.Vector3(sg*.12,mode===1?.25:mode===2?Math.sin(ph*5+i)*.4:-.05-(act*Math.max(0,-Math.sin(ph+(i?Math.PI:0)))*.1),1);
    this.limb(sd,'l',this.target['f'+sd],new T.Vector3(sg*.28,.12,1),fd,new T.Vector3(1,0,0));
    this.local(ix['toes.'+sd],Id.identity())});
  /* spine, neck, head */
  const sp=[['spine1',.3],['spine2',.4],['spine3',.3]];
  for(const[n,w]of sp)this.local(ix[n],_Q().setFromEuler(new T.Euler(C.lean.x*w,C.lean.y*w*.6,C.lean.z*w,'YXZ')));
  this.local(ix.neck,_Q().setFromEuler(new T.Euler(C.pit*.35,C.yaw*.4,-C.lean.z*.2,'YXZ')));
  this.local(ix.head,_Q().setFromEuler(new T.Euler(C.pit*.65,C.yaw*.6,-C.lean.z*.25+(mode===2?Math.sin(ph*6)*.12:0),'YXZ')));
  ['L','R'].forEach((sd,i)=>{const sg=i?-1:1;this.local(ix['clav.'+sd],_Q().setFromEuler(new T.Euler(0,0,sg*(mode===1?-.2:mode===2?Math.sin(ph*5+i)*.1:Math.sin(tt*1.9)*.01)+(mode===3&&sg*dir>0?-.0:0))))});
  /* arms */
  ['L','R'].forEach((sd,i)=>{const sg=i?-1:1;this.fkPos(ix['uarm.'+sd]);const sh=this.WP[ix['uarm.'+sd]];let tg,pole,fd,fs=new T.Vector3(-sg,0,0),curl=.4;
    const rest=()=>{if(S.ay)return toM(sg*S.ax,S.ay+.05,S.az+.04);const hip=this.WP[ix['uleg.'+sd]],kn=this.WP[ix['lleg.'+sd]];return hip.clone().lerp(kn,.55).add(new T.Vector3(-sg*.012,.095,0))};
    if(mode===1){tg=sh.clone().add(new T.Vector3(sg*.32,.52,.14).multiplyScalar(1/s));tg.x+=Math.sin(ph*3+i)*.015;pole=new T.Vector3(sg,-.1,-.3);fd=new T.Vector3(sg*.4,.9,.3);curl=.08}
    else if(mode===2){const a=ph*5+i*2.4;tg=sh.clone().add(new T.Vector3(sg*(.26+.24*Math.cos(a)),.14+.34*Math.sin(a),.2+.2*Math.cos(a+1)).multiplyScalar(1/s));pole=new T.Vector3(sg*.6,-.4,-.5);fd=new T.Vector3(Math.cos(ph*7+i),Math.sin(ph*6+i*2),.5);curl=.18}
    else if(mode===3&&sg*dir>0){tg=sh.clone().add(new T.Vector3(sg*.5,.04,.22).multiplyScalar(1/s));pole=new T.Vector3(sg*.7,-.5,-.2);fd=new T.Vector3(sg*.7,-.1,.7);curl=.2}
    else{tg=rest();pole=new T.Vector3(sg*.5,-1,-.35);fd=new T.Vector3(-sg*.1,-.12,1);curl=S.ay?.55:.35;if(mode===0)tg.y+=Math.sin(tt*1.9+i)*.002;if(mode===3)tg.x-=sg*.0}
    const cur=this.target['h'+sd];if(!cur)this.target['h'+sd]=tg.clone();else cur.lerp(tg,Math.min(1,dt*(mode===2?22:12)));
    this.limb(sd,'a',this.target['h'+sd],pole,fd.normalize(),fs,curl);
    /* fingers: curl about the thumb-side axis, thumb curls less */
    C.curl[i]+=(curl-C.curl[i])*Math.min(1,dt*10);const c=C.curl[i],ax=this['s0'+sd];
    for(let f=1;f<=5;f++){const w=f===1?[.25,.25,.2]:[.9,1.1,.8],sprd=(f-3)*(mode===1?.07:.0);
      for(let j=1;j<=3;j++){const q=_Q().setFromAxisAngle(ax,this.curlSign(sd)*c*w[j-1]*(f===1?.8:1));if(j===1&&sprd)q.multiply(_Q().setFromAxisAngle(new T.Vector3(0,1,0),sprd*sg));this.local(ix['f'+f+j+'.'+sd],q)}}});
  /* write to three.js bones */
  for(let i=0;i<this.n;i++)this.bones[i].quaternion.copy(this.qL[i]);
  this.bones[0].position.copy(this.rl[0]).add(this.hipOff);
  this.sway(g,dt,spd,ph,bz,hyaw)};
HUMC.prototype.curlSign=function(sd){return sd==='L'?(HUM.cl||-1):-(HUM.cl||-1)};
HUMC.prototype.sway=function(g,dt,spd,ph,bz,hy){if(!this.piv.length)return;const b=g.body,by=b?b.position.y:0,vy=(by-(this._by||0))/Math.max(dt,.001);this._by=by;const dz=(bz-(this._bz||0))/Math.max(dt,.001);this._bz=bz;const dyw=(hy-(this._hy||0))/Math.max(dt,.001);this._hy=hy;
  for(const p of this.piv){const tx=p.rx*spd*.5+Math.sin(ph*2)*.04*spd*p.rx+vy*.4*p.g,tz=-bz*p.g*2.2-dz*.05*p.g+dyw*.03*p.g;
    p.vx+=((tx-p.ax)*p.K-p.vx*p.C)*dt;p.vz+=((tz-p.az)*p.K-p.vz*p.C)*dt;p.ax+=p.vx*dt;p.az+=p.vz*dt;p.ax=Math.max(-.9,Math.min(.9,p.ax));p.az=Math.max(-.9,Math.min(.9,p.az));p.o.rotation.x=p.ax;p.o.rotation.z=p.az}};
/* ---- procedural geometry helpers ---- */
HUM.mergeG=function(list){const P=[],N=[],U=[],I=[];let o=0;for(const[g0,m]of list){const g=g0.index?g0:g0;const pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,nm=new THREE.Matrix3().getNormalMatrix(m),v=new THREE.Vector3();
    for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(m);P.push(v.x,v.y,v.z);if(na){v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z)}else N.push(0,1,0);U.push(ua?ua.getX(i):0,ua?ua.getY(i):0)}
    if(g.index){for(let i=0;i<g.index.count;i++)I.push(g.index.getX(i)+o)}else for(let i=0;i<pa.count;i++)I.push(i+o);o+=pa.count}
  const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.Float32BufferAttribute(P,3));r.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));r.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));r.setIndex(I);return r};
HUM.M4=(x,y,z,rx,ry,rz,sx,sy,sz)=>new THREE.Matrix4().compose(new THREE.Vector3(x||0,y||0,z||0),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),new THREE.Vector3(sx==null?1:sx,sy==null?1:sy,sz==null?1:sz));
HUM.strandTex=function(){if(this._st)return this._st;const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d'),R=rng(7);for(let x=0;x<128;x++){const l=222+R()*33;g.fillStyle='rgb('+l+','+l+','+l+')';g.fillRect(x,0,1,128)}
  for(let i=0;i<260;i++){const l=110+R()*145,x=R()*128;g.fillStyle='rgba('+l+','+l+','+l+',.5)';g.fillRect(x,R()*128,1,12+R()*50)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.keep=1;return this._st=t};
HUM.eyeTex=function(c){const k=c.join();this._et=this._et||{};if(this._et[k])return this._et[k];const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');g.fillStyle='#ece7e2';g.fillRect(0,0,64,64);const ir=Math.round(c[0]*255)+','+Math.round(c[1]*255)+','+Math.round(c[2]*255);
  let gr=g.createRadialGradient(32,32,2,32,32,17);gr.addColorStop(0,'rgb('+ir+')');gr.addColorStop(.7,'rgb('+Math.round(c[0]*190)+','+Math.round(c[1]*190)+','+Math.round(c[2]*190)+')');gr.addColorStop(1,'rgb(30,22,20)');g.fillStyle=gr;g.beginPath();g.arc(32,32,17,0,7);g.fill();g.fillStyle='#08090a';g.beginPath();g.arc(32,32,6.5,0,7);g.fill();
  const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.keep=1;return this._et[k]=t};
/* radial skull map (hull of the head vertices as seen from the head centre) so hair always sits outside the scalp */
HUM.skull=function(pos,Cn){const NT=18,NP=36,R=new Float32Array(NT*NP),v=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).sub(Cn);if(v.y+Cn.y<Cn.y-.05)continue;const r=v.length();if(r<.02)continue;const th=Math.acos(v.y/r),ph=(Math.atan2(v.x,v.z)+Math.PI*2)%(Math.PI*2);const a=Math.min(NT-1,Math.floor(th/Math.PI*NT)),b=Math.min(NP-1,Math.floor(ph/(Math.PI*2)*NP));R[a*NP+b]=Math.max(R[a*NP+b],r)}
  for(let it=0;it<4;it++)for(let a=0;a<NT;a++)for(let b=0;b<NP;b++)if(!R[a*NP+b]){let s=0,n=0;for(const[da,db]of[[-1,0],[1,0],[0,-1],[0,1]]){const aa=a+da,bb=(b+db+NP)%NP;if(aa>=0&&aa<NT&&R[aa*NP+bb]){s+=R[aa*NP+bb];n++}}if(n)R[a*NP+b]=s/n}
  return(th,ph)=>{const a=Math.min(NT-1.001,Math.max(0,th/Math.PI*NT-.5)),b=((ph/(Math.PI*2)*NP-.5)%NP+NP)%NP,a0=Math.floor(a),b0=Math.floor(b),fa=a-a0,fb=b-b0,g=(i,j)=>R[Math.min(NT-1,i)*NP+((j%NP)+NP)%NP]||.1;
    return(g(a0,b0)*(1-fa)*(1-fb)+g(a0+1,b0)*fa*(1-fb)+g(a0,b0+1)*(1-fa)*fb+g(a0+1,b0+1)*fa*fb)}};
HUM.cap=function(Cn,sk,o){const NT=o.NT||9,NP=o.NP||26,P=[],N=[],U=[],I=[],sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  const tmax=ph=>{const c=Math.cos(ph),a=o.side;return c>=0?a+(o.front-a)*Math.pow(c,.8):a+(o.back-a)*Math.pow(-c,.9)};
  for(let j=0;j<=NP;j++){const ph=j/NP*Math.PI*2,tm=tmax(ph)+(o.wob?Math.sin(ph*5)*o.wob:0);for(let i=0;i<=NT;i++){const u=i/NT,th=u*tm,dx=Math.sin(th)*Math.sin(ph),dy=Math.cos(th),dz=Math.sin(th)*Math.cos(ph);
      let t=(o.thick+(o.flare?o.flare*sm(1.2,2.3,th):0))*(o.noTaper?1:1-.5*sm(.65,1,u));t*=1+(o.vol||0)*Math.sin(ph*3+th*5)*.35;const r=sk(th,ph)+t;P.push(Cn.x+dx*r,Cn.y+dy*r,Cn.z+dz*r);N.push(dx,dy,dz);U.push(j/NP*3,th/Math.PI*2)}}
  for(let j=0;j<NP;j++)for(let i=0;i<NT;i++){const a=j*(NT+1)+i,b=a+NT+1;I.push(a,b,a+1,a+1,b,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g};
HUM.accessories=function(H,dr,G,fn,idx,rw,bones,hiG){
  const T=THREE,V=(x,y,z)=>fn(new T.Vector3(x,y,z)),hb=rw[idx.head].clone(),bh=bones[idx.head],MS=(c,r,o)=>hiG?new T.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:0},o||{})):new T.MeshLambertMaterial(Object.assign({color:c},Object.fromEntries(Object.entries(o||{}).filter(e=>e[0]!=='envMapIntensity'&&e[0]!=='metalness'))));
  const add=(geo,mat,bone,pos,cast)=>{const m=new T.Mesh(geo,mat);if(pos)m.position.copy(pos);m.castShadow=cast!==false;m.frustumCulled=false;bone.add(m);return m};
  const Cn=V(0,.742,.015),sk=HUM.skull(H.meshes.skin.geometry.attributes.position,Cn),loc=v=>v.clone().sub(hb),M4=HUM.M4;
  /* eyes */
  {const ec=HUM.EYE[dr.name]||[.3,.2,.1],tx=hiG?HUM.eyeTex(ec):null,L=[];for(const sg of[1,-1]){const e=V(sg*.0315,.7285,.1255),g=new T.SphereGeometry(.0128,12,9),pa=g.attributes.position,ua=g.attributes.uv;for(let i=0;i<pa.count;i++)ua.setXY(i,.5+pa.getX(i)/.0256*(-sg*0)+pa.getX(i)/.0256,.5+pa.getY(i)/.0256);L.push([g,M4(e.x-hb.x,e.y-hb.y,e.z-hb.z)])}
    const em=MS(0xffffff,.08,{map:tx,envMapIntensity:1.4});if(!hiG)em.map=HUM.eyeTex(ec);add(HUM.mergeG(L),em,bh,null,false)}
  /* hair */
  const hairM=()=>{const m=MS(lin(dr.hair).multiplyScalar(dr.name==='Margo'||dr.name==='Lou'?.8:.55),.46,{side:T.DoubleSide,map:hiG?HUM.strandTex():null});if(hiG){m.envMapIntensity=.35;m.roughness=.62}m.userData={keep:0};return m};
  const st=dr.style,Cl=Cn.clone().sub(hb),tm=(g,m)=>{g.translate(-hb.x,-hb.y,-hb.z);return add(g,m,bh)};
  const cap=o=>HUM.cap(Cn,sk,o);
  if(st==='short')tm(cap({front:.98,side:1.36,back:1.75,thick:.011,NT:8}),hairM());
  else if(st==='spiky'){const g=cap({front:.92,side:1.3,back:1.6,thick:.013,NT:8}),L=[[g,new T.Matrix4()]],R=rng(4);for(let i=0;i<13;i++){const th=.15+R()*.75,ph=i/13*6.283+R()*.4,r=sk(th,ph)+.008,dx=Math.sin(th)*Math.sin(ph),dy=Math.cos(th),dz=Math.sin(th)*Math.cos(ph),c=new T.ConeGeometry(.017,.07+R()*.03,6,1),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx*.7+(R()-.5)*.3,dy+.4,dz*.7+(R()-.3)*.4).normalize());
      L.push([c,new T.Matrix4().compose(new T.Vector3(Cn.x+dx*r,Cn.y+dy*r,Cn.z+dz*r),q,new T.Vector3(1,1,1))])}tm(HUM.mergeG(L),hairM())}
  else if(st==='pony'||st==='bun'){tm(cap({front:.93,side:1.5,back:st==='pony'?1.62:1.7,thick:.013,NT:8}),hairM());
    const piv=new T.Object3D(),root=st==='pony'?V(0,.775,-.092):V(0,.835,-.055);piv.position.copy(loc(root));bh.add(piv);const sw=new T.Object3D();piv.add(sw);
    if(st==='pony'){const pts=[[0,0,0],[0,-.012,-.03],[0,-.06,-.06],[0,-.12,-.07],[0,-.19,-.065],[0,-.255,-.05]].map(a=>new T.Vector3(a[0],a[1],a[2])),cu=new T.CatmullRomCurve3(pts),P=[],N=[],U=[],I=[],NS=10,NR=8;
      for(let i=0;i<=NS;i++){const t=i/NS,c=cu.getPoint(t),tg=cu.getTangent(t),r=.027*(1-.55*t)*(1+.35*Math.sin(t*3.14)),nx=new T.Vector3(1,0,0),ny=tg.clone().cross(nx).normalize();for(let j=0;j<=NR;j++){const a=j/NR*6.283,d=nx.clone().multiplyScalar(Math.cos(a)).addScaledVector(ny,Math.sin(a)*.85);P.push(c.x+d.x*r,c.y+d.y*r,c.z+d.z*r);N.push(d.x,d.y,d.z);U.push(j/NR*2,t*2)}}
      for(let i=0;i<NS;i++)for(let j=0;j<NR;j++){const a=i*(NR+1)+j,b=a+NR+1;I.push(a,b,a+1,a+1,b,b+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);
      add(g,hairM(),sw);const tie=new T.TorusGeometry(.016,.004,5,10);add(tie,MS(0x23252b,.5),sw,new T.Vector3(0,-.012,-.03));H.piv.push({o:sw,K:110,C:7,rx:.55,g:1,ax:0,az:0,vx:0,vz:0})}
    else{const b=new T.SphereGeometry(.046,12,9);b.scale(1,.85,1);add(b,hairM(),sw,new T.Vector3(0,.016,-.012));H.piv.push({o:sw,K:140,C:10,rx:.15,g:.4,ax:0,az:0,vx:0,vz:0})}}
  else if(st==='bob'){tm(cap({front:.9,side:1.78,back:2.18,thick:.013,flare:.05,vol:.4,NT:11,NP:30,wob:.05}),hairM())}
  else if(st==='hardhat'){tm(cap({front:1.32,side:1.5,back:1.95,thick:.009,NT:7}),hairM());
    const hm=MS(0xe0aa22,.32,{side:T.DoubleSide,metalness:.02}),hat=cap({front:1.17,side:1.38,back:1.42,thick:.021,noTaper:1,NT:9,NP:30}),L=[[hat,new T.Matrix4()]],yb=Cn.y+Math.cos(1.34)*.115;
    const ring=new T.RingGeometry(.1,.128,30,1);L.push([ring,M4(Cn.x,yb-.004,Cn.z-.004,-Math.PI/2,0,0)]);const vis=new T.RingGeometry(.1,.152,18,1,-Math.PI/2-.95,1.9);L.push([vis,M4(Cn.x,yb-.002,Cn.z+.005,-Math.PI/2,0,0,1,1,1)]);
    for(const sx of[-.014,.014]){const rb=new T.BoxGeometry(.008,.012,.17);L.push([rb,M4(Cn.x+sx,Cn.y+sk(0,0)+.016,Cn.z)])}
    const g=HUM.mergeG(L);g.translate(-hb.x,-hb.y,-hb.z);add(g,hm,bh)}
  /* beard (Lou): a shell lifted from the jaw triangles */
  if(dr.beard){const sg=H.meshes.skin.geometry,pa=sg.attributes.position,na=sg.attributes.normal,ia=sg.index,P=[],N=[],U=[],I=[],map={},H0=fn(new T.Vector3(0,1,0)).y,ok=i=>{const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);if(z<.03||Math.abs(x)>.1||y<.598*H0||y>.696*H0)return false;if(y>.628*H0&&y<.662*H0&&Math.abs(x)<.034&&z>.1)return false;if(y>.69*H0&&Math.abs(x)<.03)return false;return true};
    for(let t=0;t<ia.count;t+=3){const a=ia.getX(t),b=ia.getX(t+1),c=ia.getX(t+2);if(!(ok(a)&&ok(b)&&ok(c)))continue;for(const v of[a,b,c]){if(map[v]==null){map[v]=P.length/3;P.push(pa.getX(v)+na.getX(v)*.006-hb.x,pa.getY(v)+na.getY(v)*.006-hb.y,pa.getZ(v)+na.getZ(v)*.006-hb.z);N.push(na.getX(v),na.getY(v),na.getZ(v));U.push(pa.getX(v)*14,pa.getY(v)*14)}I.push(map[v])}}
    if(I.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);add(g,hairM(),bh)}}
  /* glasses */
  if(dr.glasses){const L=[];for(const sg of[1,-1]){const e=V(sg*.0315,.7285,.1255);L.push([new T.TorusGeometry(.0235,.0023,6,18),M4(e.x-hb.x,e.y-hb.y,e.z-hb.z+.022)]);const a=V(sg*.0535,.7285,.15),bk=V(sg*.0905,.724,.02);const d=bk.clone().sub(a),l=d.length(),mid=a.clone().add(bk).multiplyScalar(.5);L.push([new T.CylinderGeometry(.0018,.0018,l,4),new T.Matrix4().compose(mid.sub(hb),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(1,1,1))])}
    const br=V(0,.7305,.1495);L.push([new T.CylinderGeometry(.0018,.0018,.016,4),M4(br.x-hb.x,br.y-hb.y,br.z-hb.z+.0,0,0,Math.PI/2)]);add(HUM.mergeG(L),MS(0x14161b,.35,{metalness:.2}),bh)}
  /* headset */
  if(dr.headset){const L=[],c=Cl;const arc=new T.TorusGeometry(.099,.0042,6,22,Math.PI);L.push([arc,M4(c.x,c.y-.002,c.z+.004)]);for(const sg of[1,-1]){const e=V(sg*.0965,.726,.006);L.push([new T.CylinderGeometry(.0245,.0245,.016,14),M4(e.x-hb.x,e.y-hb.y,e.z-hb.z,0,0,Math.PI/2)])}
    const a=V(.099,.72,.012),b2=V(.062,.668,.115),d=b2.clone().sub(a),mid=a.clone().add(b2).multiplyScalar(.5);L.push([new T.CylinderGeometry(.0017,.0017,d.length(),4),new T.Matrix4().compose(mid.sub(hb),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(1,1,1))]);L.push([new T.SphereGeometry(.0075,6,5),M4(b2.x-hb.x,b2.y-hb.y,b2.z-hb.z)]);
    add(HUM.mergeG(L),MS(0x15171c,.4),bh)}
  /* lanyard + badge, tie: swing from the neck base */
  const sb=bones[idx.spine3],nb=V(0,.585,.075).sub(rw[idx.spine3]);
  const hang=(geo,mat,rot,K,g)=>{const base=new T.Object3D();base.position.copy(nb);base.rotation.x=rot;sb.add(base);const sw=new T.Object3D();base.add(sw);add(geo,mat,sw);H.piv.push({o:sw,K:K,C:6,rx:.35,g:g,ax:0,az:0,vx:0,vz:0});return base};
  if(dr.lanyard){const L=[];for(const s of[-1,1])L.push([new T.BoxGeometry(.011,.2,.003),M4(s*.026,-.098,.003,0,0,-s*.2)]);L.push([new T.BoxGeometry(.05,.07,.004),M4(0,-.222,.006)]);L.push([new T.BoxGeometry(.05,.012,.005),M4(0,-.2,.007)]);hang(HUM.mergeG(L),MS(0xdedbd2,.6,{vertexColors:false}),-.44,70,1)}
  if(dr.tie){const L=[[new T.CylinderGeometry(.015,.02,.03,4),M4(0,-.012,0,0,Math.PI/4,0,1,1,.55)],[new T.CylinderGeometry(.018,.032,.215,4),M4(0,-.14,.002,0,Math.PI/4,0,1,1,.28)]];hang(HUM.mergeG(L),MS(0x5b1824,.5),-.48,60,.7)}
};
/* shoes sole level (ankle height) is read from the geometry */

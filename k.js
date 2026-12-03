/* ===== Swivel GP — Blender-cast adapter ("KIT") =====
   Classic script, three r128 globals (THREE, GLTFLoader). Load it AFTER h.js (needs CAST) and BEFORE the first makeRacer call.
   It does not edit any game file: it wraps CAST.build / CAST.attach / CAST.pose / CAST.gfx and falls back, per driver, to the
   game's own code-built driver whenever a model is missing, still loading or broken.
   Strategy: the skinned glb is wrapped in an R object that looks like CAST.build's result (bones/bi/par/rest/len/s). The game's own
   CAST.pose / CAST.face / CAST.springs then run unchanged (seat anchors, two-bone IK, drift/boost/air/spin/trick/gesture overlays);
   a post pass maps their face/finger/spring outputs onto morph targets, eye bones, finger bones and secondary bones, adds the
   per-driver signature idles, and drives props/particles.                                                                  */
(function(){
'use strict';
const T=THREE,V3=(x,y,z)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),cl=(v,a,b)=>v<a?a:v>b?b:v;
const sm=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const KIT=window.KIT={base:'',timeout:9000,ids:['bdog','jordan','ben','hassan','evan','coulton','zero','vessey','taylor','yakob','spinny','alex','michael','mason'],
  raw:{},ok:{},fail:{},state:'idle',stats:{built:0,fallback:0},debug:false};

/* ---------- per-driver data. sty = overrides for the game's CAST.STY shape (R.s); gest = signature idles; sec = secondary-bone mapping ---------- */
/* gesture: {s:'L'|'R'|'B', cyc, win:[a,b,c,d] (seconds in the cycle: ramp up a-b, hold, ramp down c-d), ref:'sh'|'head', p:[x,y,z] (x mirrored for the left/right hand),
   fd,pn,pole (game hand-frame vectors), curl,ix,tb, wob:[ax,ay,az,freq]}.   head: {cyc,win,yaw,pitch,roll}.  gear: {s,win,cyc,ref,p}  */
KIT.cfg={
 bdog:{name:'Bdog',/*v4: hood and newspaper removed, flatBack no longer needed*/sty:{mouth:1,lid:.1,brow:[0,0],hairS:'short',sig:'thumbs'},sec:{map:'none'}},
 jordan:{name:'Jordan',sty:{mouth:1,lid:.05,brow:[.003,0],hairS:'short',sig:'kit:shaker'},sec:{map:'none'},
   gest:[{s:'R',cyc:3.6,win:[.2,.55,2.5,2.9],ref:'head',p:[-.13,.10,.22],fd:[-.4,.8,.3],pn:[1,0,0],pole:[-1,-.4,-.2],curl:1.3,ix:1.3,tb:.4,wob:[.012,.03,.0,14]},
         {s:'L',cyc:3.6,win:[.2,.55,2.5,2.9],ref:'head',p:[.13,.04,.2],fd:[.3,.8,.3],pn:[-1,0,0],pole:[1,-.4,-.2],curl:1.2,ix:1.2,tb:.4,wob:[.01,.02,0,14]}],
   head:{cyc:3.6,win:[.2,.5,2.6,3],yaw:.22,pitch:-.05,roll:.1},gear:{s:'R',cyc:3.6,win:[.2,.55,2.5,2.9],ref:'head',p:[-.12,.14,.24],wob:[.05,.12,0,14]}},
 ben:{name:'Ben',sty:{mouth:0,lid:.16,brow:[-.002,.05],hairS:'pony',sig:'kit:arms'},sec:{map:'hair',tail:['sec1','sec2']},
   gest:[{s:'B',cyc:1e9,win:[.0,.7,1e9,1e9],ref:'sh',p:[-.24,-.17,.17],fd:[-.9,-.25,.35],pn:[0,-1,.1],pole:[.2,-1,-.5],curl:.9,ix:.8,tb:.4,wob:[0,.004,0,2]}]},
 hassan:{name:'Hassan',sty:{mouth:0,lid:.08,brow:[.002,0],hairS:'pony',sig:'kit:wrap'},sec:{map:'hair',tail:['sec1','sec2','sec3']},unveil:true,
   gest:[{s:'B',cyc:6.5,win:[.4,1.0,3.0,3.5],ref:'head',p:[.15,.05,-.09],fd:[.3,.9,-.2],pn:[-1,0,0],pole:[1,-.3,-.5],curl:1.0,ix:.9,tb:.3,wob:[0,.01,0,3]}],
   head:{cyc:6.5,win:[3.6,3.9,4.9,5.2],yaw:0,pitch:.18,roll:0}},
 evan:{name:'Evan',sty:{mouth:1,lid:.04,brow:[.004,-.05],hairS:'short',sig:'guns'},sec:{map:'none'}},
 coulton:{name:'Coulton',sty:{mouth:0,lid:.1,brow:[0,0],hairS:'short',sig:'kit:pat'},sec:{map:'none'},whale:{bob:.012},
   gest:[{s:'R',cyc:5,win:[.3,.8,3.0,3.5],ref:'sh',p:[.03,.12,.03],fd:[-.3,-.6,.6],pn:[0,-1,0],pole:[-.6,-.3,-.7],curl:.3,ix:.2,tb:.3,wob:[0,.02,0,6]}],
   head:{cyc:5,win:[.3,.8,3.0,3.5],yaw:-.45,pitch:.12,roll:-.05}},
 zero:{name:'Zero',sty:{mouth:4,lid:.3,brow:[-.003,.1],hairS:'short',sig:'kit:pad'},sec:{map:'none'},
   gest:[{s:'B',cyc:1e9,win:[0,.5,1e9,1e9],ref:'sh',p:[-.09,-.09,.22],fd:[.1,-.8,.7],pn:[.4,-.3,-.7],pole:[.6,-.6,-.5],curl:1.1,ix:1.2,tb:'wig',wob:[.002,.004,0,18]}]},
 vessey:{name:'Vessey',sty:{mouth:0,lid:.06,brow:[-.002,.05],hairS:'short',sig:'kit:salute'},sec:{map:'hang',k:[.7,.5,0],names:['sec1']},
   gest:[{s:'R',cyc:6,win:[.3,.7,2.8,3.3],ref:'head',p:[-.115,.19,.12],fd:[-.7,.7,.2],pn:[0,0,1],pole:[-1,-.2,-.2],curl:.1,ix:.1,tb:.1}],head:{cyc:6,win:[.3,.7,2.8,3.3],yaw:0,pitch:.05,roll:0}},
 taylor:{name:'Taylor',sty:{mouth:1,lid:.05,brow:[.003,-.03],hairS:'short',sig:'kit:belt'},sec:{map:'none'},
   gest:[{s:'B',cyc:1e9,win:[0,.6,1e9,1e9],ref:'sh',p:[-.04,-.30,.12],fd:[-.3,-1,.2],pn:[1,0,.3],pole:[1,-.2,-.9],curl:.5,ix:.3,tb:0}]},
 yakob:{name:'Yakob',sty:{mouth:4,lid:.2,brow:[-.004,.1],hairS:'short',sig:'kit:hips',spd:1.35},sec:{map:'hang',k:[.9,1,0],names:['sec1'],lim:[-.2,.45]}/*SEAT stiffer bomber hem*/,seat:{dy:-.02,hx:.85,hz:.82,legSwing:.05},
   gest:[{s:'B',cyc:1e9,win:[0,.5,1e9,1e9],ref:'sh',p:[.02,-.17,.045],fd:[.2,-.9,.3],pn:[1,0,0],pole:[1,.1,-.7],curl:1.4,ix:1.4,tb:.3}]},
 spinny:{name:'Spinny',sty:{mouth:0,lid:.18,brow:[.003,.1],hairS:'pony',sig:'kit:spin'},sec:{map:'hair',tail:['sec1','sec2']},stone:true,spin:{cyc:14,t0:9.2,t1:10.6}},
 alex:{name:'Alex',sty:{mouth:4,lid:.16,brow:[-.002,.05],hairS:'short',sig:'kit:agent'},sec:{map:'hang',k:[.8,.5,0],names:[]},
   gest:[{s:'L',cyc:6,win:[.2,.6,1.5,1.9],ref:'sh',p:[-.02,.12,.22],fd:[.6,-.2,.8],pn:[-.2,-1,.2],pole:[1,-.2,-.7],curl:.8,ix:.8,tb:.2},
         {s:'R',cyc:6,win:[3.0,3.4,4.3,4.7],ref:'head',p:[-.14,-.015,.0],fd:[-.4,1,.1],pn:[1,0,0],pole:[-1,-.4,-.2],curl:1.1,ix:.2,tb:.3}],
   head:{cyc:6,win:[4.9,5.3,5.6,6.0],yaw:.55,pitch:0,roll:0},head2:{cyc:6,win:[.5,.9,1.4,1.8],yaw:0,pitch:.28,roll:0}},
 michael:{name:'Michael',unveil:true,/*v4: scythe removed (no staff fix); unveil = mask pushed up onto the crown*/sty:{mouth:0,lid:.1,brow:[-.002,.03],hairS:'short',sig:'kit:deadline'},sec:{map:'fog',names:['sec1','sec2','sec3']},fog:true,
   gest:[{s:'L',cyc:5,win:[.2,.5,1.6,1.9],ref:'sh',p:[-.02,-.29,.09],fd:[.6,-1,.2],pn:[-1,0,0],pole:[1,-.3,-.5],curl:.6,ix:.1,tb:.3,wob:[0,.012,0,10]},
         {s:'R',cyc:5,win:[2.2,2.6,4.2,4.6],ref:'sh',p:[.06,.02,.42],fd:[0,0,1],pn:[-1,0,0],pole:[-1,-.5,-.1],curl:1.5,ix:0,tb:.3,wob:[0,0,.02,6]}],
   head:{cyc:5,win:[2.2,2.6,4.2,4.6],yaw:-.1,pitch:-.06,roll:0},gear:{s:'L',win:[.2,.5,1.6,1.9],ref:'sh',p:[-.02,-.31,.1],wob:[0,0,0,1]}},
 mason:{name:'Mason',sty:{mouth:0,lid:.0,brow:[0,0],hairS:'short',sig:'kit:turn',blink:.25},sec:{map:'hang',k:[1.2,1,0],names:['sec1','sec2']},
   gest:[{s:'R',cyc:10,win:[5.6,6.2,7.4,8.0],ref:'head',p:[-.06,.06,.15],fd:[-.3,1,.2],pn:[0,0,1],pole:[-1,-.3,-.3],curl:1.0,ix:.3,tb:.4}],
   head:{cyc:10,win:[4.0,5.6,8.2,9.4],yaw:.7,pitch:.04,roll:0}}
};

/* ---------- loading ---------- */
let _loader=null;
const fetchBuf=(u,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('timeout')),ms);fetch(KIT.base+u).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(b=>{clearTimeout(t);res(b)},e=>{clearTimeout(t);rej(e)})});
const parse=buf=>new Promise((res,rej)=>{(_loader||(_loader=new T.GLTFLoader())).parse(buf,'',res,rej)});
/* load every model (High+Low) in parallel; each is independent. resolves when all settled; never rejects. */
KIT.load=function(ids,ms){ids=ids||KIT.ids;ms=ms||KIT.timeout;KIT.state='loading';
  const jobs=[];for(const id of ids)for(const lod of['hi','lo']){const f='as_drv_'+id+(lod==='lo'?'_lo':'')+'.glb',k=id+':'+lod;
    jobs.push(fetchBuf(f,ms).then(parse).then(g=>{KIT.raw[k]=g.scene;KIT.ok[k]=1;if(KIT.debug)console.log('KIT loaded',k)}).catch(e=>{KIT.fail[k]=String(e&&e.message||e);console.warn('KIT: '+f+' unavailable ('+KIT.fail[k]+') - using code-built driver')}))}
  return Promise.all(jobs).then(()=>{KIT.state='ready';return KIT.report()})};
KIT.report=function(){const r={};for(const id of KIT.ids)r[id]={hi:!!KIT.ok[id+':hi'],lo:!!KIT.ok[id+':lo']};return r};
KIT.idOf=dr=>dr&&((dr.id||dr.name||'')+'').toLowerCase();
KIT.has=function(dr,lo){const id=KIT.idOf(dr);return !!(KIT.cfg[id]&&(KIT.ok[id+':'+(lo?'lo':'hi')]||KIT.ok[id+':hi']||KIT.ok[id+':lo']))};

/* ---------- skinned-scene clone (SkeletonUtils.clone equivalent for r128) ---------- */
function cloneSkinned(src){const map=new Map(),root=src.clone(true);
  const a=[],b=[];src.traverse(o=>a.push(o));root.traverse(o=>b.push(o));
  for(let i=0;i<a.length;i++){if(a[i].isSkinnedMesh){const s=a[i],d=b[i],bones=s.skeleton.bones.map(bn=>b[a.indexOf(bn)]);d.skeleton=new T.Skeleton(bones,s.skeleton.boneInverses.map(m=>m.clone()));d.bind(d.skeleton,s.bindMatrix);
      d.morphTargetInfluences=s.morphTargetInfluences?s.morphTargetInfluences.slice():undefined;d.morphTargetDictionary=s.morphTargetDictionary;d.frustumCulled=false;d.userData=Object.assign({},s.userData)}}
  return root}

/* ---------- v3: the glb files carry no vertex normals (smaller downloads); compute them once per loaded model ---------- */
function prep(scene){if(!scene||scene.userData.kitPrep)return;scene.userData.kitPrep=1;
  scene.traverse(o=>{if(o.isSkinnedMesh)try{KIT.seatFix(o)}catch(e){}});/*SEAT*/
  scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;if(g&&!g.attributes.normal)g.computeVertexNormals();const m=o.material;if(m&&m.flatShading){m.flatShading=false;m.needsUpdate=true}})}
/*SEAT*/ /* ---------- seated crotch fix (pass 2). Robe / coat / long-jacket models have a few seam vertices between the thighs that are skinned to hips + both thighs.
   When the thighs swing 90 degrees forward, linear-blend skinning collapses them 4-6 cm below the buttocks, straight into the seat cushion. Once per loaded model
   we pose the bind skeleton in a canonical sit (both thighs -90 degrees about x through their joints, everything else at bind), find the buttock line from the
   shared pelvis (KIT.seatLine below the hips bone), and move only the sagging vertices' bind positions so they land on that line in the sit. The standing bind shape is never shown in game.
   Returns the number of vertices moved (KIT.seatFixN[mesh name]). ---------- */
/*SEAT*/ /* a prop staff carried down the back (Michael's scythe) ended 30 cm below the hips, through every backrest, seat and ball: its lower end (vertices bound to
   staff.bone below staff.below, bind space) is pulled up to staff.to so it ends at the waist. Once per loaded model. */
KIT.staffFix=function(scene,st){if(!scene||scene.userData.kitStaff)return 0;scene.userData.kitStaff=1;let n=0;
  scene.traverse(m=>{if(!m.isSkinnedMesh)return;const pa=m.geometry.attributes.position,si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight,bs=m.skeleton.bones;let k=0;
    for(let i=0;i<pa.count;i++){const y=pa.getY(i);if(y>st.below)continue;let bj=0,bw=0;for(let q=0;q<4;q++){const w=sw.getX?sw.array[i*4+q]:0;if(w>bw){bw=w;bj=si.array[i*4+q]}}if(bs[bj].name!==st.bone)continue;
      if(st.x!=null&&Math.abs(pa.getX(i)-st.x)>.04)continue;pa.setY(i,st.to+(y-st.below)*.05);k++}
    if(k){pa.needsUpdate=true;m.geometry.computeBoundingSphere();n+=k}});return n};
/*SEAT*/ /* a bunched garment behind the shoulders (Bdog's hood) stuck 6-7 cm out of the back and through full-height backrests in the menus: flatten it towards the back
   (bind z behind fb.z pulled in by fb.k inside the fb.x / fb.y box). Once per loaded model. */
KIT.flatBack=function(scene,fb){if(!scene||scene.userData.kitFlat)return 0;scene.userData.kitFlat=1;let n=0;
  scene.traverse(m=>{if(!m.isSkinnedMesh)return;const pa=m.geometry.attributes.position;let k=0;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);if(z>=fb.z||y<fb.y[0]||y>fb.y[1]||x<fb.x[0]||x>fb.x[1])continue;pa.setZ(i,fb.z+(z-fb.z)*fb.k);k++}
    if(k){pa.needsUpdate=true;m.geometry.computeBoundingSphere();n+=k}});return n};
KIT.seatFixN={};KIT.seatLine=.118;
KIT.seatFix=function(m){const g=m.geometry,pa=g&&g.attributes.position,si=g&&g.attributes.skinIndex,sw=g&&g.attributes.skinWeight;if(!pa||!si||!sw||!(pa.array instanceof Float32Array))return 0;
  const bs=m.skeleton.bones,ix={};bs.forEach((b,j)=>ix[b.name]=j);if(ix.hips==null||ix.hpL==null||ix.hpR==null)return 0;
  const jp=n=>new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(m.skeleton.boneInverses[ix[n]]).invert());
  const legOf=new Int8Array(bs.length);/* 0 = not a leg bone, 1 = left leg chain, 2 = right */
  for(let j=0;j<bs.length;j++){let b=bs[j];while(b&&b.isBone){if(b.name==='hpL'){legOf[j]=1;break}if(b.name==='hpR'){legOf[j]=2;break}b=b.parent}}
  const pL=jp('hpL'),pR=jp('hpR'),hipsY=jp('hips').y,wn=sw.normalized?(sw.array instanceof Uint8Array?255:65535):1,n=pa.count;
  /* canonical sit: rotate about x by -90deg through the hip joint: (y,z) -> (z, -y) relative to the joint */
  const sit=(i,out)=>{const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);let X=0,Y=0,Z=0,W=0;
    for(let q=0;q<4;q++){const w=sw.array[i*4+q]/wn;if(w<=0)continue;const L=legOf[si.array[i*4+q]];W+=w;
      if(!L){X+=w*x;Y+=w*y;Z+=w*z}else{const p=L===1?pL:pR,dy=y-p.y,dz=z-p.z;X+=w*x;Y+=w*(p.y+dz);Z+=w*(p.z-dy)}}
    return out.set(X/W,Y/W,Z/W)};
  const v=new T.Vector3(),butt=hipsY-KIT.seatLine;/* the clean models' buttocks sit 11.2-12.1 cm below the hips bone in this sit; every kit model shares that pelvis */
  let moved=0;
  for(let i=0;i<n;i++){const x=pa.getX(i),y=pa.getY(i);if(Math.abs(x)>.2||y>hipsY-.02||y<hipsY-.32)continue;
    let wh=0,wl=0,wr=0,wo=0;for(let q=0;q<4;q++){const w=sw.array[i*4+q]/wn;if(w<=0)continue;const j=si.array[i*4+q],L=legOf[j];if(bs[j].name==='hips')wh+=w;else if(L===1&&bs[j].name==='hpL')wl+=w;else if(L===2&&bs[j].name==='hpR')wr+=w;else wo+=w}
    if(wo>.02)continue;sit(i,v);if(v.z<-.2||v.z>.3||v.y>=butt-.003)continue;
    /* blended linear part A = wh*I + (wl+wr)*Rx(-90): solve A*d = (0,dy,0) for the bind displacement d */
    const W=wh+wl+wr,a=wh/W,c=(wl+wr)/W,dy=butt+.004-v.y,det=a*a+c*c;/* A = [[1,0,0],[0,a,c],[0,-c,a]] -> inverse * (0,dy,0) */
    pa.setY(i,y+a*dy/det);pa.setZ(i,pa.getZ(i)+c*dy/det);moved++}
  if(moved){pa.needsUpdate=true;g.computeBoundingSphere();KIT.seatFixN[m.name]=moved}return moved};
KIT.prep=prep;

/* ---------- v3: outfit tint (SGP-070). The exporter marks the main top garment: mesh extras tintCols = its exact vertex colours (u8 linear RGB),
   tintMain = index of the main colour. KIT.tint(driverRoot, hex) recolours those vertices to hex keeping the pattern's light/dark steps;
   KIT.tint(driverRoot, null) restores the default. Each tinted mesh gets its own geometry copy (other racers sharing the model are unaffected).
   driverRoot may be the racer group (makeRacer result), g.rig, or g.rig.root. Returns the number of meshes recoloured (0 = nothing to tint). ---------- */
KIT.tint=function(root,hex){if(!root)return 0;const tgt=root.rig&&root.rig.root?root.rig.root:(root.root&&root.root.isObject3D?root.root:root);if(!tgt||!tgt.traverse)return 0;let n=0;
  const tc=new T.Color();if(hex!=null)tc.setHex(hex).convertSRGBToLinear();
  tgt.traverse(o=>{if(!o.isMesh||(o.userData&&o.userData.isHull))return;const ud=o.userData||{},P=ud.tintCols;if(!P||!P.length||!o.geometry||!o.geometry.attributes.color)return;
    if(!ud._tintOwn){if(hex==null)return;o.geometry=o.geometry.clone();ud._tintOwn=1;ud._tintSrc=o.geometry.attributes.color.array.slice()}
    const ca=o.geometry.attributes.color,a=ca.array,src=ud._tintSrc,isz=ca.itemSize,nm=a instanceof Uint8Array?255:a instanceof Uint16Array?65535:1;
    if(hex==null){a.set(src);ca.needsUpdate=true;ud.tinted=null;n++;return}
    const np=P.length/3,lum=i=>.2126*P[i*3]+.7152*P[i*3+1]+.0722*P[i*3+2],m0=ud.tintMain|0,lm=Math.max(1,lum(m0)),NP=[];
    for(let i=0;i<np;i++){const r=cl(lum(i)/lm,.12,2.6);NP.push([cl(tc.r*r,0,1),cl(tc.g*r,0,1),cl(tc.b*r,0,1)].map(v=>r>1.02?v+(1-v)*cl((r-1)*.35,0,.85):v))}
    const k=255/nm;for(let v=0;v<a.length;v+=isz){const r=src[v]*k,g=src[v+1]*k,b=src[v+2]*k;let hit=-1;
      for(let i=0;i<np;i++)if(Math.abs(r-P[i*3])<1.6&&Math.abs(g-P[i*3+1])<1.6&&Math.abs(b-P[i*3+2])<1.6){hit=i;break}
      if(hit<0){a[v]=src[v];a[v+1]=src[v+1];a[v+2]=src[v+2]}else{const c=NP[hit];a[v]=nm===1?c[0]:Math.round(c[0]*nm);a[v+1]=nm===1?c[1]:Math.round(c[1]*nm);a[v+2]=nm===1?c[2]:Math.round(c[2]*nm)}}
    ca.needsUpdate=true;ud.tinted=hex;n++});
  return n};
KIT.autoTint=true;

/* ---------- build: returns an R compatible with CAST.attach / CAST.pose ---------- */
const GAME_BONES=['hips','spine','chest','neck','head','shL','elL','wrL','fiL','ixL','tbL','shR','elR','wrR','fiR','ixR','tbR','hpL','knL','anL','hpR','knR','anR','hair1','hair2','hang','prop','eyL','eyR','puL','puR','lidL','lidR','brL','brR','m0','m1','m2','m3','m4','m5'];
KIT.build=function(dr,ch,lo){
  const id=KIT.idOf(dr),cfg=KIT.cfg[id];let useLo=!!lo;
  let key=id+':'+(useLo?'lo':'hi');if(!KIT.raw[key]){useLo=!useLo;key=id+':'+(useLo?'lo':'hi');if(!KIT.raw[key])throw new Error('KIT: no model for '+id)}
  prep(KIT.raw[key]);if(cfg.staff)KIT.staffFix(KIT.raw[key],cfg.staff);if(cfg.flatBack)KIT.flatBack(KIT.raw[key],cfg.flatBack);const rig=cloneSkinned(KIT.raw[key]),real={},morph=[],meshes=[];
  rig.traverse(o=>{if(o.isBone)real[o.name]=o;if(o.isMesh){meshes.push(o);if(o.morphTargetDictionary)morph.push(o)}});
  const root=new T.Group();root.add(rig);rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.scale.set(1,1,1);
  /* the game's bone list: real bones where the skeleton has them, hidden dummies where the game animates a feature the model builds differently */
  const bones=[],bi={},dummy={};
  for(const n of GAME_BONES){let b=null;
    if(n==='eyL'||n==='eyR'||n==='prop'||n==='hair1'||n==='hair2'||n==='hang'||n==='puL'||n==='puR'||n==='lidL'||n==='lidR'||n==='brL'||n==='brR'||/^m\d$/.test(n))b=null;
    else if((n==='fiL'||n==='fiR'||n==='ixL'||n==='ixR'||n==='tbL'||n==='tbR')&&!real[n])b=null;else b=real[n]||null;
    if(!b){b=new T.Bone();b.name='k_'+n;dummy[n]=b;
      const par={fiL:'wrL',ixL:'wrL',tbL:'wrL',fiR:'wrR',ixR:'wrR',tbR:'wrR',hair1:'head',hair2:'hair1',hang:'chest',prop:'wrR',eyL:'head',eyR:'head',puL:'eyL',puR:'eyR',lidL:'eyL',lidR:'eyR',brL:'head',brR:'head'}[n]||'head';
      (bones[bi[par]]||real[par]||rig).add(b)}
    bi[n]=bones.length;bones.push(b)}
  const rest=bones.map(b=>b.position.clone());
  const P=n=>bones[bi[n]].position,len={au:P('elL').length(),af:P('wrL').length(),lt:P('knL').length(),ls:P('anL').length()};
  const base=Object.assign({H:1,sw:1,hw:1,hs:1.1,jaw:.22,mouth:0,lid:.1,brow:[0,0],hairS:'short',sig:'guns',eyes:[.027,.034]},cfg.sty||{});
  /* coffee cup prop (the game animates scale of 'prop' while drinking) */
  {const cup=new T.Mesh(new T.CylinderGeometry(.03,.024,.06,8),new T.MeshStandardMaterial({color:0xfff4de}));cup.position.set(0,-.01,.03);cup.userData.noHull=1;dummy.prop.add(cup);dummy.prop.position.set(0,-.06,.02);
    const hd=new T.Mesh(new T.TorusGeometry(.016,.0045,5,8,Math.PI),new T.MeshStandardMaterial({color:0xfff4de}));hd.rotation.z=-Math.PI/2;hd.position.set(.033,-.01,.03);hd.userData.noHull=1;dummy.prop.add(hd)}
  const R={root,bones,bi,skel:null,body:meshes[0],face:null,hull:null,s:base,dr,ch,lo:useLo,len,bp:null,eye:base.eyes,tri:0,rest,kit:true,
    k:{id,cfg,real,dummy,morph,meshes,lo:useLo,t:0,fx:[],prev:{},eyeL:real.eyL,eyeR:real.eyR,sec:cfg.sec||{},sw:{}}};
  for(const m of meshes)R.tri+=(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3;
  /* low-gfx / hulls: the game hullifies the whole racer group; morph meshes get a morph-aware hull afterwards (KIT.fixHull) */
  rig.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});
  /* fixed particle pool for puffs / pebbles */
  if(!useLo&&(cfg.whale||cfg.stone)){R.k.pool=[];const col=cfg.stone?0x9d9d9b:0xe8f6ff,geo=cfg.stone?new T.TetrahedronGeometry(.018):new T.SphereGeometry(.014,6,4),mt=new T.MeshStandardMaterial({color:col});
    for(let i=0;i<10;i++){const m=new T.Mesh(geo,mt);m.visible=false;m.userData.noHull=1;m.frustumCulled=false;root.add(m);R.k.pool.push({m,v:V3(),life:0})}}
  KIT.stats.built++;return R};

/* morph-aware ink hull: share the influence array with the source mesh and enable morph targets on a hull-material clone */
KIT.fixHull=function(R){const hm=TOON.hullMaterial(true);let mm=KIT._hm;
  if(!mm){mm=hm.clone();mm.onBeforeCompile=hm.onBeforeCompile;mm.morphTargets=true;mm.userData.keep=1;mm.fog=false;mm.skinning=true;KIT._hm=mm}
  for(const m of R.k.morph){for(const h of m.children)if(h.userData&&h.userData.isHull){h.material=mm;h.morphTargetInfluences=m.morphTargetInfluences;h.morphTargetDictionary=m.morphTargetDictionary}}};

/* ---------- hooks (wrap, never edit) ---------- */
const _build=CAST.build,_attach=CAST.attach,_pose=CAST.pose,_gfx=CAST.gfx;
CAST.build=function(dr,ch,lo){if(KIT.has(dr,lo)){try{const R=KIT.build(dr,ch,lo);
      /* Outfit cosmetic: pf.js passes a copy of the driver with another shirt colour; recolour the kit garment to match */
      try{if(KIT.autoTint&&dr&&dr.shirt!=null&&typeof DRIVERS!=='undefined'){const b=DRIVERS.find(d=>d.id===R.k.id);if(b&&b.shirt!==dr.shirt)KIT.tint(R.root,dr.shirt)}}catch(e){}
      return R}catch(e){console.warn('KIT build failed for '+KIT.idOf(dr)+', falling back',e);KIT.stats.fallback++}}else if(KIT.cfg[KIT.idOf(dr)])KIT.stats.fallback++;return _build.apply(this,arguments)};
CAST.attach=function(g,b,dr,ch){const R=_attach.apply(this,arguments);
  if(R&&R.kit){const c=R.k.cfg,sd=c.seat;
    if(sd){const S=Object.assign({},R.S);S.hy=R.S.hy+(sd.dy||0);S.hz=R.S.hz+(sd.dz||0);if(S.hd)S.hd=Object.assign({},S.hd,{x:S.hd.x*(sd.hx||1),z:S.hd.z*(sd.hz||1)});R.S=S;R.root.position.set(0,S.hy,S.hz)}
    R.k.seatDy=sd?sd.dy||0:0;
    /* hulls are added by a.js after attach (TOON.hullify(g)); morph-aware version is applied lazily on first pose */
    R.k.needHull=true}
  return R};
CAST.gfx=function(g,on){_gfx.apply(this,arguments);if(g.rig&&g.rig.kit&&typeof TOON!=='undefined'&&g.hulls)for(const h of g.hulls)h.visible=on};

/* ---------- IK (same maths as h.js) ---------- */
const _v=[];for(let i=0;i<24;i++)_v.push(V3());const _q=[];for(let i=0;i<8;i++)_q.push(Q());const _m=new T.Matrix4(),_e=new T.Euler();
const qBasis=(o,x,y,z)=>o.setFromRotationMatrix(_m.makeBasis(x,y,z));
function fk(R,i,ql){const b=R.bones[i],p=R.par[i];b.quaternion.copy(ql);if(p<0){R.WQ[i].copy(ql);R.WP[i].copy(b.position)}else{R.WQ[i].copy(R.WQ[p]).multiply(ql);R.WP[i].copy(b.position).applyQuaternion(R.WQ[p]).add(R.WP[p])}}
function setW(R,i,qW){const p=R.par[i];fk(R,i,_q[7].copy(R.WQ[p]).invert().multiply(qW))}
function ik(R,iu,il,Tg,L1,L2,pole){{const p=R.par[iu];R.WP[iu].copy(R.bones[iu].position).applyQuaternion(R.WQ[p]).add(R.WP[p])}
  const S=R.WP[iu],d=_v[0].copy(Tg).sub(S);const D=d.length(),Dm=cl(D,Math.abs(L1-L2)+1e-3,(L1+L2)*.998);d.normalize();
  const a=(L1*L1-L2*L2+Dm*Dm)/(2*Dm),h=Math.sqrt(Math.max(0,L1*L1-a*a)),pp=_v[1].copy(pole).addScaledVector(d,-pole.dot(d));if(pp.lengthSq()<1e-6)pp.set(0,-1,0).addScaledVector(d,-d.y);pp.normalize();
  const E=_v[2].copy(S).addScaledVector(d,a).addScaledVector(pp,h),Tc=_v[3].copy(S).addScaledVector(d,Dm);
  const y=_v[4].copy(S).sub(E).normalize(),u=_v[5].copy(y).negate(),f=_v[6].copy(Tc).sub(E).normalize(),z=_v[7].copy(f).addScaledVector(u,-f.dot(u));
  if(z.lengthSq()<1e-5)z.copy(pp).multiplyScalar(-1);z.normalize();const x=_v[8].crossVectors(y,z).normalize();z.crossVectors(x,y);
  setW(R,iu,qBasis(_q[0],x,y,z));const y2=_v[9].copy(E).sub(Tc).normalize(),z2=_v[10].crossVectors(x,y2).normalize(),x2=_v[11].crossVectors(y2,z2);setW(R,il,qBasis(_q[1],x2,y2,z2));return Tc}

/* ---------- finger mapping (High: 4 fingers + thumb chains; Low: the game's three bones are real) ---------- */
const FING=['idx','mid','rng','pky'];
function fingers(R,i){const s=i?-1:1,sd=i?'R':'L',k=R.k,real=k.real;
  if(k.lo)return; /* Low uses the game's own fi/ix/tb bones directly */
  const c=R.curl[i],ix=R.ix[i],tb=R.tb[i],ax=V3(0,0,1);
  for(const f of FING){const b1=real[f+'1'+sd],b2=real[f+'2'+sd];if(!b1)continue;const kk=f==='idx'?ix:c*(f==='mid'?1:f==='rng'?1.04:.96);b1.quaternion.setFromAxisAngle(ax,-s*kk*1.15);b2.quaternion.setFromAxisAngle(ax,-s*kk*1.05)}
  const t1=real['tb1'+sd],t2=real['tb2'+sd];if(t1){t1.quaternion.setFromEuler(_e.set(-.3+tb*.9,0,-s*(.2+tb*.5),'XYZ'));t2.quaternion.setFromAxisAngle(ax,-s*tb*.8)}}

/* ---------- expressions: the game's face outputs -> morph targets ---------- */
const MK=['smile','grin','shock','gritted','smirk','frown'];
function setMorph(R,name,v){for(const m of R.k.morph){const d=m.morphTargetDictionary;if(d&&d[name]!==undefined)m.morphTargetInfluences[d[name]]=v}}
function face(R,g,F,dt){const k=R.k,bn=R.bones,bi=R.bi,d=k.dummy,lo=k.lo,sd=R.k.sw;
  const w=[0,0,0,0,0,0];for(let i=0;i<6;i++)w[i]=R.mouth[i]||0;
  /* default mouth 0 is the model's resting smile: scale it so the face is calm, other shapes at full strength */
  const inf={smile:w[0]*.42,grin:w[1],shock:w[2]*.85,gritted:w[3],smirk:w[4]*.9,frown:w[5]};
  const wide=R.wide||1,syL=d.eyL.scale.y,syR=d.eyR.scale.y;
  let sqL=cl((wide*(1)-syL)/.86,0,1),sqR=cl((wide-syR)/.86,0,1);const bl=Math.min(sqL,sqR),wink=Math.max(0,sqL-sqR);
  const base=R.s.lid||0,lid=R.lid||0;
  inf.droop=cl((lid-.06)/.4,0,1)*(1-bl);
  inf.shock=Math.max(inf.shock||0,cl((wide-1)/.3,0,1)*.7);
  const hasW=k.morph.some(m=>m.morphTargetDictionary&&m.morphTargetDictionary.blinkL!==undefined);
  if(hasW&&!lo){inf.blinkL=sqL;inf.blinkR=sqR;inf.blink=0}else{inf.smirk=Math.min(1,inf.smirk+wink*.7);inf.blink=bl}
  if(R.k.cfg.sty.blink&&!lo)inf.blink*=1;
  if(lo){const s2=Math.max(inf.smile,inf.grin*1.0,inf.smirk*.6);setMorph(R,'smile',Math.min(1,s2));setMorph(R,'blink',bl)}
  else for(const n in inf)setMorph(R,n,cl(inf[n],0,1));
  /* eye look: game's pupil offset -> eye bones */
  const lx=(d.puL.position.x)*38,ly=-(d.puL.position.y)*60;for(const e of[k.eyeL,k.eyeR])if(e)e.quaternion.setFromEuler(_e.set(ly,lx,0,'YXZ'))}

/* ---------- secondary motion ---------- */
function secondary(R,dt,F,spd){const k=R.k,real=k.real,sec=k.sec,d=k.dummy,t=k.t;if(!sec||sec.map==='none')return;
  if(sec.map==='hair'){const h1=d.hair1.rotation,h2=d.hair2.rotation,n=sec.tail||[];n.forEach((nm,i)=>{const b=real[nm];if(!b)return;const f=i===0?1:(i===1?1.15:1.3);b.rotation.set(h1.x*f*.9+h2.x*(i?.6:0),0,h1.z*f*.9+h2.z*(i?.6:0))})}
  else if(sec.map==='hang'){const hr=d.hang.rotation,kk=sec.k||[1,1,1],lim=sec.lim||[-.35,.7];(sec.names||[]).forEach((nm,i)=>{const b=real[nm];if(!b)return;b.rotation.set(cl(hr.x*(kk[i]||1),lim[0],lim[1]),0,cl(hr.z*(kk[i]||1),-.5,.5))})}/*SEAT hems / straps: bounded swing so a seated hem never folds into the seat or the backrest*/
  else if(sec.map==='fog'){(sec.names||[]).forEach((nm,i)=>{const b=real[nm];if(b){const a=Math.sin(t*2.2+i*2.1)*.35,c=Math.cos(t*1.7+i)*.3;b.rotation.set(a+(spd||0)*.4,0,c)}})}
  /* hang spring also tilts bone 'sec1' of drivers that map it (done above); whale bobs with the hang spring */
  if(k.cfg.whale){const w1=real.wh1,w2=real.wh2;if(w1){const hr=d.hang.rotation,bob=Math.sin(t*3.1)*.06,fl=(F.flinch||0);w1.rotation.set(bob*.6-hr.x*.5-fl*.3,0,hr.z*.5+Math.sin(t*2.3)*.04);w1.scale.set(1+fl*.15,1-fl*.12,1+fl*.15);if(w2)w2.rotation.set(Math.sin(t*5.2)*.25-hr.x*.6,0,Math.sin(t*4.1)*.1)}}}

/* ---------- signature gestures (data driven) ---------- */
const E3=(x,y,z,o)=>o.set(x,y,z);
const winW=(w,cyc,t)=>{const c=cyc>1e8?1e9:(t%cyc);if(cyc>1e8)return sm(w[0],w[1],t);return sm(w[0],w[1],c)*(1-sm(w[2],w[3],c))};
function gestures(R,g,dt,F,sig){const k=R.k,c=k.cfg,G=c.gest;if(!G||!(sig>.001))return;const t=k.t,bi=R.bi,len=R.len;
  const saveQ=[];
  for(const ge of G){const w0=winW(ge.win,ge.cyc,t)*sig;if(w0<.002)continue;
    const sides=ge.s==='B'?[0,1]:[ge.s==='L'?0:1];
    for(const i of sides){const s=i?-1:1,sd=i?'R':'L',ish=bi['sh'+sd],iel=bi['el'+sd],iwr=bi['wr'+sd];
      const qs=[R.bones[ish].quaternion.clone(),R.bones[iel].quaternion.clone(),R.bones[iwr].quaternion.clone()];
      const wob=ge.wob||[0,0,0,0],ph=t*(wob[3]||0)+i*1.7,ox=Math.sin(ph)*wob[0],oy=Math.cos(ph*1.3)*wob[1],oz=Math.sin(ph*.8)*wob[2];
      const tg=_v[12],shp=R.WP[ish];
      if(ge.ref==='head'){const hw=R.WP[bi.head],hq=R.WQ[bi.head];tg.set(ge.p[0]*(ge.s==='B'?s:1)+ox,ge.p[1]+oy,ge.p[2]+oz).applyQuaternion(hq).add(hw)}
      else tg.set(shp.x+s*ge.p[0]+ox,shp.y+ge.p[1]+oy,shp.z+ge.p[2]+oz);   /* p[0] is 'outward' for each hand */
      const pole=_v[13].set(ge.pole[0]*s,ge.pole[1],ge.pole[2]);
      if(R.S&&R.S.arm){const ar=R.S.arm,rs=1/(R.sc||1),rp=R.root.position,ax=(ar.x+.03)*rs,ay=(ar.y-rp.y)*rs+.08;if(Math.abs(tg.x)>ax-.05&&tg.y<ay)tg.y+=(ay-tg.y)*sm(ax-.05,ax+.02,Math.abs(tg.x))}/*SEAT gestures clear the armrests too*/
      ik(R,ish,iel,tg,len.au,len.af,pole);
      const fd=_v[14].set(ge.fd[0]*s,ge.fd[1],ge.fd[2]).normalize(),pn=_v[15].set(ge.pn[0]*s,ge.pn[1],ge.pn[2]),y=_v[16].copy(fd).negate(),x=_v[17].copy(pn).multiplyScalar(-s);x.addScaledVector(y,-x.dot(y));if(x.lengthSq()<1e-5)x.set(1,0,0);x.normalize();const z=_v[18].crossVectors(x,y);
      setW(R,iwr,qBasis(_q[2],x,y,z));
      const wq=[R.bones[ish].quaternion.clone(),R.bones[iel].quaternion.clone(),R.bones[iwr].quaternion.clone()];
      R.bones[ish].quaternion.copy(qs[0]).slerp(wq[0],w0);R.bones[iel].quaternion.copy(qs[1]).slerp(wq[1],w0);R.bones[iwr].quaternion.copy(qs[2]).slerp(wq[2],w0);
      const tbv=ge.tb==='wig'?(.35+.3*Math.sin(t*16+i*2)):ge.tb;
      R.curl[i]+=(ge.curl-R.curl[i])*w0;R.ix[i]+=(ge.ix-R.ix[i])*w0;R.tb[i]+=(tbv-R.tb[i])*w0;
      if(k.lo){fk(R,bi['fi'+sd],_q[3].setFromAxisAngle(_v[19].set(0,0,1),-s*R.curl[i]*1.05));fk(R,bi['ix'+sd],_q[3].setFromAxisAngle(_v[19].set(0,0,1),-s*R.ix[i]*1.05));fk(R,bi['tb'+sd],_q[3].setFromEuler(_e.set(-.3+R.tb[i]*.9,0,-s*(.2+R.tb[i]*.5),'XYZ')))}}}
  /* head */
  for(const h of[c.head,c.head2]){if(!h)continue;const w=winW(h.win,h.cyc,t)*sig;if(w<.002)continue;const hb=R.bones[bi.head];hb.quaternion.multiply(_q[4].setFromEuler(_e.set(h.pitch*w,h.yaw*w,h.roll*w,'YXZ')))}}

/* ---------- v3: relaxed seated arms (SGP-074 #2). On seats where the game rests the hands on the knees, the kit pulls the hands back onto
   the thighs so the elbows bend and sit out wide, with a per-driver asymmetry and head tilt. Fades out for boost / drift / air / spin / tricks / gestures. */
const REST={def:{L:[0.39,0.135,0.58,0],R:[0.43,0.13,0.62,0],tilt:[0,0,0]},
 bdog:{L:[0.43,0.125,0.56,0.01],R:[0.53,0.105,0.7,-0.01],tilt:[.08,.10,-.02]},jordan:{L:[0.39,0.135,0.52,0],R:[0.43,0.135,0.55,0],tilt:[-.05,-.06,-.04]},
 ben:{L:[0.51,0.115,0.72,0],R:[0.51,0.115,0.72,0],tilt:[0,0,.03]},hassan:{L:[0.47,0.125,0.5,0.01],R:[0.47,0.125,0.5,0.01],tilt:[.04,0,-.03]},
 evan:{L:[0.43,0.135,0.62,0.02],R:[0.55,0.105,0.66,-0.02],tilt:[-.06,.08,.02]},coulton:{L:[0.48,0.115,0.62,0],R:[0.43,0.135,0.58,0],tilt:[-.08,-.10,.02]},
 zero:{L:[0.48,0.115,0.6,0],R:[0.48,0.115,0.6,0],tilt:[0,0,.05]},vessey:{L:[0.53,0.105,0.74,0],R:[0.53,0.105,0.74,0],tilt:[0,0,-.03]},
 taylor:{L:[0.41,0.125,0.58,0.02],R:[0.53,0.115,0.7,-0.01],tilt:[.07,-.06,0]},yakob:{L:[0.48,0.115,0.7,0],R:[0.48,0.115,0.7,0],tilt:[-.05,.05,-.04]},
 spinny:{L:[0.49,0.115,0.62,0],R:[0.49,0.115,0.62,0],tilt:[0,0,0]},alex:{L:[0.45,0.115,0.6,0],R:[0.51,0.115,0.66,0],tilt:[0,-.10,-.05]},
 michael:{L:[0.43,0.115,0.55,0],R:[0.49,0.115,0.6,0],tilt:[.10,.05,.04]},mason:{L:[0.43,0.125,0.48,0],R:[0.43,0.125,0.48,0],tilt:[.12,0,.0]}};
KIT.REST=REST;
function relax(R,g,F){const k=R.k,S=R.S,hd=S&&S.hd,MW=R.mw;if(!hd||hd.kind!=='knee'||g.mailOn||!MW||!R.knee)return;
  const busy=cl((F.out||0)+(F.slump||0)+(F.up||0)+(F.flinch||0)+(F.wave||0)+(F.throwW||0)+(F.drop||0)+(F.drink||0)+(F.air||0)+(R.tk||0)+(R.aw||0),0,1);
  const w=MW[0]*(1-busy);if(w<.01)return;const cf=REST[k.id]||REST.def,bi=R.bi,len=R.len;
  for(let i=0;i<2;i++){const s=i?-1:1,sd=i?'R':'L',p=cf[sd],ish=bi['sh'+sd],iel=bi['el'+sd],iwr=bi['wr'+sd],hp=R.WP[bi['hp'+sd]],kn=R.knee[i];if(!hp||!kn)continue;
    const qs=[R.bones[ish].quaternion.clone(),R.bones[iel].quaternion.clone(),R.bones[iwr].quaternion.clone()];
    const tg=_v[12].copy(hp).lerp(kn,p[0]);tg.y+=p[1];tg.x=hp.x*p[2]+kn.x*0;tg.z+=p[3];
    ik(R,ish,iel,tg,len.au,len.af,_v[13].set(s*1.0,-.25,-.55));
    const fd=_v[14].set(-s*.18,-.62,1).normalize(),pn=_v[15].set(s*.25,-1,.05),y=_v[16].copy(fd).negate(),x=_v[17].copy(pn).multiplyScalar(-s);x.addScaledVector(y,-x.dot(y));x.normalize();const z=_v[18].crossVectors(x,y);
    setW(R,iwr,qBasis(_q[2],x,y,z));
    const wq=[R.bones[ish].quaternion.clone(),R.bones[iel].quaternion.clone(),R.bones[iwr].quaternion.clone()];
    R.bones[ish].quaternion.copy(qs[0]).slerp(wq[0],w);R.bones[iel].quaternion.copy(qs[1]).slerp(wq[1],w);R.bones[iwr].quaternion.copy(qs[2]).slerp(wq[2],w);
    R.curl[i]+=(.62-R.curl[i])*w*.5;R.ix[i]+=(.45-R.ix[i])*w*.5;R.tb[i]+=(.35-R.tb[i])*w*.5}
  const tl=cf.tilt,hb=R.bones[bi.head];if(tl)hb.quaternion.multiply(_q[4].setFromEuler(_e.set(tl[2]*w,tl[1]*w,tl[0]*w,'YXZ')))}

/* gear prop (shaker / hourglass): rides the hip until a gesture picks it up */
function gear(R,sig){const k=R.k,c=k.cfg,gb=k.real.gear;if(!gb||!c.gear)return;const gr=c.gear;if(!k.gearRest)k.gearRest=gb.position.clone();
  const w=sig>.001?winW(gr.win,c.gest&&c.gest[0]?c.gest[0].cyc:5,k.t)*sig:0,bi=R.bi;
  if(w<.002){gb.position.copy(k.gearRest);gb.quaternion.identity();return}
  const sd=gr.s,wi=bi['wr'+sd],wob=gr.wob||[0,0,0,0],a=Math.sin(k.t*(wob[3]||0))*(wob[0]||0);
  const tgt=_v[20].set(0,-.02,.05).applyQuaternion(R.WQ[wi]).add(R.WP[wi]);
  const inv=_q[5].copy(R.WQ[0]).invert();_v[22].copy(tgt).sub(R.WP[0]).applyQuaternion(inv);_v[22].y-=.03;
  gb.position.copy(k.gearRest).lerp(_v[22],w);gb.quaternion.setFromEuler(_e.set(a*6*w,0,a*3*w,'XYZ'))}

/* ---------- particles ---------- */
function emit(R,n,pos,vel,spread,life){const p=R.k.pool;if(!p)return;let c=0;for(const q of p){if(q.life>0)continue;q.life=life*(.7+Math.random()*.6);q.m.visible=true;q.m.position.copy(pos).add(_v[21].set((Math.random()-.5)*spread,(Math.random()-.5)*spread*.5,(Math.random()-.5)*spread));q.v.copy(vel).add(_v[21].set((Math.random()-.5)*.5,Math.random()*.4,(Math.random()-.5)*.5));q.m.scale.setScalar(1);if(++c>=n)break}}
function particles(R,dt){const p=R.k.pool;if(!p)return;for(const q of p){if(q.life<=0)continue;q.life-=dt;q.v.y-=(R.k.cfg.stone?3.2:.8)*dt;q.m.position.addScaledVector(q.v,dt);q.m.rotation.x+=dt*5;q.m.scale.setScalar(Math.max(.01,q.life*(R.k.cfg.stone?2.5:1.6)));if(q.life<=0)q.m.visible=false}}

/* ---------- the post pass ---------- */
CAST.pose=function(g,dt,ph,spd,mode,dir){const R=g.rig;_pose.apply(this,arguments);if(!R||!R.kit)return;
  try{dt=Math.min(dt,.05);const k=R.k,F=g.fx||{},bi=R.bi,sig=(F.sig||0)*(R.s.sig&&/^kit:/.test(R.s.sig)||k.cfg.gest?1:0);k.t+=dt;
    if(k.needHull&&!k.lo){let any=false;for(const m of k.morph)for(const h of m.children)if(h.userData&&h.userData.isHull)any=true;if(any){KIT.fixHull(R);k.needHull=false}}
    /* custom signature idles, head nods, props (before fingers/face so they win) */
    relax(R,g,F);gestures(R,g,dt,F,F.sig||0);gear(R,F.sig||0);
    fingers(R,0);fingers(R,1);face(R,g,F,dt);secondary(R,dt,F,spd);
    /* per-driver extras */
    const c=k.cfg,MW=R.mw;
    if(c.unveil){const want=cl(Math.max(F.reveal||0,F.up||0,(c.name==='Hassan'?1:0)*(F.sig||0)*sm(5.2,5.5,k.t%6.5)*(1-sm(6.2,6.5,k.t%6.5))),0,1);k.unv=(k.unv||0)+(want-(k.unv||0))*(1-Math.exp(-dt*9));setMorph(R,'unveil',k.unv)}
    if(c.spin){const cy=k.t%c.spin.cyc,a=(F.sig||0)>.3?sm(c.spin.t0,c.spin.t1,cy):0;R.root.rotation.y=R.S&&R.S.spinOK===false?Math.sin(a*Math.PI*2)*.2:a*Math.PI*2*(a<1?1:0)}/*SEAT full 360 only on backless seats; a shimmy elsewhere*/
    /* edge-triggered effects */
    const boost=MW?MW[1]>.6:false,hit=(F.flinch||0)>.5||(F.shake||0)>.5,air=R.aw>.5;
    if(c.whale){if(boost&&!k.prev.boost)emit(R,6,V3(-.19,.47,-.02),V3(-.1,.9,.1),.015,.7);}
    if(c.stone){if(hit&&!k.prev.hit)emit(R,8,V3(0,.4,.05),V3(0,.8,.2),.2,.9);if(!air&&k.prev.air)emit(R,5,V3(0,.1,.1),V3(0,.5,.3),.3,.7)}
    k.prev.boost=boost;k.prev.hit=hit;k.prev.air=air;particles(R,dt);
    if(c.seat&&c.seat.legSwing&&MW){const sw=Math.sin(k.t*7)*c.seat.legSwing*(1-MW[1]*.5);for(const sd of['L','R']){const b=R.bones[bi['kn'+sd]];b.rotation.x+=sw*(sd==='L'?1:-1)*.5}}
  }catch(e){if(!KIT._warned){KIT._warned=1;console.warn('KIT post pass',e)}}};

KIT.version='1.0';
})();

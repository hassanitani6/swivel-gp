'use strict';
/* ===== Swivel GP — comic VFX + character/chair animation layer =====
   Visual only: everything is driven by kart state that c.js/f.js already expose each frame (k.spin, k.boost, k.grounded,
   k.drifting, k.dCharge, k.item, k.shield, k.slow, k.finished, k.rank, ...) plus the optional trick fields
   (k.trick, k.trickT, k.trickN). Hooks kartVisual / updateCam / spark by wrapping the globals; c.js/f.js are untouched. */
const VFX={sc:null,pool:[],flat:[],T:{},W:{},tm:0,last:-1,nextAt:0};
(function(){
  const ct=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.keep=1;return t};
  const INK='#171027',poly=(g,pts)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()};
  const lazy=(n,f)=>()=>VFX.T[n]||(VFX.T[n]=f());
  VFX.star=lazy('star',()=>ct(64,64,(g)=>{const P=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i&1?12:28;P.push([32+Math.cos(a)*r,33+Math.sin(a)*r])}poly(g,P);g.lineJoin='round';g.lineWidth=7;g.strokeStyle=INK;g.stroke();g.fillStyle='#fff';g.fill()}));
  VFX.twk=lazy('twk',()=>ct(64,64,(g)=>{const P=[[32,3],[38,26],[61,32],[38,38],[32,61],[26,38],[3,32],[26,26]];poly(g,P);g.lineJoin='round';g.lineWidth=6;g.strokeStyle=INK;g.stroke();g.fillStyle='#fff';g.fill()}));
  VFX.puffT=lazy('puff',()=>ct(64,64,(g)=>{const C=[[22,38,15],[40,36,17],[32,24,15],[46,42,11],[16,44,9]];g.fillStyle=INK;for(const c of C){g.beginPath();g.arc(c[0],c[1],c[2]+4,0,7);g.fill()}g.fillStyle='#fff';for(const c of C){g.beginPath();g.arc(c[0],c[1],c[2],0,7);g.fill()}}));
  VFX.ringT=lazy('ring',()=>ct(128,128,(g)=>{g.lineWidth=16;g.strokeStyle=INK;g.beginPath();g.arc(64,64,48,0,7);g.stroke();g.lineWidth=8;g.strokeStyle='#fff';g.beginPath();g.arc(64,64,48,0,7);g.stroke()}));
  VFX.dotT=lazy('dot',()=>ct(32,32,(g)=>{const gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32)}));
  /* onomatopoeia: thick-ink comic lettering with a burst behind it */
  VFX.word=(w,col)=>{const k=w+col;return VFX.W[k]||(VFX.W[k]=ct(256,128,(g,W,H)=>{g.translate(W/2,H/2);g.rotate(-.08);const B=[];for(let i=0;i<20;i++){const a=i/20*Math.PI*2,r=i&1?58:84;B.push([Math.cos(a)*r*1.35,Math.sin(a)*r*.62])}
    poly(g,B);g.lineJoin='round';g.lineWidth=9;g.strokeStyle=INK;g.stroke();g.fillStyle=col;g.fill();g.font='900 52px Bungee,"Lilita One",Impact,"Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=11;g.strokeStyle=INK;g.strokeText(w,0,3);g.fillStyle='#fff7d6';g.fillText(w,0,3)}))};
  VFX.ensure=()=>{if(VFX.sc===scene)return;VFX.sc=scene;VFX.pool=[];VFX.flat=[];VFX.hs=VFX.hs||null};
  const eb=t=>{const c=1.70158,x=t-1;return 1+(c+1)*x*x*x+c*x*x};
  /* generic billboard sprite from the pool */
  VFX.spr=(tex,x,y,z,s0,s1,life,col,o)=>{o=o||{};const P=VFX.pool;let p=null;for(const q of P)if(q.life<=0){p=q;break}
    if(!p){if(P.length>140)return null;const m=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false,fog:false}));m.renderOrder=40;scene.add(m);p={m};P.push(p)}
    const m=p.m;m.visible=true;m.material.map=tex;m.material.color.set(col==null?0xffffff:col).convertSRGBToLinear();m.material.opacity=1;m.material.rotation=o.rot||0;m.material.depthTest=true;m.material.depthWrite=!!o.top;m.material.alphaTest=o.top?.4:0;m.renderOrder=o.top?999:40;m.material.needsUpdate=false;
    m.position.set(x,y,z);p.x=x;p.y=y;p.z=z;p.vx=o.vx||0;p.vy=o.vy||0;p.vz=o.vz||0;p.g=o.g||0;p.s0=s0;p.s1=s1;p.life=p.max=life;p.sp=o.spin||0;p.pop=o.pop||0;p.fade=o.fade==null?.35:o.fade;p.asp=o.asp||1;m.scale.set(s0*p.asp,s0,1);return p};
  VFX.pop=(w,x,y,z,col)=>VFX.spr(VFX.word(w,col||'#ffd23f'),x,y+.8,z,0.1,1.6,1.0,0xffffff,{vy:1.2,top:1,pop:1,asp:2,rot:(Math.random()-.5)*.3,fade:.3});
  VFX.burst=(x,y,z,n,col,sp,sz)=>{for(let i=0;i<n;i++){const a=Math.PI*2*i/n+Math.random()*.4,v=(sp||7)*(.6+Math.random()*.6);VFX.spr(i%3?VFX.star():VFX.twk(),x,y,z,(sz||.7)*.4,(sz||.7)*(.7+Math.random()*.5),.55+Math.random()*.25,Array.isArray(col)?col[i%col.length]:col,{vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:2+Math.random()*4,g:12,spin:(Math.random()-.5)*8})}};
  VFX.puff=(x,y,z,vx,vy,vz,s,col)=>VFX.spr(VFX.puffT(),x,y,z,s*.5,s*1.4,.55,col==null?0xf4efe6:col,{vx,vy,vz,fade:.6,rot:Math.random()*6});
  VFX.ring=(x,z,s,col)=>{const F=VFX.flat;let p=null;for(const q of F)if(q.life<=0){p=q;break}
    if(!p){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:VFX.ringT(),transparent:true,depthWrite:false,fog:false}));m.rotation.x=-Math.PI/2;m.renderOrder=39;scene.add(m);p={m};F.push(p)}
    p.m.visible=true;p.m.position.set(x,.09,z);p.s0=s*.3;p.s1=s;p.life=p.max=.5;p.m.material.color.set(col==null?0xffffff:col).convertSRGBToLinear();p.m.scale.set(p.s0,p.s0,1)};
  VFX.tick=dt=>{for(const p of VFX.pool){if(p.life<=0)continue;p.life-=dt;const t=1-p.life/p.max,m=p.m;if(p.life<=0){m.visible=false;continue}
      p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.g&&p.y<.1){p.y=.1;p.vy=0;p.vx*=.8;p.vz*=.8}m.position.set(p.x,p.y,p.z);
      let s=p.s0+(p.s1-p.s0)*(p.pop?Math.min(1,eb(Math.min(1,t*5))):Math.min(1,t*3));m.scale.set(s*p.asp,s,1);m.material.opacity=p.life<p.max*p.fade?p.life/(p.max*p.fade):1;if(p.sp)m.material.rotation+=p.sp*dt}
    for(const p of VFX.flat){if(p.life<=0)continue;p.life-=dt;const t=1-p.life/p.max;if(p.life<=0){p.m.visible=false;continue}const s=p.s0+(p.s1-p.s0)*(1-(1-t)*(1-t));p.m.scale.set(s,s,1);p.m.material.opacity=1-t*t}};
  /* hit-stop flash + comic frame on the victim's own view */
  VFX.hitStop=v=>{if(!v||!v.el)return;const d=document.createElement('div');d.className='hs';v.el.append(d);setTimeout(()=>d.remove(),240)};
})();
/* stylised replacement for c.js spark(): ink-outlined twinkle stars instead of additive glow dots (same fields so c.js keeps animating them) */
spark=function(x,y,z,vx,vy,vz,c,life,size){VFX.ensure();let p=null;for(const q of parts)if(q.life<=0){p=q;break}
  if(!p){if(parts.length>150)return;const m=new THREE.Sprite(new THREE.SpriteMaterial({map:VFX.twk(),transparent:true,depthWrite:false,fog:false}));m.renderOrder=41;scene.add(m);p={m};parts.push(p)}
  p.m.visible=true;p.m.position.set(x,y,z);p.m.material.map=Math.random()<.5?VFX.twk():VFX.star();p.m.material.color.copy(lin(c));p.m.material.rotation=Math.random()*6;p.s=(size||.4)*1.9;p.m.scale.set(p.s,p.s,1);p.vx=vx;p.vy=vy;p.vz=vz;p.life=p.max=life};
/* ---------- per-kart animation + effects ---------- */
const sm01=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function fxRig(m){if(m.trick||!m.body)return;const T=new THREE.Group(),P=new THREE.Group();T.position.y=.8;P.position.y=-.8;m.remove(m.body);P.add(m.body);T.add(P);m.add(T);m.trick=T}
function kartFx(k,dt){
  const m=k.mesh;if(!m||!m.body)return;VFX.ensure();fxRig(m);const T=m.trick,V=k._v||(k._v={sq:0,sv:0,spin:0,boost:0,gr:true,air:0,lv:0,item:null,shield:0,fin:false,rank:k.rank,t:0,fx:{up:0,out:0,slump:0,flinch:0,wave:0,throw:0,throwW:0,drink:0,drop:0,lean:0,shake:0,sig:0,air:0,lv:0,slow:0,stum:0,trick:null,trickT:0},dp:0,evS:null,c:{},tw:0,pt:0,tk:null,ang:0,stum:0,taunt:0,thr:0,dr:0,hit:0,cel:0,rot:[0,0,0]});
  const F=V.fx;m.fx=F;V.t+=dt;const x=k.x,z=k.z,fx=Math.sin(k.h),fz=Math.cos(k.h),loc=!!k.view,big=loc||k.rank<=3;
  /* ---- events ---- */
  if(k.spin>0&&V.spin<=0){V.hit=.55;V.sq=-.35;VFX.burst(x,1.6,z,9,[0xffd23f,0xffffff,0xff5a8a],8,.9);if(loc||Math.random()<.4)VFX.pop(['WHAM!','BONK!','OOF!','KRAK!'][(Math.random()*4)|0],x,2.6,z,'#ff6b6b');if(loc)VFX.hitStop(k.view)}
  if(k.spin>0&&(V.t*10|0)!==V.dz){V.dz=V.t*10|0;if(Math.random()<.5)VFX.spr(VFX.star(),x+(Math.random()-.5)*.9,2.5,z+(Math.random()-.5)*.9,.2,.6,.5,0xffd23f,{vy:1.2,spin:6})}
  if(k.boost>0&&V.boost<=0){V.sq=.32;V.sv=0;V.thr=0;VFX.burst(x-fx*1.2,.8,z-fz*1.2,8,[0xffd23f,0xff8a3a,0xffffff],6,.6);if(loc)VFX.pop(['ZOOM!','WHOOSH!','ZIP!'][(Math.random()*3)|0],x,2.7,z,'#52d6ff')}
  const lv=k.drifting&&k.grounded?(k.dCharge>2.5?3:k.dCharge>1.4?2:k.dCharge>.55?1:0):0;
  if(lv>V.lv){V.sq=.18;VFX.burst(x,.6,z,6,[0x4db8ff,0xff9d2e,0xff4dd8][lv-1],4,.5);if(loc&&lv===3)VFX.pop('MEGA!',x,2.5,z,'#ff4dd8')}
  if(k.grounded&&!V.gr){const a=V.air;if(a>.25){V.sq=-.2-Math.min(.25,a*.2);VFX.ring(x,z,3.4+a*1.2,0xfff4de);for(let i=0;i<6;i++){const q=i/6*6.28;VFX.puff(x+Math.cos(q)*.6,.25,z+Math.sin(q)*.6,Math.cos(q)*2.5,.6,Math.sin(q)*2.5,.9)}if(a>.7&&loc)VFX.pop('THUD!',x,2.2,z,'#ffb02e')}
    if(k.evStumble===undefined&&V.tk&&V.ang!==0&&Math.abs(Math.sin(V.ang/2))>.25){V.stum=1;VFX.burst(x,1,z,8,[0xff6b6b,0xffffff],6,.7);if(loc)VFX.pop('OOPS!',x,2.4,z,'#ff8a3a')}}
  if(k.evStumble!==undefined&&k.evStumble!==V.evS){if(V.evS!==null){V.stum=1;VFX.burst(x,1,z,8,[0xff6b6b,0xffffff],6,.7);if(loc)VFX.pop('OOPS!',x,2.4,z,'#ff8a3a')}V.evS=k.evStumble}
  V.air=k.grounded?0:V.air+dt;
  if(k.item&&!V.item){V.sq=.16;VFX.burst(x,1.7,z,5,[0xffd23f,0xffffff,0xff5a8a],4,.5)}
  if(V.item&&k.item!==V.item&&k.grounded!==undefined&&state==='race'){const it=V.item;if(/coffee/.test(it))V.dr=1;else if(it==='shield'||it==='star'||it==='clock'||it==='storm'){V.cel=.7}else if(it==='puddle'||it==='jam'||it==='notes')V.dp=1;else if(it!=='rocket')V.thr=1}
  if(k.shield>0&&V.shield<=0){V.sq=.14;VFX.ring(x,z,3.2,0x7fd6ff)}
  if(k.finished&&!V.fin){V.fin=true;V.cel=9;if(k.rank<=3){VFX.burst(x,2,z,18,[0xffd23f,0xff5a8a,0x52d6ff,0xffffff],9,1);if(loc)VFX.pop('YES!',x,2.9,z,'#ffd23f')}}
  if(k.rank<V.rank&&!k.finished&&state==='race'&&V.t>2)V.taunt=1.1;
  V.rank=k.rank;V.spin=k.spin;V.boost=k.boost;V.gr=k.grounded;V.lv=lv;V.item=k.item;V.shield=k.shield;V.tk=k.trick||null;
  /* ---- continuous effects ---- */
  if(k.drifting&&k.grounded&&Math.random()<dt*14){const s=(Math.random()<.5?-1:1);VFX.puff(x-fx*1.0+fz*s*.5,.3,z-fz*1.0-fx*s*.5,-fx*1.5,.8,-fz*1.5,.7+lv*.15)}
  if(k.boost>0&&k.grounded&&Math.random()<dt*10)VFX.puff(x-fx*1.3,.35,z-fz*1.3,-fx*3,.5,-fz*3,.6,0xffe3a8);
  if(k.slow>0&&Math.random()<dt*3)VFX.spr(VFX.twk(),x+(Math.random()-.5),2.2,z+(Math.random()-.5),.2,.45,.7,0x9aa8ff,{vy:.8});
  if(state==='count'&&cd<1.4&&Math.random()<dt*10)VFX.puff(x-fx*1.1,.3,z-fz*1.1,-fx*2,.5,-fz*2,.55);
  /* ---- squash & stretch spring ---- */
  V.sv+=(-190*V.sq-13*V.sv)*dt;V.sq+=V.sv*dt;V.sq=clamp(V.sq,-.45,.45);
  /* ---- targets for the driver pose overlay ---- */
  let up=0,out=0,sl=0,fl=0,wv=0,lean=0,shake=0,thW=0,thP=V.thr,dk=0,rx=0,ry=0,rz=0,py=0;
  V.hit=Math.max(0,V.hit-dt);V.taunt=Math.max(0,V.taunt-dt);V.cel=Math.max(0,V.cel-dt);V.stum=Math.max(0,V.stum-dt*1.4);
  if(V.thr>0){V.thr=Math.max(0,V.thr-dt*2.2);thW=Math.min(1,V.thr*5,1);thP=1-V.thr}
  if(V.dr>0){V.dr=Math.max(0,V.dr-dt*1.6);dk=Math.min(1,V.dr*4)}
  let dpW=0;if(V.dp>0){V.dp=Math.max(0,V.dp-dt*2.4);dpW=Math.min(1,V.dp*4,(1-V.dp)*6)}
  if(V.hit>0){fl=Math.min(1,V.hit*4);shake=V.hit>.3?1:0}
  if(V.taunt>0)wv=Math.min(1,V.taunt*4);
  if(k.finished||V.cel>0&&k.finished){if(k.rank<=3){up=1;py=Math.abs(Math.sin(V.t*7))*.16;ry=Math.sin(V.t*3)*.5;rz=Math.sin(V.t*7)*.1}else{sl=1;lean=.28}}
  else if(V.cel>0){up=Math.min(1,V.cel*3)}
  if(k.slow>0){sl=Math.max(sl,.6);rz+=Math.sin(V.t*2.6)*.09;lean=.1}
  let sig=0;if(state==='count'){const c=cd<1.4?1:0;lean=c*.14;sig=c?0:1;T.position.x=c?Math.sin(V.t*70)*.008:0}else T.position.x=0;
  if(k.drifting&&k.grounded&&lv>0){rz+=(k.dDir||0)*-(.06*lv);ry+=Math.sin(V.t*20)*.015*lv}
  /* ---- air tricks (fields supplied by c.js; ignored when absent) ---- */
  const tk=k.trick,tt=clamp(k.trickT||0,0,1);let tsq=0;
  if(tk&&/flip/.test(tk)&&m.body){rx+=m.body.rotation.x;m.body.rotation.x=0}
  if(tk){const a=sm01(tt);V.ang=/spin|flip/.test(tk)?Math.PI*2*a:0;if(!/spin|flip/.test(tk))py+=Math.sin(a*Math.PI)*.18;
    tsq=tt<.12?-.16*sm01(tt/.12):tt>.88?.1*Math.sin((tt-.88)/.12*Math.PI):0;V.trK=tk}
  else if(V.trK){V.trK=null;V.ang=0;V.stumKick=1}
  if(V.stum>0){rz+=Math.sin(V.t*26)*.22*V.stum;fl=Math.max(fl,V.stum);lean=Math.max(lean,.25*V.stum);V.sq=Math.min(V.sq,-.12*V.stum)}
  /* ---- apply (smoothed) ---- */
  const r=1-Math.exp(-dt*16),ease=(o,key,t,rate)=>{o[key]+=(t-o[key])*(1-Math.exp(-dt*(rate||14)))};
  ease(F,'up',up);ease(F,'out',out);ease(F,'slump',sl,8);ease(F,'flinch',fl,20);ease(F,'wave',wv);ease(F,'lean',lean,10);ease(F,'shake',shake,20);ease(F,'drink',dk,14);ease(F,'drop',dpW,16);ease(F,'sig',sig,5);F.throw=thP;F.throwW=thW;
  F.air=!k.grounded&&!k.fall&&k.y-(k.gH||0)>.2?1:0;F.lv=lv;F.trick=tk||null;F.trickT=tt;F.slow=k.slow>0?1:0;F.stum=V.stum;m.mailOn=!!(k.mail&&k.mail.visible);
  const R=V.rot;R[0]+=(rx-R[0])*(tk?1:r);R[1]+=(ry-R[1])*(tk?1:r);R[2]+=(rz-R[2])*r;
  T.rotation.set(R[0],R[1],R[2],'YXZ');
  const sq=V.sq+tsq;T.scale.set(1-sq*.5,1+sq,1-sq*.5+(k.boost>0?.1:0));T.position.y=.8*(1+sq)+py;
}
const _kv=kartVisual;kartVisual=function(k,dt){_kv(k,dt);try{const m=k.mesh;if(m&&m.rig&&m.chair){const on=!!(k.mail&&k.mail.visible);if(on)m.body.visible=!k.gone;if(m._mail!==on){m._mail=on;for(const o of m.chair)o.visible=!on}}if(VFX.last!==k.slot||karts[0]===k){}if(karts[0]===k||!karts.length){VFX.ensure();VFX.tick(dt)}kartFx(k,dt)}catch(e){if(!VFX.err){VFX.err=1;console.warn('vfx',e)}}};
/* speed: wider FOV and lens kick when going fast */
const _uc=updateCam;updateCam=function(v,dt){_uc(v,dt);try{const k=v.kart,kmh=Math.abs(k.speed)*3.1,t=clamp((kmh-70)/110,0,1)*7+(k.boost>0?6:0)+(k.star>0?3:0);v.fovA=(v.fovA||0)+(t-(v.fovA||0))*Math.min(1,dt*4);v.cam.fov=70+v.fovA;v.cam.updateProjectionMatrix()}catch(e){}};

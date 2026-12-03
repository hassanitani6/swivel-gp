'use strict';
/* ===== Swivel GP — M2 art: the three new looks (garage / airport / rooftop), set-pieces for all eight tracks, hazard and zone skins =====
   Same rules as ART_NOTES.md: code-built flat shapes through the Batch merger (B = lit scenery, E = emissive, BS = glossy), constant-ink toon shading, saturated palette.
   Everything that stands on or beside a raised road is lifted by TR.H[i]; props on the ground stay at 0 (free() keeps them off the road footprint). */
const LOOKS={};
const m2P=(i,lat)=>{const N=TR.N;i=((Math.round(i)%N)+N)%N;const p=TR.P[i],q=TR.Nn[i];return{i,x:p.x+q.x*lat,z:p.z+q.z*lat,y:TR.H[i],ry:Math.atan2(TR.T[i].x,TR.T[i].z),tx:TR.T[i].x,tz:TR.T[i].z,nx:q.x,nz:q.z}};
const _sg={};
/* flat sign mesh (Basic material, so it stays readable at distance): text lines on a coloured panel with ink border */
function signMesh(lines,w,h,bg,fg,o){o=o||{};const key=lines.join('|')+bg+fg+(o.arrow||''),tx=_sg[key]||(_sg[key]=ctex(256,Math.round(256*h/w),(g,W,H)=>{g.fillStyle='#171027';g.fillRect(0,0,W,H);g.fillStyle=bg;g.fillRect(6,6,W-12,H-12);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
  const n=lines.length;lines.forEach((t,i)=>{const fs=Math.min(H/(n+.25)*.8,W/Math.max(3,t.length)*1.55);g.font='900 '+fs+'px Bungee,Impact,sans-serif';g.fillText(t,W/2+(o.arrow?(o.arrow<0?12:-12):0),H*(i+.55)/n,W-24)});
  if(o.arrow){g.fillStyle=fg;const a=o.arrow,ax=a<0?26:W-26;g.beginPath();g.moveTo(ax+a*-14,H/2);g.lineTo(ax+a*10,H/2-18);g.lineTo(ax+a*10,H/2+18);g.closePath();g.fill()}})),
  m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tx,side:THREE.DoubleSide}));return m}
/* a sign on two ink posts beside the road (or hung over it on a gantry when o.over) */
function signAt(B,i,lat,lines,w,h,bg,fg,o){o=o||{};const P=m2P(i,lat),m=signMesh(lines,w,h,bg,fg,o),yy=o.y||2.6;m.position.set(P.x,P.y+yy+h/2,P.z);m.rotation.y=P.ry+Math.PI+(o.turn||0);scene.add(m);
  B.at(P.x,P.y,P.z,P.ry).box(.25,yy+h*.4,.25,0x171027,-w/2-.14,(yy+h*.4)/2,0).box(.25,yy+h*.4,.25,0x171027,w/2+.14,(yy+h*.4)/2,0);return m}
function gantryAt(B,E,i,lines,bg,fg,o){o=o||{};const hw=TR.hw,P=m2P(i,0),yy=o.y||6.4,w=Math.min(hw*2+1,o.w||hw*2),h=o.h||1.5;B.at(P.x,P.y,P.z,P.ry).box(.6,yy+1,.6,o.post||0x2b3140,-hw-.9,(yy+1)/2,0).box(.6,yy+1,.6,o.post||0x2b3140,hw+.9,(yy+1)/2,0).box(hw*2+2.4,.5,.7,o.beam||0x2b3140,0,yy+.9,0);
  if(lines){const m=signMesh(lines,w,h,bg,fg,o);m.position.set(P.x,P.y+yy-h/2+.55,P.z);m.rotation.y=P.ry+Math.PI;scene.add(m)}if(E&&o.glow)E.at(P.x,P.y,P.z,P.ry).box(hw*2+2,.12,.12,o.glow,0,yy+.55,.38);return P}
/* parked car / van made of boxes (colour, optional cabin colour); y = ground height */
function carBox(B,E,x,y,z,ry,col,o){o=o||{};const L=o.len||4.2,Wd=o.wid||1.9;B.at(x,y,z,ry).box(Wd,.62,L,col,0,.62,0).box(Wd*.84,.62,L*.52,o.cab||0xe6eef8,0,1.2,-L*.06).box(Wd*.86,.08,L*.54,0x2b3140,0,1.52,-L*.06).box(Wd+.06,.18,L*.98,0x171027,0,.38,0);
  for(const sx of[-1,1])for(const sz of[-1,1])B.cyl(.34,.26,0x15171c,sx*(Wd/2+.02),.34,sz*L*.32,0,Math.PI/2);if(E){E.at(x,y,z,ry).box(.42,.16,.06,0xfff2b0,-Wd*.3,.68,L/2+.01).box(.42,.16,.06,0xfff2b0,Wd*.3,.68,L/2+.01).box(.4,.14,.05,0xff3b3b,-Wd*.32,.68,-L/2-.01).box(.4,.14,.05,0xff3b3b,Wd*.32,.68,-L/2-.01)}}
const CARCOL=[0xe2452f,0x2f7dd1,0xf2a516,0x27a567,0x7a5cc4,0xf4f4f4,0x444a58,0xe86aa6,0x2fc4c4];
/* a ring of distant towers (silhouette city); y0 = base height so a rooftop track can stand above the haze */
function skyline(B,E,R,bb,o){const cx=(bb.minX+bb.maxX)/2,cz=(bb.minZ+bb.maxZ)/2,rad=Math.max(bb.maxX-bb.minX,bb.maxZ-bb.minZ)/2+(o.r0||190),n=o.n||56,y0=o.y0||0;
  for(let i=0;i<n;i++){const a=i/n*6.283+R()*.05,r=rad+R()*(o.r1||130),w=14+R()*26,d=14+R()*26,h=(o.hMin||40)+R()*(o.hMax||110),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,col=o.cols[Math.floor(R()*o.cols.length)];
    B.at(x,y0,z,a).box(w,h,d,col,0,h/2,0);if(R()<.5)B.box(w*.5,h*.22,d*.5,col,0,h+h*.11,0);
    const rows=Math.min(7,Math.floor(h/9));for(let q=0;q<rows;q++){if(R()<.45)continue;E.at(x,y0,z,a).box(w*.82,1.6,.2,o.win||0xffe9a0,0,(q+.8)*h/(rows+1),d/2+.1)}}}
/* lamp posts: pole + glowing head (E) + a flat pool of light on the ground */
function lamp(B,E,x,y,z,ry,col,ht){ht=ht||6.5;B.at(x,y,z,ry).cyl(.14,ht,0x2b3140,0,ht/2,0).box(1.5,.18,.18,0x2b3140,.6,ht,0);E.at(x,y,z,ry).box(.9,.16,.5,col||0xfff0b0,1.1,ht-.12,0)}

/* ===================== GARAGE ===================== */
LOOKS.garage={
 deco(B,E,R,free,bb,BS){const x0=bb.minX-60,x1=bb.maxX+60,z0=bb.minZ-60,z1=bb.maxZ+60,hw=TR.hw;
  /* parking bays: rows of cars with painted dividers, kept off the road footprint */
  for(let x=x0+4;x<x1-4;x+=3.1)for(let z=z0+4;z<z1-4;z+=6.4){const d=free(x,z);if(d<hw+4.2||d>52)continue;const r=R();if(r<.62)continue;
    if(r<.9)carBox(B,E,x+(R()-.5)*.3,0,z,(R()<.5?0:Math.PI)+(R()-.5)*.08,CARCOL[Math.floor(R()*CARCOL.length)],{len:3.9+R()*.8});
    else B.at(x,0,z,0).box(.2,.06,5,0xffd23f,1.55,.04,0)}
  for(let x=x0;x<=x1;x+=22)for(let z=z0;z<=z1;z+=22){const d=free(x,z);if(d<hw+3||d>90)continue;/* concrete pillars with hazard-striped feet */
    B.at(x,0,z,0).box(1.2,12,1.2,0xb9b2cc,0,6,0).box(1.4,1.3,1.4,0xffd23f,0,.65,0).box(1.42,.32,1.42,0x171027,0,.4,0).box(1.42,.32,1.42,0x171027,0,.95,0).box(1.5,.4,1.5,0x8f88a8,0,11.8,0)}
  for(let x=x0+10;x<=x1-10;x+=44)for(let z=z0+10;z<=z1-10;z+=44){const d=free(x,z);if(d<hw+3.4||d>70)continue;lamp(B,E,x,0,z,R()*6,0xffd890,7.5)}
  const w=x1-x0,dp=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;/* outer parapet with hazard rail, so the lot reads as a rooftop car park */
  B.at(0,0,0,0).box(w,1.5,1.2,0xb9b2cc,cx,.75,z0).box(w,1.5,1.2,0xb9b2cc,cx,.75,z1).box(1.2,1.5,dp,0xb9b2cc,x0,.75,cz).box(1.2,1.5,dp,0xb9b2cc,x1,.75,cz).box(w,.3,1.4,0xffd23f,cx,1.6,z0).box(w,.3,1.4,0xffd23f,cx,1.6,z1).box(1.4,.3,dp,0xffd23f,x0,1.6,cz).box(1.4,.3,dp,0xffd23f,x1,1.6,cz);
  skyline(B,E,R,bb,{cols:[0x3a3f78,0x4a3f88,0x5a4a98,0x33376a],win:0xffd890,r0:210,r1:150,hMin:50,hMax:120,y0:-4})},
 obst(g,gm,R){const k=R();if(k<.5){for(let i=0;i<3;i++){add(g,gCyl(.45,.5,.08,12),M(0x171027),(i-1)*.8,.04,(i&1)*.4);add(g,geo('cone',()=>new THREE.ConeGeometry(.42,1.1,10)),M(0xff7a1a),(i-1)*.8,.62,(i&1)*.4);add(g,gCyl(.3,.34,.14,10),M(0xffffff),(i-1)*.8,.62,(i&1)*.4)}}
  else{add(g,gCyl(.62,.62,1.15,14),M(0x2f7dd1),0,.58,0);add(g,gCyl(.64,.64,.14,14),M(0xffd23f),0,.8,0);add(g,gCyl(.64,.64,.14,14),M(0xffd23f),0,.35,0)}return true},
 mover(g,gm,R){/* runaway shopping trolley */add(g,gBox(1.0,.1,1.5),M(0x9aa3b4),0,.55,0);add(g,gBox(1.0,.7,.08),M(0xc9d2e4),0,.95,.74);add(g,gBox(.08,.7,1.5),M(0xc9d2e4),.5,.95,0);add(g,gBox(.08,.7,1.5),M(0xc9d2e4),-.5,.95,0);add(g,gBox(1.0,.1,.1),M(0xe2452f),0,1.4,-.74);for(const a of[-1,1])for(const b of[-1,1])add(g,gCyl(.12,.12,.1,8),M(0x15171c),a*.45,.14,b*.65).rotation.z=Math.PI/2;return true}};

/* ===================== AIRPORT ===================== */
LOOKS.airport={
 deco(B,E,R,free,bb,BS){const x0=bb.minX-60,x1=bb.maxX+60,z0=bb.minZ-60,z1=bb.maxZ+60,hw=TR.hw,cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,dp=z1-z0;
  /* check-in islands, benches, luggage, plants in the free floor */
  for(let x=x0+6;x<x1-6;x+=9)for(let z=z0+6;z<z1-6;z+=9){const d=free(x,z);if(d<hw+4.5||d>56)continue;const k=R(),ry=Math.floor(R()*4)*Math.PI/2;B.at(x,0,z,ry);
    if(k<.3){B.box(5,1.05,1.3,0xf4f4f8,0,.52,0).box(5.1,.12,1.4,0x2f7dd1,0,1.1,0).box(.9,.7,.1,0x1b1d24,-1.4,1.55,-.2).box(.9,.7,.1,0x1b1d24,1.0,1.55,-.2);E.at(x,0,z,ry).box(.78,.5,.02,0x7fe0ff,-1.4,1.55,-.14).box(.78,.5,.02,0xffd23f,1.0,1.55,-.14);B.at(x,0,z,ry);for(let i=0;i<3;i++)B.box(.7,.9,.45,[0xe2452f,0x2f7dd1,0xf2a516,0x27a567][Math.floor(R()*4)],-1.6+i*.8,.45,1.4)}
    else if(k<.5){for(let i=0;i<3;i++)B.box(2.2,.2,.7,0x2b3140,0,.45,(i-1)*1.7).box(2.2,.08,.12,0xdfe6f6,0,.62,(i-1)*1.7+.3).box(.12,.5,.5,0x9aa3b4,-1,.25,(i-1)*1.7)}
    else if(k<.68){B.cone(.5,.7,0xdfe6f6,0,.35,0).sph(.8,0x3f9d4c,0,1.4,0).sph(.55,0x57b862,.3,1.95,.1)}
    else if(k<.84){const n=3+Math.floor(R()*4);for(let i=0;i<n;i++){const c=[0xe2452f,0x2f7dd1,0xf2a516,0x27a567,0x7a5cc4][Math.floor(R()*5)];B.box(.8,.6+R()*.3,.4,c,(i%3-1)*.9,.35+(i>2?.7:0),(i>2?.3:-.2)).box(.5,.06,.06,0x171027,(i%3-1)*.9,.7+(i>2?.7:0),(i>2?.3:-.2))}}
    else{B.box(1.4,.5,2.4,0x2f7dd1,0,.3,0).box(1.4,.3,.5,0xf4f4f8,0,.7,-1).cyl(.16,.5,0x171027,.5,.1,.8).cyl(.16,.5,0x171027,-.5,.1,.8)}}
  /* white steel pillars with blue light bands, then gate arches over the whole route */
  for(let x=x0;x<=x1;x+=30)for(let z=z0;z<=z1;z+=30){const d=free(x,z);if(d<hw+3||d>80)continue;B.at(x,0,z,0).box(1.2,11,1.2,0xf4f4f8,0,5.5,0).box(1.5,.5,1.5,0x2f7dd1,0,.25,0).box(1.35,.5,1.35,0x2f7dd1,0,10.7,0);E.at(x,0,z,0).box(1.28,.3,1.28,0x7fe0ff,0,9.6,0)}
  /* glass curtain wall + apron beyond: planes, a tower */
  E.at(0,0,0,0);for(let x=x0+6;x<x1-4;x+=12)E.box(10,5.4,.1,0x8fd8ff,x,3.2,z0+.5);for(let z=z0+6;z<z1-4;z+=12)E.box(.1,5.4,10,0xa4e0ff,x1-.5,3.2,z);
  B.at(0,0,0,0).box(w+2,.5,1.4,0xdfe6f6,cx,.25,z0).box(w+2,6.6,.5,0xf4f4f8,cx,3.3,z0-.3).box(.5,6.6,dp,0xf4f4f8,x1+.3,3.3,cz).box(.5,6.6,dp,0xf4f4f8,x0-.3,3.3,cz).box(w+2,.5,.5,0x2f7dd1,cx,6.8,z0-.3);
  for(let x=x0+6;x<x1-4;x+=12)B.box(.35,5.6,.3,0xf4f4f8,x-6,3.2,z0+.55);
  const jet=(px,pz,ry,col)=>{B.at(px,0,pz,ry).cyl(2.1,26,0xf4f4f8,0,3.6,0,Math.PI/2,0).sph(2.1,0xf4f4f8,0,3.6,13.2,1.1).box(34,.4,6,0xdfe6f6,0,3,2).box(1.1,8,6,col,0,8,-11).box(11,.35,3.4,0xdfe6f6,0,7,-11.5).box(1.7,1.7,4,0x8a93a6,-8,1.9,3).box(1.7,1.7,4,0x8a93a6,8,1.9,3);E.at(px,0,pz,ry).box(1.6,.5,.1,0x7fe0ff,0,4.4,13.6)};
  jet(cx-w*.2,z1+34,.3,0x2f7dd1);jet(cx+w*.18,z1+62,-.2,0xe2452f);jet(cx+w*.35,z0-44,2.9,0x27a567);
  B.at(x0-34,0,cz,0).box(5,36,5,0xf4f4f8,0,18,0).box(10,5,10,0x2b3140,0,38,0).box(11,.6,11,0xf4f4f8,0,41,0).box(.4,6,.4,0xe2452f,0,44,0);E.at(x0-34,0,cz,0).box(10.2,3.4,10.2,0x8fd8ff,0,38.2,0);
  skyline(B,E,R,bb,{cols:[0xbfd0ee,0xaec2e4,0x9fb6dc],win:0x8fd8ff,r0:260,r1:150,hMin:20,hMax:60})},
 obst(g,gm,R){const k=R();if(k<.5){for(let i=0;i<3;i++)add(g,gBox(.8,.62+i*.1,.45),M([0xe2452f,0x2f7dd1,0xf2a516][i]),(i-1)*.7,.34+(i&1)*.4,i*.1);add(g,gBox(.5,.07,.07),M(0x171027),0,.95,0)}
  else{add(g,gBox(.9,.08,1.5),M(0x9aa3b4),0,.4,0);add(g,gBox(.9,.6,.08),M(0xc9d2e4),0,.72,.7);add(g,gBox(.5,.5,.6),M(0xf2a516),0,.7,-.1);for(const a of[-1,1])add(g,gCyl(.16,.16,.1,8),M(0x15171c),a*.45,.16,-.5).rotation.z=Math.PI/2}return true},
 mover(g,gm,R){/* baggage tug pulling two trolleys */add(g,gBox(1.2,.7,1.5),M(0xffd23f),0,.7,.9);add(g,gBox(1.0,.6,.7),M(0x2b3140),0,1.25,.8);add(g,gBox(.5,.15,.1),MB(0xff7a1a),0,1.62,.8);for(let i=0;i<2;i++){add(g,gBox(1.1,.5,1.5),M(0x59606e),0,.4,-1.2-i*1.9);add(g,gBox(.8,.5,.5),M([0xe2452f,0x2f7dd1][i]),0,.9,-1.2-i*1.9)}for(const a of[-1,1])add(g,gCyl(.3,.3,.2,10),M(0x15171c),a*.62,.3,.9).rotation.z=Math.PI/2;return true}};

/* ===================== ROOFTOP ===================== */
LOOKS.rooftop={
 noCitySky:true,
 deco(B,E,R,free,bb,BS){const x0=bb.minX-70,x1=bb.maxX+70,z0=bb.minZ-70,z1=bb.maxZ+70,hw=TR.hw,w=x1-x0,dp=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
  /* the roof itself: a thick concrete slab with a parapet, standing in the haze */
  const slab=new THREE.Mesh(new THREE.BoxGeometry(w,60,dp),M(0xb4a6a4));slab.position.set(cx,-30.05,cz);slab.receiveShadow=true;scene.add(slab);
  const top=new THREE.Mesh(new THREE.PlaneGeometry(w,dp),new THREE.MeshLambertMaterial({map:(()=>{const t=THEMES.rooftop.ground();t.repeat.set(w/9,dp/9);return t})()}));top.rotation.x=-Math.PI/2;top.position.set(cx,-.03,cz);top.receiveShadow=true;scene.add(top);
  B.at(0,0,0,0).box(w+2,1.3,1.4,0xe8e0d8,cx,.65,z0).box(w+2,1.3,1.4,0xe8e0d8,cx,.65,z1).box(1.4,1.3,dp,0xe8e0d8,x0,.65,cz).box(1.4,1.3,dp,0xe8e0d8,x1,.65,cz).box(w+2,.25,1.7,0xff8a1f,cx,1.4,z0).box(w+2,.25,1.7,0xff8a1f,cx,1.4,z1).box(1.7,.25,dp,0xff8a1f,x0,1.4,cz).box(1.7,.25,dp,0xff8a1f,x1,1.4,cz);
  /* clutter between the lanes: pallets, barrels, HVAC, water tanks, brick stacks, mixers, scaffold frames */
  for(let x=x0+5;x<x1-5;x+=8.5)for(let z=z0+5;z<z1-5;z+=8.5){const d=free(x,z);if(d<hw+4||d>60)continue;const k=R(),ry=R()*6.28;B.at(x,0,z,ry);
    if(k<.14){for(let i=0;i<3;i++)B.cyl(.5,1.0,[0xff8a1f,0xe2452f,0xffd23f][i],(i-1)*.9,.5,(i&1)*.5).cyl(.52,.12,0x171027,(i-1)*.9,.7,(i&1)*.5)}
    else if(k<.26){B.box(3.2,2.2,2.2,0xd8dce6,0,1.1,0).box(2.6,.3,1.8,0x9aa3b4,0,2.3,0).cyl(.7,.2,0x59606e,-.8,2.55,0).cyl(.7,.2,0x59606e,.8,2.55,0)}
    else if(k<.36){B.cyl(1.8,3.6,0x9a6a4a,0,2.2,0).cone(1.9,1.2,0x7a4a2a,0,4.6,0).box(.3,2.6,.3,0x59606e,-1.2,.9,1.2).box(.3,2.6,.3,0x59606e,1.2,.9,-1.2).box(.3,2.6,.3,0x59606e,1.2,.9,1.2).box(.3,2.6,.3,0x59606e,-1.2,.9,-1.2)}
    else if(k<.5){for(let i=0;i<2;i++)for(let j=0;j<3;j++)B.box(1.1,.5,.55,[0xb5472a,0xc25a3a][(i+j)&1],(i-.5)*1.15,.28+j*.5,0)}
    else if(k<.6){B.cyl(.9,1.3,0xd9d4c8,0,1.1,0,0,0).box(.18,1.9,2.4,0xffd23f,.4,1.5,0).cyl(.85,.4,0x9aa3b4,0,.3,.9)}
    else if(k<.72){for(let ix=-1;ix<=1;ix+=2)for(let iz=-1;iz<=1;iz+=2)B.box(.14,4.2,.14,0xf2a516,ix*1.3,2.1,iz*1.3);for(let h=1;h<=3;h++)B.box(2.8,.12,.12,0xf2a516,0,h*1.3,1.3).box(2.8,.12,.12,0xf2a516,0,h*1.3,-1.3).box(.12,.12,2.8,0xf2a516,1.3,h*1.3,0).box(.12,.12,2.8,0xf2a516,-1.3,h*1.3,0);B.box(2.8,.1,2.8,0x8a6a4a,0,2.6,0)}
    else if(k<.8){B.box(2.2,.18,2.2,0x8a6a4a,0,.1,0).box(2,.5,2,0xc9a36b,0,.45,0).box(2.05,.1,.2,0xffd23f,0,.78,0)}}
  /* light towers with floodlights */
  for(let x=x0+14;x<x1-10;x+=52)for(let z=z0+14;z<z1-10;z+=52){const d=free(x,z);if(d<hw+4||d>75)continue;B.at(x,0,z,R()*6).cyl(.2,9,0x2b3140,0,4.5,0).box(2.4,1.3,.3,0x2b3140,0,9.2,0);E.at(x,0,z,0).box(2.2,1.1,.1,0xfff0c8,0,9.2,.22)}
  skyline(B,E,R,bb,{cols:[0x5a4a98,0x6a5aa8,0x4a3f88,0x7a68b8,0x8a78c8],win:0xffd890,r0:170,r1:200,hMin:200,hMax:320,y0:-230,n:70})},
 obst(g,gm,R){const k=R();if(k<.5){add(g,gCyl(.5,.58,1.15,14),M(0xff8a1f),0,.58,0);add(g,gCyl(.52,.52,.14,14),M(0xffffff),0,.8,0);add(g,gCyl(.52,.52,.14,14),M(0xffffff),0,.38,0)}
  else{for(let i=0;i<3;i++)add(g,gBox(.9,.45,.45),M(0xc9a36b),(i-1)*.95,.24+(i&1)*.1,0);add(g,gBox(.9,.45,.45),M(0xd9b98a),0,.7,0)}return true},
 mover(g,gm,R){/* mini forklift with a swinging load */add(g,gBox(1.3,.55,1.8),M(0xffd23f),0,.6,0);add(g,gBox(1.1,.9,.9),M(0x2b3140),0,1.35,.2);add(g,gBox(.1,1.8,.1),M(0x59606e),-.4,1,1.05);add(g,gBox(.1,1.8,.1),M(0x59606e),.4,1,1.05);add(g,gBox(.9,.1,.9),M(0x59606e),0,.3,1.4);add(g,gBox(.6,.4,.6),M(0xc9a36b),0,.55,1.4);for(const a of[-1,1])for(const b of[-.6,.6])add(g,gCyl(.28,.28,.2,8),M(0x15171c),a*.7,.28,b).rotation.z=Math.PI/2;add(g,gSph(.12),MB(0xff7a1a),0,1.95,.2);return true}};

/* ===================== hazard skins (all animation comes from raceT through hz.anim) ===================== */
function armPivot(hz,g,build){const pivot=new THREE.Group();build(pivot);g.add(pivot);hz.pivot=pivot;hz.anim=(t)=>{pivot.rotation.y=-(Math.atan2(hz.bz,hz.bx)+swingAng(hz,t))};return pivot}
const _tx={};const cached=(k,f)=>_tx[k]||(_tx[k]=f());
const stripeMat=(a,b)=>cached('st'+a+b,()=>new THREE.MeshBasicMaterial({map:stripeTex(a,b)}));
/* photocopier: a white machine on the wall with a scanner lid that swings across the lane */
HSKIN.copier=(hz,g)=>{add(g,gBox(2.6,1.7,2.4),M(0xeceef4),0,.85,0);add(g,gBox(2.3,.2,2.1),M(0xb9c0d0),0,1.8,0);add(g,gBox(1.4,.12,.9),MB(0x57ff9a),.2,1.92,.1);
  armPivot(hz,g,p=>{add(p,gBox(hz.len,.36,1.15),M(0xeceef4),hz.len/2,.95,0);add(p,gBox(hz.len,.06,.5),stripeMat('#ffd23f','#171027'),hz.len/2,1.16,0);add(p,gBox(1.3,.55,1.5),M(0xe2452f),hz.len,.95,0);add(p,gBox(.5,.5,.5),MB(0xfff2b0),hz.len,1.4,0)});return true};
/* crane girder: an I-beam hung from the jib, yellow-striped, with a hook block at the tip */
HSKIN.girder=(hz,g)=>{add(g,gBox(1.2,3.2,1.2),M(0xf2a516),0,1.6,0);add(g,gBox(2.4,.3,2.4),M(0x171027),0,3.3,0);
  armPivot(hz,g,p=>{add(p,gBox(hz.len,.2,1.1),M(0xb5472a),hz.len/2,.85,0);add(p,gBox(hz.len,.2,1.1),M(0xb5472a),hz.len/2,1.45,0);add(p,gBox(hz.len,.6,.22),M(0x8a3a22),hz.len/2,1.15,0);add(p,gBox(hz.len*.9,.05,.4),stripeMat('#ffd23f','#171027'),hz.len/2,1.58,0);add(p,gBox(.5,1.5,.5),M(0x2b3140),hz.len,1.1,0);add(p,gBox(.9,.3,.9),M(0xffd23f),hz.len,.45,0)});return true};
/* wrecking ball on a chain */
HSKIN.wball=(hz,g)=>{add(g,gBox(1.2,3.6,1.2),M(0x2b3140),0,1.8,0);
  armPivot(hz,g,p=>{add(p,gBox(hz.len,.18,.18),M(0x59606e),hz.len/2,1.1,0);add(p,gSph(1.3),M(0x2b3140),hz.len,.95,0);add(p,gBox(.5,.5,2.7),M(0xffd23f),hz.len,.95,0)});return true};
/* ceiling-fan style cooling fan: two blades on a hub, red tips, cage posts at the corners */
HSKIN.fan=(hz,g)=>{add(g,gCyl(.7,.9,1.1,12),M(0x2b3350),0,.55,0);add(g,gSph(.45),MB(0xff3d9a),0,1.2,0);
  armPivot(hz,g,p=>{for(const s of[-1,1]){add(p,gBox(hz.len,.12,1.0),M(0xd9e2f2),s*hz.len/2,1.2,0);add(p,gBox(.6,.2,1.1),MB(0xff3d9a),s*hz.len,1.2,0)}add(p,gCyl(.5,.5,.3,10),M(0x59606e),0,1.2,0)});return true};
/* barrier boom: the arm rises when the gate is open, striped, with a booth on one side */
HSKIN.boom=(hz,g)=>{/*HIT: the arm covers 62% of the road from the booth side and leaves a free lane at its tip (hit model 'arm': ext.js HIT.barShapes, lift from barLift(t), nothing is eased per frame); booths alternate sides*/
  const hw=TR.hw,p=hz.bs,pv=hw+.6,L=Math.round((hw*1.24+.6)*10)/10;hz.bm='arm';hz.armL=L;hz.pivL=pv;g.rotation.y=Math.atan2(hz.nx,hz.nz);add(g,gBox(1.6,2.6,1.6),M(0xdfe3ee),0,1.3,p*(hw+.9));add(g,gBox(1.7,.3,1.7),M(0xe2452f),0,2.75,p*(hw+.9));add(g,gBox(.9,.5,.05),MB(0x7fe0ff),.82,1.6,p*(hw+.9));add(g,gBox(1.2,2,1.2),M(0x59606e),0,1,-p*(hw+.7));
  const lamp=add(g,gSph(.28),MB(0xff3d5a),0,3.1,p*(hw+.9)),arm=new THREE.Group();arm.position.set(0,1.5,p*pv);g.add(arm);hz.arm=arm;
  add(arm,gBox(.28,.3,L-.5),stripeMat('#ffd23f','#171027'),0,0,-p*(L-.5)/2);add(arm,gBox(.28,.3,.5),MB(0xff3d5a),0,0,-p*(L-.25));
  hz.anim=(t)=>{const lift=barLift(hz,t),fr=frac1(t/hz.period+hz.phase),closed=fr<hz.duty,warn=!closed&&(lift<.999||fr>.8);arm.rotation.x=p*1.35*lift;lamp.material.color.setHex(closed?0xff3d5a:warn&&Math.floor(t*8)%2?0xffc23a:warn?0x6a4a10:0x57ff7a)};return true};
/* airport security: a gantry frame with a light curtain (closed) or green lamp (open) */
function gateFrame(hz,g,o){const hw=TR.hw;g.rotation.y=Math.atan2(hz.nx,hz.nz);for(const s of[-1,1]){add(g,gBox(.9,3.8,1.1),M(o.post),0,1.9,s*(hw+.6));add(g,gBox(.1,.5,.6),MB(0x7fe0ff),.5,2.6,s*(hw+.6))}add(g,gBox(1.1,.7,hw*2+2.2),M(o.post),0,3.9,0);
  const lamp=add(g,gBox(.2,.5,2.4),MB(0xff3d5a),.6,3.9,0),cur=new THREE.Mesh(new THREE.PlaneGeometry(hw*2,3.4),new THREE.MeshBasicMaterial({color:o.cur,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}));cur.rotation.y=Math.PI/2;cur.position.y=1.8;g.add(cur);
  if(o.flaps)for(let i=0;i<10;i++)add(g,gBox(.1,2.2,(hw*2)/10-.12),stripeMat('#171027','#ffd23f'),.1,2.5,-hw+(i+.5)*(hw*2)/10);
  hz.bm='curtain';hz.ta0=o.flaps?-.15:-.05;hz.ta1=.05;/*HIT: the curtain (and the x-ray flaps) exist exactly while barClosed, and so does the hit shape*/const flaps=[];if(o.flaps)g.traverse(m=>{if(m.isMesh&&m.geometry.type==='BoxGeometry'&&m.material&&m.material.map)flaps.push(m)});
  hz.anim=(t)=>{const c=barClosed(hz,t),fr=frac1(t/hz.period+hz.phase),warn=!c&&fr>.82;cur.visible=c;for(const m of flaps)m.visible=c;lamp.material.color.setHex(c?0xff3d5a:warn&&Math.floor(t*8)%2?0xffc23a:0x57ff7a);cur.material.opacity=.38+.2*Math.sin(t*24)};return true}
HSKIN.detector=(hz,g)=>gateFrame(hz,g,{post:0xdfe3ee,cur:0xff3d5a});
HSKIN.xray=(hz,g)=>gateFrame(hz,g,{post:0x2b3140,cur:0xffd23f,flaps:true});
/* tram across the road: crossing signals warn, then a tram slides in, stands for the closed window, and leaves */
HSKIN.tram=(hz,g)=>{const hw=TR.hw,L=hw*2+9;g.rotation.y=Math.atan2(hz.nx,hz.nz);
  for(const s of[-1,1]){add(g,gBox(.22,3.2,.22),M(0x2b3140),s*1.4,1.6,s*(hw+1.2));add(g,gBox(.9,.9,.08),M(0xfff4de),s*1.4,3.1,s*(hw+1.2));hz['l'+s]=add(g,gSph(.26),MB(0xff3d5a),s*1.4+(s>0?-.05:.05),3.1,s*(hw+1.2)+.1)}
  add(g,gBox(.16,.1,hw*2+6),M(0x59606e),.6,.05,0);add(g,gBox(.16,.1,hw*2+6),M(0x59606e),-.6,.05,0);
  const car=new THREE.Group();add(car,gBox(2.8,2.6,L),M(0xf6efe2),0,2,0);add(car,gBox(2.86,.9,L+.02),M(0xe2452f),0,.95,0);add(car,gBox(2.9,.3,L+.04),M(0x171027),0,1.5,0);for(let i=0;i<7;i++)add(car,gBox(2.9,.9,1.5),MB(0x8fd8ff),0,2.45,-L/2+1.5+i*(L-3)/6);add(car,gBox(.2,.2,2.2),M(0x171027),0,3.5,0);add(car,gBox(.1,.08,3),M(0x171027),0,3.75,0);g.add(car);hz.car=car;
  hz.bm='car';hz.anim=(t)=>{const fr=frac1(t/hz.period+hz.phase),q=tramC(hz,t);/*HIT: the car's position is tramC(t), the same function the hit shape uses*/
    car.visible=q.vis;car.position.z=q.c;const on=fr>=.7||fr<hz.duty+.1,bl=on&&Math.floor(t*6)%2;for(const s of[-1,1])hz['l'+s].material.color.setHex(on?(bl?0xff3d5a:0x5a1020):0x3a2a30)};return true};
/* meteor: a glowing rock with a tail that falls during the warning; ring and disc are the shared strike visuals */
HSKIN.meteor=(hz,g)=>{strikeParts(hz,g,0xff5a2a,0xff7a1a);const o=hz.obj,tail=new THREE.Mesh(new THREE.ConeGeometry(1.0,6,8),new THREE.MeshBasicMaterial({color:0xffc23a,transparent:true,opacity:.8}));tail.position.y=3.6;o.add(tail);o.scale.setScalar(1.3);return true};
/* lightning: a white-violet column from the sky at the strike, a warning ring on the deck */
HSKIN.bolt=(hz,g)=>{strikeParts(hz,g,0xc9b8ff,0xffffff,true);return true};

/* ===================== wind streaks (visual only) ===================== */
function windStreaks(z,col){/* one LineSegments for every gust zone of the track (was 18 planes per zone): streaks slide across the road while the gust is on */
  let W=EXT.wind;if(!W){const hi=!!SAVE.opt.gfx,cap=hi?96:40,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(cap*6),3));
    const ln=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:col||0xffffff,transparent:true,opacity:.7,depthWrite:false,fog:false}));ln.frustumCulled=false;ln.renderOrder=30;scene.add(ln);
    W=EXT.wind={ln,cap,n:0,zs:[],hi};
    EXT.vis.push((t,dt,laps)=>{const pa=W.ln.geometry.attributes.position.array;let q=0,any=false;
      for(const o of W.zs){const z=o.z,on=laps.some(l=>zoneActive(z,t,l))&&laps.some(l=>inWin(z.lap,l));if(!on){for(const s of o.s){pa[q++]=pa[q++]=pa[q++]=pa[q++]=pa[q++]=pa[q++]=0}continue}any=true;
        const sg=z.v>0?1:-1;for(const s of o.s){s.u=(s.u+dt*s.sp*Math.abs(z.v)/10)%1;const a=s.i%TR.N,p=TR.P[a],nn=TR.Nn[a],lat=sg*(TR.hw*(1-s.u*2))*1.1,y=TR.H[a]+s.y,x=p.x+nn.x*lat,zz=p.z+nn.z*lat,L=2.6+s.sp*1.6;
          pa[q++]=x;pa[q++]=y;pa[q++]=zz;pa[q++]=x+nn.x*sg*L;pa[q++]=y;pa[q++]=zz+nn.z*sg*L}}
      while(q<pa.length)pa[q++]=0;W.ln.visible=any;W.ln.geometry.attributes.position.needsUpdate=true})}
  const R=rng(z.ia+7),per=Math.min(W.hi?24:10,Math.floor((W.cap-W.n)/1)),o={z,s:[]};for(let i=0;i<per;i++)o.s.push({u:R(),i:z.ia+Math.floor(R()*(z.ib-z.ia)),y:.5+R()*2.6,sp:.6+R()*.8});W.n+=per;W.zs.push(o)}
function fitCircle(a,b,c){const ax=a.x,az=a.z,bx=b.x,bz=b.z,cx=c.x,cz=c.z,d=2*(ax*(bz-cz)+bx*(cz-az)+cx*(az-bz))||1e-6,ux=((ax*ax+az*az)*(bz-cz)+(bx*bx+bz*bz)*(cz-az)+(cx*cx+cz*cz)*(az-bz))/d,uz=((ax*ax+az*az)*(cx-bx)+(bx*bx+bz*bz)*(ax-cx)+(cx*cx+cz*cz)*(bx-ax))/d;return{x:ux,z:uz,r:Math.hypot(ax-ux,az-uz)}}

/* ===================== per-track set-pieces and refreshed scenery ===================== */
function lipBar(B,i,col2){/* hazard-striped lip across the road at the top of a drop */const P=m2P(i,0),hw=TR.hw;B.at(P.x,P.y,P.z,P.ry).box(.5,.22,hw*2,0xffd23f,0,.12,0).box(.52,.24,1.2,0x171027,0,.13,-hw*.6).box(.52,.24,1.2,0x171027,0,.13,0).box(.52,.24,1.2,0x171027,0,.13,hw*.6)}
function zoneRange(label){return EXT.zonesDef.filter(z=>(z.label||'')===label)}
function m2Build(def,th,B,E,R,free,bb,BS){EXT.vis=[];const N=TR.N,hw=TR.hw,fi=f=>Math.floor(f*N)%N,zs=def.zones||[];EXT.zonesDef=zs;
  const sp=def.setpiece;
  switch(def.id){
  case'cubicle-circuit':{/* MAIL CHUTE: a gantry over the climb, a striped lip and DROP boards, a mail-room gantry and wet-floor signs */
    gantryAt(B,E,fi(.6),['MAIL CHUTE'],'#ffd23f','#171027',{y:6.6,glow:0xffd23f});lipBar(B,fi(.6416));for(const s of[-1,1])signAt(B,fi(.628),s*(hw+2.4),['DROP','AHEAD'],2.6,1.5,'#ff4d6d','#fff4de');
    gantryAt(B,E,fi(.3826),['MAIL ROOM'],'#ff8a5b','#fff4de',{y:6.2,glow:0xffc857});
    for(const s of[-1,1]){signAt(B,fi(.178),s*(hw+2.4),['WET','FLOOR'],2.2,1.4,'#ffd23f','#171027');signAt(B,fi(.78)-12,s*(hw+2.4),['COPY','ROW'],2.2,1.3,'#eceef4','#e2452f')}
    /* paper pipes: two pneumatic tubes running along the plateau */
    const a=fi(.6174),b=fi(.6416);for(let i=a;i<=b;i+=3){const P=m2P(i,0);B.at(P.x,P.y,P.z,P.ry).box(.5,.5,hw*2+2,0xcdd5e4,0,6.4,0)}
    for(let i=fi(.3826);i<fi(.5061);i+=6)for(const s of[-1,1]){const P=m2P(i,s*(hw-.1));B.at(P.x,P.y,P.z,P.ry).box(.3,.5,1.4,0xcdd5e4,0,.3,0)}break}
  case'gridlock-garage':{/* flyover: P-level gantry; the valet drop gets a booth, cones and a big neon sign */
    gantryAt(B,E,fi(.205),['LEVEL 2','▲ UP'],'#ffd23f','#171027',{y:5.4,glow:0xffd23f});gantryAt(B,E,fi(.3984),['LEVEL 3','FLYOVER'],'#2f9dff','#ffffff',{y:5.2,glow:0x7fe0ff});
    gantryAt(B,E,fi(.8637),['VALET','DROP ▼'],'#ff4d6d','#fff4de',{y:5.6,glow:0xff7a8a});lipBar(B,fi(.8707));
    {const P=m2P(fi(.8707)-4,-(hw+3.4));B.at(P.x,P.y,P.z,P.ry).box(2.6,2.4,2.2,0xdfe3ee,0,1.2,0).box(3,.3,2.6,0xe2452f,0,2.55,0).box(.9,.5,.06,0x7fe0ff,0,1.7,1.12);E.at(P.x,P.y,P.z,P.ry).box(.8,.4,.04,0x7fe0ff,0,1.7,1.14)}
    for(let k=-3;k<=3;k++){const P=m2P(fi(.8707)-8,k*hw/3.6);B.at(P.x,P.y,P.z,P.ry).cone(.4,.9,0xff7a1a,0,.45,0).cyl(.3,.12,0xffffff,0,.5,0)}
    for(const f of[.4238,.7633])for(const s of[-1,1])signAt(B,fi(f)-10,s*(hw+2.4),['WAIT','FOR','GATE'],2.2,1.6,'#ffd23f','#171027');
    for(const z of zs)if(z.kind==='ice')for(const s of[-1,1])signAt(B,fi(z.a)-4,s*(hw+2.4),[z.label==='burst pipe'?'BURST':'OIL','SLICK'],2.2,1.3,'#ff8a1f','#171027');break}
  case'terminal-velocity':{/* twin walkways: a centre rail, a gantry, hand rails and lane arrows; carousel ring of luggage inside the hairpin */
    const wz=zs.filter(z=>z.label==='walkway'||(z.kind==='conv'&&z.a>.65&&z.a<.66));if(wz.length){const a=fi(zs.find(z=>z.label==='walkway').a),b=fi(zs.find(z=>z.label==='walkway').b);
      for(let i=a;i<=b;i+=3){const P=m2P(i,0);B.at(P.x,P.y,P.z,P.ry).box(.2,.9,.2,0x2b3140,0,.45,0).box(.2,.18,3.4,0xdfe6f6,0,.95,0);E.at(P.x,P.y,P.z,P.ry).box(.08,.08,3.3,0x7fe0ff,0,1.06,0)}
      gantryAt(B,E,a-4,['MOVING WALKWAY'],'#2f7dd1','#ffffff',{y:6,glow:0x7fe0ff});gantryAt(B,E,b+3,['MIND THE GAP'],'#ffd23f','#171027',{y:6,glow:0xffd23f})}
    {const c=zs.find(z=>z.label==='carousel');if(c){const a=fi(c.a),b=fi(c.b),m=Math.floor((a+b)/2),cc=fitCircle(TR.P[a],TR.P[m],TR.P[b]),r=cc.r;if(r>5&&r<80&&free(cc.x,cc.z)>hw+2){B.at(cc.x,0,cc.z,0).cyl(Math.max(2,r-hw-2),.5,0x2b3140,0,.25,0).cyl(Math.max(1.4,r-hw-3),.6,0x59606e,0,.3,0);const n=14;for(let k=0;k<n;k++){const an=k/n*6.283,rr=Math.max(1.8,r-hw-3.4);B.box(.9,.55,.6,[0xe2452f,0x2f7dd1,0xf2a516,0x27a567,0x7a5cc4][k%5],Math.cos(an)*rr,.85,Math.sin(an)*rr,-an)}
        const mm=new THREE.Mesh(new THREE.PlaneGeometry(4,1.4),signMesh(['CAROUSEL 3'],4,1.4,'#ffd23f','#171027').material);mm.position.set(cc.x,4.2,cc.z);scene.add(mm);EXT.vis.push((t,dt)=>{mm.rotation.y+=dt*.6})}}}
    for(const f of[.1884,.2837])for(const s of[-1,1])signAt(B,fi(f)-10,s*(hw+2.4),[f<.2?'METAL':'X-RAY','CHECK'],2.2,1.5,'#2f7dd1','#ffffff');
    gantryAt(B,E,fi(.62),['GATE 7','BOARDING NOW'],'#e2452f','#fff4de',{y:6,glow:0xffd23f});break}
  case'downtown-dash':{/* harbour: containers, a ship and a straddle crane beside the overpass; HARBOUR DROP gantry and lip */
    gantryAt(B,E,fi(.5774),['HARBOUR DROP','▼ 5 m'],'#2fa8ff','#ffffff',{y:7.4,glow:0xa8e2ff});lipBar(B,fi(.6203));
    for(const s of[-1,1])signAt(B,fi(.2562)-14,s*(hw+2.4),['TRAM','CROSSING'],2.4,1.5,'#ffd23f','#171027');
    {let side=1,P0=m2P(fi(.6),0),best=-1;for(const sd of[1,-1]){const q=m2P(fi(.6),sd*(hw+36));const fr=Math.min(free(q.x,q.z),free(q.x+14,q.z),free(q.x-14,q.z),free(q.x,q.z+14),free(q.x,q.z-14));if(fr>best){best=fr;side=sd}}
      const c=m2P(fi(.6),side*(hw+36)),ry=P0.ry;B.at(c.x,0,c.z,ry).box(16,6,62,0x1f3a6a,0,3,0).box(16.2,1.2,62.2,0xe2452f,0,.7,0).box(9,5,12,0xf6efe2,0,8.5,-20).box(2.4,6,2.4,0xffd23f,0,10,-12).box(2.8,.5,2.8,0x171027,0,13,-12);
      for(let k=0;k<3;k++)for(let j=0;j<4;j++)B.box(2.4,2.5,6,[0xe2452f,0x2f7dd1,0xf2a516,0x27a567][(k+j)%4],-4+k*4,7.2,-6+j*7);
      if(best>8){const w=new THREE.Mesh(new THREE.PlaneGeometry(90,110),new THREE.MeshLambertMaterial({color:lin(0x2f8fe0)}));w.rotation.x=-Math.PI/2;w.position.set(c.x,-.01,c.z);scene.add(w)}
      for(let j=0;j<5;j++){const q=m2P(fi(.55)+j*14,-side*(hw+16));if(free(q.x,q.z)<hw+10)continue;for(let k=0;k<3;k++)B.at(q.x,0,q.z,q.ry).box(2.4,2.5,6,[0xe2452f,0x2f7dd1,0xf2a516,0x27a567][(j+k)%4],(k-1)*2.5,1.25+((j+k)&1)*2.5,0)}}
    for(let i=fi(.39);i<fi(.43);i+=4)for(const s of[-1,1]){const P=m2P(i,s*(hw-.2));B.at(P.x,P.y,P.z,P.ry).cone(.4,.8,0xff7a1a,0,.4,0)}break}
  case'server-farm':{/* hard-drive platters: a spindle, a hub ring and a read/write head arm in each hairpin; signs for the aisles */
    const groups=[];for(const z of zs)if(z.kind==='conv'&&z.label==='platter'||z.kind==='conv'&&Math.abs(z.v)===4&&!groups.some(g=>Math.abs(g.a-z.a)<.002))groups.push(z);
    for(const z of groups){const a=fi(z.a),b=fi(z.b),m=Math.floor((a+b)/2),cc=fitCircle(TR.P[a],TR.P[m],TR.P[b]);if(!(cc.r>4&&cc.r<80)||free(cc.x,cc.z)<hw*.5)continue;
      const g=new THREE.Group(),rr=Math.max(2.5,cc.r-hw-1.2);g.position.set(cc.x,0,cc.z);add(g,gCyl(rr,rr,.3,28),M(0x2a3350),0,.18,0);add(g,gCyl(rr*.55,rr*.55,.32,28),M(0x3a4670),0,.2,0);add(g,gCyl(1.5,1.7,1.8,18),M(0xc9d2e4),0,1,0);add(g,gCyl(.9,.9,.3,18),MB(0x2de2e6),0,2,0);
      const arm=new THREE.Group();add(arm,gBox(rr+1,.35,.7),M(0xffd23f),(rr+1)/2,2.3,0);add(arm,gBox(.7,.5,1.1),MB(0xff3d9a),rr,2.2,0);g.add(arm);scene.add(g);const dirOf=laps=>laps.some(l=>inWin(z.lap,l))?1:-1,zr=groups.filter(q=>Math.abs(q.a-z.a)<.002);let ang=0;
      EXT.vis.push((t,dt,laps)=>{const ph=phaseOf(laps[0]),w=(ph===3?-1:1)*Math.abs(z.v)/Math.max(6,cc.r);ang+=w*dt;arm.rotation.y=ang})}
    for(const z of zs){if(z.label==='cold-aisle gust')windStreaks(EXT.zones.find(q=>q.kind==='side'),0xbfeaff);if(z.label==='cold-aisle gust')gantryAt(B,E,fi(z.a)-6,['COLD AISLE','BRRR'],'#2de2e6','#07031a',{y:6,glow:0x7fe0ff});if(z.label==='power surge')gantryAt(B,E,fi(z.a)-6,['POWER SURGE'],'#ffd23f','#171027',{y:6,glow:0xffd23f});if(z.label==='platter')signAt(B,fi(z.a)-12,hw+2.4,['PLATTER','ROTATES'],2.4,1.5,'#ff3d9a','#fff4de')}
    for(const h of def.haz||[])if(h.kind==='spin'&&h.lap==null)signAt(B,fi(h.f)-14,hw+2.4,['COOLING','FAN'],2.3,1.4,'#2de2e6','#07031a');break}
  case'topping-out':{/* tower crane, girder drop lip and signs, wet-cement warnings */
    gantryAt(B,E,fi(.4),['HOIST RAMP','▲ 4.5 m'],'#ff8a1f','#171027',{y:7.2,glow:0xffd23f});lipBar(B,fi(.5542)-1);gantryAt(B,E,fi(.5401),['GIRDER DROP'],'#ff4d6d','#fff4de',{y:8,glow:0xff7a8a});
    for(const s of[-1,1]){signAt(B,fi(.3101)-6,s*(hw+2.4),['WET','CEMENT'],2.4,1.5,'#ffd23f','#171027');signAt(B,fi(.4705)-14,s*(hw+2.4),['SWINGING','LOAD'],2.4,1.5,'#ff8a1f','#171027')}
    {let side=1,best=-1;for(const sd of[1,-1]){const q=m2P(fi(.12),sd*(hw+16));const fr=free(q.x,q.z);if(fr>best){best=fr;side=sd}}const c=m2P(fi(.12),side*(hw+16));
      B.at(c.x,0,c.z,0);for(const a of[-1,1])for(const b of[-1,1])B.box(.7,62,.7,0xf2a516,a*2,31,b*2);for(let h=0;h<14;h++)B.box(4.2,.3,.3,0xf2a516,0,3+h*4.4,2).box(4.2,.3,.3,0xf2a516,0,3+h*4.4,-2).box(.3,.3,4.2,0xf2a516,2,3+h*4.4,0).box(.3,.3,4.2,0xf2a516,-2,3+h*4.4,0);
      B.box(5,3,5,0xf2a516,0,63,0).box(3,3,3,0x2b3140,0,66.5,0);const jib=new THREE.Group();jib.position.set(c.x,66,c.z);const jm=new Batch().opt({ao:1});jm.at(0,0,0,0).box(60,1.4,1.6,0xf2a516,16,0,0).box(8,2.6,3,0x59606e,-18,-.6,0).box(.3,10,.3,0x171027,34,-6,0).box(1.5,1.3,1.5,0xffd23f,34,-12,0);const jmesh=jm.mesh(false,.8,0,null);if(jmesh){jib.add(jmesh);scene.add(jib);EXT.vis.push((t,dt)=>{jib.rotation.y=.8+Math.sin(t*.12)*.9})}
      E.at(c.x,66,c.z,0).box(.8,.8,.8,0xff3b3b,0,4,0)}break}
  case'lunar-lunchbreak':{/* mega ramp: a lit launch arch and runway, landing rings 60 m on, a big Earth in the sky */
    gantryAt(B,E,fi(.0368)-9,['MEGA RAMP'],'#ff9a3c','#171027',{y:7,glow:0xffc89a});
    for(const rf of[.0368,.3034]){const r0=fi(rf);for(let k=-6;k<=0;k++){for(const s of[-1,1]){const P=m2P(r0+k*3,s*(hw-.5));E.at(P.x,P.y,P.z,P.ry).box(.4,.12,.4,k&1?0xffd23f:0xff3d5a,0,.12,0)}}
      const L=m2P(r0+Math.round(62/TR.sp),0);B.at(L.x,L.y,L.z,L.ry);for(let k=1;k<=3;k++)B.cyl(hw*(.35+k*.2),.05,[0xff9a3c,0xf2efe9,0xff9a3c][k-1],0,.03*k,0);E.at(L.x,L.y,L.z,L.ry).box(hw*1.8,.06,.5,0xffd23f,0,.2,0);signAt(B,r0+Math.round(52/TR.sp),hw+2.4,['LAND','▼ HERE'],2.2,1.4,'#ff9a3c','#171027')}
    {const ge=new THREE.Mesh(new THREE.SphereGeometry(95,28,20),new THREE.MeshBasicMaterial({map:ctex(256,128,(g,w,h)=>{g.fillStyle='#2f7dd1';g.fillRect(0,0,w,h);g.fillStyle='#3fae5c';const r=rng(5);for(let i=0;i<9;i++){g.beginPath();g.ellipse(r()*w,h*.2+r()*h*.6,16+r()*26,8+r()*14,r()*3,0,7);g.fill()}g.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<8;i++){g.beginPath();g.ellipse(r()*w,r()*h,20+r()*20,4+r()*5,r(),0,7);g.fill()}}),fog:false}));ge.position.set(bb.minX-320,260,bb.minZ-420);scene.add(ge);EXT.vis.push((t,dt)=>{ge.rotation.y+=dt*.02})}
    for(const h of def.haz||[])if(h.label==='meteor')for(const s of[-1,1])signAt(B,fi(h.f)-16,s*(hw+2.4),['METEOR','SHOWER'],2.3,1.5,'#ff5a2a','#fff4de');break}
  case'cloud-nine-skyway':{/* chevrons and NO RAILS boards before every railless stretch, gap gantry, wind streaks */
    for(let i=0;i<N;i++){const nx=(i+1)%N;if(TR.rail[i]&&!TR.rail[nx]){for(const s of[-1,1])for(const bk of[8,18]){const P=m2P(i-bk,s*(hw+1.6));const m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.9),new THREE.MeshBasicMaterial({map:boardTex('chev',bk>10?2:3,false,'#ffd23f'),side:THREE.DoubleSide}));m.position.set(P.x,P.y+1.8,P.z);m.rotation.y=P.ry+Math.PI;scene.add(m);B.at(P.x,P.y,P.z,P.ry).box(.18,1.8,.18,0x171027,0,.9,0)}
      signAt(B,i-28,hw+2.2,['NO RAILS','AHEAD'],2.4,1.5,'#ff4d6d','#fff4de')}}
    gantryAt(B,E,fi(.0766)-12,['MIND THE GAP'],'#7dffd9','#0a0722',{y:6.4,glow:0x7dffd9});
    for(const z of EXT.zones)if(z.kind==='side')windStreaks(z,0xd9e8ff);
    for(const h of def.haz||[])if(h.kind==='impact')for(const s of[-1,1])signAt(B,fi(h.f)-16,s*(hw+2),['STORM','LIGHTNING'],2.3,1.5,'#6a58c8','#ffffff');break}
  }}

/* ===================================================================================================================
   0.13.0-beta TRACK MECHANICS ART (logic and data live in ext.js). Called from buildWorld after m2Build, so EXT.vis is fresh.
   Bounce pads, launch cannons, collapsing panels, tunnels, weather, crowds, split-route signs. Flat toon colours, ink rims, comic words from VFX.
   =================================================================================================================== */
const _wxCss=(()=>{const st=document.createElement('style');st.textContent='.wxrain{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:3;display:none;opacity:.55;background:repeating-linear-gradient(104deg,rgba(0,0,0,0) 0 22px,rgba(225,240,255,.34) 22px 24px,rgba(0,0,0,0) 24px 61px),repeating-linear-gradient(98deg,rgba(0,0,0,0) 0 47px,rgba(225,240,255,.22) 47px 48.5px,rgba(0,0,0,0) 48.5px 97px);background-size:140px 260px,190px 330px;animation:wxr .42s linear infinite}.wxrain.lo{opacity:.4;background-size:170px 300px,230px 380px}@keyframes wxr{from{background-position:0 0,0 0}to{background-position:-48px 260px,-62px 330px}}body.rm .wxrain{animation:none;opacity:.22}';document.head.append(st);return 1})();
let _wxEl=null;
function wxOverlay(show,lo){if(!_wxEl){_wxEl=document.createElement('div');_wxEl.className='wxrain';document.body.append(_wxEl)}_wxEl.classList.toggle('lo',!!lo);const d=show?'block':'none';if(_wxEl.style.display!==d)_wxEl.style.display=d}
const flashOk=()=>{const o=SAVE.opt;return !o.rm&&(typeof A11Y==='undefined'||A11Y.flash()>.4)};/* false when the player asked for reduced flashing / motion: warnings stay steady instead of blinking */
const trkSign=(B,i,lat,l,bg,fg,w)=>signAt(B,i,lat,l,w||2.3,1.5,bg,fg);

function m4Build(def,th,B,E,R,free,bb,BS){const N=TR.N,hw=TR.hw,fi=f=>Math.floor(f*N)%N,hi=!!SAVE.opt.gfx,sp=TR.sp;
  /* ------------------------------ BOUNCE PADS: a springy mint pad on a coil; it squashes under a kart, pops back, and says BOING ------------------------------ */
  if(EXT.bounce.length){const padTx=ctex(128,128,(g,w,h)=>{g.fillStyle='#171027';g.beginPath();g.arc(64,64,62,0,7);g.fill();g.fillStyle='#7dffd9';g.beginPath();g.arc(64,64,54,0,7);g.fill();g.fillStyle='#fff4de';g.beginPath();g.arc(64,64,40,0,7);g.fill();
      for(let y=0;y<2;y++){const yy=62+y*22;g.lineJoin='round';for(const [lw,c] of [[16,'#171027'],[8,'#ff4d9a']]){g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.moveTo(34,yy);g.lineTo(64,yy-24);g.lineTo(94,yy);g.stroke()}}});
    const topM=new THREE.MeshBasicMaterial({map:padTx}),inkM=M(0x171027),coilM=[M(0xffffff),M(0x2fd6b4)],rimM=M(0x2fd6b4);
    for(const b of EXT.bounce){const g=new THREE.Group();g.position.set(b.x,b.h,b.z);g.rotation.y=b.ry;scene.add(g);
      add(g,gCyl(2.35,2.45,.3,22),inkM,0,.15,0);add(g,gCyl(1.9,2.0,.12,22),rimM,0,.34,0);
      const coil=new THREE.Group();coil.position.y=.4;g.add(coil);for(let k=0;k<4;k++)add(coil,gCyl(1.0,1.0,.16,14),coilM[k&1],0,.15+k*.2,0);
      const top=new THREE.Group();top.position.y=1.2;g.add(top);add(top,gCyl(2.1,2.1,.34,22),inkM,0,0,0);add(top,gCyl(1.95,1.95,.2,22),rimM,0,.1,0);
      const face=new THREE.Mesh(new THREE.CircleGeometry(1.85,24),topM);face.rotation.x=-Math.PI/2;face.position.y=.215;top.add(face);b.top=top;b.coil=coil;b.sq=0;b.v=0;{const rg=new THREE.Mesh(new THREE.RingGeometry(2.5,3.1,28),new THREE.MeshBasicMaterial({color:0xfff4de,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));rg.rotation.x=-Math.PI/2;rg.position.y=.5;rg.visible=false;g.add(rg);b.ring=rg}
      E.at(b.x,b.h,b.z,0).cyl(2.55,.04,0x7dffd9,0,.05,0)}
    for(const i of new Set(EXT.bounce.map(b=>b.i)))for(const s of[-1,1])trkSign(B,(i-20+N)%N,s*(hw+2.4),['BOUNCE','PADS'],'#7dffd9','#171027');
    EXT.vis.push((t,dt)=>{for(const b of EXT.bounce){let press=0;for(const k of karts){if(k.gone||!k.grounded)continue;const dx=k.x-b.x,dz=k.z-b.z;if(dx*dx+dz*dz<b.r*b.r&&Math.abs((k.gH||0)-b.h)<2.5)press=1}
      const ts=raceT-b.t0;if(ts>=0&&ts<1.1){b.sq=Math.exp(-3.6*ts)*Math.cos(13*ts)*1.15}else b.sq+= ((press)-b.sq)*Math.min(1,dt*14);/* readable: a deep squash on contact, then an overshoot well above rest height, a growing ring and a springy coil */
      const q=b.sq;b.top.position.y=1.2-.95*Math.max(0,q)+(q<0?-q*.9:0);b.coil.scale.y=Math.max(.15,1-.85*Math.max(0,q)+(q<0?-q*1.1:0));b.top.scale.set(1+.3*Math.max(0,q)-(q<0?.12*-q:0),1,1+.3*Math.max(0,q)-(q<0?.12*-q:0));
      if(b.ring){const on=ts>=0&&ts<.7;b.ring.visible=on;if(on){const u=ts/.7;b.ring.scale.setScalar(1+u*1.5);b.ring.material.opacity=.85*(1-u)}}}})}
  /* ------------------------------ LAUNCH CANNONS: hoop tube at the muzzle, glowing arc markers, a landing target; the kart is carried on a fixed arc (ext.js cannonTick) ------------------------------ */
  for(const c of EXT.cannon){const col=parseInt(c.col.slice(1),16),R0=c.w+.9,seg=9,hoops=hi?4:3,P0=m2P(c.i0,c.lat);
    for(let h=0;h<hoops;h++){const zb=-.8-h*2.1;B.at(P0.x,P0.y,P0.z,P0.ry);for(let q=0;q<seg;q++){const a=(q+.5)/seg*Math.PI,L=2*R0*Math.sin(Math.PI/(2*seg))+.15;B.box(.55,L,.9,h&1?0xf4f4f8:col,Math.cos(a)*R0,Math.sin(a)*R0,zb,0,0,a)}
      for(const s of[-1,1])B.box(.7,.5,1.1,0x171027,s*R0,.25,zb)}
    for(const s of[-1,1])E.at(P0.x,P0.y,P0.z,P0.ry).box(.2,.12,hoops*2.1,col,s*(R0-.5),.1,-hoops)/* floor lights run into the tube */;
    E.at(P0.x,P0.y,P0.z,P0.ry).box(R0*2,.14,.3,0xffd23f,0,R0+.3,-.8);
    /* a chunky barrel beside the road, aimed up the flight path, so it reads as a cannon from far away */
    {const sd=c.lat>=0?1:-1,Q=m2P(c.i0-4,sd*(hw+4.2));B.at(Q.x,Q.y,Q.z,Q.ry).cyl(1.5,7,col,0,2.4,.8,.75,0).cyl(1.62,.7,0x171027,0,4.7,3.6,.75,0).cyl(1.7,.5,0xffd23f,0,3.4,2.2,.75,0).box(3.4,1.2,3.4,0x2b3140,0,.6,-1.2).cyl(1.15,.5,0x171027,-1.8,1.1,-1.2,0,Math.PI/2).cyl(1.15,.5,0x171027,1.8,1.1,-1.2,0,Math.PI/2)}
    gantryAt(B,E,(c.i0-16+N)%N,[c.label],c.col,'#171027',{y:6.8,glow:col});for(const s of[-1,1])trkSign(B,(c.i0-30+N)%N,s*(hw+2.4),['CANNON','AHEAD'],'#ffd23f','#171027',2.4);
    /* flight markers: ten glowing blocks on the exact arc, then a landing target on the road */
    for(let q=1;q<=9;q++){const u=q/10,p=pAtF(c.i0+c.D*u),lat=c.lat+(c.lat1-c.lat)*smooth01(u*1.6);E.at(p.x+p.nx*lat,p.y+.2+4*c.h*u*(1-u)+1.3,p.z+p.nz*lat,Math.atan2(p.tx,p.tz)).box(.7,.7,.7,q&1?col:0xffffff,0,0,0,0,.6,.6)}
    {const L=m2P(c.i1,c.lat1),tg=ctex(128,128,(g)=>{g.lineWidth=14;for(const [r,cc] of [[54,'#171027'],[54,c.col],[34,'#171027'],[34,'#fff4de'],[14,'#171027']]){g.strokeStyle=cc;g.lineWidth=cc==='#171027'?16:8;g.beginPath();g.arc(64,64,r,0,7);g.stroke()}g.fillStyle=c.col;g.beginPath();g.arc(64,64,8,0,7);g.fill()});
      const m=new THREE.Mesh(new THREE.PlaneGeometry(c.w*2.2,c.w*2.2),new THREE.MeshBasicMaterial({map:tg,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}));m.rotation.x=-Math.PI/2;m.position.set(L.x,L.y+.07,L.z);m.rotation.z=-L.ry;scene.add(m);
      trkSign(B,c.i1+8,hw+2.4,['LAND','▼ HERE'],c.col,'#171027',2.2)}
  }
  /* ------------------------------ COLLAPSING PANELS: instanced tiles, warning flash, drop and return, all from the shared clock ------------------------------ */
  for(const pf of EXT.pf){const rl=pf.rs*sp,cnt=pf.rows*pf.lanes,tx=ctex(128,128,(g,w,h)=>{g.fillStyle='#171027';g.fillRect(0,0,w,h);const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#e9f6ff');gr.addColorStop(1,'#a9d4f2');g.fillStyle=gr;g.fillRect(8,8,w-16,h-16);
        g.fillStyle='#ffd23f';for(let x=-h;x<w+h;x+=24){g.beginPath();g.moveTo(x,8);g.lineTo(x+12,8);g.lineTo(x+12-10,22);g.lineTo(x-10,22);g.closePath();g.fill()}
        g.strokeStyle='#171027';g.lineWidth=5;g.strokeRect(8,8,w-16,h-16);g.beginPath();g.moveTo(w/2,34);g.lineTo(w/2,h-24);g.stroke();for(const [x,y] of[[22,36],[w-22,36],[22,h-22],[w-22,h-22]]){g.fillStyle='#171027';g.beginPath();g.arc(x,y,5,0,7);g.fill()}}),
      mat=hi?new THREE.MeshStandardMaterial({map:tx,roughness:.55,metalness:.1}):new THREE.MeshLambertMaterial({map:tx}),im=new THREE.InstancedMesh(new THREE.BoxGeometry(pf.lw-.16,.7,rl-.16),mat,cnt);
    im.frustumCulled=false;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(im);pf.im=im;pf.prev=new Uint8Array(cnt);const dm=new THREE.Object3D(),col=new THREE.Color(),cW=new THREE.Color(1,1,1),cO=new THREE.Color(1,.5,.18),cR=new THREE.Color(1,.2,.2);
    const place=(r)=>pAtF(pf.ia+(r+.5)*pf.rs);
    for(let q=0;q<cnt;q++)im.setColorAt(q,cW);
    gantryAt(B,E,(pf.ia-18+N)%N,[pf.label||'TILE WALK'],'#ff9a3c','#171027',{y:6.6,glow:0xffc89a});for(const s of[-1,1])trkSign(B,(pf.ia-34+N)%N,s*(hw+2),['TILES','DROP'],'#ff4d6d','#fff4de',2.2);
    EXT.vis.push((t,dt,laps)=>{const ph=phaseOf(laps[0]),flash=flashOk(),blink=Math.floor(t*9)%2,cam=views[0]&&views[0].kart,cp=cam?cam:null;let q=0;
      for(let r=0;r<pf.rows;r++){const p=place(r),ry=Math.atan2(p.tx,p.tz);for(let c=0;c<pf.lanes;c++,q++){const u=tileU(pf,r,c,t),gone=u<pf.duty[ph-1],warn=!gone&&u>1-pf.warn/pf.period,lat=-hw+(c+.5)*pf.lw;
          let y=p.y-.35+.012,rx=0,rz=0,sc=1;
          if(gone){const tg=u*pf.period;y-=.5*30*tg*tg;rx=tg*(c%2?1.4:-1.1);rz=tg*(r%2?.9:-.7);if(y<p.y-30)sc=.001;if(pf.prev[q]!==1){pf.prev[q]=1;if(cp&&typeof VFX!=='undefined'&&Math.abs(cp.mi-(pf.ia+r*pf.rs))<26){VFX.puff(p.x+p.nx*lat,p.y+.3,p.z+p.nz*lat,0,2.2,0,1.5,0xdfeaf6);VFX.puff(p.x+p.nx*lat,p.y+.2,p.z+p.nz*lat,1.5,1.5,1,1.1,0xdfeaf6)}}}
          else{pf.prev[q]=0;const ret=(u-pf.duty[ph-1])*pf.period;if(ret<.25)sc=.55+ret/.25*.45}
          dm.position.set(p.x+p.nx*lat,y,p.z+p.nz*lat);dm.rotation.set(rx,ry,rz,'YXZ');dm.scale.set(sc,sc,sc);dm.updateMatrix();im.setMatrixAt(q,dm.matrix);
          im.setColorAt(q,warn?(flash?(blink?cO:cW):cO):(gone?cR:cW))}}
      im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true})}
  /* ------------------------------ TUNNELS: concrete roof and walls, strip lights, lamps in the roof; the scene light dims while the kart is inside ------------------------------ */
  if(EXT.tun.length){const hemi=scene.children.find(o=>o.isHemisphereLight),h0=hemi?hemi.intensity:1,s0=sun?sun.intensity:1;
    for(const t of EXT.tun){const step=hi?3:4,rf=t.roof,wallC=0x6b7490,roofC=0x4b5270/*REL: tunnel walls were near-black*/;
      for(let i=t.ia;i<=t.ib;i+=step){const P=m2P(i,0);B.at(P.x,P.y,P.z,P.ry).box(hw*2+3.6,.55,sp*step+.1,roofC,0,rf,0);for(const s of[-1,1])B.box(.8,rf,sp*step+.1,wallC,s*(hw+1.35),rf/2,0);
        if(((i-t.ia)/step)%2===0){E.at(P.x,P.y,P.z,P.ry).box(.55,.14,sp*step*.7,t.col,-hw*.5,rf-.34,0).box(.55,.14,sp*step*.7,t.col,hw*.5,rf-.34,0);for(const s of[-1,1])E.box(.18,.18,sp*step*.8,0xffffff,s*(hw+.9),1.3,0)}}
      for(const [i,dir] of[[t.ia,1],[t.ib,-1]]){const P=m2P(i,0);B.at(P.x,P.y,P.z,P.ry).box(hw*2+4.6,1.5,1.4,0x171027,0,rf+.8,0).box(hw*2+4.8,.5,1.5,0xffd23f,0,rf+1.35,0).box(1.4,rf+1.6,1.6,0x171027,-(hw+1.8),(rf+1.6)/2,0).box(1.4,rf+1.6,1.6,0x171027,hw+1.8,(rf+1.6)/2,0);E.at(P.x,P.y,P.z,P.ry).box(hw*2+3,.16,.18,t.col,0,rf-.1,dir*.9)}
      gantryAt(B,E,(t.ia-20+N)%N,[t.label],'#' + t.col.toString(16).padStart(6,'0'),'#171027',{y:6.6,glow:t.col});
      t.dark=0}
    EXT.vis.push((t,dt)=>{const k=views[0]&&views[0].kart;let tg=0;if(k){for(const tn of EXT.tun){if(k.mi>=tn.ia&&k.mi<=tn.ib)tg=Math.max(tg,smooth01(Math.min((k.mi-tn.ia)/9,(tn.ib-k.mi)/9,1)))}}
      EXT.tdark=(EXT.tdark||0)+(tg-(EXT.tdark||0))*Math.min(1,dt*6);const d=EXT.tdark;if(hemi)hemi.intensity=h0*(1-.32*d);if(sun)sun.intensity=s0*(1-.55*d)})}
  /* ------------------------------ SPLIT ROUTE signs ------------------------------ */
  if(EXT.split){const S=TR.S,a=S.a,sp4=S.P[Math.min(4,S.P.length-1)],sd=((sp4.x-TR.P[a].x)*TR.Nn[a].x+(sp4.z-TR.P[a].z)*TR.Nn[a].z)>0?1:-1;
    trkSign(B,(a-30+N)%N,-sd*(hw+2.4),['WEST','ALLEY'],'#ffd23f','#171027',2.4);trkSign(B,(a-30+N)%N,sd*(hw+2.4),['EAST','ALLEY'],'#2fa8ff','#ffffff',2.4);gantryAt(B,E,(a-3+N)%N,['ROUTE SPLIT','TWO ALLEYS'],'#ff4d6d','#fff4de',{y:6.9,h:2.4,glow:0xff7a8a});
    const b2=S.b;gantryAt(B,E,(b2+10)%N,['ALLEYS MEET'],'#7dffd9','#0a0722',{y:6.4,glow:0x7dffd9});
    /* a boost pad on the east alley too, so both routes hold the same reward */
    if(def.pads&&def.pads.length){const j=Math.floor(S.P.length*.62),q=S.P[j];const m=new THREE.Mesh(new THREE.PlaneGeometry(3.6,6),new THREE.MeshBasicMaterial({map:TR.padTex}));m.rotation.x=-Math.PI/2;const g=new THREE.Group();g.add(m);g.position.set(q.x,.04+S.H[j],q.z);g.rotation.y=Math.atan2(S.T[j].x,S.T[j].z)+Math.PI;scene.add(g);pads.push({x:q.x,z:q.z,h:S.H[j],tx:S.T[j].x,tz:S.T[j].z/*HIT*/})}}
  /* ------------------------------ WEATHER: rain (screen streaks, 3D lines, splashes, puddles) ------------------------------ */
  const wx=EXT.wx;if(wx&&wx.rain){const n=hi?150:0,W={n},vp=[];let ln=null;
    if(n){const g=new THREE.BufferGeometry(),pa=new Float32Array(n*6);g.setAttribute('position',new THREE.BufferAttribute(pa,3));ln=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xdff0ff,transparent:true,opacity:.5,depthWrite:false,fog:false}));ln.frustumCulled=false;ln.renderOrder=31;scene.add(ln);
      const Rr=rng(41);for(let i=0;i<n;i++)vp.push({x:(Rr()-.5)*40,y:Rr()*16,z:(Rr()-.5)*40,s:26+Rr()*10})}
    /* puddles: one instanced mesh of flat blue ellipses on the road, with a splash when a kart drives through */
    const pud=[],Rp=rng(97),pn=hi?8:5,pt=ctex(64,64,(g)=>{g.fillStyle='rgba(60,140,220,.62)';g.beginPath();g.ellipse(32,32,29,22,0,0,7);g.fill();g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=3;g.beginPath();g.ellipse(32,32,20,13,0,.3,2.6);g.stroke();g.strokeStyle='#171027';g.lineWidth=3;g.beginPath();g.ellipse(32,32,29,22,0,0,7);g.stroke()});
    const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:pt,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),pn),dm=new THREE.Object3D();
    for(let q=0;q<pn;q++){let i=0,tries=0;do{i=Math.floor(Rp()*N);tries++}while(tries<50&&(i<14||i>N-14||TR.H[i]>.3||(def.ramps||[]).some(r=>Math.abs(r*N-i)<14)||EXT.zones.some(z=>i>=z.ia-5&&i<=z.ib+5)||EXT.pf.some(p=>i>=p.ia-5&&i<=p.ib+5)||EXT.tun.some(t=>i>=t.ia-8&&i<=t.ib+8)||EXT.cannon.some(c=>i>=c.i0-6&&i<=c.i1+6)));
      const lat=(Rp()*2-1)*(hw-3),P=m2P(i,lat),w=3.4+Rp()*2.2,d=2.4+Rp()*1.2;pud.push({x:P.x,z:P.z,y:P.y,r:Math.min(w,d)*.5+.5,i});dm.position.set(P.x,P.y+.06,P.z);dm.rotation.set(-Math.PI/2,0,-P.ry,'XYZ');dm.scale.set(w,d,1);dm.updateMatrix();im.setMatrixAt(q,dm.matrix)}
    im.frustumCulled=false;scene.add(im);let sa=0;const lo=!hi;
    EXT.vis.push((t,dt,laps)=>{const on=laps.some(l=>inWin(wx.rain,l))&&(state==='race'||state==='done'),cam=views[0]&&views[0].cam;im.visible=on;wxOverlay(on&&views.length===1,lo);if(ln)ln.visible=on&&!!cam;if(!on)return;
      if(ln&&cam){const pa=ln.geometry.attributes.position.array,cx=cam.position.x,cy=cam.position.y,cz=cam.position.z;for(let i=0;i<n;i++){const p=vp[i];p.y-=p.s*dt;if(p.y<-3)p.y+=16;const x=cx+p.x,y=cy-3+p.y,z=cz+p.z;pa[i*6]=x;pa[i*6+1]=y;pa[i*6+2]=z;pa[i*6+3]=x+.18;pa[i*6+4]=y+1.5;pa[i*6+5]=z+.1}ln.geometry.attributes.position.needsUpdate=true}
      sa-=dt;const every=hi?.1:.26;
      if(typeof VFX!=='undefined')for(const k of karts){if(k.gone||!k.grounded||k.speed<9||k.onShort)continue;const near=k.view||(cam&&Math.abs(k.x-cam.position.x)+Math.abs(k.z-cam.position.z)<36&&hi);if(!near)continue;
        if(sa<=0){const fx=Math.sin(k.h),fz=Math.cos(k.h);VFX.puff(k.x-fx*1.1,.25,k.z-fz*1.1,-k.vx*.05+(Math.random()-.5)*2,1.6,-k.vz*.05+(Math.random()-.5)*2,.8,0xb9dcf6)}
        for(const p of pud){const dx=k.x-p.x,dz=k.z-p.z;if(dx*dx+dz*dz<p.r*p.r&&raceT-(k['pw'+p.i]||-9)>.8){k['pw'+p.i]=raceT;VFX.burst(k.x,.4,k.z,hi?8:4,[0xb9dcf6,0xffffff,0x6fb8f2],6,.6);VFX.puff(k.x,.3,k.z,0,2.4,0,1.6,0xcfe6f8)}}}
      if(sa<=0)sa=every})}
  /* ------------------------------ CROWDS: low-poly spectators on bleachers (batched, two poses x two groups), cheering when karts pass ------------------------------ */
  if(def.crowd&&def.crowd.length){const SK=[0xf1c8a0,0xd9a273,0xa8754a,0x7a4e2e,0xf6d7b8],SH=[0xe2452f,0x2f7dd1,0xf2a516,0x27a567,0x7a5cc4,0xe86aa6,0x2fc4c4,0xf4f4f4,0xff8a1f],HR=[0x171027,0x3a2a1a,0x7a4a22,0xd9a23a,0x8a8a98];
    const moon=def.theme==='moon',alien=moon?[0x7dffa8,0xb9a0ff,0xffd05a]:null,mat=VM(.9,0),clusters=[],step=hi?1.35:2.1,rowsN=hi?3:2,Rc=rng(555);
    def.crowd.forEach((cw,ci)=>{const sides=cw.side?[cw.side]:[-1,1];if(def.crowd.length>1&&hi===false&&ci>0)return;const i0=fi(cw.f),cl={x:0,z:0,i:i0,meshes:[],cheer:0,idle:Rc()*5,groups:2};let px=0,pz=0,cnt=0;
      const bt=[[new Batch(0).opt({ao:.8,jit:.12}),new Batch(0).opt({ao:.8,jit:.12})],[new Batch(0).opt({ao:.8,jit:.12}),new Batch(0).opt({ao:.8,jit:.12})]],bs=new Batch(0).opt({ao:.7,jit:.05});/* [group][pose]; bs = the bleachers (always shown) */
      for(const sd of sides){const c0=m2P(i0,sd*(hw+4));
        for(let r=0;r<rowsN;r++){const lat=sd*(hw+4.2+r*2.1),rh=(r+1)*.55,len=hi?26:22;
          /* bleacher step */
          const mid=m2P(i0,lat);if(free(mid.x,mid.z)<hw+2.6)continue;
          const stepB=bs;stepB.at(mid.x,mid.y,mid.z,mid.ry).box(2.1,rh,len+1,0x59606e,0,rh/2,0).box(2.14,.12,len+1.04,r&1?0xffd23f:0xe8e3d4,0,rh+.02,0);
          if(r===0){const e=m2P(i0,sd*(hw+3.1));stepB.at(e.x,e.y,e.z,e.ry).box(.14,1.1,len+1,0xffd23f,0,.7,0).box(.16,.16,len+1,0x171027,0,1.2,0)}
          const nsp=Math.floor(len/step);for(let q=0;q<nsp;q++){const al=(q-(nsp-1)/2)*step+(Rc()-.5)*.3,P=m2P(i0+al/sp,lat+(Rc()-.5)*.4),skin=moon?alien[Math.floor(Rc()*3)]:SK[Math.floor(Rc()*SK.length)],sh=moon?[0xff5a2a,0xf4f4f8,0x2f7dd1][q%3]:SH[Math.floor(Rc()*SH.length)],hr=HR[Math.floor(Rc()*HR.length)],gi=(q+r)&1,ry=Math.atan2(-sd*TR.Nn[P.i].x,-sd*TR.Nn[P.i].z),y0=rh+.02,sc=.92+Rc()*.2;
            for(let pose=0;pose<2;pose++){const b=bt[gi][pose];b.at(P.x,P.y+y0,P.z,ry).box(.62*sc,.9*sc,.34*sc,sh,0,.55*sc,0).box(.36*sc,.36*sc,.34*sc,skin,0,1.2*sc,0);
              if(hi||pose===0)b.box(.4*sc,.14*sc,.38*sc,moon?skin:hr,0,1.42*sc,-.01);
              if(pose===0){b.box(.14,.6*sc,.16,sh,-.4*sc,.58*sc,0).box(.14,.6*sc,.16,sh,.4*sc,.58*sc,0)}
              else{b.box(.14,.62*sc,.16,sh,-.46*sc,1.12*sc,0,0,0,.45).box(.14,.62*sc,.16,sh,.46*sc,1.12*sc,0,0,0,-.45);if(hi&&q%5===0)b.box(.34,.2,.06,0xffd23f,.55*sc,1.55*sc,0)}}
            cnt++}}
        px+=c0.x;pz+=c0.z}
      if(!cnt)return;cl.x=px/sides.length;cl.z=pz/sides.length;{const m=bs.mesh(false,.85,0,mat);if(m){m.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=hi}});scene.add(m)}}
      for(let g=0;g<2;g++){cl.meshes.push([]);for(let p=0;p<2;p++){const m=bt[g][p].mesh(false,.9,0,mat);if(m){m.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=hi}});m.visible=p===0;scene.add(m);cl.meshes[g].push(m)}else cl.meshes[g].push(null)}}
      clusters.push(cl)});
    EXT.vis.push((t,dt)=>{const wt=performance.now()/1000;for(const cl of clusters){let near=false;for(const k of karts){if(k.gone)continue;const dx=k.x-cl.x,dz=k.z-cl.z;if(dx*dx+dz*dz<26*26){near=true;if(dx*dx+dz*dz<14*14&&k.speed>6){if(cl.cheer<=.2&&k.view&&typeof VFX!=='undefined'&&hi)VFX.burst(cl.x,3.4,cl.z,6,[0xffd23f,0xff4d9a,0x7dffd9,0xffffff],5,.8);cl.cheer=1.6}}}
        if(cl.cheer>0)cl.cheer-=dt;const ch=cl.cheer>0,f=ch?4.2:.55;for(let g=0;g<2;g++){const m=cl.meshes[g];if(!m[0])continue;const up=ch?Math.floor(wt*f+g*.5+cl.idle)%2===0:(Math.floor(wt*f+cl.idle+g*1.7)%7===0);m[0].visible=!up;if(m[1])m[1].visible=up}}})}
}

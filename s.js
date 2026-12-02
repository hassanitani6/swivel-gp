'use strict';
/* ===== Swivel GP — style layer: cel-shaded toon materials, rim light, coloured shadow ramps, ink hulls =====
   Loaded right after three.js. Every MeshStandardMaterial / MeshLambertMaterial the game creates is turned into a
   MeshToonMaterial with one shared 3-band gradient ramp (per-track coloured shadows) plus a fresnel rim light, so the
   whole game gets one look without touching each call site. */
const TOON={
  U:{rim:{value:new THREE.Color(.5,.6,.9)},rimK:{value:.5},hullK:{value:.004},hullMin:{value:.006},hullMax:{value:.075},ink:{value:new THREE.Color(.012,.008,.03)}},
  ramp:null,_rd:null,
  px:2.4,                                   /* ink line weight in screen pixels (constant at gameplay distance) */
  /* band lightness 0..1 for [shadow, mid, lit] and the colour the shadow/mid bands are tinted toward */
  setTheme(o){
    const d=this._rd,t=this.ramp;if(!d)return;
    const sh=new THREE.Color(o.shadow==null?0x5a4a9a:o.shadow),mi=new THREE.Color(o.mid==null?0x9a90c8:o.mid),w=new THREE.Color(1,1,1);
    /* ramp values are multiplied into the light: tinted dark band = coloured shadow */
    const bands=[sh.clone().lerp(w,o.shLift==null?.0:o.shLift).multiplyScalar(o.shK==null?.62:o.shK),mi.clone().lerp(w,.55).multiplyScalar(o.miK==null?.9:o.miK),w.clone()];
    bands.forEach((c,i)=>{d[i*4]=Math.round(Math.min(1,c.r)*255);d[i*4+1]=Math.round(Math.min(1,c.g)*255);d[i*4+2]=Math.round(Math.min(1,c.b)*255);d[i*4+3]=255});
    t.needsUpdate=true;
    this.U.rim.value.set(o.rim==null?0x8fb0ff:o.rim).convertSRGBToLinear();this.U.rimK.value=o.rimK==null?.5:o.rimK;
    this.U.ink.value.set(o.ink==null?0x120a24:o.ink).convertSRGBToLinear();
  },
  /* the shader patch shared by every toon material (same function => same compiled program) */
  patch(shader){
    shader.uniforms.uRim=TOON.U.rim;shader.uniforms.uRimK=TOON.U.rimK;
    shader.fragmentShader=shader.fragmentShader.replace('uniform vec3 emissive;','uniform vec3 emissive;uniform vec3 uRim;uniform float uRimK;')
      .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
        'float rimD=1.0-saturate(dot(normalize(vViewPosition),normal));float rimA=smoothstep(.58,.8,rimD)*uRimK;outgoingLight=mix(outgoingLight,outgoingLight+uRim*.85,rimA);gl_FragColor = vec4( outgoingLight, diffuseColor.a );');
  },
  /* position-welded smooth normals so inverted hulls do not split open along hard edges */
  smoothGeo(src,noDec){
    const g=src.clone(),pa=g.attributes.position,na=g.attributes.normal;if(!na)return g;
    const key=i=>Math.round(pa.getX(i)*400)+','+Math.round(pa.getY(i)*400)+','+Math.round(pa.getZ(i)*400),acc=new Map();
    for(let i=0;i<pa.count;i++){const k=key(i);let a=acc.get(k);if(!a){a=[0,0,0];acc.set(k,a)}a[0]+=na.getX(i);a[1]+=na.getY(i);a[2]+=na.getZ(i)}
    const out=new Float32Array(pa.count*3);
    for(let i=0;i<pa.count;i++){const a=acc.get(key(i)),l=Math.hypot(a[0],a[1],a[2])||1;out[i*3]=a[0]/l;out[i*3+1]=a[1]/l;out[i*3+2]=a[2]/l}
    g.setAttribute('normal',new THREE.BufferAttribute(out,3));g.userData.hullGeo=1;return noDec?g:this.decim(g,.2)},
  /* vertex-clustering decimation of the hull copy only (attributes incl. skin weights are kept per representative vertex) */
  decim(g,ratio){const ix=g.index;if(!ix)return g;const T=ix.count/3;if(T<500)return g;const pa=g.attributes.position;g.computeBoundingBox();const bb=g.boundingBox,dg=bb.min.distanceTo(bb.max),n=pa.count,src=ix.array;
    for(const f of[.012,.018,.026,.036,.05,.07]){const c=dg*f,rep=new Int32Array(n),map=new Map();for(let i=0;i<n;i++){const k=Math.round(pa.getX(i)/c)+','+Math.round(pa.getY(i)/c)+','+Math.round(pa.getZ(i)/c);let r=map.get(k);if(r===undefined){r=i;map.set(k,i)}rep[i]=r}
      const o=[];for(let t=0;t<T;t++){const a=rep[src[t*3]],b=rep[src[t*3+1]],d=rep[src[t*3+2]];if(a!==b&&b!==d&&a!==d)o.push(a,b,d)}
      if(o.length/3<=T*ratio||f===.07){g.setIndex(o);break}}
    return g},
  hullMat:{},
  hullMaterial(skinned){
    const k=skinned?1:0;if(this.hullMat[k])return this.hullMat[k];
    const m=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide,skinning:!!skinned});
    m.onBeforeCompile=sh=>{sh.uniforms.uHK=TOON.U.hullK;sh.uniforms.uHMin=TOON.U.hullMin;sh.uniforms.uHMax=TOON.U.hullMax;sh.uniforms.uInk=TOON.U.ink;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uHK;uniform float uHMin;uniform float uHMax;')
        .replace('#include <skinning_vertex>','#include <skinning_vertex>\n#ifdef USE_SKINNING\nmat4 hsm=mat4(0.0);hsm+=skinWeight.x*boneMatX;hsm+=skinWeight.y*boneMatY;hsm+=skinWeight.z*boneMatZ;hsm+=skinWeight.w*boneMatW;hsm=bindMatrixInverse*hsm*bindMatrix;vec3 hn=normalize((hsm*vec4(normal,0.0)).xyz);\n#else\nvec3 hn=normalize(normal);\n#endif\n{float dd=-(modelViewMatrix*vec4(transformed,1.0)).z;float sc=length(modelViewMatrix[0].xyz);transformed+=hn*clamp(dd*uHK,uHMin,uHMax)/sc;}');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uInk;').replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = vec4( uInk, opacity );')};
    m.userData.keep=1;m.fog=false;return this.hullMat[k]=m},
  /* add an ink shell to every opaque mesh under root (children of the source mesh, so animation/skin/visibility follow) */
  hullify(root){
    const L=[];root.traverse(o=>{if(!o.isMesh||o.userData.noHull||o.userData.isHull||o.name==='skin'||o.name==='pants')return;{const gg=o.geometry,tc=gg.index?gg.index.count/3:gg.attributes.position.count/3;if(tc<150)return;if(!gg.boundingSphere)gg.computeBoundingSphere();if(gg.boundingSphere.radius<.075)return}const m=o.material;if(!m||Array.isArray(m)||m.transparent||m.blending===THREE.AdditiveBlending||m.isMeshBasicMaterial&&o.userData.glow)return;L.push(o)});
    for(const o of L){
      const sk=!!o.isSkinnedMesh,g=this.smoothGeo(o.geometry,sk);let h;
      if(sk){h=new THREE.SkinnedMesh(g,this.hullMaterial(true));h.bind(o.skeleton,o.bindMatrix);h.bindMode=o.bindMode}else h=new THREE.Mesh(g,this.hullMaterial(false));
      h.userData.isHull=1;h.frustumCulled=false;h.castShadow=false;h.receiveShadow=false;h.renderOrder=-1;o.add(h);(root.hulls||(root.hulls=[])).push(h)}
    return root},
  setHulls(root,on){if(root.hulls)for(const h of root.hulls)h.visible=on}
};
(function(){
  /* 3-texel ramp, nearest filtered */
  const d=new Uint8Array(12),t=new THREE.DataTexture(d,3,1,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;t.encoding=THREE.LinearEncoding;t.keep=1;
  TOON.ramp=t;TOON._rd=d;
  
  TOON.setTheme({});
  const TM=THREE.MeshToonMaterial,DROP={roughness:1,metalness:1,roughnessMap:1,metalnessMap:1,envMap:1,envMapIntensity:1,refractionRatio:1,combine:1,reflectivity:1,clearcoat:1,clearcoatRoughness:1,sheen:1,transmission:1,ior:1,specular:1,shininess:1,specularMap:1,lightMapIntensity:1,flatShading:1};
  TM.prototype.onBeforeCompile=TOON.patch;
  const mk=p=>{const q={},x={};for(const k in p){if(p[k]===undefined)continue;if(DROP[k])x[k]=p[k];else q[k]=p[k]}
    if(q.map&&q.map.isTexture&&q.map.minFilter===THREE.LinearMipmapLinearFilter){}
    const m=new TM(q);m.gradientMap=TOON.ramp;if(x.roughness!==undefined)m.roughness=x.roughness;if(x.metalness!==undefined)m.metalness=x.metalness;m.userData.envK=1;return m};
  THREE.MeshStandardMaterial=function(p){return mk(p||{})};THREE.MeshStandardMaterial.prototype=TM.prototype;
  THREE.MeshLambertMaterial=function(p){return mk(p||{})};THREE.MeshLambertMaterial.prototype=TM.prototype;
  THREE.MeshPhongMaterial=function(p){return mk(p||{})};THREE.MeshPhongMaterial.prototype=TM.prototype;
})();

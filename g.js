'use strict';
/* ===== Swivel GP — optional graphics assets: HDR environments, PBR textures, GLB prop libraries =====
   Everything here is best-effort: every loader resolves (never rejects) and the game falls back to the
   procedural canvas textures / box scenery / flat lighting when a file is missing or slow. All files are
   flat, relative-path, and listed in CREDITS.md. */
const GFX={
  th:{},_p:{},_tc:{},_env:{},_pk:{},_mm:{},curLib:null,blobT:null,
  TSETS:{office:{ground:'off_floor',road:'off_road',x:{wall:'off_wall',pwall:'off_pwall',ceil:'off_ceil'}},city:{ground:'city_ground',road:'city_road',x:{wall:'city_barrier',fac:'city_fac',glass:'city_glass'}},server:{ground:'srv_ground',road:'srv_road',x:{wall:'srv_wall'}},moon:{ground:'moon_ground',road:'moon_road',x:{wall:'moon_wall'}},sky:{ground:null,road:'sky_road',x:{wall:'srv_wall'}}},
  ENVF:{menu:'apartment',office:'apartment',city:'sky',server:'warehouse',moon:'night',sky:'night'},
  PACK:{office:'as_office.glb',city:'as_city.glb',server:'as_server.glb',moon:'as_moon.glb',sky:null},
  SAT:{office:.72,city:.78,server:.8,moon:.45,sky:.8},rc:null,
  NONORM:{srv_ground:1,srv_road:1},
  TIMEOUT:12000,
  lib(n){const L=this.curLib;return L&&L[n]||null},
  hi(){return SAVE.opt.gfx?1:0},
  ready(theme){return !!this.th[theme+this.hi()]&&(typeof HUM==='undefined'||HUM.st!==0)},
  /* load a texture; resolves null on failure */
  tex(file,srgb){const key=file+(srgb?'s':'l');if(this._tc[key])return this._tc[key];
    return this._tc[key]=new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;clearTimeout(to);res(v)}},to=setTimeout(()=>fin(null),this.TIMEOUT);
      try{new THREE.TextureLoader().load(file,t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():4;if(srgb)t.encoding=THREE.sRGBEncoding;t.keep=1;fin(t)},undefined,()=>fin(null))}catch(e){fin(null)}})},
  texSet(id,ao){if(!id)return Promise.resolve(null);const hi=this.hi();return Promise.all([this.tex('as_'+id+'_c.jpg',true),hi&&!this.NONORM[id]?this.tex('as_'+id+'_n.jpg',false):null,hi?this.tex('as_'+id+'_r.jpg',false):null,hi&&ao?this.tex('as_'+id+'_o.jpg',false):null]).then(a=>a[0]?{c:a[0],n:a[1],r:a[2],o:a[3]}:null)},
  /* racer detail textures (fabric, leather, brushed metal normals) */
  racer(){if(this._rc)return this._rc;return this._rc=Promise.all([this.texSet('rc_cloth'),this.texSet('rc_leather'),this.texSet('off_wall'),this.texSet('srv_wall')]).then(a=>{this.rc={cloth:a[0],leather:a[1],mesh:a[2],metal:a[3]};if(typeof refreshRacerMats==='function')refreshRacerMats();return this.rc}).catch(()=>null)},
  /* HDR -> PMREM environment; resolves null on failure */
  env(key){if(this._env[key])return this._env[key];
    return this._env[key]=new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;clearTimeout(to);res(v)}},to=setTimeout(()=>fin(null),this.TIMEOUT),file='as_env_'+this.ENVF[key]+'.hdr';
      const conv=tex=>{try{const pm=new THREE.PMREMGenerator(renderer);pm.compileEquirectangularShader();const rt=pm.fromEquirectangular(tex);tex.dispose();pm.dispose();rt.texture.keep=1;fin(rt.texture)}catch(e){fin(null)}};
      const tryLoad=type=>{try{const L=new THREE.RGBELoader();L.setDataType(type);L.load(file,conv,undefined,()=>fin(null))}catch(e){fin(null)}};
      if(typeof THREE.RGBELoader!=='function'||!THREE.PMREMGenerator)return fin(null);
      tryLoad(THREE.HalfFloatType)})},
  /* GLB prop library -> {name:{p,n,c,i,bb,cls}} (flat Float32 arrays ready for Batch.model) */
  pack(file){if(!file)return Promise.resolve(null);if(this._pk[file])return this._pk[file];
    return this._pk[file]=new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;clearTimeout(to);res(v)}},to=setTimeout(()=>fin(null),this.TIMEOUT*2);
      if(typeof THREE.GLTFLoader!=='function')return fin(null);
      try{new THREE.GLTFLoader().load(file,gl=>{try{const lib={};gl.scene.traverse(o=>{if(!o.isMesh)return;const ge=o.geometry,pa=ge.attributes.position,na=ge.attributes.normal,ca=ge.attributes.color;if(!pa||!na||!ca)return;
          const f=(a,d)=>{const n=a.count,o=new Float32Array(n*3);for(let i=0;i<n;i++){o[i*3]=a.getX(i)/d;o[i*3+1]=a.getY(i)/d;o[i*3+2]=a.getZ(i)/d}return o};
          const nm=(o.name||o.parent&&o.parent.name||'').replace(/_\d+$/,''),u=o.userData||{};
          const ia=ge.index?ge.index.array:null;
          lib[nm]={p:f(pa,1),n:f(na,na.array instanceof Int8Array?127:na.array instanceof Int16Array?32767:1),c:f(ca,ca.array instanceof Uint8Array?255:ca.array instanceof Uint16Array?65535:1),i:ia,bb:u.bb||null,cls:u.c||'m'}});
          fin(Object.keys(lib).length?lib:null)}catch(e){fin(null)}},undefined,()=>fin(null))}catch(e){fin(null)}})},
  /* everything a theme needs; always resolves */
  load(theme){const hi=this.hi(),key=theme+hi;if(this._p[key]&&(typeof HUM==='undefined'||HUM.st!==0))return this._p[key];
    const S=this.TSETS[theme],xk=Object.keys(S.x||{});
    return this._p[key]=Promise.all([hi?this.env(theme):null,this.texSet(S.ground),this.texSet(S.road),this.pack(this.PACK[theme])].concat([typeof HUM!=='undefined'?HUM.load():null]).concat(xk.map(k=>this.texSet(S.x[k],k==='fac')))).then(a=>{const x={};xk.forEach((k,i)=>x[k]=a[5+i]);return this.th[key]={env:a[0],ground:a[1],road:a[2],lib:a[3],x}}).catch(()=>{return this.th[key]={env:null,ground:null,road:null,lib:null,x:{}}})},
  get(theme){return this.th[theme+this.hi()]||{env:null,ground:null,road:null,lib:null,x:{}}},
  /* a single prop as a standalone mesh (obstacles / moving hazards); null when the library is missing */
  mat(cls){const k=cls+this.hi();return this._mm[k]||(this._mm[k]=Object.assign(cls==='s'?VM(.32,.3):VM(.78,0),{userData:{keep:1}}))},
  mesh(name,sx,sy,sz){const L=this.lib(name);if(!L)return null;if(!L._g){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(L.p,3));g.setAttribute('normal',new THREE.BufferAttribute(L.n,3));g.setAttribute('color',new THREE.BufferAttribute(L.c,3));if(L.i)g.setIndex(new THREE.BufferAttribute(L.i,1));g.userData.keep=1;L._g=g}
    const m=new THREE.Mesh(L._g,this.mat(L.cls));m.scale.set(sx,sy==null?sx:sy,sz==null?sx:sz);m.castShadow=true;return m},
  /* soft round contact shadow texture */
  blob(){if(this.blobT)return this.blobT;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(0,0,0,.95)');gr.addColorStop(.5,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.keep=1;return this.blobT=t},
  /* start fetching the rest in the background once the menus are up */
  boot(){
    this.env('menu').then(e=>{if(e&&typeof pscene!=='undefined'){pscene.environment=e;applyEnv(pscene,true,.9)}});
    this.racer();if(typeof HUM!=='undefined')HUM.load();const q=['office','city','server','moon','sky'];let i=0;const next=()=>{if(i>=q.length)return;const t=q[i++];this.load(t).then(()=>setTimeout(next,400))};setTimeout(next,2500)}
};

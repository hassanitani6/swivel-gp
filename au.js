'use strict';
/* ===== Swivel GP — audio pass (M3): buses + ducking, per-track music with intro / loop / final-lap variant, menu / results / podium themes,
   SFX variation, ambience + crowd per track, voice call-outs, UI sounds, captions, mobile unlock, mute on blur. All generated with WebAudio (no files). ===== */
const AUD={m:null,d:null,s:null,v:null,a:null,an:null,eng:null,engG:null,ambN:null,ambG:null,ambF:null,theme:'',evT:0,lastFin:false,warnT:0,cc:[]};
SONGS.results={bpm:96,root:60,scale:MAJ,prog:[0,3,4,3],seed:501,lead:'triangle',arp:1,hat16:0};
SONGS.podium={bpm:122,root:62,scale:MAJ,prog:[0,4,3,4],seed:777,lead:'square',arp:1,hat16:1};
function initAudio(){if(AC){if(AC.state==='suspended')AC.resume();return}
 try{AC=new (window.AudioContext||window.webkitAudioContext)();
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=20;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.22;const mst=AC.createGain();mst.gain.value=.9;comp.connect(mst);mst.connect(AC.destination);
  AUD.an=AC.createAnalyser();AUD.an.fftSize=1024;mst.connect(AUD.an);
  AUD.d=AC.createGain();AUD.d.connect(comp);mG=AC.createGain();mG.connect(AUD.d);sG=AC.createGain();sG.connect(comp);AUD.v=AC.createGain();AUD.v.connect(comp);AUD.a=AC.createGain();AUD.a.connect(comp);
  noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  roll=AC.createBufferSource();roll.buffer=noiseBuf;roll.loop=true;rollF=AC.createBiquadFilter();rollF.type='lowpass';rollF.frequency.value=300;rollG=AC.createGain();rollG.gain.value=0;roll.connect(rollF);rollF.connect(rollG);rollG.connect(sG);roll.start();
  sq=AC.createBufferSource();sq.buffer=noiseBuf;sq.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=6;sqG=AC.createGain();sqG.gain.value=0;sq.connect(f);f.connect(sqG);sqG.connect(sG);sq.start();
  /* motor hum: a quiet triangle that rises with speed */
  const o=AC.createOscillator();o.type='triangle';o.frequency.value=70;const eg=AC.createGain();eg.gain.value=0;o.connect(eg);eg.connect(sG);o.start();AUD.eng=o;AUD.engG=eg;
  /* ambience bed */
  const an=AC.createBufferSource();an.buffer=noiseBuf;an.loop=true;const af=AC.createBiquadFilter();af.type='lowpass';af.frequency.value=400;const ag=AC.createGain();ag.gain.value=0;an.connect(af);af.connect(ag);ag.connect(AUD.a);an.start();AUD.ambF=af;AUD.ambG=ag;
  setVol();if(MUS.song&&!MUS.next)MUS.next=AC.currentTime+.08;
 }catch(e){AC=null}}
function setVol(){if(!AC)return;mG.gain.value=SAVE.opt.music*.5;sG.gain.value=SAVE.opt.sfx;AUD.v.gain.value=SAVE.opt.voice;AUD.a.gain.value=SAVE.opt.sfx*.6}
/* tone / noise: same signature as a.js, now with a little random pitch and level variation on sound effects (music, which goes to mG, stays exact) */
function tone(f,d,type,v,slide,t0,dest){if(!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=t0||AC.currentTime,vary=!dest||dest===AUD.v,ff=vary?f*(1+(Math.random()-.5)*.06):f;o.type=type||'square';o.frequency.setValueAtTime(ff,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,ff*slide),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime((v||.07)*(vary?1+(Math.random()-.5)*.2:1),t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(dest||sG);o.start(t);o.stop(t+d+.03)}catch(e){}}
function duck(a,hold){if(!AC||!AUD.d)return;const g=AUD.d.gain,t=AC.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(a,t+.05);g.linearRampToValueAtTime(1,t+.05+(hold||.6))}
/* ---------- new sound effects ---------- */
const CAPTXT={boost:'[Boost whoosh]',hit:'[Crash]',bump:'[Bump]',pick:'[Chime]',use:'[Item used]',shield:'[Shield pop]',tick:'[Countdown beep]',go:'[GO!]',lap:'[Lap chime]',pad:'[Boost pad]',fin:'[Finish fanfare]',land:'[Thud]',warn:'[Warning beeps]',final:'[Final lap fanfare]',cheer:'[Crowd cheers]',scrape:'[Scrape]'};
Object.assign(sfx,{land:()=>{tone(90,.16,'sine',.2,.5);noise(.09,.1,'lowpass',700)},warn:()=>{tone(1100,.09,'square',.07);tone(1100,.09,'square',.07,0,AC.currentTime+.14)},scrape:()=>noise(.12,.05,'bandpass',1800),
 final:()=>{[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,.2,'square',.08,0,AC.currentTime+i*.09))},cheer:()=>{if(!AC)return;const t=AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseBuf;f.type='bandpass';f.frequency.value=1100;f.Q.value=.8;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.25);g.gain.linearRampToValueAtTime(0,t+1.3);s.connect(f);f.connect(g);g.connect(AUD.a);s.start(t,Math.random()*.4);s.stop(t+1.4)},
 toggle:()=>tone(520,.05,'square',.05,1.4),podium:()=>{[392,523,659,784,1047].forEach((f,i)=>tone(f,.3,'triangle',.1,0,AC.currentTime+i*.14))},unlock:()=>{[659,784,988,1319].forEach((f,i)=>tone(f,.14,'square',.06,0,AC.currentTime+i*.07))},
 staple:()=>{noise(.06,.18,'highpass',2500);tone(260,.1,'square',.1,.5)},plane:()=>{noise(.5,.08,'bandpass',2200);tone(500,.4,'triangle',.05,1.6)},splat:()=>{noise(.3,.12,'lowpass',1100);tone(180,.25,'sine',.1,.5)},zap:()=>{tone(1200,.3,'sawtooth',.06,.2);noise(.3,.05,'highpass',3000)}});
{const old={};for(const k of['boost','hit','bump','pick','use','shield','tick','go','lap','pad','fin']){old[k]=sfx[k];sfx[k]=function(){old[k]&&old[k]();CAP.say(CAPTXT[k]);if(k==='hit'||k==='fin')duck(.45,.7);else if(k==='boost'||k==='pad')duck(.8,.35)}}
 for(const k of['land','warn','final','cheer','scrape']){const o=sfx[k];sfx[k]=function(){o();CAP.say(CAPTXT[k]);if(k==='final')duck(.5,1.2)}}
 const v=sfx.bump;sfx.bump=function(){v();if(Math.random()<.5)noise(.05,.05,'bandpass',900)}}
/* ---------- captions + visual cues (option 'Sound captions') ---------- */
const CAP={box:null,last:{}};
CAP.say=(t)=>{if(!t||!SAVE.opt.cc)return;const now=performance.now();if(CAP.last[t]&&now-CAP.last[t]<900)return;CAP.last[t]=now;if(!CAP.box){CAP.box=el('div');CAP.box.id='cap';CAP.box.setAttribute('aria-live','polite');document.body.append(CAP.box);const c=el('div');c.id='cuef';document.body.append(c);CAP.cue=c}
 const d=el('div','',t);CAP.box.append(d);while(CAP.box.children.length>3)CAP.box.firstChild.remove();setTimeout(()=>d.remove(),2200);if(/Crash|Thud|Warning|Bump/.test(t)&&CAP.cue){CAP.cue.classList.remove('on');void CAP.cue.offsetWidth;CAP.cue.classList.add('on')}};
/* ---------- voice call-outs (speech synthesis when the browser has it; the voice volume option scales it; captions always get the text) ---------- */
function voiceSay(t){if(SAVE.opt.cc)CAP.say('[Announcer] '+t);const v=SAVE.opt.voice;if(!(v>0)||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;try{const u=new SpeechSynthesisUtterance(t);u.volume=v;u.rate=1.15;u.pitch=1.2;u.lang='en-US';speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
/* ---------- music v2: intro bars (drums + bass), loop, final-lap variant (key up two semitones, doubled lead, busier hats) ---------- */
function playMusic(name,o){o=o||{};if(MUS.name===name&&!o.force)return;MUS.name=name;MUS.song=SONGS[name]||null;MUS.rate=1;MUS.fin=false;MUS.stage=0;
 if(MUS.song){MUS.pat=buildSong(MUS.song);MUS.step=0;MUS.next=AC?AC.currentTime+.08:0;MUS.intro=o.intro==null?(/^(menu|results|podium|win)$/.test(name)?0:2):o.intro}}
function musicTick(){if(!AC||!MUS.song||AC.state!=='running')return;const s=MUS.song,fin=MUS.rate>1.05,sd=60/(s.bpm*MUS.rate)/2;if(fin&&!MUS.fin){MUS.fin=true}if(MUS.next<AC.currentTime-.3)MUS.next=AC.currentTime+.05;
 while(MUS.next<AC.currentTime+.18){const st=MUS.step,t=MUS.next,bar=Math.floor(st/8)%16,i=st%8,ch=s.prog[bar%4],introBar=Math.floor(st/8)<(MUS.intro|0),tr=fin?2:0;
  const L=MUS.pat.bars[bar][i];if(L!=null&&!introBar){let len=1;while(i+len<8&&MUS.pat.bars[bar][i+len]==null)len++;tone(mf(deg(s,ch,L)+12+tr),sd*Math.min(len,3)*.92,s.lead,.05,0,t,mG);if(fin)tone(mf(deg(s,ch,L)+24+tr),sd*Math.min(len,2)*.8,'square',.018,0,t,mG)}
  if(MUS.pat.bass[i])tone(mf(deg(s,ch,i===3||i===6?4:0)-24+tr),sd*.9,'triangle',.13,0,t,mG);
  if(s.arp&&!introBar){tone(mf(deg(s,ch,[0,2,4,2][i%4])+tr),sd*.45,'square',.018,0,t,mG);tone(mf(deg(s,ch,[4,7,2,4][i%4])+tr),sd*.4,'square',.014,0,t+sd/2,mG)}
  if(i===0||i===4||(i===7&&bar%2))tone(120,.16,'sine',.3,.35,t,mG);if(fin&&(i===2||i===6))tone(120,.12,'sine',.18,.4,t+sd/2,mG);
  if(i===2||i===6)noise(.13,.11,'bandpass',1800,t,mG);
  noise(.03,.035,'highpass',7500,t,mG);if(s.hat16||fin)noise(.02,.02,'highpass',8000,t+sd/2,mG);
  if(introBar&&i===7&&Math.floor(st/8)===(MUS.intro|0)-1){/* riser into the loop */const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=2;f.frequency.setValueAtTime(600,t);f.frequency.exponentialRampToValueAtTime(5000,t+sd*2);const sr=AC.createBufferSource(),g=AC.createGain();sr.buffer=noiseBuf;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.1,t+sd*1.8);g.gain.linearRampToValueAtTime(0,t+sd*2);sr.connect(f);f.connect(g);g.connect(mG);sr.start(t,0);sr.stop(t+sd*2+.05)}
  MUS.step++;MUS.next+=sd}}
/* ---------- ambience + crowd per track theme ---------- */
const AMB={office:{f:420,g:.05,ev:[['kb',2.5,5],['printer',7,12]]},city:{f:700,g:.06,ev:[['horn',4,9],['siren',12,22]]},server:{f:250,g:.07,hum:58,ev:[['beep',2,5]]},moon:{f:160,g:.03,ev:[['radio',6,12]]},sky:{f:900,g:.07,ev:[['whoosh',3,7]]},garage:{f:300,g:.05,ev:[['clank',3,7],['drip',1.5,3]]},airport:{f:800,g:.06,ev:[['jet',9,16],['chime',10,18]]},rooftop:{f:1000,g:.07,ev:[['siren',9,18],['whoosh',4,8]]}};
const AEV={kb:()=>{for(let i=0;i<7;i++)noise(.03,.05,'highpass',3500,AC.currentTime+i*(.05+Math.random()*.05),AUD.a)},printer:()=>{tone(150,.5,'sawtooth',.03,1.5,0,AUD.a);noise(.5,.04,'bandpass',900,0,AUD.a)},horn:()=>tone(330,.4,'square',.03,.95,0,AUD.a),siren:()=>{tone(700,.4,'sine',.025,1.3,0,AUD.a);tone(900,.4,'sine',.025,.75,AC.currentTime+.4,AUD.a)},beep:()=>{tone(1500,.05,'sine',.03,1,0,AUD.a);tone(1500,.05,'sine',.03,1,AC.currentTime+.12,AUD.a)},radio:()=>{tone(900,.1,'sine',.025,1,0,AUD.a);tone(1200,.1,'sine',.025,1,AC.currentTime+.14,AUD.a);noise(.25,.02,'bandpass',2000,0,AUD.a)},whoosh:()=>noise(1.2,.06,'bandpass',1500,0,AUD.a),clank:()=>{tone(520,.2,'triangle',.04,.8,0,AUD.a);noise(.1,.05,'highpass',2500,0,AUD.a)},drip:()=>tone(1400,.08,'sine',.03,.5,0,AUD.a),jet:()=>{noise(2.4,.07,'lowpass',1400,0,AUD.a)},chime:()=>{tone(784,.4,'sine',.03,1,0,AUD.a);tone(988,.5,'sine',.03,1,AC.currentTime+.25,AUD.a)}};
AMB.set=(theme)=>{if(!AC||!AUD.ambG)return;AUD.theme=theme;const a=AMB[theme];if(!a){AUD.ambG.gain.value=0;return}AUD.ambF.frequency.value=a.f;AUD.ambG.gain.value=a.g;AUD.evT=AC.currentTime+3};
AMB.tick=()=>{if(!AC||!AUD.theme||(state!=='race'&&state!=='count')||paused)return;const a=AMB[AUD.theme];if(!a||AC.currentTime<AUD.evT)return;const e=a.ev[Math.floor(Math.random()*a.ev.length)];try{AEV[e[0]]()}catch(x){}AUD.evT=AC.currentTime+e[1]+Math.random()*(e[2]-e[1]);if(SAVE.opt.cc&&Math.random()<.6)CAP.say('[Ambient: '+e[0]+']')};
/* ---------- wiring ---------- */
(function(){
 const _sp=startRace0;startRace0=function(rc){_sp.apply(this,arguments);if(AC&&!rc.fixed){AMB.set(rc.attract?'':TRACKS[rc.track].theme)}AUD.lastFin=false;AUD.cdv=0};
 const _tm=toMenu;toMenu=function(){_tm.apply(this,arguments);if(AC){AUD.theme='';AUD.ambG.gain.value=0;AUD.engG.gain.value=0}};
 const _sr=showResults;showResults=function(){const r=_sr.apply(this,arguments);if(AC&&!RC.attract)playMusic('results');return r};
 const _tl=trickLand;trickLand=function(k){const e0=k.evTrickBoost,st0=k.evStumble;_tl.apply(this,arguments);if(AC&&k.view){sfx.land();}};
 const _uk=useItem;useItem=function(k){const it=k.item;_uk.apply(this,arguments);if(AC&&k.view&&it){const f={staple:'staple',plane:'plane',audit:'plane',jam:'staple',turret:'staple',virus:'zap',notes:'zap',swap:'zap',ink:'splat',puddle:'splat',drill:'splat',storm:'zap'}[it];if(f)sfx[f]()}};
 /* frame-rate audio: motor hum, final-lap stinger, incoming warning beep, wrong-way voice */
 const _hu=hudUpdate;hudUpdate=function(dt){_hu.apply(this,arguments);if(!AC||!views[0])return;const k=views[0].kart,sp=clamp(Math.abs(k.speed)/40,0,1);AUD.engG.gain.value=(state==='race'||state==='done')&&!paused?(.018+sp*.03)*(k.grounded?1:.4):0;AUD.eng.frequency.value=62+sp*140+(k.boost>0?40:0);
  if(!AUD.lastFin&&MUS.rate>1.05&&state==='race'){AUD.lastFin=true;sfx.final();voiceSay('Final lap!')}
  if(k.finished&&!AUD.fdone){AUD.fdone=true;sfx.cheer();const r=k.place||standings().indexOf(k)+1;voiceSay(r===1?'First place!':r===2?'Second place':r===3?'Third place':'Finished')}if(!k.finished)AUD.fdone=false;
  const inc=views[0].h.inc.textContent;AUD.warnT-=dt;if(inc&&AUD.warnT<=0&&state==='race'){AUD.warnT=1.2;sfx.warn()}
  if(k.lap>(AUD.lap||0)&&state==='race'&&k.lap>=2&&k.lap<=RC.laps)sfx.cheer();AUD.lap=k.lap};
 /* UI sounds: chips, keys and tabs make a click */
 addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('.chip,.key,.tabs button');if(t&&AC)sfx.toggle()},true);
 /* mobile / first-input unlock; suspend when the tab is hidden */
 const unlock=()=>{initAudio();if(AC&&AC.state==='suspended')AC.resume();if(AC&&AC.state==='running'){['pointerdown','touchend','keydown','click'].forEach(e=>removeEventListener(e,unlock,true))}};
 ['pointerdown','touchend','keydown','click'].forEach(e=>addEventListener(e,unlock,true));
 document.addEventListener('visibilitychange',()=>{if(!AC)return;if(document.hidden)AC.suspend().catch(()=>{});else AC.resume().catch(()=>{})});
 /* unlock toasts get a sound */
 const _t=PF.toast;PF.toast=function(t,s,i,c){_t.apply(this,arguments);if(AC&&(c==='ch'||c==='un'||c==='lvl'))sfx.unlock()};
 /* podium + results themes */
 AUD.ready=true})();
setInterval(()=>AMB.tick(),400);

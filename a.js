const BUILD='0.13.0-beta · '+'2026-12-03';console.info('Swivel GP '+BUILD);
'use strict';
/* ===== Swivel GP — core: data, helpers, audio, music, models ===== */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function angd(a,b){let d=a-b;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d}
function rng(s){return function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function fmt(t){if(!isFinite(t)||t<=0)return'--:--.--';/*QA*/const cs=Math.round(t*100),m=Math.floor(cs/6000),s=(cs-m*6000)/100;return m+':'+(s<10?'0':'')+s.toFixed(2)}
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const ord=n=>n===1?'st':n===2?'nd':n===3?'rd':'th';
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}

let SAVE={best:{},lap:{},cups:{},cups2:{},nick:'',opt:{music:.5,sfx:.8,gfx:1,laps:3}};
try{const s=JSON.parse(localStorage.getItem('swivelgp2')||'null');if(s){const o=Object.assign({},SAVE.opt,s.opt||{});Object.assign(SAVE,s);SAVE.opt=o}}catch(e){}
function save(){try{localStorage.setItem('swivelgp2',JSON.stringify(SAVE))}catch(e){}}

/* The cast: fourteen friends. id = model kit id (as_drv_<id>.glb). shirt/pants/hair/skin/style are the avatar + code-built fallback look; sig = signature chair index (cosmetic flourish only, no stats). */
const DRIVERS=[
 {id:'bdog',acc:0xb9c2d0,name:'Bdog',full:'Bdog',ic:'📰',role:'Crossword Break',perk:'Lucky Streak',desc:'Better odds on the strong items',bio:'Laid-back joker who reads the paper mid-race.',shirt:0xf0f0ee,pants:0x2b3550,hair:0x4a3624,skin:0xe3b998,style:'short',glasses:1,beard:1,sig:10},
 {id:'jordan',acc:0xff4fa0,name:'Jordan',full:'Jordan',ic:'🎉',role:'Party Host',perk:'Showboat',desc:'Jumps and boost pads hit 50% harder',bio:'Life of the office party, always on a roll.',shirt:0x1a1a1e,pants:0x3a5f9a,hair:0x1c1410,skin:0xb98258,style:'short',beard:1,sig:11},
 {id:'ben',acc:0xff8c1a,name:'Ben',full:'Ben',ic:'🏔️',role:'Site Foreman',perk:'Heavy Duty',desc:'Ploughs through obstacles and walls',bio:'Rugged and unbothered, dressed for a warmer office than this one.',shirt:0xe4f24a,pants:0x9ec0e6,hair:0x1a1512,skin:0xe6bd9c,style:'pony',sig:null},
 {id:'hassan',acc:0x2fd16b,name:'Hassan',full:'Hassan',ic:'✨',role:'Head of Smooth',perk:'Corner Office',desc:'Drift charges 25% faster',bio:'Sharp, stylish and never out of line on a bend.',shirt:0x1b4a2a,pants:0x1b4a2a,hair:0x1c1410,skin:0xc99770,style:'pony',sig:null},
 {id:'evan',acc:0xe8433a,name:'Evan',full:'Evan',ic:'🏷️',role:'New Hire',perk:'Smooth Talker',desc:'The first hit of every lap only wobbles him',bio:'Overconfident new hire, sure the code is fine.',shirt:0xf2f2ee,pants:0xd9c08c,hair:0xc4423a,skin:0xd9a47e,style:'short',badge:1,watch:1,pattern:1,sig:null},
 {id:'coulton',acc:0x3fc7e8,name:'Coulton',full:'Coulton',ic:'🐋',role:'Pet Project Lead',perk:'Whale Song',desc:'Blocks one prank per race and warns of incoming shots',bio:'Brings a very small whale to every meeting.',shirt:0x8a8d93,pants:0x20232c,hair:0x1c1a1e,skin:0xdcae88,style:'short',sig:null},
 {id:'zero',acc:0xb04dff,name:'Zero',full:'Zero',ic:'🎮',role:'Night Shift IT',perk:'Caffeinated',desc:'Every boost lasts 20% longer',bio:'Headset on, frame rate locked, lag is a personal insult.',shirt:0xd22a2f,pants:0x17181d,hair:0x14121a,skin:0xdcae88,style:'spiky',headset:1,sig:3},
 {id:'vessey',acc:0xa8c23a,name:'Vessey',full:'Vessey',ic:'🕶️',role:'Logistics Officer',perk:'Firewall',desc:'Starts shielded, shakes off spins fast',bio:'Camo trousers, aviators and a firm grip on the schedule.',shirt:0x1c1c20,pants:0x5e7a3a,hair:0xc9b27a,skin:0xe4b996,style:'short',sig:null},
 {id:'taylor',acc:0x9a6a3a,name:'Taylor',full:'Taylor',ic:'🌾',role:'Fleet Coordinator',perk:'Mud Tires',desc:'Slow zones slow him half as much; shoves harder',bio:'Friendly in plaid, happiest when the road gets messy.',shirt:0xb3262e,pants:0x4a6fa5,hair:0x6a4630,skin:0xe6bd9c,style:'short',sig:null},
 {id:'yakob',acc:0xc93a6a,name:'Yakob',full:'Jacob "Yakob"',ic:'💪',role:'Senior Junior',perk:'Low Profile',desc:'Harder to hit with shots, quick off the mark, light in shoves',bio:'Smallest of the cast, biggest attitude.',shirt:0x7a1f2e,pants:0x1c1a20,hair:0x14100e,skin:0xa8744e,style:'bob',sig:null},
 {id:'spinny',acc:0xffffff,name:'Spinny',full:'Spinny',ic:'🗿',role:'Lobby Fixture',perk:'Rock Solid',desc:'Cannot be shoved and shrugs off wall hits, but slow to wind up',bio:'A living granite statue. Spins when nobody is looking.',shirt:0x9a9a98,pants:0x8a8a88,hair:0xb8b8b6,skin:0xa6a6a4,style:'pony',sig:null},
 {id:'alex',acc:0x4d6bff,name:'Alex',full:'Alex',ic:'🕵️',role:'Special Projects',perk:'Classified',desc:'Hidden from homing shots after using an item; sees rivals\' items (online: CPU rivals only)',bio:'Suave commander of a project nobody has heard of.',shirt:0x1b1c22,pants:0x15161b,hair:0x1c1410,skin:0xe0b090,style:'short',sig:null},
 {id:'michael',acc:0x7dff7a,name:'Michael',full:'Michael',ic:'⏳',role:'The Deadline',perk:'Deadline',desc:'Gains speed as the clock runs, most of all on the final lap',bio:'Spooky-cute office reaper. Your report was due yesterday.',shirt:0x1b1c20,pants:0x33353c,hair:0x1c1a1e,skin:0xe6d2c0,style:'short',tie:1,sig:null},
 {id:'mason',acc:0xf0e0a0,name:'Mason',full:'Mason',ic:'👓',role:'Quiet Desk',perk:'Unsettling Calm',desc:'Drafters gain less from him; pranks wear off faster',bio:'Unnervingly calm. Retro glasses, zero visible panic.',shirt:0xf2f2ee,pants:0xcdbb96,hair:0x6a4630,skin:0xeec4a4,style:'short',glasses:1,sig:null}
];
const DRV_ID=Object.fromEntries(DRIVERS.map((d,i)=>[d.id,i]));
/* an index from presence / an older client / a corrupt value: always a valid driver (out of range falls back to driver 0) */
const drvIdx=v=>Number.isInteger(v)&&v>=0&&v<DRIVERS.length?v:0;
/* Chairs: stats are multipliers; mass decides shoving; ab = unique ability key (see c.js) */
const CHAIRS=[
 {name:'Task Chair',model:'office',fab:1,desc:'Zippy and forgiving',top:0.9712,acc:1.22,turn:1.14,drift:1,mass:1,ab:'recover',abn:'Quick Recovery',abd:'Springs back to speed after a hit or wall bump.',color:0x39465e,color2:0x252c3c,back:.46,w:.9,arms:0,head:0,stripe:0},
 {name:'The Executive',model:'office',desc:'Slow to wind up, strong flat out',top:1.007,acc:0.9,turn:.9,drift:.95,mass:1.5,ab:'heavy',abn:'Heavyweight',abd:'Wins shoving matches; lighter chairs bounce off.',color:0x4a2e1c,color2:0x2f1d10,back:.64,w:1.12,arms:1,head:0,stripe:0,tuft:1},
 {name:'Ergo 9000',model:'office',fab:1,desc:'Balanced at everything',top:0.9913,acc:1,turn:1,drift:1,mass:1,ab:'lumbar',abn:'Lumbar Support',abd:'A drift cut short still pays out its boost.',color:0x5d6573,color2:0x2b3140,back:.62,w:1,arms:1,head:1,stripe:0},
 {name:'Redline GX',model:'office',desc:'Red, gold and RGB: built to go sideways',top:0.985,acc:.92,turn:1.02,drift:1.18,mass:1,ab:'rgb',abn:'RGB Overdrive',abd:'Drift boosts last 20% longer.',color:0xb3141c,color2:0xe0a82a,back:.7,w:1,arms:1,head:0,stripe:1,rgb:1},
 {name:'Golden Throne',model:'office',desc:'Win any Grand Prix to unlock',top:0.983,acc:1.0,turn:1.03,drift:1.08,mass:1.15,ab:'gold',abn:'Royal Gift',abd:'Starts every race holding a free item.',color:0xb8913a,color2:0x6a1a26,back:.72,w:1.1,arms:1,head:0,stripe:1,gold:1,lock:1},
 {name:'Bar Stool',model:'stool',desc:'Tiny, light and twitchy',top:0.9786,acc:1.12,turn:1.16,drift:1,mass:.7,ab:'spinmaster',abn:'Spin Master',abd:'Spin-outs are over a quarter faster.',color:0x2a2a2e,color2:0x9aa0aa,w:.8},
 {name:'Bean Bag Dolly',model:'bean',desc:'Heavy, soft and slow to turn',top:1.0,acc:.93,turn:0.88,drift:.85,mass:1.4,ab:'cushion',abn:'Cushioned',abd:'Obstacles and wall hits barely slow it, but it turns like a sofa.',color:0x56657a,color2:0x6b7b92,w:1.2},
 {name:'Exercise Ball',model:'ball',desc:'Bouncy and a little unpredictable',top:0.982,acc:1.05,turn:1.05,drift:1,mass:.9,ab:'bounce',abn:'Big Bounce',abd:'Higher jumps, bigger landing and pad boosts.',color:0x3d6b78,color2:0x2b3140,w:1},
 {name:'Recliner',model:'recliner',desc:'Relaxed. Mid speed, lazy start',top:1.010,acc:.78,turn:.88,drift:.9,mass:1.2,ab:'feetup',abn:'Feet Up',abd:'A 7 s one-hit shield about every 30 s, but 5% slower while it is up. The bar shows when it is ready.',color:0x5b3a28,color2:0x3a2418,w:1.15},
 {name:'Drafting Stool',model:'draft',desc:'Tall and slim, good top speed',top:0.961,acc:0.9,turn:.95,drift:.95,mass:.85,ab:'slip',abn:'Slipstream',abd:'Builds up to +6% speed while tucked right behind another racer (white streaks).',color:0x3b3f46,color2:0xb5bcc6,w:.85},
 {name:'The Porcelain Throne',model:'bdog',desc:'A porcelain classic on casters',top:0.961,acc:1.05,turn:.95,drift:1,mass:1.1,ab:'flush',abn:'Royal Flush',abd:'Flushes a speed burst every 16 s. The burst leaves a slippery trail that wears off in 3 s.',color:0xeeeeea,color2:0xc9c9c2,w:1.05},
 {name:'The Open Bar',model:'jordan',desc:'The life of the office party: a drinks trolley',top:0.9918,acc:.98,turn:.92,drift:.95,mass:1.2,ab:'openbar',abn:'Open Bar',abd:'Drops a spilled-drink puddle about every 17 s, and when an opponent hits it. Puddles last 5 s.',color:0x7a2a35,color2:0x3a3f46,w:1.1},
 {name:"Captain's Chair",model:'captain',desc:'Weathered oak, brass and a little ship\'s wheel',top:0.9888,acc:.95,turn:.9,drift:1,mass:1.3,ab:'broadside',abn:'Broadside',abd:'Fires a cannonball ahead every 18 s (a smoke puff warns first) or on a full drift.',color:0x4a3220,color2:0xb08a3a,w:1.1},
 {name:'Shopping Trolley',model:'trolley',desc:'Two baskets, wobbly wheels',top:1.001,acc:.95,turn:.9,drift:.9,mass:1.1,ab:'dual',abn:'Two Baskets',abd:'Carries two items at once.',color:0x9a2f2a,color2:0xb5bcc6,w:1.1},
 {name:'Barber Chair',model:'barber',desc:'Plush, heavy and hydraulic',top:0.9954,acc:.95,turn:.95,drift:.95,mass:1.3,ab:'pump',abn:'Hydraulic Pump',abd:'Higher jumps and a small stomp shockwave after a big jump.',color:0x6e1e26,color2:0xb5bcc6,w:1.15},
 {name:'Lawn Chair',model:'lawn',desc:'Folding, floaty, and tied to balloons',top:0.991,acc:1.1,turn:1.1,drift:.95,mass:.6,ab:'float',abn:'Balloon Lift',abd:'Long, floaty glides off ramps.',color:0x4f7a5a,color2:0xe6e2d6,w:1}
];
DRIVERS.forEach((d,i)=>{if(d.sig!=null&&CHAIRS[d.sig])CHAIRS[d.sig].sigFor=i});/* signature chair: cosmetic only */
const AIC=CHAIRS.map((c,i)=>i).filter(i=>!CHAIRS[i].lock);
const TRACKS=[
 {"name":"Cubicle Circuit",
  "desc":"Fire drill! Sprinklers, a reversing mail belt, and a very tall mail chute.",
  "theme":"office",
  "song":"office",
  "sc":1.5,
  "hw":6.5,
  "g":24,
  "pts":[[-25,0],[-10.5,0],[29.8,0],[70,0],[79.2,1.8],[87,7],[92.2,14.8],[94,24],[94,46],[94.6,49.1],[96.3,51.7],[98.9,53.4],[102,54],[118,54],[121.1,54.6],[123.7,56.3],[125.4,58.9],[126,62],[126,100],[125.4,103.1],[123.7,105.7],[121.1,107.4],[118,108],[102,108],[98.9,108.6],[96.3,110.3],[94.6,112.9],[94,116],[94,141],[93.2,144.8],[91.1,148.1],[87.8,150.2],[84,151],[49,151],[14,151],[-21,151],[-24.4,150.3],[-27.4,148.4],[-29.3,145.4],[-30,142],[-30,142],[-29.3,138.6],[-27.4,135.6],[-24.4,133.7],[-21,133],[20,133],[25.4,131.9],[29.9,128.9],[32.9,124.4],[34,119],[34,75.5],[34,32],[32.9,26.6],[29.9,22.1],[25.4,19.1],[20,18],[-17,18],[-54,18],[-91,18],[-94.4,17.3],[-97.4,15.4],[-99.3,12.4],[-100,9],[-100,9],[-99.3,5.6],[-97.4,2.6],[-94.4,0.7],[-91,0],[-50.7,0]],
  "short":{"from":[94,42],"to":[94,120],"mid":[[86,62],[102,81],[86,100]],"hw":3.4,"label":"Supply Closet","ssp":0.72},
  "ramps":[0.0484],
  "boxes":[0.023,0.3475,0.6792,0.8426],
  "pads":[0.0884,0.5521,0.6889,0.7591],
  "elev":[[0.54,0],[0.6174,3.5],[0.6416,3.5],[0.655,0]],
  "zones":[{"a":0.3826,"b":0.5061,"kind":"conv","v":9,"lat":[-6.5,0],"lap":[1,2],"label":"mail belt A"},{"a":0.3826,"b":0.5061,"kind":"conv","v":-7,"lat":[0,6.5],"lap":[1,2]},{"a":0.3826,"b":0.5061,"kind":"conv","v":-7,"lat":[-6.5,0],"lap":[3,3]},{"a":0.3826,"b":0.5061,"kind":"conv","v":9,"lat":[0,6.5],"lap":[3,3]},{"a":0.1792,"b":0.3438,"kind":"ice","g":0.4,"lap":[2,3],"label":"sprinklers"},{"a":0.5097,"b":0.5303,"kind":"ice","g":0.4,"lap":[2,3]}],
  "haz":[{"kind":"swing","side":1,"len":9.5,"amp":1.15,"period":2.8,"phase":0,"label":"photocopier","f":0.7821,"skin":"copier"},{"kind":"swing","side":-1,"len":9.5,"amp":1.15,"period":2.8,"phase":0.5,"f":0.8245,"skin":"copier"},{"kind":"swing","side":1,"len":9.5,"amp":1.15,"period":2.8,"phase":0.25,"f":0.8656,"skin":"copier"}],
  "cliff":[0.6489],
  "sectors":[[0,"1 Reception"],[0.2119,"2 Cubicle Maze"],[0.4358,"3 Mail Room"],[0.5266,"4 Break-Room Hairpin"],[0.6429,"5 Mail Chute"],[0.8245,"6 Photocopier Row"],[0.9031,"7 Boardroom Hairpin"]],
  "setpiece":{"f":0.6489,"label":"MAIL CHUTE DROP"},
  "deck":{"slab":11187400,"col":9081766,"cap":16777215}},
 {"name":"Gridlock Garage",
  "desc":"A two-level car park, a figure-eight flyover and a very tempting valet drop.",
  "theme":"office",
  "look":"garage",
  "song":"garage",
  "sc":1.5,
  "hw":6.2,
  "g":24,
  "pts":[[-45,0],[-11.5,0],[25.3,0],[62,0],[65.4,0.7],[68.4,2.6],[70.3,5.6],[71,9],[71,53.3],[71,97.7],[71,142],[70.5,144.7],[68.9,146.9],[66.7,148.5],[64,149],[35.5,149],[7,149],[4.3,148.5],[2.1,146.9],[0.5,144.7],[0,142],[0,98],[0,54],[0,10],[0,-34],[0,-78],[0,-122],[-0.5,-124.7],[-2.1,-126.9],[-4.3,-128.5],[-7,-129],[-47,-129],[-87,-129],[-89.7,-128.5],[-91.9,-126.9],[-93.5,-124.7],[-94,-122],[-94,-84.3],[-94,-46.7],[-94,-9],[-93.3,-5.6],[-91.4,-2.6],[-88.4,-0.7],[-85,0]],
  "short":{"from":[71,90],"to":[25,149],"mid":[],"hw":3.3,"label":"Stairwell"},
  "ramps":[],
  "boxes":[0.0289,0.1928,0.4388,0.9076,0.746],
  "pads":[0.0982,0.4965,0.8372],
  "elev":[[0.1443,0],[0.2217,2.8],[0.291,5.2],[0.3383,6.4],[0.3984,6.8],[0.664,6.8],[0.7517,6.6],[0.8326,6.5],[0.8637,6.5],[0.8764,0]],
  "zones":[{"a":0.1697,"b":0.2102,"kind":"ice","g":0.35,"lat":[-6.2,0],"label":"oil"},{"a":0.3279,"b":0.3545,"kind":"ice","g":0.35,"lat":[0,6.2]},{"a":0.2448,"b":0.2748,"kind":"ice","g":0.4,"lap":[3,3],"label":"burst pipe"}],
  "haz":[{"kind":"bar","period":6,"duty":0.26,"phase":0,"label":"ticket gate","f":0.4238,"skin":"boom"},{"kind":"bar","period":7,"duty":0.26,"phase":0.5,"label":"exit gate","f":0.7633,"skin":"boom"}],
  "cliff":[0.8707],
  "cross":[[0.0485,0.545]],
  "sectors":[[0,"1 Entry Lane"],[0.2102,"2 Spiral Up"],[0.3453,"3 Ramp Hairpin"],[0.4561,"4 Ticket Gates"],[0.052,"5 Flyover"],[0.746,"6 Rooftop Level"],[0.8672,"7 Valet Drop"]],
  "setpiece":{"f":0.8707,"label":"VALET DROP"},
  "deck":{"slab":10788544,"col":8485796,"cap":16765503}},
 {"name":"Terminal Velocity",
  "desc":"Gate 7 is boarding NOW. Moving walkways, a baggage carousel and a metal detector with opinions.",
  "theme":"office",
  "look":"airport",
  "song":"airport",
  "sc":1.5,
  "hw":7,
  "g":24,
  "pts":[[-40,0],[-33,0],[10,0],[53,0],[96,0],[101.4,1.1],[105.9,4.1],[108.9,8.6],[110,14],[110.0,33.0],[109.1,37.6],[106.5,41.5],[102.6,44.1],[98.0,45.0],[93.4,45.9],[89.5,48.5],[86.9,52.4],[86.0,57.0],[86,80],[86.0,103.0],[86.9,107.6],[89.5,111.5],[93.4,114.1],[98.0,115.0],[102.6,115.9],[106.5,118.5],[109.1,122.4],[110.0,127.0],[110,156],[108.9,161.4],[105.9,165.9],[101.4,168.9],[96,170],[56.5,170],[17,170],[-22.5,170],[-25.4,169.4],[-27.8,167.8],[-29.4,165.4],[-30,162.5],[-30,162.5],[-29.4,159.6],[-27.8,157.2],[-25.4,155.6],[-22.5,155],[15,155],[52.5,155],[55.4,154.4],[57.8,152.8],[59.4,150.4],[60,147.5],[60,147.5],[59.4,144.6],[57.8,142.2],[55.4,140.6],[52.5,140],[9.7,140],[-33.2,140],[-76,140],[-81.4,138.9],[-85.9,135.9],[-88.9,131.4],[-90,126],[-90,88.7],[-90,51.3],[-90,14],[-88.9,8.6],[-85.9,4.1],[-81.4,1.1],[-76,0]],
  "short":{"from":[110,31],"to":[110,129],"mid":[],"hw":3.5,"label":"Duty-Free Cut","ssp":0.93},
  "ramps":[0.0657,0.5717],
  "boxes":[0.0329,0.2618,0.4688,0.8532],
  "pads":[0.1117,0.3461,0.4359,0.5991],
  "zones":[{"a":0.6539,"b":0.7831,"kind":"conv","v":9,"lat":[-7,0],"lap":[1,1],"label":"walkway"},{"a":0.6539,"b":0.7831,"kind":"conv","v":-9,"lat":[0,7],"lap":[1,1]},{"a":0.6539,"b":0.7831,"kind":"conv","v":13,"lat":[-7,0],"lap":[2,2]},{"a":0.6539,"b":0.7831,"kind":"conv","v":-11,"lat":[0,7],"lap":[2,2]},{"a":0.6539,"b":0.7831,"kind":"conv","v":-9,"lat":[-7,0],"lap":[3,3]},{"a":0.6539,"b":0.7831,"kind":"conv","v":13,"lat":[0,7],"lap":[3,3]},{"a":0.5126,"b":0.5422,"kind":"conv","v":5,"label":"carousel"},{"a":0.5126,"b":0.5422,"kind":"side","v":4}],
  "haz":[{"kind":"bar","period":4.5,"duty":0.28,"phase":0,"label":"metal detector","f":0.13,"skin":"detector"},{"kind":"bar","period":4.5,"duty":0.28,"phase":0.5,"label":"x-ray","f":0.2837,"skin":"xray"}],
  "sectors":[[0,"1 Check-In Hall"],[0.2618,"2 Security"],[0.4469,"3 Runway View"],[0.5422,"4 Carousel Hairpin"],[0.5882,"5 Baggage Hall"],[0.6353,"6 Gate Hairpin"],[0.7284,"7 Walkway Alley"]],
  "setpiece":{"f":0.7284,"label":"WALKWAY ALLEY (twin belts)"}},
 {"name":"Downtown Dash",
  "desc":"Rush hour. Cut through the zigzag alley, mind the tram, and take the harbour drop.",
  "theme":"city",
  "song":"city",
  "sc":1.5,
  "hw":7,
  "g":24,
  "pts":[[-40,0],[7.4,0],[52.3,0],[97.3,0],[101.9,0.8],[106,3],[109.1,6.5],[132.4,43.4],[155.6,80.2],[157.6,85.9],[156.8,91.8],[153.4,96.8],[148.1,99.7],[107.7,110.8],[67.3,122],[63.5,124],[60.9,127.4],[60,131.6],[60,152],[59.4,155.1],[57.7,157.7],[55.1,159.4],[52,160],[7.2,160],[-37.7,160],[-82.5,160],[-85.4,159.4],[-87.8,157.8],[-89.4,155.4],[-90,152.5],[-90,130],[-90,107.5],[-90.6,104.6],[-92.2,102.2],[-94.6,100.6],[-97.5,100],[-104.5,100],[-107.4,99.4],[-109.8,97.8],[-111.4,95.4],[-112,92.5],[-112,52.5],[-111.4,49.6],[-109.8,47.2],[-107.4,45.6],[-104.5,45],[-97.5,45],[-94.6,44.4],[-92.2,42.8],[-90.6,40.4],[-90,37.5],[-90,7.5],[-89.4,4.6],[-87.8,2.2],[-85.4,0.6],[-82.5,0]],
  "short":{"from":[-90,108],"to":[-90,36],"mid":[],"hw":3.5,"label":"Alley Cut"},
  "ramps":[0.091,0.3836],
  "boxes":[0.052,0.2419,0.4356,0.6177],
  "pads":[0.1495,0.3056,0.5644,0.8283],
  "elev":[[0.5137,0],[0.5774,5],[0.6203,5],[0.6359,0]],
  "zones":[{"a":0.3641,"b":0.4382,"kind":"slow","m":0.62,"lat":[0,7],"lap":[2,2],"label":"roadworks"},{"a":0.3641,"b":0.4382,"kind":"ice","g":0.45,"lap":[3,3],"label":"rain"}],
  "haz":[{"kind":"bar","period":8,"duty":0.2,"phase":0,"label":"tram","f":0.2562,"skin":"tram"}],
  "cliff":[0.6294],
  "sectors":[[0,"1 Main Street"],[0.2601,"2 Tram Crossing"],[0.407,"3 Bus Lane"],[0.5514,"4 Overpass"],[0.6359,"5 Harbour Drop"],[0.7789,"6 Zigzag Alley"]],
  "setpiece":{"f":0.6294,"label":"HARBOUR DROP"},
  "deck":{"slab":9081766,"col":6976392,"cap":16183266}},
 {"name":"Server Farm",
  "desc":"Hot aisle, cold aisle, and a hard drive platter that spins the wrong way on lap 3.",
  "theme":"server",
  "song":"server",
  "sc":1.5,
  "hw":6.2,
  "g":24,
  "pts":[[-60,0],[-37.8,0],[-1.2,0],[35.4,0],[72,0],[75.1,0.6],[77.7,2.3],[79.4,4.9],[80,8],[80,8],[79.4,11.1],[77.7,13.7],[75.1,15.4],[72,16],[36,16],[0,16],[-36,16],[-72,16],[-75.1,16.6],[-77.7,18.3],[-79.4,20.9],[-80,24],[-80,24],[-79.4,27.1],[-77.7,29.7],[-75.1,31.4],[-72,32],[-36,32],[0,32],[36,32],[72,32],[75.1,32.6],[77.7,34.3],[79.4,36.9],[80,40],[80,40],[79.4,43.1],[77.7,45.7],[75.1,47.4],[72,48],[28,48],[24.9,48.6],[22.3,50.3],[20.6,52.9],[20,56],[20,68],[19.4,71.1],[17.7,73.7],[15.1,75.4],[12,76],[-32,76],[-35.1,75.4],[-37.7,73.7],[-39.4,71.1],[-40,68],[-40,56],[-40.6,52.9],[-42.3,50.3],[-44.9,48.6],[-48,48],[-79.5,48],[-111,48],[-116.4,46.9],[-120.9,43.9],[-123.9,39.4],[-125,34],[-125,14],[-123.9,8.6],[-120.9,4.1],[-116.4,1.1],[-111,0],[-74.4,0]],
  "short":{"from":[30,48],"to":[-50,48],"mid":[[10,55],[-12,41],[-32,54]],"hw":3.3,"label":"Under-Floor Duct","ssp":0.96},
  "ramps":[0.0718,0.4414],
  "boxes":[0.0239,0.2057,0.5084,0.8397],
  "pads":[0.1136,0.3026,0.5311,0.8553],
  "elev":[[0.4055,0],[0.4438,3],[0.5012,3],[0.5347,0]],
  "zones":[{"a":0.1543,"b":0.1914,"kind":"conv","v":4,"lap":[1,2],"label":"platter"},{"a":0.3577,"b":0.3947,"kind":"conv","v":4,"lap":[1,2]},{"a":0.5598,"b":0.5981,"kind":"conv","v":4,"lap":[1,2]},{"a":0.1543,"b":0.1914,"kind":"conv","v":-4,"lap":[3,3]},{"a":0.3577,"b":0.3947,"kind":"conv","v":-4,"lap":[3,3]},{"a":0.5598,"b":0.5981,"kind":"conv","v":-4,"lap":[3,3]},{"a":0.4055,"b":0.5478,"kind":"side","v":6,"on":[5,0.4,0],"lap":[2,3],"label":"cold-aisle gust"},{"a":0.0096,"b":0.0359,"kind":"boost","lat":[-6.2,0],"on":[3,0.5,0],"label":"power surge"}],
  "haz":[{"kind":"spin","lat":0,"len":3.3,"period":3.2,"phase":0,"label":"cooling fan","f":0.262,"skin":"fan"},{"kind":"spin","lat":0,"len":3.3,"period":3.2,"phase":0.5,"lap":[2,3],"f":0.3278,"skin":"fan"},{"kind":"spin","lat":0,"len":3.3,"period":3.2,"phase":0.25,"lap":[3,3],"f":0.2261,"skin":"fan"}],
  "sectors":[[0,"1 Rack Row A"],[0.1722,"2 Platter Hairpin"],[0.2739,"3 Fan Aisle"],[0.3744,"4 Left Platter"],[0.4773,"5 Cold Aisle"],[0.5789,"6 Platter Again"],[0.7165,"7 Router Row"]],
  "setpiece":{"f":0.1722,"label":"HARD DRIVE PLATTER (3 spinning U-turns)"}},
 {"name":"Topping Out",
  "desc":"Roof of an unfinished skyscraper. Wet cement, a swinging crane and a one-way drop.",
  "theme":"city",
  "look":"rooftop",
  "song":"rooftop",
  "sc":1.5,
  "hw":6.8,
  "g":24,
  "pts":[[-50,0],[-17.1,0],[22.3,0],[61.7,0],[69.4,1.5],[75.9,5.9],[95.6,25.6],[115.3,45.3],[118.8,50.5],[120,56.6],[120,83.3],[120,110],[119.2,113.8],[117.1,117.1],[113.8,119.2],[110,120],[78.8,120],[47.5,120],[44.6,119.4],[42.2,117.8],[40.6,115.4],[40,112.5],[40,77.5],[39.4,74.6],[37.8,72.2],[35.4,70.6],[32.5,70],[10,70],[-12.5,70],[-15.4,70.6],[-17.8,72.2],[-19.4,74.6],[-20,77.5],[-20,109.8],[-20,142],[-20.6,145.1],[-22.3,147.7],[-24.9,149.4],[-28,150],[-64,150],[-100,150],[-103.8,149.2],[-107.1,147.1],[-109.2,143.8],[-110,140],[-110,108],[-109.4,104.9],[-107.7,102.3],[-105.1,100.6],[-102,100],[-88,100],[-84.9,99.4],[-82.3,97.7],[-80.6,95.1],[-80,92],[-80,48],[-80.6,44.9],[-82.3,42.3],[-84.9,40.6],[-88,40],[-102,40],[-105.1,39.4],[-107.7,37.7],[-109.4,35.1],[-110,32],[-110,14],[-108.9,8.6],[-105.9,4.1],[-101.4,1.1],[-96,0],[-56.6,0]],
  "short":{"from":[-110,112],"to":[-110,28],"mid":[[-103,92],[-117,70],[-103,48]],"hw":3.4,"label":"Service Lift","ssp":0.93},
  "ramps":[0.059],
  "boxes":[0.0236,0.2465,0.4233,0.5814,0.8267],
  "pads":[0.112,0.2677,0.408,0.6321],
  "elev":[[0.1663,0],[0.237,4.5],[0.2818,4.5],[0.4929,4.5],[0.5401,4.5],[0.5542,0]],
  "zones":[{"a":0.3101,"b":0.3821,"kind":"slow","m":0.55,"lat":[-6.8,0],"lap":[1,2],"label":"wet cement"},{"a":0.3101,"b":0.3821,"kind":"boost","lat":[-6.8,0],"lap":[3,3],"label":"cured cement"}],
  "haz":[{"kind":"swing","side":1,"len":9,"amp":1.2,"period":3.4,"phase":0,"label":"crane girder","f":0.4705,"skin":"girder"},{"kind":"swing","side":-1,"len":9,"amp":1.2,"period":3.4,"phase":0.5,"f":0.4929,"skin":"girder"},{"kind":"swing","side":1,"len":10,"amp":1.35,"period":3,"phase":0.2,"label":"wrecking ball","lap":[2,3],"f":0.6568,"skin":"wball"}],
  "cliff":[0.5472],
  "sectors":[[0,"1 Site Gate"],[0.1946,"2 Hoist Ramp"],[0.3479,"3 Wet Cement"],[0.421,"4 Crane Hook"],[0.5472,"5 Girder Drop"],[0.6509,"6 Scaffold Alley"],[0.7771,"7 Lift Shaft"]],
  "setpiece":{"f":0.5472,"label":"GIRDER DROP (4.5 m)"},
  "deck":{"slab":11880234,"col":9058850,"cap":16765503}},
 {"name":"Lunar Lunchbreak",
  "desc":"Low gravity, mega ramps, and a meteor shower for dessert.",
  "theme":"moon",
  "song":"moon",
  "sc":1.6,
  "hw":7,
  "g":11,
  "pts":[[-50,0],[-4.2,0],[38.2,0],[80.7,0],[89.3,1.4],[96.9,5.6],[102.7,12],[114.8,31.1],[126.9,50.1],[129.2,55.2],[130,60.8],[130,94.9],[130,128.9],[130,162.9],[128.5,169.6],[124.4,175.1],[118.4,178.3],[92,185.8],[65.7,193.4],[62.1,193.7],[58.7,192.9],[55.8,190.8],[29.9,164.9],[3.9,138.9],[2.1,137.6],[-0.1,137.1],[-2.3,137.4],[-4.2,138.5],[-28.6,158.8],[-53,179.2],[-57.4,181.3],[-62.3,181],[-66.5,178.5],[-93.8,151.2],[-121.1,123.9],[-125.4,117.7],[-127.4,110.4],[-126.8,102.8],[-118.8,72],[-110.8,41.2],[-102.7,10.5],[-99.9,5],[-95.1,1.3],[-89.2,0]],
  "short":{"from":[64,193],"to":[-62,186],"mid":[],"hw":3.6,"label":"Crater Crossing","ssp":0.93},
  "ramps":[0.0368,0.3034],
  "boxes":[0.0057,0.369,0.7391,0.8598],
  "pads":[0.1287,0.4356,0.8414],
  "zones":[{"a":0.6,"b":0.6667,"kind":"ice","g":0.55,"label":"moon dust"}],
  "haz":[{"kind":"impact","lat":3,"r":4,"period":6,"phase":0,"lap":[2,3],"label":"meteor","f":0.0977,"skin":"meteor"},{"kind":"impact","lat":-3,"r":4,"period":6,"phase":0.33,"lap":[2,3],"f":0.3322,"skin":"meteor"},{"kind":"impact","lat":2,"r":4,"period":6,"phase":0.66,"lap":[2,3],"f":0.8736,"skin":"meteor"},{"kind":"impact","lat":-2,"r":4,"period":6,"phase":0.5,"lap":[3,3],"f":0.1529,"skin":"meteor"}],
  "sectors":[[0,"1 Landing Pad"],[0.0368,"2 Mega Ramp"],[0.3529,"3 Rover Lane"],[0.4839,"4 Crater Rim"],[0.5885,"5 Crater Dent"],[0.7391,"6 Shower Alley"],[0.8414,"7 Last Orbit"]],
  "setpiece":{"f":0.0368,"label":"MEGA RAMP (60 m of air)"}},
 {"name":"Cloud Nine Skyway",
  "desc":"No guard rails. Wind gusts, collapsing panels and a very long way down.",
  "theme":"sky",
  "song":"sky",
  "sc":1.3,
  "hw":7.4,
  "g":30,
  "open":1,
  "pts":[[-25,1.8],[12.6,-5],[49.7,-11.8],[86.7,-18.5],[123.8,-25.2],[139.4,-25],[153.7,-18.8],[164.5,-7.7],[183.6,21.6],[202.6,50.9],[207.8,63.5],[208.3,77],[204,89.9],[188,119],[172.1,148.1],[162.8,158.3],[150,163.3],[136.3,162.1],[98.5,149.5],[91.4,148.7],[84.6,150.9],[79.3,155.7],[76.5,162.2],[76.5,169.3],[83.8,202.1],[83.9,212.8],[79.7,222.7],[71.8,230],[61.6,233.5],[22.3,238.5],[-17.1,243.4],[-29.2,242.4],[-40,236.7],[-73.9,208.4],[-107.7,180.2],[-116.6,168.5],[-119.2,154],[-117.3,115.7],[-115.4,77.3],[-114,70.4],[-110.6,64.1],[-92.9,40.5],[-75.2,16.9],[-69.1,11.4],[-61.5,8.5]],
  "short":{"from":[126,160],"to":[80,196],"mid":[[100,170]],"hw":3.4,"label":"Cloud Chute"},
  "ramps":[0.0766,0.6044],
  "boxes":[0.0128,0.2796,0.3979,0.623,0.8399],
  "pads":[0.0255,0.0476,0.1056,0.5661,0.5824,0.6404],
  "zones":[{"a":0.0974,"b":0.1682,"kind":"side","v":-4,"on":[6,0.4,0],"label":"wind gust"},{"a":0.3086,"b":0.377,"kind":"side","v":4,"on":[6,0.4,0.5]},{"a":0.5592,"b":0.6555,"kind":"side","v":5.5,"on":[4,0.5,0],"lap":[3,3],"label":"storm gust"}],
  "haz":[{"kind":"impact","lat":0,"r":3.5,"period":5,"phase":0.2,"lap":[3,3],"label":"lightning","f":0.1323,"skin":"bolt"},{"kind":"impact","lat":1,"r":3.5,"period":5,"phase":0.6,"lap":[3,3],"f":0.326,"skin":"bolt"}],
  "gaps":[0.0766,0.6044],
  "gapLen":12,
  "rails":[[0.1508,0.2007],[0.2668,0.3132],[0.3712,0.4258],[0.4466,0.5081],[0.5197,0.5812],[0.645,0.6833],[0.761,0.7993],[0.8619,0.8979],[0.935,0.9733]],
  "sectors":[[0,"1 Departure Deck"],[0.0766,"2 First Gap"],[0.2517,"3 Gust Alley"],[0.4258,"4 The Eye"],[0.5267,"5 Storm Hook"],[0.6044,"6 Second Gap"],[0.8213,"7 Aurora Arc"]],
  "setpiece":{"f":0.0766,"label":"CLOUD GAP (ramp, gap, no rails)"}}
];
const CUPS=[{name:'Nine to Five Cup',sub:'The office makes a run for it',tracks:[0,1,2,3],key:'cup'},{name:'Beyond the Building Cup',sub:'The escape gets absurd',tracks:[4,5,6,7],key:'cup2'}];
TRACKS.forEach(t=>{t.id=t.name.toLowerCase().replace(/[^a-z]+/g,'-').replace(/-$/,'')});/* stable key for saved bests: the M2 tracks were rebuilt, so numeric keys from older saves are simply left alone */
const bestKey=(t,cls,laps)=>TRACKS[t].id+'_'+cls+'_'+laps;
const CLASSES=[{name:'Intern',desc:'Easy. Slower chairs, gentle rivals.',sp:.86,ai:.915,rb:.05,sk:0},{name:'Manager',desc:'Normal speed, a fair fight.',sp:1,ai:.895,rb:.05,sk:.5},{name:'Executive',desc:'Fast, and they want your job.',sp:1.13,ai:.907,rb:.05,sk:1,vs:.12}];
const ITEMS={coffee:{ic:'☕',name:'Espresso Shot'},staple:{ic:'📎',name:'Staple Shot'},plane:{ic:'✈️',name:'Paper Plane'},puddle:{ic:'⚠️',name:'Wet Floor'},shield:{ic:'🛡️',name:'Bubble Wrap'},storm:{ic:'📧',name:'Reply-All'}};
const POINTS=[10,7,5,3,2,1];
const NETMAX=8,/* SGP-047: online room cap (host + 7; e.js accepts 7 guests) */NR=6,BASE=30,ACC=17,TURN=2.0;

/* ---------- audio ---------- */
let AC=null,mG=null,sG=null,roll=null,rollG=null,rollF=null,sq=null,sqG=null,noiseBuf=null;
function initAudio(){if(AC){if(AC.state==='suspended')AC.resume();return}
  try{AC=new (window.AudioContext||window.webkitAudioContext)();
    const comp=AC.createDynamicsCompressor();comp.connect(AC.destination);
    mG=AC.createGain();sG=AC.createGain();mG.connect(comp);sG.connect(comp);setVol();
    noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    roll=AC.createBufferSource();roll.buffer=noiseBuf;roll.loop=true;rollF=AC.createBiquadFilter();rollF.type='lowpass';rollF.frequency.value=300;rollG=AC.createGain();rollG.gain.value=0;roll.connect(rollF);rollF.connect(rollG);rollG.connect(sG);roll.start();
    sq=AC.createBufferSource();sq.buffer=noiseBuf;sq.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=6;sqG=AC.createGain();sqG.gain.value=0;sq.connect(f);f.connect(sqG);sqG.connect(sG);sq.start();
  }catch(e){AC=null}}
function setVol(){if(!AC)return;mG.gain.value=SAVE.opt.music*.5;sG.gain.value=SAVE.opt.sfx}
function tone(f,d,type,v,slide,t0,dest){if(!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=t0||AC.currentTime;o.type=type||'square';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v||.07,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(dest||sG);o.start(t);o.stop(t+d+.03)}catch(e){}}
function noise(d,v,type,freq,t0,dest){if(!AC)return;try{const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=t0||AC.currentTime;s.buffer=noiseBuf;f.type=type||'highpass';f.frequency.value=freq||6000;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(dest||sG);s.start(t,Math.random()*.5);s.stop(t+d+.02)}catch(e){}}
const sfx={pick:()=>{tone(660,.08);tone(990,.14,'square',.07,0,AC&&AC.currentTime+.08)},boost:()=>{tone(200,.5,'sawtooth',.09,3.4);noise(.4,.12,'bandpass',1200)},hit:()=>{tone(320,.5,'sawtooth',.1,.22);noise(.25,.15,'lowpass',900)},bump:()=>{tone(110,.12,'square',.09,.6);noise(.08,.12,'lowpass',500)},use:()=>tone(520,.15,'triangle',.12,1.8),shield:()=>tone(880,.25,'sine',.12,.5),tick:()=>tone(440,.16,'square',.09),go:()=>tone(880,.55,'square',.09),
  sel:()=>tone(700,.06,'square',.05),ok:()=>{tone(520,.07,'square',.06);tone(780,.1,'square',.06,0,AC&&AC.currentTime+.07)},back:()=>tone(300,.08,'square',.05,.7),lap:()=>{tone(784,.1);tone(1047,.2,'square',.07,0,AC&&AC.currentTime+.1)},pad:()=>tone(300,.3,'sawtooth',.08,3),
  fin:()=>{[523,659,784,1047,1319].forEach((f,i)=>tone(f,.25,'square',.08,0,AC.currentTime+i*.12))}};

/* ---------- music: small step sequencer, tunes generated from seeds ---------- */
const LYD=[0,2,4,6,7,9,11],MAJ=[0,2,4,5,7,9,11],MIN=[0,2,3,5,7,8,10],DOR=[0,2,3,5,7,9,10],MIX=[0,2,4,5,7,9,10];
const SONGS={
 menu:{bpm:108,root:57,scale:MAJ,prog:[0,5,3,4],seed:11,lead:'triangle',arp:1,hat16:0},
 office:{bpm:138,root:60,scale:MAJ,prog:[0,4,5,3],seed:23,lead:'square',arp:0,hat16:0},
 city:{bpm:146,root:62,scale:MIX,prog:[0,6,3,0],seed:41,lead:'sawtooth',arp:0,hat16:1},
 server:{bpm:132,root:57,scale:MIN,prog:[0,5,2,6],seed:57,lead:'square',arp:1,hat16:1},
 moon:{bpm:120,root:64,scale:DOR,prog:[0,3,6,4],seed:73,lead:'triangle',arp:1,hat16:0},
 sky:{bpm:112,root:62,scale:LYD,prog:[0,4,5,3],seed:131,lead:'triangle',arp:1,hat16:0},
 garage:{bpm:126,root:55,scale:MIN,prog:[0,5,3,6],seed:211,lead:'sawtooth',arp:1,hat16:1},
 airport:{bpm:134,root:64,scale:LYD,prog:[0,4,3,5],seed:307,lead:'square',arp:0,hat16:1},
 rooftop:{bpm:142,root:58,scale:DOR,prog:[0,6,4,3],seed:401,lead:'sawtooth',arp:0,hat16:1},
 win:{bpm:126,root:60,scale:MAJ,prog:[0,3,4,0],seed:91,lead:'square',arp:1,hat16:0}
};
const MUS={song:null,name:'',step:0,next:0,rate:1,pat:null};
function buildSong(s){const R=rng(s.seed),rh=[[1,0,1,1,0,1,1,0],[1,1,0,1,1,0,1,0],[1,0,0,1,1,1,0,1],[1,0,1,0,1,1,0,1],[1,1,1,0,1,0,1,1]];
  const motif=oct=>{const r=rh[Math.floor(R()*rh.length)],o=[];let d=[0,2,4][Math.floor(R()*3)];for(let i=0;i<8;i++){if(!r[i]){o.push(null);continue}if(i===0||i===4)d=[0,2,4,7][Math.floor(R()*4)];else d+=[-2,-1,-1,1,1,2][Math.floor(R()*6)];d=clamp(d,-2,9);o.push(d+oct*7)}return o};
  const A1=motif(0),A2=motif(0),B1=motif(1),B2=motif(0),C=[4,null,2,null,0,null,null,null],C2=[2,null,4,null,7,null,null,null];
  return{bars:[A1,A2,A1,C,A1,A2,A1,C2,B1,B2,B1,C,A1,A2,A1,C2],bass:[1,0,1,1,0,1,1,0]}}
function deg(s,ch,d){const n=s.scale.length,i=ch+d,o=Math.floor(i/n);return s.root+s.scale[((i%n)+n)%n]+o*12}
const mf=m=>440*Math.pow(2,(m-69)/12);
function playMusic(name){if(MUS.name===name)return;MUS.name=name;MUS.song=SONGS[name]||null;MUS.rate=1;if(MUS.song){MUS.pat=buildSong(MUS.song);MUS.step=0;MUS.next=AC?AC.currentTime+.08:0}}
function stopMusic(){MUS.name='';MUS.song=null}
function musicTick(){if(!AC||!MUS.song||AC.state!=='running')return;const s=MUS.song,sd=60/(s.bpm*MUS.rate)/2;if(MUS.next<AC.currentTime-.3)MUS.next=AC.currentTime+.05;
  while(MUS.next<AC.currentTime+.18){const st=MUS.step,t=MUS.next,bar=Math.floor(st/8)%16,i=st%8,ch=s.prog[bar%4];
    const L=MUS.pat.bars[bar][i];if(L!=null){let len=1;while(i+len<8&&MUS.pat.bars[bar][i+len]==null)len++;tone(mf(deg(s,ch,L)+12),sd*Math.min(len,3)*.92,s.lead,.05,0,t,mG)}
    if(MUS.pat.bass[i])tone(mf(deg(s,ch,i===3||i===6?4:0)-24),sd*.9,'triangle',.13,0,t,mG);
    if(s.arp){tone(mf(deg(s,ch,[0,2,4,2][i%4])),sd*.45,'square',.018,0,t,mG);tone(mf(deg(s,ch,[4,7,2,4][i%4])),sd*.4,'square',.014,0,t+sd/2,mG)}
    if(i===0||i===4||(i===7&&bar%2))tone(120,.16,'sine',.3,.35,t,mG);
    if(i===2||i===6)noise(.13,.11,'bandpass',1800,t,mG);
    noise(.03,.035,'highpass',7500,t,mG);if(s.hat16)noise(.02,.02,'highpass',8000,t+sd/2,mG);
    MUS.step++;MUS.next+=sd}}
setInterval(()=>musicTick(),60);

/* ---------- three helpers ---------- */
const lin=h=>new THREE.Color(h).convertSRGBToLinear();
const _mc={};
/* Standard PBR materials everywhere (IBL comes from scene.environment when High graphics + HDR loaded) */
function M(c,o){if(o)return new THREE.MeshStandardMaterial(Object.assign({color:lin(c),roughness:.8,metalness:0},o));return _mc[c]||(_mc[c]=new THREE.MeshStandardMaterial({color:lin(c),roughness:.8,metalness:0}))}
function MP(c,sh,o){return new THREE.MeshStandardMaterial(Object.assign({color:lin(c),roughness:clamp(1.12-(sh||60)/100,.14,.9),metalness:(sh||60)>=100?.5:.1},o||{}))}
function MB(c,o){return new THREE.MeshBasicMaterial(Object.assign({color:lin(c)},o||{}))}
/* merged vertex-colour material: Standard on High, Lambert on Low (cheaper, no IBL) */
function VM(rough,metal,o){return SAVE.opt.gfx?new THREE.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:rough,metalness:metal||0},o||{})):new THREE.MeshLambertMaterial(Object.assign({vertexColors:true},o||{}))}
function ctex(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rx)t.repeat.set(rx,ry||rx);t.anisotropy=4;return t}
const _gc={};
function rbox(w,h,d,r){const k=[w,h,d,r].join();if(_gc[k])return _gc[k];r=Math.min(r,w/2-.001,h/2-.001);const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const b=Math.min(r*.6,d*.3),g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:3});g.center();return _gc[k]=g}
function geo(k,f){return _gc[k]||(_gc[k]=f())}
function add(par,g,mat,x,y,z){const m=new THREE.Mesh(g,mat);m.position.set(x||0,y||0,z||0);par.add(m);return m}
const gSph=r=>geo('s'+r,()=>new THREE.SphereGeometry(r,16,12));
const gCyl=(a,b,h,s)=>geo('c'+[a,b,h,s].join(),()=>new THREE.CylinderGeometry(a,b,h,s||14));
const gBox=(w,h,d)=>geo('b'+[w,h,d].join(),()=>new THREE.BoxGeometry(w,h,d));

/* ---------- static scenery / part batcher: merges unit shapes and GLB models into one vertex-coloured geometry ---------- */
const UG={get box(){return geo('ub',()=>new THREE.BoxGeometry(1,1,1))},get cyl(){return geo('uc',()=>new THREE.CylinderGeometry(1,1,1,10))},get cyl2(){return geo('uc2',()=>new THREE.CylinderGeometry(1,1,1,14,1))},get cone(){return geo('uco',()=>new THREE.CylinderGeometry(.55,1,1,10))},get sph(){return geo('us',()=>new THREE.IcosahedronGeometry(1,1))},get sph2(){return geo('us2',()=>new THREE.SphereGeometry(1,16,10))},get sphS(){return geo('usS',()=>new THREE.SphereGeometry(1,10,7))},get sphT(){return geo('usT',()=>new THREE.SphereGeometry(1,6,4))},get sph3(){return geo('us3',()=>new THREE.SphereGeometry(1,26,16))},get rock(){return geo('ur',()=>new THREE.DodecahedronGeometry(1,0))},get dome(){return geo('ud',()=>new THREE.SphereGeometry(1,14,7,0,Math.PI*2,0,Math.PI/2))},
  tcyl(rt,rb,seg){return geo('utc'+rt+','+rb+','+seg,()=>new THREE.CylinderGeometry(rt,rb,1,Math.min(12,seg||12),1))}};
const _W=new THREE.Color(1,1,1);
class Batch{
  constructor(cell){this.cell=cell||0;this.cs=new Map();this.base=new THREE.Matrix4();this.m=new THREE.Matrix4();this.nm=new THREE.Matrix3();this.v=new THREE.Vector3();this.q=new THREE.Quaternion();this.e=new THREE.Euler();this.s=new THREE.Vector3();this.t=new THREE.Vector3();this.ut=0;this.ao=0;this.jit=0;this.sat=1;this.glow=1}
  /* options: ut = metres per texture tile for box-projected UVs, ao = bake ground-contact darkening, jit = per-instance brightness variation, sat = colour saturation (<1 mutes toy colours), glow = colour multiplier (HDR emissive for bloom) */
  opt(o){Object.assign(this,o);return this}
  at(x,y,z,ry){this.base.makeRotationY(ry||0);this.base.setPosition(x,y,z);return this}
  atE(x,y,z,rx,ry,rz){this.e.set(rx||0,ry||0,rz||0,'XYZ');this.base.makeRotationFromEuler(this.e);this.base.setPosition(x,y,z);return this}
  _tg(){const k=this.cell?Math.floor(this.m.elements[12]/this.cell)+','+Math.floor(this.m.elements[14]/this.cell):'0';let t=this.cs.get(k);if(!t){t={p:[],n:[],c:[],i:[],u:[]};this.cs.set(k,t)}return t}
  _put(P,Nn,C,I,col,tint){const T=this._tg(),off=T.p.length/3,v=this.v,m=this.m,nm=this.nm,n=P.length/3,tp=T.p,tn=T.n,tc=T.c,tu=T.u,ut=this.ut,ao=this.ao,sat=this.sat,gl=this.glow,e=m.elements;
    let jt=1;if(this.jit){const h=Math.sin(e[12]*12.9898+e[14]*78.233)*43758.5453;jt=1+((h-Math.floor(h))-.5)*this.jit}
    for(let i=0;i<n;i++){v.set(P[i*3],P[i*3+1],P[i*3+2]).applyMatrix4(m);const px=v.x,py=v.y,pz=v.z;tp.push(px,py,pz);v.set(Nn[i*3],Nn[i*3+1],Nn[i*3+2]).applyMatrix3(nm).normalize();tn.push(v.x,v.y,v.z);
      let r,g,b;if(C){r=C[i*3]*tint.r;g=C[i*3+1]*tint.g;b=C[i*3+2]*tint.b}else{r=col.r;g=col.g;b=col.b}
      if(sat!==1){const l=r*.2126+g*.7152+b*.0722;r=l+(r-l)*sat;g=l+(g-l)*sat;b=l+(b-l)*sat}
      let f=jt*gl;if(ao){const h=clamp(py/1.6,0,1);f*=ao+(1-ao)*h*h*(3-2*h)}
      tc.push(r*f,g*f,b*f);
      if(ut){const ax=Math.abs(v.x),ay=Math.abs(v.y),az=Math.abs(v.z);if(ay>=ax&&ay>=az)tu.push(px/ut,pz/ut);else if(ax>=az)tu.push(pz/ut,py/ut);else tu.push(px/ut,py/ut)}}
    const ti=T.i;if(I){for(let i=0;i<I.length;i++)ti.push(I[i]+off)}else for(let i=0;i<n;i++)ti.push(off+i)}
  add(g,color,x,y,z,sx,sy,sz,ry,rx,rz){this.e.set(rx||0,ry||0,rz||0,'YXZ');this.q.setFromEuler(this.e);this.m.compose(this.t.set(x,y,z),this.q,this.s.set(sx,sy,sz)).premultiply(this.base);this.nm.getNormalMatrix(this.m);
    this._put(g.attributes.position.array,g.attributes.normal.array,null,g.index?g.index.array:null,lin(color),null);return this}
  /* a prop from the GLB library (colours baked in); returns false if the library/prop is missing so callers can fall back */
  model(name,x,y,z,sx,sy,sz,ry,tint,rx,rz){const L=GFX.lib(name);if(!L)return false;this.e.set(rx||0,ry||0,rz||0,'YXZ');this.q.setFromEuler(this.e);this.m.compose(this.t.set(x,y,z),this.q,this.s.set(sx,sy==null?sx:sy,sz==null?sx:sz)).premultiply(this.base);this.nm.getNormalMatrix(this.m);
    this._put(L.p,L.n,L.c,L.i,null,!tint?_W:tint.isColor?tint:tint<=2?new THREE.Color(tint,tint,tint):lin(tint));return this}
  box(w,h,d,c,x,y,z,ry,rx,rz){return this.add(UG.box,c,x,y,z,w,h,d,ry,rx,rz)}
  cyl(r,h,c,x,y,z,rx,rz){return this.add(UG.cyl,c,x,y,z,r,h,r,0,rx,rz)}
  cyl2(r,h,c,x,y,z,rx,rz){return this.add(UG.cyl2,c,x,y,z,r,h,r,0,rx,rz)}
  cone(r,h,c,x,y,z){return this.add(UG.cone,c,x,y,z,r,h,r)}
  sph(r,c,x,y,z,sy){return this.add(UG.sph,c,x,y,z,r,r*(sy||1),r)}
  rock(r,c,x,y,z,ry){return this.add(UG.rock,c,x,y,z,r,r*.7,r,ry,ry*2)}
  dome(r,c,x,y,z,sy){return this.add(UG.dome,c,x,y,z,r,r*(sy||1),r)}
  get empty(){return this.cs.size===0}
  _geo(T){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(T.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(T.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(T.c,3));if(T.u.length){g.setAttribute('uv',new THREE.Float32BufferAttribute(T.u,2));g.setAttribute('uv2',new THREE.Float32BufferAttribute(T.u,2))}g.setIndex(T.i);return g}
  geometry(){const T=this.cs.get('0');return T?this._geo(T):null}
  /* one Mesh (or a Group of spatial chunks, so culling works) */
  mesh(basic,rough,metal,cmat){if(!this.cs.size)return null;const mat=cmat||(basic?new THREE.MeshBasicMaterial({vertexColors:true}):VM(rough==null?.78:rough,metal||0)),out=[];
    for(const T of this.cs.values()){const m=new THREE.Mesh(this._geo(T),mat);if(!basic){m.castShadow=true;m.receiveShadow=true}out.push(m)}
    if(out.length===1)return out[0];const G=new THREE.Group();for(const m of out)G.add(m);return G}
}

/* ---------- racer model: chair + driver, merged into a few PBR meshes with realistic materials, with animation handles ---------- */
const RMATS={};
const RCLS={matte:[.92,0,0,'cloth'],fabric:[.95,0,0,'mesh'],leather:[.42,.04,.04,'leather'],gloss:[.3,.12,.1],rubber:[.65,0,0],chrome:[.2,1,.55,'metal'],gold:[.28,1,.6,'metal'],brass:[.32,.9,.5,'metal'],skin:[.62,0,0],hair:[.5,0,0],ceramic:[.1,.06,.06],wood:[.55,0,0],glass:[.08,.1,.1]};
function rmat(k){if(RMATS[k])return RMATS[k];const P=RCLS[k],m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:P[0],metalness:P[2]});m.userData={keep:1,r:P[0],mEnv:P[1],mNo:P[2],tex:P[3]||null};if(k==='glass'){m.transparent=true;m.opacity=.55}RMATS[k]=m;racerTex(m);return m}
/* detail maps (normal+roughness) on the racer materials, High graphics only */
function racerTex(m){const u=m.userData,rc=GFX.rc,set=SAVE.opt.gfx&&rc&&u.tex?rc[u.tex]:null,n=set&&set.n||null,r=set&&set.r||null;if(m.normalMap!==n||m.roughnessMap!==r){m.normalMap=n;m.roughnessMap=r;if(n){const q=u.tex==='cloth'?.4:u.tex==='metal'?.4:.65;m.normalScale.set(q,q)}m.roughness=r?1:u.r;m.needsUpdate=true}}
function refreshRacerMats(){for(const k in RMATS)racerTex(RMATS[k])}
/* called when the scene's environment map is (un)available */
function applyEnv(root,env,I){root.traverse(o=>{if(!o.material)return;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if(!m.isMeshStandardMaterial)continue;const u=m.userData;m.envMapIntensity=I*((u&&u.envK)||1);if(u&&u.mEnv!=null)m.metalness=env?u.mEnv:u.mNo}})}
function makeRacer0(dr,ch){
  refreshRacerMats();
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.body=b;g.wheels=[];g.legs=[];g.arms=[];g.jig=[];g.float=[];
  const gold=!!ch.gold,CHR=gold?0xd9b45a:0xc9ced6,DK=0x20232a,BLK=0x14161b,U=UG,rb=(w,h,d,r)=>rbox(w,h,d,r);
  const nb=()=>new Batch().opt({ut:.13});
  const bank={};const get=k=>bank[k]||(bank[k]=nb());
  const mk=(B,key,par,x,y,z)=>{const gm=B.geometry();if(!gm)return null;const m=new THREE.Mesh(gm,rmat(key));m.position.set(x||0,y||0,z||0);m.castShadow=true;par.add(m);return m};
  const flush=(par)=>{for(const k in bank)mk(bank[k],k,par)};
  /* ---- shared caster base: five-star legs with twin-wheel hoods ---- */
  const star=(n,R,leg,hub,col)=>{const G=get('gloss'),C=get('chrome');G.at(0,0,0,0).cyl2(.07,.08,leg,0,.17,0).add(U.tcyl(.035,.07,16),leg,0,.23,0,1,.07,1);
    for(let i=0;i<n;i++){const a=(i+.5)*Math.PI*2/n,sx=Math.sin(a),sz=Math.cos(a);
      G.atE(sx*R*.5,.15,sz*R*.5,0,a,0).add(U.tcyl(.024,.036,10),leg,0,0,0,1,R*1.05,1,0,Math.PI/2,0).add(U.sphS,leg,0,0,R*.52,.04,.03,.04);
      G.at(sx*R,0,sz*R,a).add(U.box,leg,0,.112,0,.045,.07,.07);C.at(sx*R,0,sz*R,a).cyl2(.014,.09,col||CHR,0,.12,0);G.at(sx*R,0,sz*R,a).add(U.box,leg,0,.074,0,.03,.03,.1);
      const w=new THREE.Group();w.position.set(sx*R,.062,sz*R);w.rotation.z=Math.PI/2;b.add(w);const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).cyl2(.062,.046,0x15171c,0,0,0).cyl2(.04,.052,0x8d939d,0,0,0);const wm=new THREE.Mesh(wb.geometry(),rmat('rubber'));wm.castShadow=true;w.add(wm);g.wheels.push(w)}};
  let dy=0,dz=0;const drvSeat=.6;
  const M=ch.model,col=ch.color,c2=ch.color2;
  if(M==='office'){
    const mat=gold?'gold':ch.fab?'fabric':'leather',Cu=get(mat),G=get('gloss'),C=get('chrome');
    star(5,.4,DK,0,gold?CHR:null);
    C.at(0,0,0,0).add(U.tcyl(.032,.032,14),CHR,0,.37,0,1,.3,1).add(U.tcyl(.05,.05,14),DK,0,.27,0,1,.1,1);
    G.at(0,0,0,0).add(U.box,DK,0,.485,0,.34,.05,.3).add(U.box,DK,0,.46,.05,.12,.06,.18);C.add(U.tcyl(.011,.011,8),CHR,.2,.46,.12,1,.18,1,0,Math.PI/2,0);
    G.at(0,0,0,0).add(rb(.64*ch.w,.04,.58,.02),DK,0,.505,0,1,1,1);
    Cu.at(0,0,0,0).add(rb(.62*ch.w,.1,.58,.045),col,0,.55,.005,1,1,1).add(rb(.5*ch.w,.035,.42,.02),col,0,.607,.015,1,1,1);
    if(ch.stripe)Cu.add(rb(.1,.012,.5,.005),c2,0,.62,.015,1,1,1);
    const bk=ch.back;Cu.atE(0,.6,-.3,-.12,0,0);Cu.add(rb(.56*ch.w,bk,.07,.04),col,0,bk/2,0,1,1,1);Cu.add(rb(.46*ch.w,bk*.94,.025,.02),c2,0,bk/2,-.05,1,1,1);
    if(ch.back<.7&&!ch.tuft){G.atE(0,.6,-.3,-.12,0,0).add(rb(.5*ch.w,.05,.04,.015),DK,0,bk*.92,.045,1,1,1)}
    C.atE(0,.6,-.3,-.12,0,0).add(U.box,CHR,0,-.06,-.03,.04,.22,.035);
    if(ch.stripe){Cu.add(rb(.14,bk*.9,.075,.03),c2,0,bk/2,.012,1,1,1);Cu.add(rb(.58*ch.w,.09,.08,.03),c2,0,bk-.03,.004,1,1,1)}
    if(ch.tuft)for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)Cu.add(U.sphT,c2,i*.15,bk*(.35+j*.35),.04,.022,.022,.022);
    if(ch.head){Cu.add(rb(.28,.15,.07,.04),c2,0,bk+.12,.02,1,1,1);C.add(U.box,CHR,-.07,bk+.02,-.01,.012,.1,.012).add(U.box,CHR,.07,bk+.02,-.01,.012,.1,.012)}
    if(ch.arms)for(const s of[-1,1]){G.at(0,0,0,0).add(rb(.07,.04,.34,.018),DK,s*.34*ch.w,.77,.02,1,1,1);C.at(0,0,0,0).add(U.tcyl(.018,.018,10),CHR,s*.34*ch.w,.68,.04,1,.2,1);G.add(U.box,DK,s*.3*ch.w,.63,.03,.1,.035,.05)}
  }else if(M==='stool'){
    star(5,.33,DK,0,null);const C=get('chrome'),L=get('leather');C.at(0,0,0,0).add(U.tcyl(.03,.03,14),CHR,0,.62,0,1,.9,1).add(U.tcyl(.055,.055,14),DK,0,.3,0,1,.1,1);
    for(let i=0;i<4;i++)C.atE(0,.42,0,Math.PI/2,0,0).add(geo('ring',()=>new THREE.TorusGeometry(.26,.012,6,28)),CHR,0,0,0,1,1,1);
    L.at(0,0,0,0).add(U.tcyl(.27,.25,24),col,0,.97,0,1,.1,1).add(U.tcyl(.255,.255,24),0x1c1c1f,0,1.02,0,1,.02,1);get('gloss').at(0,0,0,0).add(U.tcyl(.22,.22,18),DK,0,.9,0,1,.03,1);dy=.4}
  else if(M==='bean'){
    const W=get('wood'),F=get('fabric'),C=get('chrome');for(const sx of[-1,1])for(const sz of[-1,1]){const w=new THREE.Group();w.position.set(sx*.34,.06,sz*.3);b.add(w);const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).cyl2(.06,.05,0x15171c,0,0,0).cyl2(.035,.056,0x8d939d,0,0,0);w.rotation.z=Math.PI/2;const wm=new THREE.Mesh(wb.geometry(),rmat('rubber'));w.add(wm);g.wheels.push(w);C.at(sx*.34,0,sz*.3,0).cyl2(.014,.1,CHR,0,.11,0)}
    W.at(0,0,0,0).add(rb(.86,.06,.78,.02),0x8a6a46,0,.2,0,1,1,1).add(rb(.9,.03,.82,.012),0x6e5336,0,.17,0,1,1,1);
    /* the bag: a low front lip, a deep sink in the middle, a tall soft hump behind and side bolsters (legs stay visible) */
    F.at(0,0,0,0).add(U.sph3,col,0,.36,-.04,.46,.15,.42).add(U.sph3,c2,0,.5,-.32,.38,.26,.2).add(U.sph3,col,-.32,.44,-.06,.13,.13,.3).add(U.sph3,col,.32,.44,-.06,.13,.13,.3);dy=-.12}
  else if(M==='ball'){
    star(4,.34,DK,0,null);const R=get('rubber'),C=get('chrome');C.at(0,0,0,0).add(U.tcyl(.03,.03,14),CHR,0,.25,0,1,.3,1);
    R.at(0,0,0,0).add(U.sph3,col,0,.5,0,.29,.26,.29);get('gloss').at(0,0,0,0).add(U.tcyl(.28,.28,24),c2,0,.27,0,1,.012,1).add(U.tcyl(.2,.2,18),DK,0,.3,0,1,.03,1);
    R.add(geo('seam',()=>new THREE.TorusGeometry(.29,.008,6,32)),0x2a5560,0,.5,0,1,1,1);dy=-.04}
  else if(M==='recliner'){
    const L=get('leather'),G=get('gloss'),C=get('chrome');star(4,.4,DK,0,null);C.at(0,0,0,0).add(U.tcyl(.035,.035,14),CHR,0,.3,0,1,.2,1);
    G.at(0,0,0,0).add(rb(.7,.05,.62,.02),DK,0,.43,0,1,1,1);L.at(0,0,0,0).add(rb(.76,.16,.68,.06),col,0,.52,.0,1,1,1).add(rb(.52,.06,.5,.03),c2,0,.62,.02,1,1,1);
    L.atE(0,.58,-.34,-.3,0,0).add(rb(.72,.62,.15,.07),col,0,.3,0,1,1,1).add(rb(.5,.4,.06,.04),c2,0,.32,.07,1,1,1);
    for(const s of[-1,1])L.at(0,0,0,0).add(rb(.14,.2,.7,.06),col,s*.43,.68,-.0,1,1,1).add(rb(.17,.04,.4,.02),c2,s*.43,.8,.0,1,1,1);
    L.atE(0,.45,.42,.3,0,0).add(rb(.5,.07,.34,.03),col,0,0,0,1,1,1);C.atE(0,.4,.32,.3,0,0).add(U.box,CHR,.18,0,0,.02,.02,.2).add(U.box,CHR,-.18,0,0,.02,.02,.2);dy=-.03}
  else if(M==='draft'){
    star(5,.34,DK,0,null);const C=get('chrome'),L=get('leather');C.at(0,0,0,0).add(U.tcyl(.025,.025,14),CHR,0,.65,0,1,1.0,1).add(U.tcyl(.05,.05,14),DK,0,.3,0,1,.1,1);
    C.atE(0,.5,0,Math.PI/2,0,0).add(geo('ring2',()=>new THREE.TorusGeometry(.24,.011,6,28)),CHR,0,0,0,1,1,1);for(const a of[0,2.1,4.2])C.at(0,.5,0,a).add(U.box,CHR,0,0,.12,.012,.012,.24);
    L.at(0,0,0,0).add(U.tcyl(.2,.19,20),col,0,1.06,0,1,.07,1);C.at(0,0,0,0).add(U.tcyl(.012,.012,8),CHR,0,1.2,-.22,1,.3,1);L.add(rb(.22,.12,.04,.02),col,0,1.36,-.24,1,1,1);dy=.5}
  else if(M==='bdog'){
    star(5,.38,DK,0,null);const Ce=get('ceramic'),C=get('chrome');C.at(0,0,0,0).add(U.tcyl(.03,.03,14),CHR,0,.33,0,1,.3,1);
    Ce.at(0,0,0,0).add(U.tcyl(.19,.13,22),0xf2f2ee,0,.43,.02,1,.34,1.15).add(U.sph3,0xf4f4f0,0,.57,.06,.27,.17,.33).add(U.tcyl(.08,.1,16),0xe8e8e4,0,.38,-.1,1,.2,1);
    get('gloss').at(0,0,0,0).add(geo('tseat',()=>{const t=new THREE.TorusGeometry(.2,.05,10,28);t.scale(1,1.22,1);return t}),0xe6e6e0,0,.67,.07,1,1,1).add(U.tcyl(.2,.2,22),0xcfeaf5,0,.655,.07,.7,.01,.9);
    Ce.atE(0,.7,-.2,-.9,0,0).add(rb(.42,.02,.38,.02),0xf2f2ee,0,.19,0,1,1,1);   // lid up
    Ce.at(0,0,0,0).add(rb(.5,.52,.2,.05),0xf4f4f0,0,.88,-.32,1,1,1).add(rb(.54,.05,.24,.025),0xe8e8e4,0,1.16,-.32,1,1,1);
    C.at(0,0,0,0).add(U.box,CHR,-.2,1.02,-.19,.035,.035,.06).add(U.tcyl(.02,.02,10),CHR,-.2,1.02,-.14,1,.07,1,Math.PI/2,0,0);dy=.04}
  else if(M==='jordan'){
    const C=get('chrome'),G=get('gloss'),L=get('leather'),GL=get('glass');
    for(const sx of[-1,1])for(const sz of[-1,1]){const w=new THREE.Group();w.position.set(sx*.4,.06,sz*.32);w.rotation.z=Math.PI/2;b.add(w);const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).cyl2(.06,.05,0x15171c,0,0,0).cyl2(.035,.056,0x8d939d,0,0,0);w.add(new THREE.Mesh(wb.geometry(),rmat('rubber')));g.wheels.push(w);C.at(sx*.4,0,sz*.32,0).cyl2(.014,.1,CHR,0,.11,0);
      C.at(0,0,0,0).add(U.tcyl(.014,.014,8),CHR,sx*.4,.5,sz*.32,1,.75,1)}
    G.at(0,0,0,0).add(rb(.92,.04,.74,.015),c2,0,.2,0,1,1,1).add(rb(.92,.04,.74,.015),c2,0,.62,0,1,1,1);C.add(U.box,CHR,0,.64,-.37,.92,.02,.02).add(U.box,CHR,0,.64,.37,.92,.02,.02);
    C.add(U.box,CHR,-.46,.64,0,.02,.02,.74).add(U.box,CHR,.46,.64,0,.02,.02,.74);C.atE(0,.45,-.38,-.2,0,0).add(U.tcyl(.012,.012,8),CHR,-.4,.2,0,1,.7,1).add(U.tcyl(.012,.012,8),CHR,.4,.2,0,1,.7,1).add(U.box,CHR,0,.52,0,.82,.02,.02);
    const bc=[0x2f6b3f,0x9a6a22,0xcfd8d6,0x3a4a7a,0x7a2a2a];for(let i=0;i<9;i++){const x=-.36+i*.09,k=bc[i%5];GL.at(0,0,0,0).add(U.tcyl(.03,.03,10),k,x,.36,-.2+(i&1)*.12,1,.2,1).add(U.tcyl(.012,.014,8),k,x,.5,-.2+(i&1)*.12,1,.12,1);g.jig.push(0)}
    for(let i=0;i<5;i++)GL.add(U.tcyl(.028,.022,8),0xdfeff2,-.34+i*.17,.7,.3,1,.1,1);
    L.at(0,0,0,0).add(U.tcyl(.24,.23,22),col,0,.7,0,1,.12,1).add(U.tcyl(.235,.235,22),0x1c1c1f,0,.77,0,1,.02,1);dy=.12;dz=0}
  else if(M==='captain'){
    star(5,.38,0x2a1d12,0,null);const W=get('wood'),Br=get('brass'),C=get('chrome'),F=get('fabric');
    W.at(0,0,0,0).add(U.tcyl(.05,.07,12),0x33241a,0,.3,0,1,.3,1).add(rb(.62,.08,.58,.02),col,0,.53,0,1,1,1);F.at(0,0,0,0).add(rb(.5,.05,.46,.02),c2===0xb08a3a?0x6b2a2a:c2,0,.595,.01,1,1,1);
    W.atE(0,.58,-.3,-.1,0,0);for(const s of[-1,1])W.add(U.box,0x3a281a,s*.28,.5,0,.05,1.0,.05);W.add(rb(.62,.12,.07,.03),col,0,1.03,0,1,1,1).add(U.box,0x3a281a,0,.9,0,.5,.03,.03).add(U.box,0x3a281a,0,.8,0,.5,.03,.03);
    for(let i=-2;i<=2;i++)W.add(U.box,0x4a3220,i*.1,.45,0,.04,.7,.03);
    for(const s of[-1,1]){W.at(0,0,0,0).add(rb(.07,.05,.5,.02),col,s*.33,.76,.03,1,1,1).add(U.box,0x3a281a,s*.33,.65,.24,.045,.22,.045);Br.add(U.sphS,0xb08a3a,s*.33,.79,.28,.04,.04,.04)}
    /* the ship's wheel sits in front of the captain on a brass arm from the right armrest, so both hands can steer it */
    Br.at(0,0,0,0).add(U.box,0xb08a3a,-.165,.94,.36,.33,.03,.03).add(U.box,0xb08a3a,-.33,.87,.36,.03,.17,.03).add(U.box,0xb08a3a,-.33,.8,.31,.03,.03,.12);
    {const hg=new THREE.Group();hg.position.set(0,.94,.38);b.add(hg);g.helm=hg;g.helmC={y:.94,z:.38};const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).add(geo('wheel',()=>new THREE.TorusGeometry(.15,.016,6,24)),0xc79a3a,0,0,0,1,1,1).add(U.tcyl(.04,.04,12),0x6a4a2a,0,0,.0,1,.05,1,Math.PI/2,0,0);
      for(let i=0;i<8;i++){const a=i*Math.PI/4;wb.add(U.cyl,0x6a4a2a,Math.sin(a)*.1,Math.cos(a)*.1,0,.011,.2,.011,0,0,-a).add(U.sphS,0x6a4a2a,Math.sin(a)*.215,Math.cos(a)*.215,0,.022,.022,.022)}
      const wm=new THREE.Mesh(wb.geometry(),rmat('wood'));wm.castShadow=true;hg.add(wm)}
    C.at(0,0,0,0).add(U.tcyl(.008,.008,6),0x8a8f98,.3,1.3,-.3,1,.5,1);F.at(0,0,0,0).add(U.box,0x8a2a2a,.3,1.45,-.3,.16,.1,.01);
    dy=0}
  else if(M==='trolley'){
    const C=get('chrome'),G=get('gloss'),P=get('rubber');
    for(const sx of[-1,1])for(const sz of[-1,1]){const w=new THREE.Group();w.position.set(sx*.3,.06,sz*.36);w.rotation.z=Math.PI/2;b.add(w);const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).cyl2(.06,.05,0x15171c,0,0,0).cyl2(.035,.056,0x8d939d,0,0,0);w.add(new THREE.Mesh(wb.geometry(),rmat('rubber')));g.wheels.push(w);C.at(sx*.3,0,sz*.36,0).cyl2(.014,.1,CHR,0,.11,0)}
    G.at(0,0,0,0).add(rb(.7,.04,.82,.015),0x5a5f68,0,.2,0,1,1,1);
    for(const sx of[-1,1]){C.at(0,0,0,0).add(U.box,CHR,sx*.34,.62,0,.02,.02,.8).add(U.box,CHR,sx*.34,.42,0,.02,.02,.8).add(U.box,CHR,sx*.34,.52,-.4,.02,.22,.02).add(U.box,CHR,sx*.34,.52,.4,.02,.22,.02)}
    for(let i=-4;i<=4;i++)C.add(U.box,CHR,0,.2,i*.09,.68,.012,.012);for(let i=-3;i<=3;i++)C.add(U.box,CHR,i*.11,.2,0,.012,.012,.8);
    /* basket wires: sides and front, so it reads as a trolley */
    for(const sx of[-1,1])for(let i=-3;i<=3;i++)C.add(U.box,CHR,sx*.34,.52,i*.105,.01,.2,.01);for(let i=-2;i<=2;i++)C.add(U.box,CHR,i*.11,.52,.4,.01,.2,.01);C.add(U.box,CHR,0,.62,.4,.68,.018,.018).add(U.box,CHR,0,.42,.4,.68,.018,.018);
    C.add(U.box,CHR,-.34,.9,-.42,.02,.02,.02).add(U.cyl,CHR,0,1.04,-.42,.012,.7,.012,0,0,Math.PI/2);for(const sx of[-1,1])C.add(U.box,CHR,sx*.34,.82,-.42,.02,.45,.02);
    P.at(0,0,0,0).add(rb(.58,.07,.5,.03),col,0,.5,.0,1,1,1);P.add(rb(.56,.4,.07,.03),col,0,.74,-.26,1,1,1);dy=-.08}
  else if(M==='barber'){
    const L=get('leather'),C=get('chrome'),G=get('gloss'),Pn=get('chrome');
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,sx=Math.sin(a)*.34,sz=Math.cos(a)*.34;const w=new THREE.Group();w.position.set(sx,.06,sz);w.rotation.z=Math.PI/2;b.add(w);const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).cyl2(.06,.05,0x15171c,0,0,0).cyl2(.035,.056,0x8d939d,0,0,0);w.add(new THREE.Mesh(wb.geometry(),rmat('rubber')));g.wheels.push(w);C.at(sx,0,sz,0).cyl2(.014,.1,CHR,0,.11,0)}
    C.at(0,0,0,0).add(U.tcyl(.4,.42,26),0xd7dbe2,0,.16,0,1,.06,1).add(U.tcyl(.12,.14,18),CHR,0,.28,0,1,.2,1).add(U.tcyl(.07,.07,16),CHR,0,.42,0,1,.18,1);G.add(U.tcyl(.15,.12,18),DK,0,.5,0,1,.06,1);
    L.at(0,0,0,0).add(rb(.76,.15,.7,.06),col,0,.57,.0,1,1,1).add(rb(.55,.06,.5,.03),0x8a2a32,0,.66,.02,1,1,1);L.atE(0,.58,-.34,-.18,0,0).add(rb(.74,.6,.16,.08),col,0,.3,0,1,1,1).add(rb(.5,.4,.06,.04),0x8a2a32,0,.32,.07,1,1,1);
    L.at(0,0,0,0);for(const s of[-1,1]){C.at(0,0,0,0).add(rb(.12,.05,.56,.02),0xd7dbe2,s*.42,.76,.03,1,1,1).add(U.box,0xd7dbe2,s*.42,.66,.26,.05,.22,.05);L.add(rb(.1,.035,.4,.016),col,s*.42,.8,.0,1,1,1)}
    C.atE(0,.33,.5,.35,0,0).add(rb(.46,.035,.24,.02),0xd7dbe2,0,0,0,1,1,1);C.at(0,0,0,0);for(const s of[-1,1])C.atE(s*.17,.45,.42,.75,0,0).add(U.box,0xd7dbe2,0,0,0,.025,.03,.24);dy=-.0}
  else if(M==='lawn'){
    const C=get('chrome'),F=get('fabric'),R=get('gloss');star(4,.34,0x383c44,0,null);C.at(0,0,0,0).add(U.tcyl(.03,.03,14),CHR,0,.3,0,1,.25,1);
    C.at(0,0,0,0);for(const s of[-1,1]){C.add(U.cyl,CHR,s*.28,.46,0,.014,.62,.014);C.atE(s*.25,.58,-.34,-.2,0,0).add(U.cyl,CHR,0,.33,0,.014,.66,.014);C.at(0,0,0,0).add(U.box,CHR,s*.3,.78,.08,.03,.025,.46).add(U.cyl,CHR,s*.3,.62,.29,.014,.32,.014);F.at(0,0,0,0).add(U.box,c2,s*.3,.795,.08,.045,.012,.4)}
    C.add(U.box,CHR,0,.45,-.2,.6,.02,.02).add(U.box,CHR,0,.45,.2,.6,.02,.02);
    for(let i=0;i<8;i++)F.at(0,0,0,0).add(U.box,i&1?c2:col,-.21+i*.06,.575,.0,.05,.012,.5);F.atE(0,.58,-.34,-.2,0,0);for(let i=0;i<8;i++)F.add(U.box,i&1?c2:col,-.21+i*.06,.31,0,.05,.62,.012);
    const bal=[[0xa8453a,-.3,0],[0x3f6aa5,.05,.1],[0xc9a23a,.32,-.05]];for(let i=0;i<3;i++){const[c,x,zz]=bal[i],gr=new THREE.Group();gr.position.set(x,1.1,-.35+zz);b.add(gr);const bb=get('gloss');const bt=new Batch().opt({ut:.4});bt.at(0,0,0,0).add(U.sph3,c,0,.55+i*.08,0,.15,.19,.15).add(U.cyl,0xcccccc,0,.25,0,.003,.55,.003);gr.add(new THREE.Mesh(bt.geometry(),rmat('gloss')));g.float.push(gr)}dy=-.02}
  else{star(5,.4,DK)}
  /* ---- driver: stylised character (h.js); the old mannequin below is only a fallback if that throws ---- */
  if(typeof CAST!=='undefined'){try{flush(b);g.chair=b.children.slice();CAST.attach(g,b,dr,ch);g.head=new THREE.Object3D();b.scale.setScalar(1.4);return g}catch(e){console.warn('driver build failed',e);if(g.rig){b.remove(g.rig.root);g.rig=null}for(const k in bank)delete bank[k]}}
  /* ---- procedural driver ---- */
  const D=new THREE.Group();D.position.set(0,dy,dz);b.add(D);g.drv=D;
  const SH=dr.shirt,PANTS=dr.pants||0x2b3140,SK=dr.skin,WH=0xe8e6e0,SHOE=0x1d1a18;
  const bT=nb(),bS=nb(),bH=nb();const bk={matte:bT,skin:bS,hair:bH};
  bT.at(0,0,0,0);
  for(const s of[-1,1])bT.add(U.tcyl(.075,.092,16),PANTS,s*.115,.665,.1,1,.43,1,0,Math.PI/2,0);
  bT.add(U.sph2,PANTS,0,.66,-.1,.18,.095,.15);
  bT.add(U.tcyl(.165,.15,22),SH,0,.82,-.1,1,.3,.74).add(U.tcyl(.2,.165,22),SH,0,1.03,-.1,1,.3,.7).add(U.sphS,SH,-.2,1.15,-.1,.07,.065,.07).add(U.sphS,SH,.2,1.15,-.1,.07,.065,.07).add(U.cyl2,0x15171c,0,.735,-.1,.16,.02,.12);
  bT.add(U.tcyl(.06,.065,12),WH,0,1.2,-.1,1,.04,1);bS.at(0,0,0,0).add(U.tcyl(.042,.046,12),SK,0,1.205,-.095,1,.1,1);
  if(dr.tie){bT.add(U.box,0x6b1f2b,0,1.02,.062,.045,.3,.012).add(U.box,0x6b1f2b,0,1.17,.05,.06,.045,.02)}
  if(dr.lanyard){bT.add(U.box,0xa8442f,-.05,1.04,.063,.014,.3,.008,0,0,.2).add(U.box,0xa8442f,.05,1.04,.063,.014,.3,.008,0,0,-.2).add(rb(.075,.1,.008,.008),WH,0,.9,.07,1,1,1)}
  /* head */
  const hS=nb(),hH=nb(),hG=nb(),hT=nb();hS.at(0,0,0,0);hH.at(0,0,0,0);hG.at(0,0,0,0);hT.at(0,0,0,0);
  hS.add(U.sph3,SK,0,0,0,.082,.108,.097).add(U.sphS,SK,0,-.062,.03,.07,.06,.075);
  for(const s of[-1,1]){hS.add(U.sphS,WH,s*.036,.016,.087,.0165,.011,.008);hT.add(U.sphT,0x2c2018,s*.036,.016,.094,.0085,.0095,.005);hT.add(U.box,dr.hair,s*.037,.044,.088,.032,.0065,.008,0,0,-s*.12);hS.add(U.sphS,SK,s*.083,0,-.004,.011,.027,.02)}
  hS.add(U.sphS,SK,0,-.016,.098,.015,.021,.02);hT.add(U.box,0x8a4f4a,0,-.056,.088,.036,.005,.006).add(U.box,0x7a4040,0,-.063,.085,.026,.004,.006);
  const hc=dr.hair,cap=(r,ang,B,c,y,sc)=>B.add(geo('cap'+r+ang,()=>new THREE.SphereGeometry(r,20,10,0,Math.PI*2,0,ang)),c,0,y==null?.006:y,-.012,sc||1,sc||1,sc||1);
  if(dr.glasses){for(const s of[-1,1])hG.add(geo('gl',()=>new THREE.TorusGeometry(.03,.0045,6,16)),BLK,s*.038,.016,.1,1,1,1);hG.add(U.box,BLK,0,.02,.1,.02,.005,.005)}
  if(dr.beard)hH.add(U.sph2,hc,0,-.06,.012,.092,.075,.092);
  hH.add(U.sph3,hc,0,.012,-.014,.086,.108,.1);  // hair mass (scalp), style adds volume below
  if(dr.style==='short'){cap(.106,Math.PI*.5,hH,hc,.01,1)}
  else if(dr.style==='spiky'){cap(.104,Math.PI*.46,hH,hc,.012,1);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;hH.add(geo('spk',()=>new THREE.ConeGeometry(.026,.075,8)),hc,Math.sin(a)*.052,.1,Math.cos(a)*.052-.012,1,1,1,0,Math.cos(a)*.5,-Math.sin(a)*.5)}hH.add(geo('spk'),hc,0,.125,-.012,1,1,1)}
  else if(dr.style==='pony'){cap(.108,Math.PI*.55,hH,hc,.008);hH.add(U.sph2,hc,0,.045,-.108,.04,.04,.04).add(U.tcyl(.025,.012,10),hc,0,-.03,-.135,1,.2,1,.3,0,0)}
  else if(dr.style==='bob'){cap(.11,Math.PI*.56,hH,hc,.008);hH.add(U.sph2,hc,0,-.03,-.03,.108,.1,.09);for(const s of[-1,1])hH.add(U.sph2,hc,s*.085,-.045,.02,.03,.08,.06)}
  else if(dr.style==='bun'){cap(.108,Math.PI*.54,hH,hc,.008);hH.add(U.sph2,hc,0,.1,-.06,.048,.045,.048)}
  else if(dr.style==='hardhat'){hG.add(geo('cap.12'+Math.PI*.48,()=>new THREE.SphereGeometry(.12,24,12,0,Math.PI*2,0,Math.PI*.48)),0xd8a92a,0,.025,-.008,1,1,1).cyl2(.14,.012,0xd8a92a,0,.035,.02).box(.03,.012,.16,0xc0951f,0,.14,-.005)}
  if(dr.headset){hG.add(geo('hs',()=>new THREE.TorusGeometry(.108,.01,8,24,Math.PI)),BLK,0,.01,0,1,1,1);for(const s of[-1,1])hG.cyl2(.03,.025,BLK,s*.105,0,0,0,Math.PI/2);hG.add(U.box,BLK,.1,-.035,.04,.008,.008,.08)}
  /* hands/arms/legs */
  for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.2,1.13,-.1);D.add(p);const aT=nb(),aS=nb();aT.at(0,0,0,0).add(U.sphS,SH,0,0,0,.062,.062,.062).add(U.tcyl(.056,.044,14),SH,0,-.14,0,1,.28,1).add(U.sphS,SH,0,-.285,0,.047,.047,.047);aT.atE(0,-.285,0,-.3,0,0).add(U.tcyl(.044,.034,14),SH,0,-.12,0,1,.25,1).add(U.tcyl(.036,.034,12),WH,0,-.25,0,1,.03,1);
    aS.atE(0,-.285,0,-.3,0,0).add(U.sphS,SK,0,-.31,.005,.036,.05,.026).add(U.sphT,SK,-s*.03,-.285,.026,.016,.03,.016);const am=nb();mk(aT,'matte',p);mk(aS,'skin',p);g.arms.push(p)}
  for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.115,.665,.31);D.add(p);const lb=nb(),lS=nb();lb.at(0,0,0,0).add(U.sphS,PANTS,0,0,0,.088,.088,.088).add(U.tcyl(.075,.056,16),PANTS,0,-.2,0,1,.4,1);
    lS.at(0,0,0,0).add(rb(.105,.075,.255,.034),SHOE,0,-.435,.06,1,1,1).add(rb(.108,.02,.26,.01),0x6b625a,0,-.472,.06,1,1,1);mk(lb,'matte',p);mk(lS,'leather',p);g.legs.push(p)}
  const H=new THREE.Group();H.position.set(0,1.34,-.09);D.add(H);g.head=H;mk(hS,'skin',H);mk(hH,'hair',H);mk(hT,'matte',H);mk(hG,'gloss',H);
  mk(bT,'matte',D);mk(bS,'skin',D);
  flush(b);
  b.scale.setScalar(1.4);
  return g;
}

/* styled racer: stylised proportions (big head, chunky hands), ink hull on every part */
function makeRacer(dr,ch){const g=makeRacer0(dr,ch);
  if(!g.rig&&g.head&&g.head.scale)g.head.scale.setScalar(1.22);
  if(g.rig&&g.rig.hull)g.hulls=[g.rig.hull];
  TOON.hullify(g);return g}
/* Inter-Office Mail: an original rolling steel mail cart with a rounded lid, brass slot, red flag and a bundle of envelopes */
function makeMail(){const g=new THREE.Group(),B=new Batch().opt({ut:.5}),Br=new Batch().opt({ut:.5}),U=UG,rb=(w,h,d,r)=>rbox(w,h,d,r);
  B.at(0,0,0,0).add(rb(1.5,.95,2.1,.1),0x2f5a8a,0,.85,0,1,1,1).add(rb(1.58,.14,2.18,.05),0x1f3b5c,0,.4,0,1,1,1).add(U.tcyl(.75,.75,20),0x2a527f,0,1.33,0,1,.42,1.4,0,Math.PI/2,0).add(rb(1.2,.04,1.8,.02),0xcfd6e0,0,.55,0,1,1,1);
  B.add(rb(1.2,.5,.04,.02),0xe8e4d8,0,.92,1.07,1,1,1).add(rb(.98,.34,.02,.01),0x1f3b5c,0,.92,1.085,1,1,1);
  Br.at(0,0,0,0).add(rb(.7,.07,.05,.03),0xb08a3a,0,1.12,1.05,1,1,1).add(U.box,0xb08a3a,.62,1.4,0,.03,.4,.03).add(U.box,0xb08a3a,.83,1.57,0,.04,.04,.04);for(const s of[-1,1])Br.add(U.sphS,0xb08a3a,s*.7,.5,.98,.05,.05,.05);
  B.add(U.box,0xbf3a2f,.8,1.62,0,.02,.18,.3).add(U.box,0xf2eee2,-.3,1.82,.2,.5,.05,.34,.3).add(U.box,0xf2eee2,.1,1.85,-.25,.46,.05,.3,-.4).add(U.box,0xe8dfc8,-.35,1.8,-.35,.4,.04,.28,.8);
  const bm=new THREE.Mesh(B.geometry(),rmat('gloss'));bm.castShadow=true;g.add(bm);const gm=new THREE.Mesh(Br.geometry(),rmat('brass'));g.add(gm);
  const wb=new Batch().opt({ut:.3});wb.at(0,0,0,0).cyl2(.2,.14,0x15171c,0,0,0).cyl2(.12,.16,0x8d939d,0,0,0);for(const sx of[-1,1])for(const sz of[-1,1]){const m=new THREE.Mesh(wb.geometry(),rmat('rubber'));m.rotation.z=Math.PI/2;m.position.set(sx*.7,.2,sz*.7);g.add(m)}
  g.scale.setScalar(.9);return g}
/* animate limbs: t phase, mode 0 scoot, 1 boost, 2 spin, 3 drift(dir) */
function poseRacer(g,dt,ph,speedN,mode,dir){
  if(g.rig){CAST.pose(g,dt,ph,speedN,mode,dir);for(const w of g.wheels)w.rotation.x+=speedN*dt*30;if(g.float.length){const t=performance.now()/1000;g.float.forEach((f,i)=>{f.rotation.z=Math.sin(t*1.7+i*2)*.12;f.rotation.x=Math.cos(t*1.3+i)*.08;f.position.y=1.1+Math.sin(t*2+i)*.025})}if(g.jig.length)g.body.rotation.z=Math.sin(ph*7)*.012*speedN;return}
  const L=g.legs,A=g.arms,k=Math.min(1,dt*10);let l0,l1,a0,a1,az0=0,az1=0;
  if(mode===1){l0=l1=-1.45;a0=a1=-2.9+Math.sin(ph*3)*.15;az0=-.35;az1=.35}
  else if(mode===2){l0=-1.2+Math.sin(ph*4);l1=-1.2-Math.sin(ph*4);a0=-2.2+Math.sin(ph*5);a1=-2.2-Math.sin(ph*5);az0=-.8;az1=.8}
  else if(mode===3){l0=l1=-1.0;a0=a1=-1.1;az0=dir*.6-.1;az1=dir*.6+.1}
  else{const s=speedN;l0=-.55+Math.sin(ph)*.6*s;l1=-.55-Math.sin(ph)*.6*s;a0=a1=-1.0;az0=-.1;az1=.1}
  L[0].rotation.x+=(l0-L[0].rotation.x)*k;L[1].rotation.x+=(l1-L[1].rotation.x)*k;
  A[0].rotation.x+=(a0-A[0].rotation.x)*k;A[1].rotation.x+=(a1-A[1].rotation.x)*k;A[0].rotation.z+=(az0-A[0].rotation.z)*k;A[1].rotation.z+=(az1-A[1].rotation.z)*k;
  for(const w of g.wheels)w.rotation.x+=speedN*dt*30;
  if(g.float.length){const t=performance.now()/1000;g.float.forEach((f,i)=>{f.rotation.z=Math.sin(t*1.7+i*2)*.12;f.rotation.x=Math.cos(t*1.3+i)*.08;f.position.y=1.1+Math.sin(t*2+i)*.025})}
  if(g.jig.length){g.body.rotation.z=Math.sin(ph*7)*.012*speedN}
}

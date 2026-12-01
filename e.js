'use strict';
/* ===== Swivel GP — standalone online rooms over WebRTC (PeerJS), used when the page runs outside Claude ===== */
function peerRoom(){return{standalone:true,join:name=>new Promise((res,rej)=>{
  const hostId='swivelgp-room-'+name;let peer=null,isHost=false,conns={},seen={},hostSeen=0,hostConn=null,myLabel='',pres={},all={},hs=[],errs=[],dead=false,done=false;
  const beat=setInterval(()=>{if(dead){clearInterval(beat);return}const now=Date.now();if(isHost){for(const id in conns){send(conns[id],{ping:1});if(now-(seen[id]||now)>9000){try{conns[id].close()}catch(e){}drop(id)}}}else if(hostConn&&myLabel){send(hostConn,{p:pres});if(hostSeen&&now-hostSeen>9000)fail()}},2000);
  const drop=id=>{if(!conns[id])return;delete conns[id];delete all[id];for(const o in conns)send(conns[o],{bye:id});fire()};
  const snap=()=>Object.keys(all).sort().map(k=>all[k]);
  const setP=(id,p)=>{all[id]=Object.freeze({peer:id,by:null,isMe:id===myLabel,sameTab:id===myLabel,kind:'viewer',guest:false,presence:p,updatedAt:Date.now()})};
  const fire=()=>{if(dead)return;const s=snap();for(const h of hs.slice())h({peers:s,joined:[],left:[],updated:[]})};
  const fail=()=>{if(dead)return;dead=true;for(const e of errs)e({code:'upstream_error',message:'connection lost'});try{peer.destroy()}catch(e){}};
  const send=(c,m)=>{try{if(c&&c.open)c.send(m)}catch(e){}};
  const api={name,presence:async patch=>{if(dead)return;pres=Object.assign({},pres);for(const k in patch){if(patch[k]===null)delete pres[k];else pres[k]=patch[k]}setP(myLabel,pres);if(isHost){for(const id in conns)send(conns[id],{id:myLabel,p:pres})}else send(hostConn,{p:pres});fire()},
    peers:snap,onPeers:(h,e)=>{hs.push(h);if(e)errs.push(e);setTimeout(fire,0);return()=>{hs=hs.filter(x=>x!==h)}},connected:()=>!dead,leave:async()=>{dead=true;try{peer.destroy()}catch(e){}}};
  const asHost=()=>{isHost=true;myLabel='0host';setP(myLabel,pres);
    peer.on('connection',c=>{const id='1'+String(c.peer).replace(/[^\w-]/g,'').slice(0,16);
      c.on('open',()=>{if(Object.keys(conns).length>=7){c.close();return}conns[id]=c;seen[id]=Date.now();const m={};for(const k in all)m[k]=all[k].presence;send(c,{all:m,you:id})});
      c.on('data',d=>{if(!conns[id]||!d||typeof d.p!=='object'||!d.p)return;seen[id]=Date.now();if(all[id]&&JSON.stringify(all[id].presence)===JSON.stringify(d.p))return;setP(id,d.p);for(const o in conns)if(o!==id)send(conns[o],{id,p:d.p});fire()});
      const bye=()=>drop(id);c.on('close',bye);c.on('error',bye)});
    peer.on('disconnected',()=>{try{if(!dead)peer.reconnect()}catch(e){}});done=true;res(api)};
  const asClient=()=>{peer=new Peer();const to=setTimeout(()=>{if(!done){done=true;try{peer.destroy()}catch(e){}rej(new Error('timeout'))}},12000);
    peer.on('open',()=>{hostConn=peer.connect(hostId,{reliable:true,serialization:'json'});
      hostConn.on('data',d=>{if(!d)return;hostSeen=Date.now();if(d.all&&typeof d.you==='string'){myLabel=d.you;all={};for(const k in d.all)setP(k,d.all[k]||{});setP(myLabel,pres);if(!done){done=true;clearTimeout(to);res(api)}send(hostConn,{p:pres});fire()}else if(typeof d.id==='string'&&d.p&&myLabel){if(d.id!==myLabel)setP(d.id,d.p);fire()}else if(typeof d.bye==='string'){delete all[d.bye];fire()}});
      hostConn.on('close',fail);hostConn.on('error',fail)});
    peer.on('error',e=>{if(!done){done=true;clearTimeout(to);try{peer.destroy()}catch(x){}rej(e)}else if(e&&e.type!=='peer-unavailable')fail()})};
  if(NET.intent==='join')asClient();
  else{peer=new Peer(hostId);peer.on('open',()=>{if(!done)asHost()});peer.on('error',e=>{if(!done){done=true;try{peer.destroy()}catch(x){}rej(e)}})}
})}}

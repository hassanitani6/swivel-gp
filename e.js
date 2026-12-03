'use strict';
/* ===== Swivel GP — standalone online rooms over WebRTC (PeerJS), used when the page runs outside Claude ===== */
function peerRoom(){return{standalone:true,join:name=>new Promise((res,rej)=>{
  const hostId='swivelgp-room-'+name;let peer=null,isHost=false,conns={},seen={},hostSeen=0,hostConn=null,myLabel='',pres={},all={},hs=[],errs=[],dead=false,done=false;
  /*NET*/const DROP=20000,limbo={};let lastBeat=Date.now(),retryT=0,retryT0=0,lostHost=()=>{};/* a silent peer is only dropped after DROP ms (was 9 s); a closed connection is held in limbo for DROP ms so the same peer can come back in place */
  const beat=setInterval(()=>{if(dead){clearInterval(beat);return}const now=Date.now();/*NET*/if(now-lastBeat>5000){/* this tab was frozen / throttled: the silence is ours, not the others' */for(const i in seen)seen[i]=now;if(hostSeen)hostSeen=now}lastBeat=now;
    if(isHost){for(const id in conns){send(conns[id],{ping:1});if(now-(seen[id]||now)>DROP){const c=conns[id];drop(id);try{c.close()}catch(e){}}}/*NET*/for(const id in limbo)if(now-limbo[id]>DROP)drop(id)}else if(hostConn&&myLabel){send(hostConn,{p:pres});if(hostSeen&&now-hostSeen>DROP&&!retryT)lostHost()}},2000);
  /*NET*/const wake=()=>{if(dead)return;const now=Date.now();lastBeat=now;for(const i in seen)seen[i]=now;if(hostSeen)hostSeen=now;if(!isHost&&hostConn&&hostConn.open)send(hostConn,{p:pres})};
  /*NET*/if(typeof document!=='undefined'&&document.addEventListener){document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});window.addEventListener('pageshow',wake);window.addEventListener('online',wake)}
  /*NET*/const hold=id=>{if(!conns[id])return;delete conns[id];limbo[id]=Date.now()};
  const drop=id=>{/*NET*/const had=conns[id]||limbo[id]||all[id];delete limbo[id];if(!had)return;delete conns[id];delete all[id];for(const o in conns)send(conns[o],{bye:id});fire()};
  const snap=()=>Object.keys(all).sort().map(k=>all[k]);
  const setP=(id,p)=>{all[id]=Object.freeze({peer:id,by:null,isMe:id===myLabel,sameTab:id===myLabel,kind:'viewer',guest:false,presence:p,updatedAt:Date.now()})};
  const fire=()=>{if(dead)return;const s=snap();for(const h of hs.slice())h({peers:s,joined:[],left:[],updated:[]})};
  const fail=()=>{if(dead)return;dead=true;for(const e of errs)e({code:'upstream_error',message:'connection lost'});try{peer.destroy()}catch(e){}};
  const send=(c,m)=>{try{if(c&&c.open)c.send(m)}catch(e){}};
  const api={name,presence:async patch=>{if(dead)return;pres=Object.assign({},pres);for(const k in patch){if(patch[k]===null)delete pres[k];else pres[k]=patch[k]}setP(myLabel,pres);if(isHost){for(const id in conns)send(conns[id],{id:myLabel,p:pres})}else send(hostConn,{p:pres});fire()},
    peers:snap,onPeers:(h,e)=>{hs.push(h);if(e)errs.push(e);setTimeout(fire,0);return()=>{hs=hs.filter(x=>x!==h)}},connected:()=>!dead,leave:async()=>{/*NET*/try{if(isHost){for(const id in conns)send(conns[id],{end:1})}else send(hostConn,{bye:1})}catch(e){}dead=true;try{peer.destroy()}catch(e){}}};
  const asHost=()=>{isHost=true;myLabel='0host';setP(myLabel,pres);
    peer.on('connection',c=>{const id='1'+String(c.peer).replace(/[^\w-]/g,'').slice(0,16);
      c.on('open',()=>{/*NET*/const back=!!(conns[id]||limbo[id]);if(!back&&Object.keys(conns).length+Object.keys(limbo).length>=7){c.close();return}/* same peer id coming back (new data channel, same Peer): resume in place */if(conns[id]&&conns[id]!==c){const o=conns[id];delete conns[id];try{o.close()}catch(e){}}delete limbo[id];conns[id]=c;seen[id]=Date.now();const m={};for(const k in all)m[k]=all[k].presence;send(c,{all:m,you:id})});
      c.on('data',d=>{/*NET*/if(d&&d.bye===1&&conns[id]===c){drop(id);try{c.close()}catch(e){}return}if(!conns[id]||conns[id]!==c||!d||typeof d.p!=='object'||!d.p)return;seen[id]=Date.now();if(all[id]&&JSON.stringify(all[id].presence)===JSON.stringify(d.p))return;setP(id,d.p);for(const o in conns)if(o!==id)send(conns[o],{id,p:d.p});fire()});
      /*NET*/const bye=()=>{if(conns[id]===c)hold(id)};c.on('close',bye);c.on('error',bye)});
    peer.on('disconnected',()=>{try{if(!dead)peer.reconnect()}catch(e){}});done=true;res(api)};
  const asClient=()=>{peer=new Peer();const to=setTimeout(()=>{if(!done){done=true;try{peer.destroy()}catch(e){}rej(new Error('timeout'))}},12000);
    /*NET*/const wire=c=>{c.on('data',d=>{if(!d||c!==hostConn)return;hostSeen=Date.now();if(d.end===1){fail();return}if(d.all&&typeof d.you==='string'){if(retryT){clearTimeout(retryT);retryT=0}myLabel=d.you;all={};for(const k in d.all)setP(k,d.all[k]||{});setP(myLabel,pres);if(!done){done=true;clearTimeout(to);res(api)}send(c,{p:pres});fire()}else if(typeof d.id==='string'&&d.p&&myLabel){if(d.id!==myLabel)setP(d.id,d.p);fire()}else if(typeof d.bye==='string'){delete all[d.bye];fire()}});
      c.on('close',()=>{if(c===hostConn)lostHost()});c.on('error',()=>{if(c===hostConn)lostHost()})};
    /*NET*/lostHost=()=>{if(dead||retryT)return;if(!done)return fail();const tick=()=>{retryT=0;if(dead)return;if(Date.now()-retryT0>30000){fail();return}try{if(peer.disconnected&&!peer.destroyed)peer.reconnect()}catch(e){}try{hostConn=peer.connect(hostId,{reliable:true,serialization:'json'});wire(hostConn)}catch(e){}retryT=setTimeout(tick,3000)};retryT0=Date.now();tick()};
    peer.on('open',()=>{hostConn=peer.connect(hostId,{reliable:true,serialization:'json'});/*NET*/wire(hostConn)});
    /*NET*/peer.on('disconnected',()=>{try{if(!dead)peer.reconnect()}catch(e){}});
    peer.on('error',e=>{if(!done){done=true;clearTimeout(to);try{peer.destroy()}catch(x){}rej(e)}else if(e&&e.type!=='peer-unavailable')/*NET*/lostHost()})};
  if(NET.intent==='join')asClient();
  else{peer=new Peer(hostId);peer.on('open',()=>{if(!done)asHost()});peer.on('error',e=>{if(!done){done=true;try{peer.destroy()}catch(x){}rej(e)}})}
})}}

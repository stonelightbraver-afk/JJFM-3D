// One-time WebRTC rendezvous. Only encrypted signaling leaves the two browsers.
// MQTT 3.1.1 over WebSocket, clean session, no retained messages, QoS 0.
let stopInvite33=()=>{};
async function invite33(out,note){
 const hex=a=>Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 const token=homeLAN?hex(random(32)):location.hash.slice(6);
 if(!/^[0-9a-f]{64}$/.test(token))throw Error('link');
 const keyBytes=Uint8Array.from(token.match(/../g),v=>parseInt(v,16));
 const key=await crypto.subtle.importKey('raw',keyBytes,'AES-GCM',false,['encrypt','decrypt']);
 const tag=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',keyBytes))).slice(0,32);
 const topic='jjfm/v33/'+tag+'/';
 const enc=new TextEncoder(),dec=new TextDecoder();
 function field(text){
   const data=enc.encode(text);
   return [data.length>>8,data.length&255,...data];
 }
 const incoming=field(topic+(homeLAN?'host':'guest'));
 const outgoing=field(topic+(homeLAN?'guest':'host'));
 let ws,subscribed=false,closed=false,working=false,accepted=false,lastPing=0,attempt=0;
 let signal=homeLAN?null:{kind:'hello'};
 let round=0,timer,rebuilding=false,peerIP='',requested=false,pairedAt=0,confirmed=false;
 const panel=wifiPanel33(ip=>{
   peerIP=ip;
   if(homeLAN)retry();
   else {requested=true;requestNewRound()}
 });
 function requestNewRound(){
   if(!requested||homeLAN||closed)return;
   announce({kind:'retry',round,id:guestId});
 }
 function paired(){
   if(!pairedAt)pairedAt=Date.now();
   panel.hidden=false;
 }
 function progress(){
   if(!pairedAt||closed)return;
   const elapsed=Math.floor((Date.now()-pairedAt)/1000);
   const local=peer33.localDescription?.sdp||'',remote=peer33.remoteDescription?.sdp||'';
   const stage=confirmed?'双方已确认':homeLAN?'等待客机应答':'等待房主确认';
   const phase=({new:'准备中',checking:'检测网络',connected:'网络已通',completed:'网络已通',failed:'路径不可达',disconnected:'已断开'})[peer33.iceConnectionState]||'等待连接';
   const mdns=remote.includes('.local')||local.includes('.local');
   byId('step33').textContent=stage+' · '+phase+' · 第 '+(round+1)+' 轮 · '+elapsed+' 秒'+(mdns&&elapsed>=5?'\n检测到本地名称。若连接超时，可展开下方选项。':'');
 }
 const ticker=setInterval(progress,750);
 const directHint='直连仍未成功。请两台设备都用 Chrome 或 Edge 打开，允许本地网络访问，关闭 VPN，并确认 Wi-Fi 未开启访客隔离。也可以让一台设备开热点，另一台连入。';
 function makePeer(n){
   confirmed=false;
   if(channel33){channel33.onclose=null;channel33.onopen=null;channel33.onmessage=null;channel33=null}
   if(peer33){peer33.ondatachannel=null;peer33.close()}
   const iceServers=n===0||peerIP?[]:[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}];
   const pc=peer33=new RTCPeerConnection({iceServers});
   pc.onicecandidate=e=>{
     if(pc!==peer33||!e.candidate||closed||!signal||!pairedAt)return;
     const candidate=e.candidate.toJSON();
     if(!candidate.candidate.includes(' typ relay '))announce({kind:'ice',round,candidate});
   };
   if(homeLAN)bind33(pc.createDataChannel('jjfm33',{ordered:true}));
   else pc.ondatachannel=e=>{if(pc===peer33)bind33(e.channel)};
 }
 function watchdog(ms){
   clearTimeout(timer);
   timer=setTimeout(()=>{
     if(closed||channel33?.readyState==='open')return;
     if(homeLAN&&round<2)retry();
     else if(homeLAN)blocked();
     else hint.textContent='还在等待房主重新连接。请让房主切回游戏页面，或检查双方的局域网访问权限。';
   },ms);
 }
 function blocked(){
   clearTimeout(timer);hint.textContent=directHint;
   if(!homeLAN)return;
   formLAN.hidden=false;
   let retryButton=byId('retryDirect33');
   if(!retryButton){
     retryButton=document.createElement('button');retryButton.id='retryDirect33';
     retryButton.type='button';retryButton.textContent='重新尝试直连';
     retryButton.onclick=()=>retry();formLAN.prepend(retryButton);
   }
   retryButton.hidden=false;announceStatus();
 }
 async function announceStatus(){
   if(signal?.id)await announce({kind:'blocked',round,id:signal.id});
 }
 async function retry(){
   if(closed||rebuilding||!homeLAN||!signal.id)return;
   rebuilding=true;accepted=false;
   const id=signal.id;
   formLAN.hidden=true;round++;
   hint.textContent='局域网直连未成功，正在重新探测网络地址… 第 '+round+' 次重试';
   try{
     makePeer(round);
     const offer=await local33(await peer33.createOffer());
     signal={kind:'offer',offer,round,id};
     await announce();watchdog(18000);
   }catch{blocked()}finally{rebuilding=false}
 }
 makePeer(0);
 const guestId=hex(random(8));
 if(homeLAN){
   let offer;
   try{offer=await local33(await peer33.createOffer())}
   catch(err){
     if(err.message!=='ice')throw err;
     makePeer(1);offer=await local33(await peer33.createOffer());
   }
   signal={kind:'offer',offer,round};
   out.value=base33+'#join='+token;
   formLAN.hidden=false;
   hint.textContent='把邀请链接分享给同一 Wi-Fi 下的好友。对方选好阵容后自动连接，请保留此页。';
   const share=byId('share33');
   share.hidden=!navigator.share;
   share.onclick=async()=>{try{await navigator.share({title:'JJFM 双人对战',url:out.value})}catch(e){if(e.name!=='AbortError')note.textContent='请使用下方邀请链接'}};
   byId('copy33').onclick=async()=>{
     try{await navigator.clipboard.writeText(out.value);note.textContent='邀请链接已复制'}
     catch{out.select();note.textContent='请分享选中的网址'}
   };
 }else{

   hint.textContent='正在加入对战，请保持房主页面打开…';
 }
 function send(type,body){
   if(ws?.readyState!==1||closed)return;
   const header=[type];let n=body.length;
   do{const digit=n%128;n=Math.floor(n/128);header.push(digit+(n?128:0))}while(n);
   ws.send(Uint8Array.from([...header,...body]));
 }
 async function announce(packet=signal){
   if(!subscribed||closed||(accepted&&packet===signal)||!signal)return;
   // Offers are only sent in response to an authenticated guest.
   if(homeLAN&&!signal.id)return;
   const iv=random(12);
   const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify({...packet,id:homeLAN?signal.id:guestId})));
   send(48,[...outgoing,...iv,...new Uint8Array(cipher)]);
 }
 async function receive(bytes){
   if(working||rebuilding||closed||bytes.length<30||bytes.length>24000)return;
   working=true;
   try{
     const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
     const msg=JSON.parse(dec.decode(data));
     if(!/^[0-9a-f]{16}$/.test(msg.id))return;
     if(msg.id===(homeLAN?signal.id:guestId)&&msg.round===round){
       if(msg.kind==='ice'&&peer33.remoteDescription&&msg.candidate?.candidate?.startsWith('candidate:')&&!msg.candidate.candidate.includes(' typ relay ')){
         if(!peer33.remoteDescription.sdp.includes(msg.candidate.candidate))await peer33.addIceCandidate(msg.candidate);
         return;
       }
       if(homeLAN&&msg.kind==='retry'){retry();return}
       if(!homeLAN&&msg.kind==='ack'){confirmed=true;hint.textContent='房主已确认，正在检测设备间的连接…';return}
     }
     if(homeLAN&&accepted){
       if(msg.kind==='answer'&&msg.id===signal.id&&msg.round===round)announce({kind:'ack',round});
       return;
     }
     if(homeLAN){
       if(msg.kind==='hello'&&(!signal.id||signal.id===msg.id)){if(!signal.id){signal.id=msg.id;paired();watchdog(16000);hint.textContent='好友正在加入，请保持此页打开…'}await announce()}
       else if(msg.kind==='answer'&&msg.id===signal.id&&(msg.round??0)===round){
         await peer33.setRemoteDescription({type:'answer',sdp:wifiSdp33(decode33(msg.answer),peerIP)});
         confirmed=accepted=true;announce({kind:'ack',round});watchdog(round?11000:6500);hint.textContent=round?'正在验证新的直连路径…':'好友已加入，正在直连…';
       }
     }else if(msg.id===guestId&&msg.kind==='blocked'&&msg.round>=round){
       clearTimeout(timer);hint.textContent=directHint+' 等待房主点击重新尝试。';
     }else if(msg.id===guestId&&msg.kind==='offer'&&(signal.kind==='hello'||msg.round>round)){
       paired();requested=false;if(msg.round>round){round=msg.round;makePeer(round);hint.textContent='正在重新探测直连地址…'}
       watchdog(23000);
       await peer33.setRemoteDescription({type:'offer',sdp:wifiSdp33(decode33(msg.offer),peerIP)});
       signal={kind:'answer',round,answer:await local33(await peer33.createAnswer())};
       hint.textContent='已发送应答，等待房主确认…';await announce();
     }
   }catch(err){if(err.message==='ice')hint.textContent='无法获取局域网地址，请检查本地网络权限。'}
   finally{working=false}
 }
 function connect(){
   if(closed)return;
   const s=ws=new WebSocket('wss://broker.emqx.io:8084/mqtt','mqtt');
   s.binaryType='arraybuffer';
   const timeout=setTimeout(()=>{if(!subscribed)s.close()},9000);
   s.onopen=()=>send(16,[...field('MQTT'),4,2,0,30,...field('jf'+hex(random(9)))]);
   s.onmessage=e=>{
     if(s!==ws||closed)return;
     const a=new Uint8Array(e.data);
     if(a[0]===32&&a[3]===0)send(130,[0,1,...incoming,0]);
     if(a[0]===144&&a[4]===0){
       subscribed=true;clearTimeout(timeout);attempt=0;
       if(note.textContent.startsWith('配对'))note.textContent='';
       if(!homeLAN&&signal.kind==='hello')hint.textContent='正在等待房主回应…';
       announce();
     }
     if(a[0]===48){
       let i=1;while(i<5&&(a[i++]&128)){}
       if(incoming.every((b,k)=>a[i+k]===b))receive(a.slice(i+incoming.length));
     }
   };
   s.onclose=()=>{
     clearTimeout(timeout);subscribed=false;
     if(closed)return;
     const msg='配对服务暂时不可用，正在重试…';
     if(homeLAN)note.textContent=msg;else hint.textContent=msg;
     setTimeout(connect,Math.min(5000,1000*++attempt));
   };
 }
 const heartbeat=setInterval(()=>{
   if(Date.now()-lastPing>12000){send(192,[]);lastPing=Date.now()}
   if(requested)requestNewRound();else if(!homeLAN&&!confirmed||round>0&&!accepted&&!rebuilding&&homeLAN)announce();
 },1800);
 const expire=setTimeout(()=>{
   stopInvite33();formLAN.hidden=true;hint.textContent='邀请已超时，请房主重新开房并分享新链接。';
 },300000);
 stopInvite33=()=>{closed=true;clearInterval(ticker);panel.hidden=true;clearTimeout(timer);clearInterval(heartbeat);clearTimeout(expire);ws?.close()};
 connect();
}



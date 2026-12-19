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
 const guestId=hex(random(8));
 if(homeLAN){
   bind33(peer33.createDataChannel('jjfm33',{ordered:true}));
   const offer=await local33(await peer33.createOffer());
   signal={kind:'offer',offer};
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
   peer33.ondatachannel=e=>bind33(e.channel);
   hint.textContent='正在加入对战，请保持房主页面打开…';
 }
 function send(type,body){
   if(ws?.readyState!==1||closed)return;
   const header=[type];let n=body.length;
   do{const digit=n%128;n=Math.floor(n/128);header.push(digit+(n?128:0))}while(n);
   ws.send(Uint8Array.from([...header,...body]));
 }
 async function announce(){
   if(!subscribed||closed||accepted||!signal)return;
   // Offers are only sent in response to an authenticated guest.
   if(homeLAN&&!signal.id)return;
   const iv=random(12);
   const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify({...signal,id:homeLAN?signal.id:guestId})));
   send(48,[...outgoing,...iv,...new Uint8Array(cipher)]);
 }
 async function receive(bytes){
   if(working||accepted||closed||bytes.length<30||bytes.length>24000)return;
   working=true;
   try{
     const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
     const msg=JSON.parse(dec.decode(data));
     if(!/^[0-9a-f]{16}$/.test(msg.id))return;
     if(homeLAN){
       if(msg.kind==='hello'&&(!signal.id||signal.id===msg.id)){signal.id=msg.id;await announce()}
       else if(msg.kind==='answer'&&msg.id===signal.id){
         await peer33.setRemoteDescription({type:'answer',sdp:decode33(msg.answer)});
         accepted=true;hint.textContent='好友已加入，正在直连…';
       }
     }else if(msg.id===guestId&&msg.kind==='offer'&&signal.kind==='hello'){
       await peer33.setRemoteDescription({type:'offer',sdp:decode33(msg.offer)});
       signal={kind:'answer',answer:await local33(await peer33.createAnswer())};
       hint.textContent='已找到房主，正在直连…';await announce();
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
   if(!homeLAN)announce();
 },1800);
 const expire=setTimeout(()=>{
   stopInvite33();formLAN.hidden=true;hint.textContent='邀请已超时，请房主重新开房并分享新链接。';
 },300000);
 stopInvite33=()=>{closed=true;clearInterval(heartbeat);clearTimeout(expire);ws?.close()};
 connect();
}


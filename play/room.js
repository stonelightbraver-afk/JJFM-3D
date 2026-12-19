// Pair directly over local ICE candidates. No signaling service or public relays.
let peer33,channel33,otherVisible=false;
const base33=location.origin+location.pathname;
function encode33(sdp){return btoa(sdp).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')}
function decode33(text){
 const value=text.trim().split('#join=').pop().replace(/\s/g,'');
 if(!value||value.length>18000)throw Error();
 const s=atob(value.replaceAll('-','+').replaceAll('_','/'));
 if(!s.startsWith('v=0')||!s.includes('m=application')||/m=(audio|video)/.test(s))throw Error();
 return s;
}
function paused33(text){
 freezeLAN(text);syncOrientation();
}
function status33(){
 if(document.hidden||!otherVisible){
   if(readyLAN)paused33('已暂停，请双方保持网页在前台。');
   return;
 }
 if(readyLAN||channel33?.readyState!=='open')return;
 readyLAN=true;lobby.hidden=true;syncOrientation();
 if(!homeLAN){guestHUD.hidden=false;guestHUD.textContent='等待房主开球';inputLAN(0)}
}
function beat33(){
 if(channel33?.readyState==='open')channel33.send(JSON.stringify([document.hidden?0:1,performance.now()]));
}
function bind33(c){
 channel33=c;c.binaryType='arraybuffer';
 sock={get readyState(){return c.readyState==='open'?1:0},get bufferedAmount(){return c.bufferedAmount},
   send(data){if(c.readyState==='open')c.send(data)}};
 c.onopen=()=>{
   lastReply=performance.now();formLAN.hidden=true;
   hint.textContent='已连接，等待对方回到网页…';beat33();
 };
 c.onmessage=e=>{
   lastReply=performance.now();
   if(typeof e.data==='string'){
     let m;try{m=JSON.parse(e.data)}catch{return}
     if(!Array.isArray(m)||!Number.isFinite(m[1]))return;
     if(m[0]===2){latencyLAN=Math.max(0,Math.round(lastReply-m[1]));return}
     otherVisible=m[0]===1;sock.send(JSON.stringify([2,m[1]]));status33();return;
   }
   if(!readyLAN)return;
   if(homeLAN&&e.data.byteLength===2)remoteInput(new Uint16Array(e.data)[0]);
   if(!homeLAN&&e.data.byteLength===4096){
     const frame=new Float32Array(e.data);
     if(!frame.every(Number.isFinite))return;
     prevLAN=nextLAN;nextLAN=frame;arrivedLAN=performance.now();
   }
 };
 c.onclose=()=>paused33('连接已结束。请重新开房，交换新的邀请和应答码。');
}
setInterval(()=>{
 if(channel33?.readyState!=='open')return;
 if(readyLAN&&performance.now()-lastReply>2400){otherVisible=false;paused33('网络中断，等待恢复…')}
 beat33();
},500);
document.addEventListener('visibilitychange',()=>{
 if(!channel33)return;
 if(document.hidden){if(!homeLAN)inputLAN(0);status33()}
 beat33();
});
async function local33(description){
 await peer33.setLocalDescription(description);
 if(peer33.iceGatheringState!=='complete')await new Promise(resolve=>{
   const timeout=setTimeout(resolve,6000);
   peer33.onicegatheringstatechange=()=>{if(peer33.iceGatheringState==='complete'){clearTimeout(timeout);resolve()}}
 });
 const sdp=peer33.localDescription.sdp;
 if(!sdp.includes('a=candidate:'))throw Error('ice');
 return encode33(sdp);
}
async function initLAN(){
 byId('btn-kickoff').textContent='双人开球　2502 vs 2503';
 teamPicker.value='2502';teamPicker.disabled=true;watchAI.checked=false;watchAI.disabled=true;syncClubs();
 lobby.querySelector('h2').textContent=homeLAN?'创建对战　/　2502 蓝队':'加入对战　/　2503 红队';
 formLAN.innerHTML='<textarea id="out33" readonly rows="2" aria-label="配对信息"></textarea><button id="copy33" type="button">复制</button><span id="netNote"></span><div id="back33"><textarea rows="2" id="in33" placeholder="粘贴对方发回的应答码" aria-label="应答码"></textarea><button id="confirm33">连接并进入比赛</button></div>';
 lobby.querySelector('section').insertAdjacentHTML('beforeend','<footer><a href="./">重新开房</a><a href="../">返回校园版</a></footer>');
 const out=byId('out33'),note=byId('netNote'),copy=byId('copy33');
 formLAN.hidden=true;hint.textContent='正在准备本地连接…';
 if(!window.RTCPeerConnection){hint.textContent='当前浏览器不支持 WebRTC，请用新版 Chrome 或 Edge 打开。';return}
 try{
   peer33=new RTCPeerConnection({iceServers:[]});
   peer33.onconnectionstatechange=()=>{
     if(peer33.connectionState==='failed')paused33('连接失败。请检查是否在同一 Wi-Fi、是否允许局域网访问，并重新开房。');
   };
   if(homeLAN){
     bind33(peer33.createDataChannel('jjfm33',{ordered:true}));
     out.value=base33+'#join='+await local33(await peer33.createOffer());
     hint.textContent='① 双方连接同一 Wi-Fi。把邀请链接发给对方。\n② 保留本页，粘贴对方发回的应答码。';
     formLAN.onsubmit=async e=>{
       e.preventDefault();
       try{
         await peer33.setRemoteDescription({type:'answer',sdp:decode33(byId('in33').value)});
         byId('confirm33').disabled=true;note.textContent='正在直连…';
       }catch{note.textContent='请检查应答码是否完整。'}
     };
   }else{
     peer33.ondatachannel=e=>bind33(e.channel);
     await peer33.setRemoteDescription({type:'offer',sdp:decode33(location.hash)});
     out.value=await local33(await peer33.createAnswer());
     byId('back33').hidden=true;
     hint.textContent='把应答码发回给房主。保持本页打开，连接成功后自动进入比赛。';
   }
   formLAN.hidden=false;copy.textContent=homeLAN?'复制邀请链接':'复制应答码';
   copy.onclick=async()=>{
     try{await navigator.clipboard.writeText(out.value);note.textContent='已复制，请私发给对方'}
     catch{out.focus();out.select();note.textContent='请手动复制选中内容'}
   };
 }catch(err){hint.textContent=err.message==='ice'?'没有可用的网络地址，请检查局域网访问权限后重试。':'配对失败，请使用完整的新邀请链接，并用 Chrome 或 Edge 打开。'}
}

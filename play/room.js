// Local ICE candidates with encrypted invitation signaling.
let peer33,channel33,otherVisible=false;
const base33=location.origin+location.pathname+'?v=wifi3';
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
 if(channel33?.readyState==='open'){
   if(!readyLAN)channel33.send(JSON.stringify(['team',...choices33[homeLAN?'blue':'red']]));
   channel33.send(JSON.stringify([document.hidden?0:1,performance.now()]));
 }
}
function bind33(c){
 channel33=c;c.binaryType='arraybuffer';
 sock={get readyState(){return c.readyState==='open'?1:0},get bufferedAmount(){return c.bufferedAmount},
   send(data){if(c.readyState==='open')c.send(data)}};
 c.onopen=()=>{
   if(channel33!==c)return;
   stopInvite33();lastReply=performance.now();formLAN.hidden=true;
   hint.textContent='已连接，等待对方回到网页…';beat33();
 };
 c.onmessage=e=>{
   lastReply=performance.now();
   if(typeof e.data==='string'){
     let m;try{m=JSON.parse(e.data)}catch{return}
     if(!Array.isArray(m)||!Number.isFinite(m[1]))return;
     if(m[0]==='fx'){
       if(!homeLAN&&m.slice(1).every(Number.isSafeInteger)&&m[1]>fx33.seq)startFx33(m[1],m[2],m[3]);
       return;
     }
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
 c.onclose=()=>{if(channel33===c&&rosterReady33)paused33('连接已结束。请重新开房，分享新链接。')};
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
 formLAN.innerHTML='<button type="button" id="share33">分享邀请</button><button type="button" id="copy33" class="light">复制邀请链接</button><input id="out33" aria-label="邀请链接" readonly style="display:block;width:100%;box-sizing:border-box;margin:10px 0"><span id="netNote"></span>';
 lobby.querySelector('section').insertAdjacentHTML('beforeend','<footer><a href="./">重新开房</a><a href="../">返回校园版</a></footer>');
 formLAN.hidden=true;hint.textContent='正在准备连接…';
 try{
   await invite33(byId('out33'),byId('netNote'));
 }catch(err){hint.textContent=err.message==='link'?'邀请链接已失效，请让房主分享新链接。':'请检查网络权限，使用新版 Chrome 或 Edge 打开。'}
}


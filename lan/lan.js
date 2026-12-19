// Single authoritative simulation. Client only renders complete pose snapshots.
const homeLAN=location.hostname==='127.0.0.1'&&!location.search.includes('guest');
document.body.classList.toggle('away',!homeLAN);
document.body.insertAdjacentHTML('beforeend','<div id="lan"><section><small>JJFM  /  3.3　LAN</small><h2>'+(homeLAN?'2502　主场 · 蓝队':'2503　客场 · 红队')+'</h2><p id="msgLAN"></p><form id="joinLAN"><input id="pinLAN" placeholder="六位房间码" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" required><button>加入比赛</button></form></section></div><div hidden id="guestHUD"></div><div hidden id="padLAN"><div></div><div></div></div>');
const lobby=byId('lan'),hint=byId('msgLAN'),formLAN=byId('joinLAN'),guestHUD=byId('guestHUD'),padLAN=byId('padLAN');
const roleLAN=homeLAN?'host':'away';
const ticketKey='33-'+roleLAN;
const ticketLAN=sessionStorage[ticketKey]||=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
let sock,readyLAN=false,lastReply=0,lastFrame=0,remote=null,bits=0,heldLAN=0,chargeLAN=null,lockedLAN=0,prevLAN,nextLAN,arrivedLAN=0,latencyLAN=0;
const codesLAN=['KeyW','KeyS','KeyA','KeyD','ShiftLeft','KeyJ','KeyK','KeyL','KeyU','KeyR','KeyQ','KeyI'];
const modesLAN=['menu','intro','playing','goal','offside','penalty','setpiece','replay','paused','fulltime'];
const labelsLAN=['等待房主开球','开场','向左进攻 ←','进球','越位','点球','定位球','进球回放','房主暂停 / 中场','全场结束'];
function freezeLAN(msg){
  if(readyLAN){
    bits=heldLAN=0;chargeLAN=null;pressing=false;cancelTimedCharge();resetJoy();
    for(const k of Object.keys(keys))keys[k]=false;
    prevLAN=nextLAN=null;
  }
  readyLAN=false;guestHUD.hidden=padLAN.hidden=true;lobby.hidden=false;hint.textContent=msg;
}
function inputLAN(n){
  heldLAN=n;
  if(readyLAN&&sock?.readyState===1)sock.send(new Uint16Array([n]));
}
function keyLAN(i,on){
  if(i>=0)inputLAN(on?heldLAN|(1<<i):heldLAN&~(1<<i));
}
if(homeLAN){
    window.addEventListener('keydown',e=>{if(!readyLAN)e.stopImmediatePropagation()},true);
  }else{
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    if(!lobby.hidden){e.stopImmediatePropagation();return}
    e.stopImmediatePropagation();
    const code=({Space:'KeyK',ArrowLeft:'KeyA',ArrowRight:'KeyD',ArrowUp:'KeyW',ArrowDown:'KeyS',ShiftRight:'ShiftLeft'})[e.code]||e.code;
    if(codesLAN.includes(code)){e.preventDefault();if(!e.repeat)keyLAN(codesLAN.indexOf(code),type==='keydown')}
  },true);
  ['↑','↓','←','→','冲刺','传抢','射铲','直塞','长传','回旋','切换','逼抢'].forEach((label,i)=>{
    const b=document.createElement('button');b.textContent=label;
    padLAN.children[i<5?0:1].append(b);
    if(i<5)b.style.gridArea=['1/2','2/2','2/1','2/3','1/1'][i];
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('down');keyLAN(i,true)};
    b.onlostpointercapture=()=>{b.classList.remove('down');keyLAN(i,false)};
  });
  window.addEventListener('blur',()=>inputLAN(0));
}
function connectLAN(pin){
  formLAN.hidden=true;freezeLAN('正在连接本地房间…');
  const s=sock=new WebSocket('ws://'+location.host+'/game');s.binaryType='arraybuffer';
  lastReply=performance.now();
  s.onopen=()=>{s.send(roleLAN+'/'+pin+'/'+ticketLAN);s.send(document.hidden?'0':'1')};
  s.onmessage=e=>{
    lastReply=performance.now();
    if(e.data==='!'){latencyLAN=Math.round(lastReply-pingLAN);return}
    if(typeof e.data==='string'){
      const info=JSON.parse(e.data);
      if(!info.ready){
        freezeLAN(homeLAN?'房间码　'+info.pin+'\n'+(info.urls.join('/\n')||'未检测到局域网，请连接 Wi-Fi 后重启服务')+'\n\n请对方在同一局域网打开上方地址。双方都保持页面在前台，连接后由房主开球。':'已加入，等待房主回到比赛…\nWASD 移动 · Shift 冲刺 · I 逼抢 · Q 切换\nJ 传抢 · K 射铲 · L 直塞 · U 长传 · R 回旋');
      }else{
        readyLAN=true;lobby.hidden=true;
        if(!homeLAN){sessionStorage[ticketKey+'joined']='1';guestHUD.hidden=false;guestHUD.textContent='等待房主开球';inputLAN(0)}
      }
      return;
    }
    if(!readyLAN)return;
    if(homeLAN)remoteInput(new Uint16Array(e.data)[0]);
    else {prevLAN=nextLAN;nextLAN=new Float32Array(e.data);arrivedLAN=performance.now()}
  };
  s.onclose=e=>{
    if([4002,4003,4004].includes(e.code)){
      freezeLAN(e.code===4002?'席位已占用，请先关闭原页面。':e.code===4004?'尝试过多，30 秒后再试':'房间码不正确');
      if(!homeLAN){formLAN.hidden=false;delete sessionStorage[ticketKey+'joined']}else setTimeout(()=>connectLAN(pin),3000);
    }else{freezeLAN('连接中断 · 正在重连…');setTimeout(()=>connectLAN(pin),1000)}
  };
}
let pingLAN=0;
setInterval(()=>{
  if(sock?.readyState!==1)return;
  pingLAN=performance.now();
  if(pingLAN-lastReply>2400){freezeLAN('连接超时，正在恢复…');sock.close();return}
  sock.send(document.hidden?'0':'1');
},450);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(!homeLAN)inputLAN(0);freezeLAN('比赛暂停')}
  if(sock?.readyState===1)sock.send(document.hidden?'0':'1');
});
function initLAN(){
  byId('btn-kickoff').textContent='双人开球　2502 vs 2503';teamPicker.value='2502';teamPicker.disabled=true;watchAI.checked=false;watchAI.disabled=true;syncClubs();
  if(homeLAN)connectLAN('');
  else{
    hint.textContent='请使用房主屏幕上的房间码。推荐横屏游玩。';
    formLAN.onsubmit=e=>{e.preventDefault();byId('pinLAN').blur();connectLAN(byId('pinLAN').value)};
    if(sessionStorage[ticketKey+'joined'])connectLAN('');
  }
}

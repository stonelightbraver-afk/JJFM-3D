function axisLAN(){return [((bits>>3)&1)-((bits>>2)&1),((bits>>1)&1)-(bits&1)]}
function chooseLAN(){
  if(ball.owner?.team==='red')remote=ball.owner;
  else if(!remote||remote.isGK||remote.sentOff||performance.now()>lockedLAN){
    const best=getClosestPlayer('red',ball.pos);
    if(best&&(!remote||remote.isGK||remote.sentOff||best.posVec.distanceTo(ball.pos)+2<remote.posVec.distanceTo(ball.pos)))remote=best;
  }
  if(chargeLAN?.p!==remote||ball.owner!==remote)chargeLAN=null;
}
function remoteInput(n){
  const down=n&~bits,up=bits&~n;bits=n;
  const [x,z]=axisLAN();
  if(state.mode==='penalty'&&down&480){state.penalty.redChoice=x;return}
  if(state.mode==='setpiece'&&setPiece.team==='red'&&!movie31){
    if(down&1024){setPiece.tactic=(setPiece.tactic+1)%setPiece.options.length;setDefaultSetPieceAim();planAim()}
    if(down&480)executeSetPiece();
    return;
  }
  if(state.mode!=='playing'){chargeLAN=null;return}
  chooseLAN();
  if(down&1024&&ball.owner?.team!=='red'){
    remote=getClosestPlayer('red',ball.pos,true,remote)||remote;lockedLAN=performance.now()+1300;
  }
  const p=remote;
  if(!p)return;
  if(ball.owner!==p){
    if(down&96)executeTackle(p,!!(down&64));
    return;
  }
  if(down&512)startRoulette(p,x,z);
  for(const mask of [32,64,128,256])if(down&mask)chargeLAN={mask,p,t:performance.now()};
  if(chargeLAN&&(up&chargeLAN.mask)){
    const {mask,t}=chargeLAN;chargeLAN=null;
    const power=Math.min(1,.25+(performance.now()-t)/820);
    const old=[input.moveX,input.moveZ];
    input.moveX=x||(!z?-1:0);input.moveZ=z;
    try{
      if(mask===64&&!p.isGK)executeShot(p,power,'power',false,true);
      else executePass(p,mask===32?'ground':mask===128&&!p.isGK?'through':'lob',power,null,true);
    }finally{[input.moveX,input.moveZ]=old}
  }
}
function moveRed(p,dt){
  const [x,z]=axisLAN();
  if(p.isGK){
    const step=p.speed*dt*.47/Math.max(1,Math.hypot(x,z));
    p.posVec.x=cl31(p.posVec.x+x*step,HALF_W-15,HALF_W-.7);
    p.posVec.z=cl31(p.posVec.z+z*step,-17,17);
    p.facing=Math.atan2(x||(!z?-1:0),z);
    if((p.lanTime=(p.lanTime||0)+dt)>5.9){p.lanTime=0;executePass(p,'lob',.74,null,true)}
    return;
  }
  // Reuse acceleration, fatigue, pressing, dribble and interception code for both teams.
  const ox=input.moveX,oz=input.moveZ;
  try{updateHumanPlayer(p,dt,true)}finally{input.moveX=ox;input.moveZ=oz}
}
function sendLAN(now){
  if(now-lastFrame<32||sock.bufferedAmount>12288)return;
  lastFrame=now;
  const a=new Float32Array(1024);
  function put(o,i){o.position.toArray(a,i);o.quaternion.toArray(a,i+3)}
  put(ball.mesh,0);
  let i=7;
  for(const p of starters){
    put(p.group,i);put(p.bodyRoot,i+7);i+=14;
    for(const j of JJMotion.bones(p)){j.quaternion.toArray(a,i);i+=4}
  }
  put(camera,931);
  const selected=state.mode==='setpiece'&&setPiece.team==='red'?setPiece.taker:remote;
  a.set([camera.fov,camera.near,camera.aspect,Number(ball.mesh.visible),starters.indexOf(selected),Number(selected?.stamina||0),state.scoreBlue,state.scoreRed,modesLAN.indexOf(state.mode),period.half,chargeLAN?Math.min(100,25+(now-chargeLAN.t)/8.2):0],938);
  starters.forEach((p,k)=>a[949+k]=p.group.visible?p.num:-1);
  const detail=state.mode==='setpiece'&&setPiece.team==='red'?'Q 换方案 · A/D 瞄准 · J 开球 '+(setPiece.options[setPiece.tactic]?.name||''):state.mode==='penalty'?'A/D 选择方向 · K 确定':'';
  const str=[HUD_ELS.clock.textContent,selected?.name||'',detail].join('|');
  for(let j=0;j<Math.min(59,str.length);j++)a[963+j]=str.charCodeAt(j);
  sock.send(a);
}
let hudLAN='';
function drawLAN(now){
  if(!nextLAN)return;
  const h=nextLAN,l=prevLAN&&prevLAN[946]===h[946]?prevLAN:h;
  const u=Math.min(1,Math.max(0,(now-arrivedLAN)/34));
  function rot(o,i){o.quaternion.fromArray(l,i).slerp(mixQ.fromArray(h,i),u)}
  function place(o,i){o.position.fromArray(l,i).lerp(proj.fromArray(h,i),u);rot(o,i+3)}
  place(ball.mesh,0);ball.shadow.position.set(ball.mesh.position.x,.03,ball.mesh.position.z);
  ball.mesh.visible=ball.shadow.visible=!!h[941];
  let i=7;
  starters.forEach((p,k)=>{
    const num=h[949+k];
    if(num>=0&&p.num!==num){const info=clubs[club(p.team)].find(q=>q.num===num);if(info)dress(p,info)}
    p.group.visible=num>=0;place(p.group,i);place(p.bodyRoot,i+7);i+=14;
    for(const j of JJMotion.bones(p)){rot(j,i);i+=4}
  });
  place(camera,931);camera.near=h[939];
  camera.fov=360/Math.PI*Math.atan(Math.tan(h[938]*Math.PI/360)*Math.max(1,h[940]/camera.aspect));
  camera.updateProjectionMatrix();
  const p=starters[h[942]],mode=h[946];
  guestHUD.classList.toggle('waiting',mode===0);
  activeRing.visible=!!p&&[2,6].includes(mode);
  if(p){activeRing.position.set(p.group.position.x,.06,p.group.position.z);activeRing.material.color.setHex(0xff4242)}
  const [clock,name,detail]=String.fromCharCode(...h.slice(963)).split('\0')[0].split('|');
  const title=mode===0?'JJFM  /  LAN　·　已连接\n2503 红队　← 向左进攻\n等待房主开球…\nWASD 移动　Shift 冲刺　Q 切换　R 回旋\nJ 传球 / 逼抢　K 射门 / 铲抢　L 直塞　U 长传':'2502  '+h[944]+' : '+h[945]+'  2503　'+clock+'　'+(labelsLAN[mode]||'比赛中')+'　'+latencyLAN+' ms\n'+(detail||(mode===2?name+'　体力 '+Math.round(h[943])+(h[948]?'　蓄力 '+Math.round(h[948])+'%':''):''));
  if(title!==hudLAN){guestHUD.textContent=hudLAN=title;updateJumbotron(h[944],h[945])}
  padLAN.hidden=!phone.matches||![2,5,6].includes(mode);
  renderer.render(scene,camera);
}

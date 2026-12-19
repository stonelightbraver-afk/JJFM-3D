// Sparse, 100 Hz League-Soccer motion tracks. Match movement stays authoritative.
const JJMotion=(()=>{
  const {names,clips}=JJMotionData,byId=new Map(clips.map(c=>[c.id,c]));
  const T=THREE,clamp=T.MathUtils.clamp,v=new T.Vector3(),q=new T.Quaternion(),b=new T.Quaternion();
  const opposite=[0,1,2,5,6,3,4,10,11,12,7,8,9];
  // The existing kit calls the negative-X limb left. Source left is +X.
  function bones(p){
    return p._joints??=[p.hips,p.upperBody,p.headGroup,p.rightArm,p.rightElbow,p.leftArm,p.leftElbow,
      p.rightLeg,p.rightKnee,p.rightAnkle,p.leftLeg,p.leftKnee,p.leftAnkle];
  }
  function pair(keys,f){
    let lo=0,hi=keys.length-1;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(keys[mid][0]<=f)lo=mid;else hi=mid}
    return lo;
  }
  function sample(keys,f,out,mirror=false){
    const i=pair(keys,f),a=keys[i],z=keys[i+1]||a;
    const u=clamp((f-a[0])/(z[0]-a[0]||1),0,1),m=mirror?-1:1;
    if(a.length===4)return out.set(m*(a[1]+(z[1]-a[1])*u),a[2]+(z[2]-a[2])*u,a[3]+(z[3]-a[3])*u);
    out.set(a[1],m*a[2],m*a[3],a[4]);
    if(u)out.slerp(b.set(z[1],m*z[2],m*z[3],z[4]),u);
    return out.normalize();
  }
  function point(c,f,mirror=false){
    const a=c.touch[0];if(!a)return null;
    const root=sample(c.tracks.player,f,new T.Vector3(),mirror);
    return new T.Vector3((mirror?-1:1)*a[1]-root.x,a[2],a[3]-root.z).multiplyScalar(1.12);
  }
  const left=new T.Vector3(),right=new T.Vector3(),tmp=new T.Vector3(),axis=new T.Vector3(),inv=new T.Quaternion(),turn=new T.Quaternion();
  function pin(p,index,ankle){
    const lock=p._locks[index];
    if(ankle.y>.155||p.group.position.y>.05){lock.active=false;return}
    if(!lock.active||lock.anchor.distanceToSquared(ankle)>.12){
      lock.anchor.copy(ankle);lock.anchor.y=.074;lock.active=true;
    }
    reach(p,index,lock.anchor);
  }
  // Bounded two-joint CCD for planted feet and the last few centimetres of a kick.
  function reach(p,index,target){
    const joints=bones(p),foot=joints[index],knee=joints[index-1],hip=joints[index-2];
    for(let i=0;i<2;i++)for(const joint of [knee,hip]){
      const origin=tmp.setFromMatrixPosition(joint.matrixWorld);
      const from=v.setFromMatrixPosition(foot.matrixWorld).sub(origin).normalize();
      const to=axis.copy(target).sub(origin).normalize();
      joint.parent.getWorldQuaternion(inv).invert();
      from.applyQuaternion(inv);to.applyQuaternion(inv);
      turn.setFromUnitVectors(from,to);
      q.identity().slerp(turn,Math.min(.68,.11/Math.max(.001,turn.angleTo(q))));
      joint.quaternion.premultiply(q);joint.updateWorldMatrix(false,false);
      if(joint===hip)knee.updateWorldMatrix(false,false);
      foot.updateWorldMatrix(false,false);
    }
  }
  const target=new T.Vector3(),toe=new T.Vector3();
  function alignKick(p,a,weight){
    if(!['pass','highpass','shot'].includes(a.kind)||weight<=0||!a.ball)return;
    const joints=bones(p),index=a.foot,ankle=joints[index];
    ankle.localToWorld(toe.set(0,0,.11));
    // Aim the boot at the near surface, retaining the original swing on long reaches.
    target.copy(a.ball).sub(toe);
    const d=target.length();
    if(d<.001||d>.85)return;
    target.multiplyScalar(weight*clamp(d-.29,-.12,.20)/d);
    target.add(tmp.setFromMatrixPosition(ankle.matrixWorld));
    target.y=Math.max(.073,target.y);
    reach(p,index,target);
  }
  function pose(p,c,f,mirror=false,blend=1,ground=false,plant=false){
    const joints=bones(p),root=sample(c.tracks.player,f,v,mirror);
    const dy=root.y*1.12;
    p.bodyRoot.position.set(0,p.bodyRoot.position.y+(dy-p.bodyRoot.position.y)*blend,0);
    p.bodyRoot.quaternion.identity();
    for(let j=0;j<13;j++){
      const name=names[mirror?opposite[j]:j];
      sample(c.tracks[name],f,q,mirror);
      // JJFM's face looks along +Z with a neutral neck.
      if(j===2&&['templates','movement','ballcontrol','movement_special'].includes(c.group))
        q.multiply(b.setFromAxisAngle(axis.set(1,0,0),-.19));
      if(blend>=1)joints[j].quaternion.copy(q);
      else joints[j].quaternion.slerp(q,blend);
    }
    if(!ground)return;
    p._locks??={9:{anchor:new T.Vector3()},12:{anchor:new T.Vector3()}};
    const a=joints[9].getWorldPosition(left),d=joints[12].getWorldPosition(right);
    const offset=.074-Math.min(a.y,d.y);
    const lift=plant?clamp(offset,-.12,.24):Math.max(0,offset);
    if(lift){
      p.bodyRoot.position.y+=lift;a.y+=lift;d.y+=lift;
      for(const j of [9,12])joints[j].updateWorldMatrix(true,false);
    }
    if(plant){pin(p,9,a);pin(p,12,d)}
    else p._locks[9].active=p._locks[12].active=false;
  }
  const pools={
    pass:['pass/idle/000','pass/walk/000_short','pass/sprint/000'],
    highpass:['highpass/idle/020','highpass/walk/000','highpass/dribble/000'],
    shot:['shot/idle/020','shot/walk/010_short','shot/sprint/010_close','shot/sprint/020_left'],
    tackle:['interfere/idle/000_front','interfere/sprint/000_reach'],
    slide:['sliding/idle/000','sliding/walk/000','sliding/sprint/000'],
    header:['shot/walk/angled/D045_20_header','shot/sprint/000_headerdive'],
    blockhead:['interfere/idle/000_header_jump','interfere/sprint/000_header_jump'],
    layoff:['pass/idle/nonbase/000_header','pass/sprint/nonbase/000_header_jump'],
    trap:['trap/idle/000_IB000','trap/walk/000_D000_IB000_short'],
    chest:['trap/idle/highballs/000_chest','trap/walk/highballs/000_chest_jump_decel'],
    trip:['trip/trip_t1/idle/000_protectfront','trip/trip_t1/sprint/000_sidebump'],
    catch:['deflect/idle/000_trunk_holdball'],throw:['highpass/idle/special/000_throw'],roll:['pass/idle/special/000_throw']
  };
  for(const [key,list] of Object.entries(pools))pools[key]=list.map(id=>{
    const c=byId.get(id);if(!c)throw Error('Missing clip '+id);return c
  });
  function choose(p,kind,ball){
    const list=pools[kind]||pools.pass;
    const speed=Math.hypot(p.vel.x,p.vel.z);
    const x=(ball.pos.x-p.posVec.x)*Math.cos(p.facing)-(ball.pos.z-p.posVec.z)*Math.sin(p.facing);
    let best=Infinity,clip,mirror=false;
    for(const c of list){
      const pt=point(c,c.touch[0]?.[0]||0);
      const pace=c.id.includes('/sprint/')?10:c.id.includes('/idle/')?0:5;
      const score=Math.abs(speed-pace)*.18+(pt?Math.abs(pt.y-ball.pos.y)+Math.abs(Math.abs(pt.x)-Math.abs(x))*.55:0);
      if(score<best){best=score;clip=c;mirror=!!pt&&pt.x*x<0&&Math.abs(x)>.05}
    }
    const pt=point(clip,clip.touch[0]?.[0]||0,mirror);
    return {clip,kind,mirror,foot:pt?.x<0?12:9,ball:new T.Vector3().copy(ball.pos)};
  }
  function contact(p,kind,ball){
    const a=p._prep?.kind===kind?p._prep:choose(p,kind,ball);
    if(['header','blockhead','layoff'].includes(kind))p._headedUntil=p.jumpUntil;
    a.ball.copy(ball.pos);
    p._prep=null;
    const f=a.clip.touch[0]?.[0]??0;
    p._action={...a,start:f,age:0,duration:kind==='slide'?.61:kind==='trip'?.35:kind==='trap'?.16:kind==='chest'?.25:kind==='throw'?.42:clamp((a.clip.end-f)/105,.19,.52)};
  }
  function reset(p){
    p._action=p._prep=p._locks=p._joints=p._clip=null;p._headedUntil=0;p._phase=0;p._lastSpeed=0;p._brake=0;
    p.bodyRoot.position.set(0,0,0);p.bodyRoot.rotation.set(0,0,0);
    for(const j of bones(p))j.quaternion.identity();
  }
  function play(p,dt,state,ball,air){
    const speed=Math.hypot(p.vel.x,p.vel.z),ratio=speed/p.speed;
    const draw=(c,f,m=false,plant=false,snap=false)=>{
      if(typeof c==='string')c=byId.get(c);
      if(!c)throw Error('Unknown motion');
      const changed=c!==p._clip;
      if(changed)p._fade=.087;
      p._fade=Math.max(0,(p._fade||0)-dt);
      const alpha=snap||!p._clip||p._fade===0?1:Math.min(1,dt/(dt+p._fade));
      pose(p,c,f,m,alpha,true,plant);
      p._clip=c;p._frame=f;p._mirror=m;
    };
    const pending=p.windup||p.challenge;
    if(p.isGK&&p.diveTimer>0){
      const u=1-p.diveTimer/p.diveDuration;
      const c=byId.get('deflect/idle/090_'+(p.diveHeight>1?'high':p.diveHeight>.65?'midheight':'ground')+'_deflect_far');
      draw(c,c.end*clamp(u,0,1),p.diveSide<0);
      p.bodyRoot.position.y+=Math.sin(u*Math.PI)*Math.max(0,p.diveHeight-.55);
      return;
    }
    if(pending){
      const kind=pending.kind||(pending.slide?'slide':'tackle');
      if(p._prep?.kind!==kind)p._prep=choose(p,kind,ball);
      p._action=null;
      const {clip,mirror}=p._prep,touch=clip.touch[0]?.[0]??clip.end*.5;
      const u=clamp(1-pending.left/pending.duration,0,1);
      draw(clip,touch*u,mirror);
      p._prep.ball.copy(ball.pos);
      alignKick(p,p._prep,clamp((u-.6)*2.5,0,1));return;
    }
    if(p._action){
      const a=p._action,u=a.age/a.duration;
      if(u<=1){
        draw(a.clip,a.start+u*(a.clip.end-a.start),a.mirror,false,u===0);
        alignKick(p,a,1-u*6);
        a.age+=dt;return;
      }
      p._action=null;
    }
    if(air&&air.t<.32&&!p.isGK&&Math.hypot(air.x-p.posVec.x,air.z-p.posVec.z)<2.4){
      const cmd=state.air?.player===p?state.air.kind:null;
      const kind=cmd==='power'?'header':cmd?'layoff':'blockhead';
      if(p._prep?.kind!==kind)p._prep=choose(p,kind,ball);
      const {clip,mirror}=p._prep;
      draw(clip,(clip.touch[0]?.[0]||20)*clamp(1-Math.max(0,air.t-.05)/.27,0,1),mirror);return;
    }
    p._prep=null;
    const stop=p._lastSpeed>3&&speed<1.2;
    p._lastSpeed=speed;
    if(stop)p._brake=.2;
    if(p._brake>0&&speed<2&&!ball.held){
      const c=byId.get('movement/sprint/000_idlelevel1');
      draw(c,c.end*(1-p._brake/.2));p._brake-=dt;return;
    }
    p._brake=0;
    const has=ball.owner===p;
    let id=has&&ball.held?(speed<.4?'movement_special/idle/special/000_holdball':'movement_special/dribble/special/000_holdball'):
      speed<.4?'templates/idleD000':has?(ratio>.75?'ballcontrol/sprint/000':'ballcontrol/walk/000'):
      ratio>.78?'templates/sprintD000':ratio>.47?'templates/walkD000':'templates/dribbleD000';
    const clip=byId.get(id);
    p._phase=((p._phase||0)+dt*(speed<.4?1.35:clamp(speed/Math.max(1.1,clip.speed*.24*1.12),2.1,6.3)))%2;
    const mirror=speed>=.4&&p._phase>=1,phase=p._phase%1;
    draw(clip,phase*clip.end,mirror,true);
    const look=Math.atan2(ball.pos.x-p.posVec.x,ball.pos.z-p.posVec.z)-p.facing;
    p.headGroup.rotateY(.38*clamp(Math.atan2(Math.sin(look),Math.cos(look)),-1,1));
  }
  return {clips,byId,bones,pose,point,sample,reset,contact,play,choose};
})();

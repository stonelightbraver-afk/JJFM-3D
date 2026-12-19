function createJJFM(options={}) {
  const schema={
    gridSpace:['空间',.5,1.6,1],gridPass:['接应',.5,1.6,1],gridGain:['推进',.5,1.6,1],gridRisk:['风险',.5,1.6,1],gridHome:['位置',.5,1.6,1],reserve:['冲刺保留',.08,.35,.16],crossAim:['传中落点',4,12,7],crossLift:['传中高度',.8,1.25,1],
    shoot:['起脚意愿',17,30,23], pass:['传球意愿',1,10,5], forward:['向前倾向',.36,1.1,.7],
    run:['前插距离',7,18,12], width:['边路宽度',11,23,17], press:['预判时间',.05,.4,.16],
    cover:['协防倾向',.12,.68,.35], depth:['防线回撤',3,12,7],
    sweep:['门将出击范围',5,14,9],margin:['抢先秒数',.06,.65,.27],close:['单刀封堵距离',6,14,10],
    readGK:['观察门将',0,1,0],intercept:['封堵线路',0,1,0],finish:['抢射距离',0,54,0],placement:['瞄准偏移',0,5,4.032],charge:['起脚力度',.35,.94,.755],anticipate:['扑救预判',0,1,0],hunt:['协同围抢',0,1,0],
    line:['门将离线距离',.7,3.5,1.6],commit:['扑救提前量',.16,.48,.29],hold:['抱球倾向',.1,.95,.55],
    screen:['封射倾向',.12,.95,.66],lane:['截传站位',.15,.85,.47],compact:['联防收缩',.2,.85,.55],
    check:['回撤接球',1,12,5],gap:['跑向空当',0,1,.55],burst:['交叉前插',0,1,.45],
    switchPlay:['分边意愿',0,7,3.5]
  };
  const groups={
    keeper:['line','commit','hold','sweep','margin','close','intercept','anticipate'],
    defence:['screen','lane','compact','press','cover','depth','hunt'],
    movement:['gridSpace','gridPass','gridGain','gridRisk','gridHome','check','gap','burst','run','width']
  };
  const defaults=Object.fromEntries(Object.entries(schema).map(([k,v])=>[k,v[3]]));
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function validate(profile) {
    if(profile?.version!==1 || !Number.isSafeInteger(profile.generation)||profile.generation<0)
      throw Error('策略版本或代数无效');
    const weights={};
    for(const [k,[label,min,max]] of Object.entries(schema)){
      const legacy=['gridSpace','gridPass','gridGain','gridRisk','gridHome','reserve','crossAim','crossLift','line','commit','hold','screen','lane','compact','check','gap','burst','readGK','intercept','finish','placement','charge','anticipate','hunt','sweep','margin','close','switchPlay'].includes(k)&&!Object.hasOwn(profile.weights||{},k);
      const v=legacy?defaults[k]:profile.weights?.[k];
      if(!Number.isFinite(v)||v<min||v>max)throw Error(label+' 参数超出范围');
      weights[k]=v;
    }
    return {version:1,generation:profile.generation,weights};
  }
  function importProfile(data,prior){
    if(!data?.group)return validate(data);
    const keys=groups[data.group]?.filter(k=>!k.startsWith('grid')||Object.hasOwn(data.weights||{},k));
    if(!Array.isArray(keys)||!prior||keys.some(k=>!Number.isFinite(data.weights?.[k])))throw Error('专项模型不完整');
    const weights={...prior.weights};
    for(const k of keys)weights[k]=data.weights[k];
    return validate({version:1,generation:Math.max(prior.generation,data.generation),weights});
  }
  const storageKey='jjfm.7v7.v1';
      const PITCH_W = 98, PITCH_H = 64;

      const HALF_W = PITCH_W / 2;
      const HALF_H = PITCH_H / 2;
      const GOAL_W = 11.2;
      const GOAL_H = 4.0;
      const GOAL_D = 3.4;
      const BALL_R = .25, PLAYER_R = .82;
      const limits={gravity:[15,34,24.2],bounce:[.15,.75,.43],air:[.06,.5,.235],roll:[.45,2.2,1.36],spin:[0,.09,.043],windX:[-5,5,0],windZ:[-5,5,0],wetness:[0,1,0]};
      function configure(raw={}){
        return Object.fromEntries(Object.entries(limits).map(([k,[lo,hi,d]])=>[k,Number.isFinite(raw[k])?clamp(raw[k],lo,hi):d]));
      }
      const physics=configure(options), GRAVITY=physics.gravity;
      // Ported and modified from League-Soccer, src/onthepitch (Apache-2.0).
      // JS uses x,z on the pitch and y up. See LEAGUE-SOCCER-LICENSE.txt.
      // ballphysics.cpp: ApplyBallMotionForces. Split impact from integration
      // so a rendered frame never ends below the turf.
      function motionForces(p,v,c,h,r){
        v.y-=c.gravity*h;
        const k=Math.max(0,1-.015*(c.air/.235)*Math.hypot(v.x,v.y,v.z)*h);
        v.x*=k;v.y*=k;v.z*=k;
        const grass=Math.pow(clamp(1-(p.y-r)/.025,0,1),.7);
        v.x+=(c.windX||0)*(1-grass)*h;
        v.z+=(c.windZ||0)*(1-grass)*h;
        if(grass>0){
          const speed=Math.hypot(v.x,v.z);
          const scale=grass*(1-.5*clamp(c.wetness||0,0,1))*c.roll/1.36;
          const next=Math.max(0,speed-(.04*speed*speed+1.38)*scale*h);
          if(speed>0){v.x*=next/speed;v.z*=next/speed}
        }
      }
      // teamAIcontroller.cpp: CalculateMarkingQuality. Express the virtual
      // line in goal-normal / tangent coordinates (unbounded line parameter).
      function markingQuality(p,q,dir){
        const x=p.posVec.x+.1*p.vel.x,z=p.posVec.z+.1*p.vel.z;
        const dx=q.posVec.x+.1*q.vel.x-x,dz=q.posVec.z+.1*q.vel.z-z;
        const gx=-dir*HALF_W-x,gz=-z,len=Math.hypot(gx,gz);
        const nx=len?gx/len:-dir,nz=len?gz/len:0;
        const depth=dx*nx+dz*nz+.5,good=depth<0;
        const lateral=Math.abs(dz*nx-dx*nz)/clamp(len,4,14);
        const offset=good?Math.abs(Math.abs(depth)-2):Math.abs(depth);
        let result=clamp(1-.5*Math.sqrt(Math.min(1,offset/60))-.5*Math.sqrt(Math.min(1,lateral)),0,1);
        if(!good)result*=.6;
        return .8*result+.2*(1-clamp(Math.hypot(dx,dz)/PITCH_W,0,1));
      }
      // AIsupport/AIfunctions.cpp: AI_CalculatePassingOdds, vector overload.
      // Compare squared odds to take a single square root per candidate.
      function passingOdds(players,team,x,z,tx,tz){
        const d=Math.hypot(tx-x,tz-z),n=1+Math.ceil(d);
        const sx=(tx-x)*.96/n,sz=(tz-z)*.96/n;
        let best=1;
        for(let i=1;i<=n;i++){
          const px=x+sx*i,pz=z+sz*i,radius=.45+i*d/n*.22;
          for(const q of players){
            if(q.team===team)continue;
            const dx=q.posVec.x-px,dz=q.posVec.z-pz;
            best=Math.min(best,(dx*dx+dz*dz)/(radius*radius));
          }
        }
        return Math.sqrt(best);
      }
      // Substeps keep turf impacts stable at 24, 30 and 60 Hz.
      function flight(ball,dt,c=physics,r=BALL_R){
        if(!(dt>0))return 0;
        const v=ball.vel,p=ball.pos,n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
        let hit=0;
        for(let i=0;i<n;i++){
          const ground=p.y<=r+.00001 && v.y<=0;
          motionForces(p,v,c,h,r);
          if(ground)v.y=0;
          // Rolling contact tends toward v = omega x r. Sliding trades momentum with spin.
          let sx=ball.spinX??v.z/r,sz=ball.spinZ??-v.x/r;
          if(ground){
            const slipX=v.x+sz*r,slipZ=v.z-sx*r;
            const f=Math.min(.27,6*h/Math.max(.001,Math.hypot(slipX,slipZ)));
            v.x-=slipX*f;v.z-=slipZ*f;sx+=2.5*f*slipZ/r;sz-=2.5*f*slipX/r;
          }else{
            v.y+=clamp((sz*v.x-sx*v.z)*.004,-3,3)*h;
          }
          const decay=Math.exp(-h*(ground?c.roll:.32));
          ball.spinX=sx*decay;ball.spinZ=sz*decay;
          const angle=(ball.spinY||0)*c.spin*h;
          const drag=1/Math.sqrt(1+angle*angle);
          const x=v.x,z=v.z;
          v.x=(x-z*angle)*drag;v.z=(z+x*angle)*drag;
          ball.spinY=(ball.spinY||0)*Math.exp(-(ground?1.8:.5)*h);
          if(ground&&Math.hypot(v.x,v.z)<.32)v.x=v.z=0;
          if(ground)v.y=0;
          p.x+=v.x*h;p.z+=v.z*h;p.y+=v.y*h;
          if(p.y<=r){
            p.y=r;
            const impact=Math.max(0,-v.y);
            hit=Math.max(hit,impact);
            v.y=Math.max(0,impact*c.bounce-.06);if(v.y<.25)v.y=0;
            // Tangential impulse on landing is limited by the normal impact.
            if(impact>1.55){
              const ux=v.x+ball.spinZ*r,uz=v.z-ball.spinX*r;
              const frictionFactor=clamp((impact-.5)/12,0,1);
              const impulse=Math.min(2/7,3*frictionFactor/Math.max(.001,Math.hypot(ux,uz)));
              v.x-=ux*impulse;v.z-=uz*impulse;
              ball.spinZ-=ux*impulse*2.5/r;ball.spinX+=uz*impulse*2.5/r;
            }
            const retain=1-Math.min(.16,impact*.009);
            v.x*=retain;v.z*=retain;
          }
        }
        return hit;
      }
      function goalFrame(ball,prev){
        const p=ball.pos,v=ball.vel;
        const side=Math.sign(p.x),gx=side*HALF_W;
        if(!side||Math.abs(p.x)<HALF_W-1||side*v.x<=0)return false;
        // Closest point along the segment to either cylindrical frame member.
        for(const axis of ['z','y']){
          const target=axis==='z'?Math.sign(p.z)*GOAL_W/2:GOAL_H;
          const dx=p.x-prev.x,da=p[axis]-prev[axis];
          const u=clamp(((gx-prev.x)*dx+(target-prev[axis])*da)/(dx*dx+da*da||1),0,1);
          let nx=prev.x+u*dx-gx,na=prev[axis]+u*da-target;
          const dist=Math.hypot(nx,na);
          if(dist>BALL_R+.145||(axis==='z'?p.y>GOAL_H+.2:Math.abs(p.z)>GOAL_W/2+.2))continue;
          nx=-side*Math.sqrt(Math.max(.01,1-(na/(BALL_R+.145))**2));
          na/=BALL_R+.145;
          const dot=v.x*nx+v[axis]*na;
          if(dot>=0)continue;
          v.x-=1.66*dot*nx;v[axis]-=1.66*dot*na;
          p.x=gx+nx*(BALL_R+.16);p[axis]=target+na*(BALL_R+.16);
          return true;
        }
        return false;
      }


      const DIFF_CONFIG = {
        amateur: { aiSpeed: 0.78, aiReaction: 0.65, gkSpeed: 0.75, shootAcc: 0.62, pressRange: 10, passInterval: 2.0 },
        pro:     { aiSpeed: 0.94, aiReaction: 0.85, gkSpeed: 0.94, shootAcc: 0.82, pressRange: 14, passInterval: 1.45 },
        legend:  { aiSpeed: 1.04, aiReaction: 1.02, gkSpeed: 1.08, shootAcc: 0.93, pressRange: 18, passInterval: 1.10 }
      };

      const BLUE_ROSTER = [
        {"num":1,"name":"首博","pos":"GK","ovr":80,"talent":"反应型门将，一对一很稳","stats":{"pac":76.5,"sho":73.2,"pas":69.2,"dri":84,"def":79.8,"phy":86.5},"homeX":-45,"homeZ":0,"isGK":true,"skin":15843965,"hair":2103320,"hairStyle":0,"boot":16777215},
        {"num":30,"name":"闫奕杰","pos":"CB","ovr":68,"talent":"拖后型右脚中卫，拦截很稳","stats":{"pac":61,"sho":62,"pas":79,"dri":61,"def":71,"phy":46},"homeX":-29,"homeZ":-9,"isGK":false,"skin":15843965,"hair":2103320,"hairStyle":1,"boot":16436245},
        {"num":11,"name":"潘傲惟","pos":"CB","ovr":74,"talent":"抢断凶猛的破坏者右脚中卫，体力充沛，但精神属性较弱","stats":{"pac":75,"sho":57,"pas":57,"dri":41,"def":76,"phy":89},"homeX":-29,"homeZ":9,"isGK":false,"skin":15843965,"hair":2103320,"hairStyle":2,"boot":16777215},
        {"num":16,"name":"王景鸿","pos":"LW","ovr":63,"talent":"极具威慑力的支点中锋，身体天赋出众，但脚下不算细腻","stats":{"pac":40,"sho":60,"pas":78,"dri":20,"def":70,"phy":45},"homeX":-9,"homeZ":-18,"isGK":false,"skin":15843965,"hair":2103320,"hairStyle":0,"boot":16436245},
        {"num":10,"name":"孙义潼","pos":"CM","ovr":84,"talent":"全能中场，攻防两端都在喊话","stats":{"pac":58.7,"sho":87.2,"pas":79,"dri":99,"def":72.1,"phy":65},"homeX":-14,"homeZ":0,"isGK":false,"skin":15843965,"hair":2103320,"hairStyle":1,"boot":16777215},
        {"num":24,"name":"董天宇","pos":"RW","ovr":59,"talent":"两手一摊，董冰出列","stats":{"pac":45,"sho":58,"pas":57,"dri":71,"def":44,"phy":51},"homeX":-9,"homeZ":18,"isGK":false,"skin":15843965,"hair":2103320,"hairStyle":2,"boot":16436245},
        {"num":7,"name":"孙翊楷","pos":"ST","ovr":75,"talent":"红色火焰的箭头，抢点嗅觉惊人","stats":{"pac":73.4,"sho":82.7,"pas":61.8,"dri":71,"def":54.5,"phy":72.7},"homeX":7,"homeZ":0,"isGK":false,"skin":15843965,"hair":2103320,"hairStyle":0,"boot":16777215}
      ];
      const RED_ROSTER = [
        {"num":1,"name":"许翔","pos":"GK","ovr":75,"talent":"翔哥","stats":{"pac":36,"sho":23,"pas":65,"dri":20,"def":75,"phy":66.5},"homeX":45,"homeZ":0,"isGK":true,"skin":15843965,"hair":2103320,"hairStyle":0,"boot":16777215},
        {"num":10,"name":"邱景晨","pos":"CB","ovr":79,"talent":"喜欢后场盘带的出球型后卫","stats":{"pac":74.5,"sho":76,"pas":79.5,"dri":85,"def":66.6,"phy":73.5},"homeX":29,"homeZ":-9,"isGK":false,"skin":15843965,"hair":2103320,"hairStyle":1,"boot":16436245},
        {"num":4,"name":"孙浩文","pos":"CB","ovr":71,"talent":"万能后卫，右路补位最快","stats":{"pac":71.5,"sho":47.7,"pas":66.8,"dri":45,"def":73.6,"phy":71.5},"homeX":29,"homeZ":9,"isGK":false,"skin":15843965,"hair":2103320,"hairStyle":2,"boot":16777215},
        {"num":11,"name":"曾霖","pos":"LW","ovr":81,"talent":"2503最锋利的剑，内切射门突然","stats":{"pac":82.5,"sho":85.6,"pas":68.7,"dri":87,"def":55,"phy":68.7},"homeX":9,"homeZ":-18,"isGK":false,"skin":15843965,"hair":2103320,"hairStyle":0,"boot":16436245},
        {"num":8,"name":"邹宇轩","pos":"CM","ovr":80,"talent":"节拍器，短传串联全队","stats":{"pac":81.3,"sho":72.4,"pas":83.1,"dri":81,"def":69.3,"phy":76.2},"homeX":14,"homeZ":0,"isGK":false,"skin":15843965,"hair":2103320,"hairStyle":1,"boot":16777215},
        {"num":17,"name":"冯思睿","pos":"RW","ovr":69,"talent":"……","stats":{"pac":77,"sho":71,"pas":55,"dri":58,"def":55,"phy":69},"homeX":9,"homeZ":18,"isGK":false,"skin":15843965,"hair":2103320,"hairStyle":2,"boot":16436245},
        {"num":15,"name":"方骥云","pos":"ST","ovr":71,"talent":"……","stats":{"pac":71,"sho":75,"pas":67,"dri":45,"def":67,"phy":70},"homeX":-7,"homeZ":0,"isGK":false,"skin":15843965,"hair":2103320,"hairStyle":0,"boot":16777215}
      ];


  function createWorld(ctx) {
    const {THREE,players,ball,state,input,keys,offsideState,sfx,showToast,rumbleGamepad,triggerGoal,triggerOffside,startSetPiece,random=Math.random}=ctx;
    // Keep the original roster for new matches and fixed-width training replays.
    const squad=players.slice();
    const history=[];
    function reaction(p){
      return clamp(.35-(.65*p.stats.def+.35*p.stats.pas-60)*.0077,.08,.35);
    }
    function sightDelay(p,target){
      const dx=target.x-p.posVec.x,dz=target.z-p.posVec.z;
      const dist=Math.hypot(dx,dz);
      const dot=(dx*Math.sin(p.facing)+dz*Math.cos(p.facing))/Math.max(.01,dist);
      const blind=dist<3?0:clamp(.55-dot,0,1);
      return clamp(reaction(p)+blind*(.24-.0014*p.stats.pas)+Math.max(0,dist-18)*.001,.08,.46);
    }
    function perceive(p,q=null){
      const target=q?q.posVec:ball.pos;
      const delay=sightDelay(p,target);
      if(!q)p.visualDelay=delay;
      let i=history.length-1;
      while(i>0&&history[i].time>state.elapsedSec-delay)i--;
      const old=q?history[i]?.positions.get(q):history[i];
      if(!old)return target;
      // MentalImage::GetPlayerImage: extrapolate, then bound vector error.
      const age=state.elapsedSec-history[i].time;
      const dx=old.x+(old.vx||0)*age-target.x,dz=old.z+(old.vz||0)*age-target.z;
      const factor=Math.min(1,2.5/(Math.hypot(dx,dz)||1));
      return {x:target.x+dx*factor,z:target.z+dz*factor};
    }
    function forecast(seconds,plane){
      const sim={pos:{...ball.pos},vel:{...ball.vel},spinY:ball.spinY,spinX:ball.spinX,spinZ:ball.spinZ};
      let t=0;
      while(t<seconds-1e-7){
        const h=Math.min(.025,seconds-t),before=sim.pos.x;
        flight(sim,h);t+=h;
        if(plane!=null&&(before-plane)*(sim.pos.x-plane)<=0)break;
      }
      return {...sim.pos,time:t};
    }
    function queueKick(p,release,delay,kind){
      if(p.windup||p.spinMove)return;
      const duration=delay*clamp(1.36-p.stats.dri*.005,.84,1.25);
      p.windup={kind,duration,left:duration,release,x:input.moveX,z:input.moveZ};
    }
    function contacts(dt){
      // Resolve simultaneous attempts by the instant the boot reaches the ball.
      const due=[];
      for(const p of players){
        if(p.challenge){
          const a=p.challenge;
          if(state.mode!=='playing'||p.stunTimer>0||ball.owner?.team===p.team)p.challenge=null;
          else if((a.left-=dt)<=1e-6)due.push({p,a,time:a.left});
        }
        if(p.windup&&p.windup.left<=dt+1e-6)due.push({p,a:p.windup,time:p.windup.left-dt});
      }
      due.sort((a,b)=>a.time-b.time);
      for(const {p,a} of due){
        if(p.challenge===a){
          p.challenge=null;executeTackle(p,a.slide,true);
          if(state.foul)return;
        }else if(p.windup===a)releaseKick(p);
      }
      for(const p of players){
        if(!p.windup)continue;
        if(p!==ball.owner||p.stunTimer>0||state.mode!=='playing')p.windup=null;
        else p.windup.left-=dt;
      }
    }
    function releaseKick(p){
        const a=p.windup;
        if(p!==ball.owner||p.stunTimer>0||state.mode!=='playing'){p.windup=null;return}
        p.windup=null;
        const x=input.moveX,z=input.moveZ;
        ctx.motion?.(p,a.kind);
        try{input.moveX=a.x;input.moveZ=a.z;a.release()}finally{input.moveX=x;input.moveZ=z}
    }
    function resetRules(){
      players.splice(0,players.length,...squad);
      for(const p of players){
        Object.assign(p,{yellow:0,sentOff:false,jumpUntil:0,tackleUntil:0});
        if(p.group)p.group.visible=true;
      }
      Object.assign(state,{penalty:null,play:null,nextHeader:0,headerUntil:0,cards:[],foul:null});
    }
    function callPlay(id){
      const owner=ball.owner;
      state.play={id,until:state.elapsedSec+9,runner:owner?.team==='blue'?owner:ctx.controlledPlayer};
    }
    function commitFoul(d,v,card){
      if(state.mode!=='playing'||d.sentOff||state.foul)return;
      if(card==='yellow' && (d.yellow=(d.yellow||0)+1)>=2)card='second';
      const team=v.team,dir=team==='blue'?1:-1;
      const spot=v.posVec.clone();
      const penalty=spot.x*dir>=HALF_W-PITCH_W*.165 && Math.abs(spot.z)<=PITCH_H*.28;
      if(card==='red'||card==='second'){
        d.sentOff=true;
        players.splice(players.indexOf(d),1);
        if(d.group)d.group.visible=false;
        if(ctx.controlledPlayer===d)ctx.controlledPlayer=getClosestPlayer(d.team,spot);
      }
      if(card)(state.cards??=[]).push({player:{team:d.team,name:d.name,num:d.num},card});
      state.foul={team,spot,penalty,d,card,v};
      ball.owner=null;
      clearOffsideState();
      resetTactics();
      state.play=null;
    }
    function restartFoul(){
      const f=state.foul;
      if(!f)return false;
      state.foul=null;
      ctx.onFoul?.(f);
      if(players.filter(p=>p.team===f.d.team).length<3){
        ctx.forfeit?.(f.team);
        return true;
      }
      if(!f.penalty)startSetPiece('freekick',f.team,f.spot);
      else startPenalty(f.v);
      return true;
    }
    function startPenalty(taker){
      const dir=taker.team==='blue'?1:-1;
      const keeper=players.find(p=>p.isGK&&p.team!==taker.team);
      state.mode='penalty';
      state.penalty={dir,taker,keeper,wait:5,time:0,choice:null};
      const x=dir*(HALF_W-11);
      ball.owner=null;ball.vel.set(0,0,0);ball.pos.set(x,BALL_R,0);
      let lane=0;
      for(const p of players){
        p.vel.set(0,0,0);p.stunTimer=p.diveTimer=0;p.spinMove=null;
        p.facing=p.team===taker.team?dir*Math.PI/2:-dir*Math.PI/2;
        if(p===keeper)p.posVec.set(dir*(HALF_W-.5),0,0);
        else if(p===taker)p.posVec.set(x-dir*2,0,0);
        else if(!p.isGK)p.posVec.set(x-dir*11,0,(lane++-4.5)*3);
      }
    }
    function stepPenalty(dt){
      const k=state.penalty,{dir,taker,keeper}=k;
      if(!k.duration){
        k.wait-=dt;
        if((k.choice==null||k.redChoice==null) && k.wait>(ctx.autoplay?.()?4:0))return;
        const pick=()=>Math.floor(random()*3)-1;
        const human=k.choice??pick();
        k.dive=dir===1?(k.redChoice??pick()):human;
        const aim=dir===1?human:(k.redChoice??pick());
        const chip=aim===2;
        const power=k.power??(.6+random()*.25);
        const error=(random()-.5)*(1.2+(100-(taker.stats.sho||70))*.035+Math.max(0,power-.86)*26);
        k.z=(chip?0:aim*4.35)+error;
        k.duration=chip?.86:.72-.32*power;
        k.height=chip?2.75:.55+power*1.8+random()*.3;
        ctx.motion?.(taker,'shot');
        kickBall(taker,dir*11/k.duration,0,k.z/k.duration,1,0,0xffcc55,1,true);
        ctx.onShot?.(taker);
        state.stats[dir===1?'shotsBlue':'shotsRed']++;
        taker.posVec.x=ball.pos.x-dir*.7;
      }
      k.time+=dt;
      const u=Math.min(1,k.time/k.duration);
      ball.pos.set(dir*(HALF_W-11+11*u),BALL_R+(k.height-BALL_R)*u+GRAVITY*k.duration*k.duration*u*(1-u)/2,k.z*u);
      keeper.posVec.z=k.dive*3.85*u;
      if(u<1)return;
      state.mode='playing';state.penalty=null;
      const saved=Math.abs(k.z-keeper.posVec.z)<1.18+keeper.stats.def*.01 && k.height<(k.dive?2.65:2.95);
      if(Math.abs(k.z)<=GOAL_W/2-BALL_R)ctx.onEvent?.(taker.team,'onTarget');
      if(Math.abs(k.z)>GOAL_W/2-BALL_R){
        startSetPiece('goalkick',keeper.team,new THREE.Vector3(dir*(HALF_W-5),BALL_R,0));
      }else{
        state.stats[dir===1?'sotBlue':'sotRed']++;
        if(saved){
          catchBall(keeper);ctx.onEvent?.(keeper.team,'saves');
          ball.vel.set(0,0,0);ball.pos.copy(keeper.posVec);ball.pos.y=BALL_R;
          keeper.aiDecisionTimer=.35;showToast('点球被扑出！');
        }else triggerGoal(taker.team);
      }
    }
    function interceptTime(rx,rz,vx,vz,speed){
      const a=vx*vx+vz*vz-speed*speed,b=2*(rx*vx+rz*vz),c=rx*rx+rz*rz;
      if(c<1e-9)return 0;
      if(Math.abs(a)<1e-8)return b<0?-c/b:Infinity;
      const det=b*b-4*a*c;if(det<0)return Infinity;
      const q=-.5*(b+(b<0?-1:1)*Math.sqrt(det));
      return Math.min(q/a>=0?q/a:Infinity,c/q>=0?c/q:Infinity);
    }
    function energy(p){return clamp(p.stamina/p.stats.phy,0,1)}
    function fatigue(p){return 1-.18*Math.pow(1-energy(p),2)}
    function drain(p,cost,extra=1){
      const used=Math.min(p.stamina,cost),base=Math.max(1,p.stats.phy);
      p.burstUsed=(p.burstUsed||0)+used;
      p.maxStamina=Math.max(base*.32,p.maxStamina-used*.115*70/base*extra);
      p.stamina=Math.min(p.maxStamina,Math.max(0,p.stamina-used));
      if(p.stamina<=.01)p.exhausted=true;
    }
    function spend(p,c){drain(p,c*70/Math.max(1,p.stats.phy))}
    let path=[],until=-1;
    function trace(){
      if(state.elapsedSec<until&&path.length)return path;
      until=state.elapsedSec+.09;path=[];
      const b={pos:{...ball.pos},vel:{...ball.vel},spinX:ball.spinX,spinY:ball.spinY,spinZ:ball.spinZ};
      for(let i=1;i<=40;i++){
        flight(b,.075);path.push({...b.pos,t:i*.075,down:b.vel.y<0});
        if(Math.abs(b.pos.x)>HALF_W||Math.abs(b.pos.z)>HALF_H||Math.hypot(b.vel.x,b.vel.y,b.vel.z)<.35)break;
      }
      return path;
    }
    function intercept(p){
      const v=ball.owner?.vel||ball.vel,b=ball.pos;
      const s=(p.speed||10)*fatigue(p);
      const t=interceptTime(b.x-p.posVec.x,b.z-p.posVec.z,v.x,v.z,s);
      if(ball.owner){
        const h=Math.min(.55,t);
        return {x:b.x+h*v.x,z:b.z+h*v.z,y:0,t};
      }
      const line=trace(),start=Math.hypot(p.vel.x,p.vel.z);
      for(const pt of line){
        if(pt.y>(p.isGK?2.9:2.55)||pt.y>1.6&&!pt.down)continue;
        const dx=pt.x-p.posVec.x,dz=pt.z-p.posVec.z;
        const lag=reaction(p)*.4+.09*Math.abs(angleDiff(Math.atan2(dx,dz),p.facing));
        const run=Math.max(0,pt.t-lag);
        if(Math.hypot(dx,dz)<=1.35+s*run-Math.max(0,s-start)*Math.min(.16,run*.5))return pt;
      }
      return {...line[line.length-1],t:Infinity};
    }
    function aerial(){
      if(ball.owner||state.mode!=='playing'||state.nextHeader>state.elapsedSec||ball.pos.y<1.5&&ball.vel.y<4)return null;
      const pts=trace();
      let last=ball.pos;
      for(const a of pts){
        if(a.down&&a.y<2.65){
          if(last.y>2.65){
            const u=(last.y-2.65)/(last.y-a.y);
            return {x:last.x+(a.x-last.x)*u,z:last.z+(a.z-last.z)*u,y:2.65,t:Math.max(.01,a.t-.075*(1-u)-Math.max(0,state.elapsedSec-(until-.09))),down:true};
          }
          return a.y>=1.5?a:null;
        }
        last=a;
      }
      return null;
    }
    function spaceScore(p,x,z,hx,hz){
      const dir=p.team==='blue'?1:-1,w=ctx.weights[p.team],dx=x-ball.pos.x,dz=z-ball.pos.z,d=Math.hypot(dx,dz)||1;
      let free=15,risk=0,overlap=0;
      for(const o of players){
        if(o===p)continue;
        if(o.team===p.team){
          const a=o.grid||o.posVec;
          if((a.x-x)**2+(a.z-z)**2<16)overlap=.48;
          continue;
        }
        const ox=o.posVec.x-x,oz=o.posVec.z-z;
        free=Math.min(free,Math.sqrt(ox*ox+oz*oz));
        const u=clamp(1+(ox*dx+oz*dz)/(d*d),0,1);
        const dist=Math.hypot(ox+(1-u)*dx,oz+(1-u)*dz);
        risk=Math.max(risk,clamp(.5+(u*d/23-dist/(o.speed||10)),0,1));
      }
      const S=free/15,P=clamp(free/7,0,1)*clamp(1-d/85,0,1),G=clamp(.5+dir*(x-hx)/18-Math.abs(z)/110,0,1),D=Math.hypot(x-hx,z-hz)/10;
      const a=p.pos==='CB'?[.15,.2,.05,.25,.35]:p.pos==='CM'?[.2,.3,.15,.2,.15]:p.pos==='ST'?[.2,.2,.35,.15,.1]:[.25,.2,.25,.15,.15];
      return a[0]*S*w.gridSpace+a[1]*P*w.gridPass+a[2]*G*w.gridGain-a[3]*risk*w.gridRisk-a[4]*D*w.gridHome-overlap;
    }
    function bestSpace(p,x,z,dir,line){
      if(p.grid&&p.grid.until>state.elapsedSec)return p.grid;
      let best=-Infinity,point={x,z};
      for(const step of [4,1]){
        const base=point;
        for(let i=-2;i<=2;i++)for(let k=-2;k<=2;k++){
          const a=Math.round(base.x)+i*step,b=Math.round(base.z)+k*step;
          if(Math.abs(a)>47||Math.abs(b)>30||dir*a>line-.6)continue;
          const score=spaceScore(p,a,b,x,z)-(p.grid?.x!=null?.006*Math.hypot(a-p.grid.x,b-p.grid.z):0);
          if(score>best){best=score;point={x:a,z:b}}
        }
      }
      return p.grid={...point,until:state.elapsedSec+.25};
    }
    function headerDuel(){
      if(state.elapsedSec<state.nextHeader||ball.owner||ball.pickupLock>0||ball.pos.y<1.56||ball.pos.y>3.35||ball.vel.y>3)return;
      let best=-Infinity,winner;
      for(const p of players){
        if(p.isGK||p.stunTimer>0||p.jumpUntil>state.elapsedSec)continue;
        const d=Math.hypot(p.posVec.x-ball.pos.x,p.posVec.z-ball.pos.z);
        const requested=state.air?.player===p&&state.air.expires>=state.elapsedSec;
        const manual=requested||p===ctx.controlledPlayer&&state.headerUntil>state.elapsedSec;
        const jump=p.stats.jum??(.55*p.stats.phy+.45*p.stats.pac);
        if(ball.pos.y>2.05+jump*.009+(p.stats.height??175)*.001)continue;
        if(d>(manual?2.25:1.65))continue;
        p.jumpUntil=state.elapsedSec+.52;
        const heading=p.stats.hea??(p.stats.sho+p.stats.def)/2;
        const score=(.25*p.stats.phy+.25*jump+.2*heading+.15*(100-40*d)+.15*(manual?100:55))*.035-d*.55+random()*.45;
        spend(p,.8);
        if(score>best){best=score;winner=p}
      }
      if(!winner)return;
      const p=winner;
      if(offsideState.active&&offsideState.flaggedPlayers.has(p)){triggerOffside(p);return}
      const dir=p.team==='blue'?1:-1,dx=dir*HALF_W-ball.pos.x;
      const cmd=state.air?.player===p&&state.air.expires>=state.elapsedSec?state.air:null;
      const shoot=cmd?cmd.kind==='power'&&dir*ball.pos.x>=0:Math.hypot(dx,ball.pos.z)<19;
      const clear=cmd?.kind==='power'&&!shoot,high=cmd?.kind==='lob';
      const mate=shoot||clear?null:(cmd&&findPassTarget(p,cmd.x||dir,cmd.z,high?'lob':'ground'))||getClosestPlayer(p.team,ball.pos,true,p);
      const x=shoot?dx:mate?mate.posVec.x-ball.pos.x:dir*18;
      const z=shoot?(cmd?.z||0)*4+(random()-.5)*(10-.075*p.stats.sho)-ball.pos.z:mate?mate.posVec.z-ball.pos.z:(cmd?.z||0)*12;
      const dist=Math.max(1,Math.hypot(x,z)),speed=(shoot?24:clear?29:high?23:Math.min(20,10+dist*.45))*(.84+.24*(cmd?.power??.65));
      const t=dist/speed;
      kickBall(p,x*speed/dist,shoot?clamp(GRAVITY*t/2-1.3/Math.max(.2,t),-4,9):high||clear?7:.35,z*speed/dist,.78);
      ctx.motion?.(p,shoot?'header':clear?'blockhead':'layoff');
      p.headerStyle=shoot?'冲顶':clear?'解围':high?'后蹭':'摆渡';
      ctx.credit?.(p,'争顶',.07);
      p.kickAnim=0;state.headerUntil=0;
      state.nextHeader=state.elapsedSec+.95;
      if(shoot){
        ball.shot=p.team;
        ctx.onShot?.(p);
        state.stats[dir===1?'shotsBlue':'shotsRed']++;
      }
      else ctx.onPass?.(p,mate);
      showToast(shoot?'头球攻门！':clear?'头球解围！':'头球摆渡',750);
    }
      function angleDiff(target, current) {
        let d = target - current;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        return d;
      }

      function getClosestPlayer(team, targetPos, excludeGK = true, excludePlayer = null) {
        let best = null;
        let bestDist = Infinity;
        for (const p of players) {
          if (p.team !== team) continue;
          if (excludeGK && p.isGK) continue;
          if (p === excludePlayer) continue;
          const d = p.posVec.distanceTo(targetPos);
          if (d < bestDist) {
            bestDist = d;
            best = p;
          }
        }
        return best;
      }

      function findPassTarget(passer, aimX, aimZ, mode = 'ground', strength = null) {
        const dirLen = Math.hypot(aimX, aimZ);
        const fx = dirLen > 0.15 ? aimX / dirLen : Math.sin(passer.facing);
        const fz = dirLen > 0.15 ? aimZ / dirLen : Math.cos(passer.facing);

        let best = null;
        let bestScore = -Infinity;

        for (const p of players) {
          if (p.team !== passer.team || p === passer) continue;
          const dx = p.posVec.x - passer.posVec.x;
          const dz = p.posVec.z - passer.posVec.z;
          const dist = Math.hypot(dx, dz);
          const high = mode==='lob' || mode==='lobThrough';
          const through = mode==='through' || mode==='lobThrough';
          const minD = high ? 8 : 2.2;
          if(through && (p.isGK || dx*(passer.team==='blue'?1:-1)<-4))continue;
          const maxD = strength === null ? (high ? 80 : 62)
            : high ? 32+30*strength : 19+10*strength;
          if (dist < minD || dist > maxD) continue;

          const dot = (dx * fx + dz * fz) / dist;
          if (p.stunTimer > 0 || (dirLen > .15 && dot < -.2)) continue;
          if (passer.team === 'blue' && p.posVec.x > Math.max(0,ball.pos.x,getSecondLastDefenderX('red'))) continue;

          let score = dot * (dirLen > .15 ? 3 : .65);
          for (const opp of players) {
            if (opp.team === passer.team) continue;
            const x = opp.posVec.x - passer.posVec.x, z = opp.posVec.z - passer.posVec.z;
            const t = (x*dx + z*dz)/(dist*dist);
            if (!high && t > .04 && t < .96 && Math.hypot(x-t*dx,z-t*dz)<2.4) score -= 1.5;
            if (Math.hypot(x-dx,z-dz)<4) score -= .8;
          }
          score-=laneRisk(passer.team,passer.posVec.x,passer.posVec.z,p.posVec.x,p.posVec.z,high)*2;
          if (strength !== null) {
            const range = high ? 10 + 38*strength : 5 + 21*strength;
            score -= Math.abs(dist-range) * (high ? .085 : .14);
          } else if (mode === 'lob') {
            score += dist * 0.025; // Prefer further teammates for long lob
          } else {
            score -= dist * 0.018;
          }
          if(p.isGK&&dirLen>.15&&dot>.94&&!through)score+=2.3;
          if(through)score+=clamp(p.vel.x*(passer.team==='blue'?1:-1)*.11,-1,1);
          if (through || high) {
            const attackDir = passer.team === 'blue' ? 1 : -1;
            score += (dx * attackDir) * 0.035;
          }
          if (p.isGK) score -= 0.9;

          if (score > bestScore) {
            bestScore = score;
            best = p;
          }
        }
        return best;
      }

      function clearOffsideState() {
        offsideState.active = false;
        offsideState.passTeam = null;
        offsideState.passer = null;
        offsideState.flaggedPlayers.clear();
        offsideState.flaggedPosMap.clear();
      }

      function getSecondLastDefenderX(defTeam) {
        const xs = [];
        for (const p of players) {
          if (p.team === defTeam) xs.push(p.posVec.x);
        }
        if (xs.length < 2) return defTeam === 'red' ? HALF_W : -HALF_W;
        if (defTeam === 'red') {
          xs.sort((a, b) => b - a); // Red defends +X goal -> 2nd largest X
        } else {
          xs.sort((a, b) => a - b); // Blue defends -X goal -> 2nd smallest X
        }
        return xs[1];
      }

      function recordOffsideSnapshot(kicker, isExemptSetPiece = false) {
        clearOffsideState();
        if (isExemptSetPiece || !kicker) return; // No offside directly from goal kick, throw-in, or corner!
        const isBlue = kicker.team === 'blue';
        const defTeam = isBlue ? 'red' : 'blue';
        const secondLastDefX = getSecondLastDefenderX(defTeam);
        const offsideLineX = isBlue
          ? Math.max(0, ball.pos.x, secondLastDefX)
          : Math.min(0, ball.pos.x, secondLastDefX);

        for (const mate of players) {
          if (mate.team !== kicker.team || mate === kicker || mate.isGK) continue;
          const isAhead = isBlue ? (mate.posVec.x > offsideLineX + 0.55) : (mate.posVec.x < offsideLineX - 0.55);
          if (isAhead) {
            offsideState.flaggedPlayers.add(mate);
            offsideState.flaggedPosMap.set(mate, mate.posVec.clone());
          }
        }
        if (offsideState.flaggedPlayers.size > 0) {
          offsideState.active = true;
          offsideState.passTeam = kicker.team;
          offsideState.passer = kicker;
          offsideState.defenderLineX = offsideLineX;
        }
      }

      function kickBall(kicker, vx, vy, vz, powerNorm = 0.6, spinY = 0, trailColor = 0x34d399, pitchShift = 1.0, isExemptSetPiece = false) {
        ball.backTo=null;
        state.air=null;until=-1;tactics.blue.receiver = tactics.red.receiver = null;
        ball.shot=null;ball.flight=0;ball.held=false;
        kicker.spinMove=null;
        ctx.onKick?.(kicker);
        recordOffsideSnapshot(kicker, isExemptSetPiece);
        ball.owner = null;
        ball.pickupLock = 0.24;
        ball.lastTouchTeam = kicker.team;
        ball.lastTouchPlayer = kicker;
        ball.vel.set(vx, vy, vz);
        const roll=vy>1?(trailColor===0xfbbf24?.095:-.12):.75;
        ball.spinX=vz*roll/BALL_R;ball.spinZ=-vx*roll/BALL_R;
        ball.spinY = spinY;
        ball.trailColor = trailColor;
        kicker.kickAnim = 0.28;
        sfx.playKick(powerNorm, pitchShift);
        if (kicker === ctx.controlledPlayer) rumbleGamepad(35+powerNorm*65,.1+powerNorm*.2,powerNorm*.75);
      }

      // v' = -k v² - b. Solve for the initial speed over a chosen duration.
      function passScale(d,t,high){
        const ground=high?0:physics.roll/1.36*(1-.5*physics.wetness);
        const k=.015*physics.air/.235+.04*ground,b=1.38*ground;
        if(!b)return Math.expm1(k*d)/(k*t*d);
        const a=t*Math.sqrt(k*b);
        return Math.sqrt(b/k)*(Math.exp(k*d)-Math.cos(a))/(Math.sin(a)*d);
      }
      // Score lanes ahead of the runner against predicted defender positions.
    function throughLane(p,m,tx,tz,high,power){
      const assist=clamp((p.stats.pas-48)/47,0,1),dir=p.team==='blue'?1:-1;
      let best=-Infinity,x=tx,z=tz;
      for(const step of [0,2,-2,4])for(const side of [0,-2,2,-4,4]){
        const a=clamp(tx+dir*step,-HALF_W+2,HALF_W-2),b=clamp(tz+side,-HALF_H+2,HALF_H-2);
        const dx=a-ball.pos.x,dz=b-ball.pos.z,dist=Math.max(1,Math.hypot(dx,dz));
        const t=high?clamp(.56+dist/(22+18*power),.78,1.95):dist/(10+11*power);
        let margin=8;
        for(const d of players){
          if(d.team===p.team)continue;
          const u=clamp(((d.posVec.x-ball.pos.x)*dx+(d.posVec.z-ball.pos.z)*dz)/(dist*dist),high?.78:.08,1);
          const lag=Math.min(.35,t*u);
          const gap=Math.hypot(d.posVec.x+d.vel.x*lag-ball.pos.x-u*dx,d.posVec.z+d.vel.z*lag-ball.pos.z-u*dz);
          margin=Math.min(margin,gap-t*u*d.speed*.38);
        }
        const reach=Math.hypot(a-m.posVec.x,b-m.posVec.z)-m.speed*t*.92;
        const score=margin*.68+dir*a*.14-Math.abs(b)*.05-Math.max(0,reach)*1.1-Math.hypot(step,side)*.29;
        if(score>best){x=a;z=b;best=score}
      }
      return [tx+(x-tx)*assist,tz+(z-tz)*assist];
    }
    function executePass(passer, passType = 'ground', powerFactor = 0.5, chosen = null, touch = false, contact=false) {
        if(ctx.timedKicks&&ball.owner===passer&&!passer.isGK&&state.mode==='playing'&&!contact)
          return queueKick(passer,()=>executePass(passer,passType,powerFactor,chosen,touch,true),.085+.055*powerFactor,passType.startsWith('lob')?'highpass':'pass');
        const aimX = passer === ctx.controlledPlayer || (touch&&passer.team==="red") ? input.moveX : Math.sin(passer.facing);
        const aimZ = passer === ctx.controlledPlayer || (touch&&passer.team==="red") ? input.moveZ : Math.cos(passer.facing);
        ctx.onPass?.(passer,chosen);
        const target = chosen || findPassTarget(passer, aimX, aimZ, passType, touch ? powerFactor : null);

        let tx, tz;
        const attackDir = passer.team === 'blue' ? 1 : -1;
        const highPass=passType==='lob'||passType==='lobThrough';
        const throughPass=passType==='through'||passType==='lobThrough';
        if (target) {
          const lead = passType === 'lob' ? (touch ? 1+4*powerFactor : 4.5) : (passType === 'through' ? 7.5 : 1.6);
          tx = target.posVec.x + (passType !== 'ground' ? attackDir * lead : target.vel.x * 0.35);
          tz = target.posVec.z + target.vel.z * 0.35;
          if(throughPass){
            const ahead=highPass ? 7+powerFactor*7 : 3.8+powerFactor*5;
            tx=target.posVec.x+attackDir*ahead;
            tz=target.posVec.z+target.vel.z*(highPass?.75:.48);
            [tx,tz]=throughLane(passer,target,tx,tz,highPass,powerFactor);
          }
        } else {
          const dirLen = Math.hypot(aimX, aimZ);
          const fx = dirLen > 0.15 ? aimX / dirLen : Math.sin(passer.facing);
          const fz = dirLen > 0.15 ? aimZ / dirLen : Math.cos(passer.facing);
          const distFallback = touch ? (highPass ? 10+38*powerFactor : 5+21*powerFactor)+(throughPass?6:0)
            : passType === 'lob' ? (24 + powerFactor * 26) : (passType === 'through' ? 24 : 16);
          tx = passer.posVec.x + fx * distFallback;
          tz = passer.posVec.z + fz * distFallback;
        }

        if(throughPass){
          tx=clamp(tx,-HALF_W+2,HALF_W-2);
          tz=clamp(tz,-HALF_H+2,HALF_H-2);
        }
        const dx = tx - ball.pos.x;
        const dz = tz - ball.pos.z;
        const dist = Math.max(1, Math.hypot(dx, dz));
        passer.facing = Math.atan2(dx, dz);

        const pasNorm = (passer.stats ? passer.stats.pas : 80) / 100;
        const passSpread = Math.max(0, (0.96 - pasNorm) * 2.6);
        const errZ = (random() - 0.5) * passSpread/fatigue(passer);
        const adjDz = dz + errZ;
        const adjDist = Math.max(1, Math.hypot(dx, adjDz));

        let flightSeconds = 0;
        if (touch||throughPass) {
          const high = highPass;
          // Compensate for drag so a soft pass still reaches the selected teammate.
          const drag = high?physics.air:physics.roll;
          if (high) {
            flightSeconds = THREE.MathUtils.clamp(.56 + adjDist/(22+18*powerFactor),.78,1.95);
          } else {
            const arrivalSpeed = ((throughPass?6:4) + 11*powerFactor)*(throughPass&&ctx.star?.(passer,3)?1.3:1);
            flightSeconds = Math.max(.18,Math.log1p(adjDist*drag/arrivalSpeed)/drag);
          }
          const scale = Math.min((27+powerFactor*12+pasNorm*5)/adjDist,passScale(adjDist,flightSeconds,high));
          if(passer.isGK&&!ball.held)ctx.motion?.(passer,high?'highpass':'pass');
          if(passer.isGK&&ball.held){
            ctx.motion?.(passer,high?'throw':'roll');
            // Lower the ball to the turf for a roll, release a throw from the hand.
            if(!high)ball.pos.y=BALL_R;
            passer.throwUntil=state.elapsedSec+.44;passer.overarm=high;
          }
          kickBall(passer,dx*scale,high ? GRAVITY*flightSeconds*.5-(ball.pos.y-BALL_R)/flightSeconds : 0,adjDz*scale,powerFactor);
          ball.pickupLock = Math.min(.24,flightSeconds*.6);
          if(target&&throughPass)Object.assign(tactics[passer.team],{receiver:target,x:tx,z:tz,expires:state.elapsedSec+flightSeconds+.35});
        } else if (target && (passer.team === 'red' || ctx.autoplay?.())) {
          // Lead the receiver into space and keep the landing point on the pitch.
          const limit = THREE.MathUtils.clamp;
          const ahead = target.posVec.x*attackDir>31 && Math.abs(passer.posVec.z)>12 ? 0 : passType === 'ground' ? 0 : 4;
          const x = limit(target.posVec.x + target.vel.x * .25 + attackDir*ahead, -HALF_W+5, HALF_W-5);
          const z = limit(target.posVec.z + target.vel.z * .25 + errZ, -HALF_H+4, HALF_H-4);
          const range = Math.hypot(x-ball.pos.x,z-ball.pos.z);
          const high = passType === 'lob' || range > 23;
          const duration = high ? limit(range/29,.8,2.25) : limit(range/21,.32,1.15);
          const scale = Math.min(44/Math.max(.1,range),passScale(Math.max(.1,range),duration,high));
          kickBall(passer,(x-ball.pos.x)*scale, high ? GRAVITY*duration*.5 : 0,
            (z-ball.pos.z)*scale,high ? .72 : .55);
          Object.assign(tactics[passer.team],{receiver:target,x,z,expires:state.elapsedSec+duration+.32});
        } else if (passType === 'lob') {
          // High-arcing lofted long pass over defenders (PAS boosts range & pinpoint accuracy)
          const flightTime = THREE.MathUtils.clamp(0.92 + adjDist * 0.021 + powerFactor * 0.32, 0.88, 1.9);
          const hSpeed = THREE.MathUtils.clamp((adjDist / flightTime) * (1.04 + pasNorm * 0.14), 16, 37);
          const vy = THREE.MathUtils.clamp(0.5 * GRAVITY * flightTime * 0.88, 10.5, 19.5);
          kickBall(passer, (dx / adjDist) * hSpeed, vy, (adjDz / adjDist) * hSpeed, 0.72, 0, 0x38bdf8, 0.88);
          if (passer === ctx.controlledPlayer) showToast('过顶长传！', 950);
        } else {
          const speed = THREE.MathUtils.clamp(15 + adjDist * 0.46 + powerFactor * 9 + pasNorm * 4.5, 17, 38);
          const loft = passType === 'through' ? 3.2 + powerFactor * 2.5 : 1.0;
          kickBall(passer, (dx / adjDist) * speed, loft, (adjDz / adjDist) * speed, 0.45 + powerFactor * 0.25, 0, 0x34d399, 1.0);
        }

        ball.backTo=target?.isGK?target:null;
        if (passer.team === 'blue') {
          state.stats.passBlue++;
          if (!ctx.autoplay?.() && target && !target.isGK) {
            ctx.controlledPlayer = target;
            ctx.onReceive?.(touch&&throughPass?{x:tx,z:tz}:null);
            ctx.receiveUntil = performance.now() + (touch ? flightSeconds*1000+180 : passType==="lob"?1850:850);
          }
        } else {
          state.stats.passRed++;
        }
      }

      function executeShot(shooter, charge, shotType = 'power', contact=false, redInput=false) {
        if(ctx.timedKicks&&ball.owner===shooter&&!shooter.isGK&&state.mode==='playing'&&!contact)
          return queueKick(shooter,()=>executeShot(shooter,charge,shotType,true,redInput),.11+.075*charge,'shot');
        ctx.onShot?.(shooter);
        const isBlue = shooter.team === 'blue';
        const targetGoalX = isBlue ? HALF_W : -HALF_W;
        const diff = DIFF_CONFIG[state.difficulty];
        const power = THREE.MathUtils.clamp(charge, 0.2, 1.0);
        const shoNorm = (shooter.stats ? shooter.stats.sho : 80) / 100;
        const pasNorm = (shooter.stats ? shooter.stats.pas : 80) / 100;
        // Low SHO adds noticeable spray; 95 SHO is razor sharp
        const skillSpread = Math.max(0.15, (0.98 - shoNorm) * 4.2);

        let aimZ = 0;
        if (shooter === ctx.controlledPlayer || redInput) {
          const keeper=players.find(p=>p.team!==shooter.team && p.isGK);
          aimZ = (Math.abs(input.moveZ)<.2 ? (keeper.posVec.z>=0?-3.5:3.5) : input.moveZ * (GOAL_W * 0.41)) + (random() - 0.5) * skillSpread;
          if (shotType === 'power' && power > 0.94) aimZ += (random() - 0.5) * (3.8 - shoNorm * 1.6);
        } else {
          const keeper = players.find(q=>q.isGK && q.team!==shooter.team);
          const corner = Math.abs(keeper.posVec.z)>.7 ? -Math.sign(keeper.posVec.z) : (random()<.5 ? -1 : 1);
          const spread = (1 - diff.shootAcc) * 4.2 + skillSpread * 0.6;
          const policy=ctx.weights[shooter.team];
          const bias=policy.placement??4.032;
          const observe=policy.readGK||0;
          const lane=keeper.posVec.z+(keeper.posVec.z>0?-1:1)*bias;
          const ratio=clamp((targetGoalX-keeper.posVec.x)/(targetGoalX-ball.pos.x),0,.4);
          const adjusted=clamp((lane-ratio*ball.pos.z)/(1-ratio),-4.7,4.7);
          aimZ = corner*bias*(1-observe)+adjusted*observe+(random()-.5)*spread;
        }

        const range=Math.hypot(targetGoalX-ball.pos.x,ball.pos.z);
        const tired=1-shooter.stamina/shooter.maxStamina;
        const rushed=players.some(o=>o.team!==shooter.team&&o.posVec.distanceTo(shooter.posVec)<2.6);
        const facingError=1-Math.cos(angleDiff(Math.atan2(targetGoalX-ball.pos.x,-ball.pos.z),shooter.facing));
        const balance=(shooter.lostUntil>state.elapsedSec?.65:0)+(shooter.settleUntil>state.elapsedSec?.5:0);
        const error=(.48+facingError*.44+balance+(1-shoNorm)*1.6+(1-shooter.stats.dri/100)*.4+tired*.45+
          (rushed?.6:0)+Math.max(0,power-.82)*3)*(.65+range/21);
        const keeper=players.find(o=>o.isGK&&o.team!==shooter.team);
        const depth=Math.max(1,Math.abs(targetGoalX-ball.pos.x));
        const inputAngle=Math.atan2(aimZ-ball.pos.z,depth);
        let best=-Infinity,optimal=inputAngle,bestY=1.5;
        for(const z of [-4,0,4])for(const y of [.6,1.55,2.65]){
          const a=Math.atan2(z-ball.pos.z,depth);
          let score=Math.hypot(z-keeper.posVec.z,y-1.25)-Math.abs(angleDiff(a,inputAngle))*8-Math.abs(z)*.18;
          for(const p of players)if(p.team!==shooter.team&&!p.isGK){
            const u=(p.posVec.x-ball.pos.x)/(targetGoalX-ball.pos.x||1);
            if(u>0&&u<1&&Math.abs(p.posVec.z-ball.pos.z-(z-ball.pos.z)*u)<1.1)score-=3;
          }
          if(score>best){best=score;optimal=a;bestY=y}
        }
        const alpha=clamp(.1+(shoNorm-.4)*1.12,.1,.78)*(rushed?.65:1)*fatigue(shooter);
        const starRange=Math.hypot(depth,ball.pos.z);
        const regular=shotType==='power';
        const thunder=regular&&starRange<=30&&power>=.65&&ctx.star?.(shooter,1);
        const hunter=regular&&starRange<=16&&ctx.star?.(shooter,4);
        if(regular&&starRange>=12&&starRange<=28&&Math.abs(ball.pos.z)>=5&&ctx.star?.(shooter,5))shotType='curl';
        const theta=inputAngle+clamp(angleDiff(optimal,inputAngle)*alpha,-.15,.15);
        aimZ=ball.pos.z+depth*Math.tan(clamp(theta,-1.5,1.5))+(random()+random()-1)*error*(hunter?.65:2.3);
        state.aim={x:ball.pos.x,z:ball.pos.z,end:targetGoalX,input:ball.pos.z+depth*Math.tan(inputAngle),aimZ,until:state.elapsedSec+2};
        // A miskick changes launch angle; it cannot create extra energy.
        const liftError=clamp((random()+random()-1)*error*2.2,-4.8,2.3);
        if (shotType === 'chip') {
          const dx = targetGoalX - ball.pos.x;
          const dz = aimZ - ball.pos.z;
          const dist = Math.max(4, Math.hypot(dx, dz));
          const flightTime = THREE.MathUtils.clamp(0.88 + dist * 0.025, 0.85, 1.65);
          const hSpeed = THREE.MathUtils.clamp((dist / flightTime) * (0.92 + power * 0.2 + shoNorm * 0.08), 14, 28);
          const vy = THREE.MathUtils.clamp(10.6 + power * 4.8, 10.6, 15.8);
          shooter.facing = Math.atan2(dx, dz);
          kickBall(shooter, (dx / dist) * hSpeed, vy, (dz / dist) * hSpeed, 0.5, 0, 0xc084fc, 1.35);
          if (shooter === ctx.controlledPlayer) showToast('精妙吊门！', 1100);
        } else if (shotType === 'curl') {
          const curlSign = shooter.posVec.z >= 0 ? -1 : 1;
          const curveSkill = 0.65 + (shoNorm * 0.5 + pasNorm * 0.5) * 0.55;
          const initialTargetZ = aimZ - curlSign * (3.6 * curveSkill);
          const dx = targetGoalX - ball.pos.x;
          const dz = initialTargetZ - ball.pos.z;
          const dist = Math.max(2, Math.hypot(dx, dz));
          const speed = (22 + power * 17) * (0.85 + shoNorm * 0.22);
          const vy = 4.0 + power * 5.4;
          const spinY = curlSign * (7.5 + power * 5.8) * curveSkill * (isBlue ? 1 : -1);
          shooter.facing = Math.atan2(dx, dz);
          kickBall(shooter, (dx / dist) * speed, vy, (dz / dist) * speed, 0.72, spinY, 0xf472b6, 1.15);
          if (shooter === ctx.controlledPlayer) showToast('弧线球兜射！', 1100);
        } else {
          const dx = targetGoalX - ball.pos.x;
          const dz = aimZ - ball.pos.z;
          const dist = Math.max(1, Math.hypot(dx, dz));
          const speed = (22 + power * 18) * (0.84 + shoNorm * 0.25)*(thunder?1.14:1);
          const vy = hunter?1.7+power*2.3:clamp(2.8+(bestY-1.55)*alpha+liftError+power*7.7+(power>.94?2.2:0),.35,12.2);
          shooter.facing = Math.atan2(dx, dz);
          kickBall(shooter, (dx / dist) * speed, vy, (dz / dist) * speed, 0.75 + power * 0.25, 0, 0xfbbf24, 0.92);
        }

        ball.shot=shooter.team;
        state.stats[isBlue?'shotsBlue':'shotsRed']++;
      }

    // A shielded ball lies on the far side of the carrier from the challenger.
    function tackleChance(d,p,slide=false){
      const dx=ball.pos.x-d.posVec.x,dz=ball.pos.z-d.posVec.z;
      const dist=Math.max(.01,Math.hypot(dx,dz)),ux=dx/dist,uz=dz/dist;
      const facing=ux*Math.sin(d.facing)+uz*Math.cos(d.facing);
      const bx=ball.pos.x-p.posVec.x,bz=ball.pos.z-p.posVec.z;
      const side=-(bx*ux+bz*uz)/Math.max(.35,Math.hypot(bx,bz));
      const closing=clamp(((d.vel.x-p.vel.x)*ux+(d.vel.z-p.vel.z)*uz)/13,-1,1);
      const skill=(d.stats.def-p.stats.dri)*.006+(d.stamina/d.maxStamina-p.stamina/p.maxStamina)*.08;
      const exposed=clamp(Math.hypot(bx,bz)-1,-.4,.75);
      const shield=p.spinMove?.success ? .42 : 0;
      return clamp(.43+skill+.18*facing+.25*side+.14*closing+.17*exposed
        -.16*Math.max(0,dist-1.7)+(slide?.12:0)-shield,.035,.96);
    }
    function executeTackle(d,slide=false,contact=false){
      if(ball.held&&ball.owner?.isGK||state.mode!=='playing'||d.sentOff||state.foul||d.stunTimer>0 || d.tackleUntil>state.elapsedSec || ball.owner?.team===d.team)return false;
      if(!contact&&ctx.timedKicks&&!d.isGK){
        if(d.challenge||d.windup||d.spinMove)return false;
        const duration=(slide?.155:.115)*(1.35-d.stats.def*.006);
        d.challenge={slide,left:duration,duration};
        return false;
      }
      const dx=ball.pos.x-d.posVec.x,dz=ball.pos.z-d.posVec.z;
      const dist=Math.hypot(dx,dz),reach=(slide?2.75:1.95)+d.stats.def*.007;
      const facing=(dx*Math.sin(d.facing)+dz*Math.cos(d.facing))/Math.max(.01,dist);
      const carrier=ball.owner;
      const chance=carrier?tackleChance(d,carrier,slide):1;
      ctx.motion?.(d,slide?'slide':'tackle');
      if(slide)spend(d,1.4);d.tackleUntil=state.elapsedSec+(slide?.94:.42);
      d.kickAnim=.28;
      if(slide){
        d.vel.set(Math.sin(d.facing)*16,0,Math.cos(d.facing)*16);
        d.stunTimer=.61;d.fallUntil=state.elapsedSec+.61;
      }
      if(dist>reach || ball.pos.y>1.5 || facing< (slide?.15:-.42) || (!carrier&&ball.pickupLock>0))return false;
      if(random()>chance){
        if(carrier && !d.isGK && d.posVec.distanceTo(carrier.posVec)<2.45){
          const behind=(d.posVec.x-carrier.posVec.x)*Math.sin(carrier.facing)
                      +(d.posVec.z-carrier.posVec.z)*Math.cos(carrier.facing)<-.55;
          if(slide || random()<(behind?.055:.012)){
            const card=slide&&behind?'red':slide||behind?'yellow':null;
            commitFoul(d,carrier,card);
          }
        }
        d.stunTimer=Math.max(d.stunTimer,.13);
        return false;
      }
      clearOffsideState();
      if(carrier){
        d.takeUntil=state.elapsedSec+.36;d.slideWin=slide;
        ctx.motion?.(carrier,'trip');carrier.lostUntil=state.elapsedSec+.35;
        ctx.onEvent?.(d.team,'tackles',d);
        carrier.stunTimer=.19+(100-carrier.stats.dri)*.002;
        carrier.spinMove=null;carrier.windup=null;
        state.stats[d.team==='blue'?'tackleBlue':'tackleRed']++;
      }
      ball.lastTouchTeam=d.team;ball.lastTouchPlayer=d;
      ball.pickupLock=.15;
      if(slide){
        ball.spinX=ball.spinZ=ball.spinY=0;ball.owner=null;
        ball.vel.set(Math.sin(d.facing)*12,2,Math.cos(d.facing)*12);
      }else{
        ball.owner=d;
        d.vel.multiplyScalar(.58);
        if(d.team==='blue'&&!d.isGK)ctx.controlledPlayer=d;
      }
      sfx.playTackle();
      if(d.team==='blue')rumbleGamepad(90,.3,.48);
      return true;
    }

    function startRoulette(p,ax=0,az=0){
      if(p.windup)return false;
      if(!p||p.isGK||ball.owner!==p||state.mode!=='playing'||p.stunTimer>0||p.spinMove||p.skillUntil>state.elapsedSec)return false;
      const a=Math.hypot(ax,az)>.22?Math.atan2(ax,az):p.facing;
      const fx=Math.sin(a),fz=Math.cos(a);
      let mark=null,dist=4.6;
      for(const q of players){
        if(q.team===p.team)continue;
        const r=q.posVec.distanceTo(p.posVec);
        if(r<dist){dist=r;mark=q}
      }
      const lateral=mark?(mark.posVec.x-p.posVec.x)*fz-(mark.posVec.z-p.posVec.z)*fx:0;
      let sign=lateral>0?-1:1;
      if(Math.abs(p.posVec.z)>HALF_H-4)sign=fx*p.posVec.z>=0?1:-1;
      const control=p.stats.dri;
      const resistance=mark?mark.stats.def*(dist<3?1:(4.6-dist)/1.6):0;
      const ease=clamp(.5+(control-resistance)/130,.12,1);
      const phantom=ctx.star?.(p,2);const success=!mark||random()<clamp((phantom?.89:.65)+(control-resistance)*.007+(dist-2.7)*.075,.14,.985);
      p.spinMove={a,fx,fz,sign,ease,success,progress:0,duration:(.78-.27*ease)*(phantom?.74:1)};
      p.skillUntil=state.elapsedSec+1.6;
      spend(p,1.2);ctx.onSkill?.(p,success);
      return true;
    }
    function advanceRoulette(p,dt){
      const m=p.spinMove;
      if(!m)return false;
      if(ball.owner!==p||p.stunTimer>0){p.spinMove=null;return false}
      m.progress=Math.min(1,m.progress+dt/m.duration);
      const u=m.progress,arc=Math.sin(Math.PI*u);
      const lateral=m.sign*arc*(3+4*m.ease);
      const pace=(.46+.33*m.ease)*p.speed*(1-.55*arc);
      p.facing=m.a;
      p.vel.set(m.fx*pace+m.fz*lateral,0,m.fz*pace-m.fx*lateral);
      p.posVec.addScaledVector(p.vel,dt);
      if(!m.success && u>=.56){
        p.spinMove=null;p.stunTimer=.23;
        ball.owner=null;ball.pickupLock=.09;
        ball.vel.set(m.fx*5,0,m.fz*5);
        if(p===ctx.controlledPlayer)showToast('触球过大',550);
      }else if(u>=1)p.spinMove=null;
      return true;
    }

    function onTarget(){
      if(!ball.shot)return;
      const team=ball.shot;
      state.stats[team==='blue'?'sotBlue':'sotRed']++;
      ctx.onEvent?.(team,'onTarget');ball.shot=null;
    }
    function catchBall(gk){
      if(ball.shot){onTarget();ctx.onEvent?.(gk.team,'saves')}
      ctx.motion?.(gk,'catch');
      ball.owner=gk;ball.backTo=null;ball.held=true;ball.heldAt=state.elapsedSec;state.air=null;ball.lastTouchTeam=gk.team;ball.lastTouchPlayer=gk;
      ball.spinY=0;ball.vel.set(0,0,0);clearOffsideState();
      gk.aiDecisionTimer=.72;gk.diveTimer=0;gk.vel.set(0,0,0);
      gk.facing=gk.team==='blue'?Math.PI/2:-Math.PI/2;
      if(gk.team==='blue'&&!ctx.autoplay?.())ctx.controlledPlayer=gk;
    }
    // Forecast the crossing with drag and spin. Move first, dive only within reach.
    function backPass(gk){return !ball.owner&&ball.lastTouchTeam===gk.team&&ball.lastTouchPlayer!==gk&&!ball.shot}
    function keeperTrack(gk,dt){
      if(backPass(gk))return false;
      const side=gk.team==='blue'?-1:1,w=ctx.weights[gk.team];
      const dx=gk.posVec.x-ball.pos.x,v=ball.vel;
      if(ball.owner||v.x*side<5||dx*side<0||Math.abs(dx)>39)return false;
      let time=dx/v.x;
      const skill=gk.stats.def/100;
      if(time>1.8)return false;
      const path=forecast(1.85,gk.posVec.x);
      const linear=ball.pos.z+dx*v.z/v.x;
      let z=linear+(path.z-linear)*w.anticipate;
      const y=path.y;
      time=path.time;
      if(Math.abs(z)>8.5||y>6||time>1.8)return false;
      // goalie_default.cpp: project 50 ms of keeper movement onto the
      // predicted goal line path. Retreat for a lob above 2.5 metres.
      const a=forecast(.01),end=forecast(2.1,side*HALF_W);
      let targetX=gk.posVec.x;
      if(end.x*side>=HALF_W&&Math.abs(end.z)<GOAL_W/2&&end.y<GOAL_H){
        const gx=side*HALF_W-a.x,gz=end.z-a.z;
        const scale=1-.4/Math.max(.4,Math.hypot(gx,gz));
        const lx=gx*scale,lz=gz*scale;
        const project=(x,z)=>((x-a.x)*lx+(z-a.z)*lz)/(lx*lx+lz*lz||1);
        const u=project(gk.posVec.x+gk.vel.x*.05,gk.posVec.z+gk.vel.z*.05);
        const b=forecast(1.01),perSec=project(b.x,b.z);
        const retreat=perSec>1e-4&&forecast(clamp(.01+u/perSec,.01,4)).y>2.5;
        const fraction=retreat?1:clamp(u,0,1);
        targetX=clamp(a.x+lx*fraction,-HALF_W+.2,HALF_W-.2);
        z+=(a.z+lz*fraction-z)*w.intercept;
      }
      const lateral=z-gk.posVec.z;
      const speed=gk.speed*(.48+.28*skill);
      const recovering=gk.reboundUntil>state.elapsedSec;
      const ready=(ball.flight??0)>reaction(gk)*(recovering?.52:.78);
      gk.intent={x:targetX,z,action:recovering?'二次扑救':'预判落点'};
      const horizon=w.commit*(.85+.2*skill);
      if(ready&&time<horizon&&gk.diveCooldown<=0&&(Math.abs(lateral)>1.12||y>1.95)){
        gk.diveDuration=.55;gk.diveTimer=.55;gk.diveCooldown=.85;
        gk.diveSide=Math.sign(lateral)*-side;
        gk.diveHeight=clamp(y*.53,.32,1.32)*(.68+.4*skill);
        gk.diveVelZ=clamp(lateral/Math.max(.12,time),-speed*1.48,speed*1.48);
      }
      gk.vel.z=ready?clamp(lateral*(3+5*w.intercept),-speed,speed):0;
      gk.vel.x=ready?clamp((targetX-gk.posVec.x)*5,-speed,speed):0;gk.posVec.x+=gk.vel.x*dt;gk.posVec.z+=gk.vel.z*dt;gk.facing=-side*Math.PI/2;
      return true;
    }
    function updateGoalkeeper(gk, dt) {
        const isBlue=gk.team==='blue',diff=DIFF_CONFIG[state.difficulty];
        const goalX=(isBlue?-1:1)*(HALF_W-ctx.weights[gk.team].line);
        gk.diveCooldown=Math.max(0,gk.diveCooldown-dt);
        if(ball.owner===gk){
          gk.vel.set(0,0,0);gk.rushing=false;gk.diveTimer=0;
          if(isBlue&&!ctx.autoplay?.()&&ctx.manualKeeper){
            ctx.controlledPlayer=gk;ctx.manualKeeper(gk,dt);return;
          }
          if(ball.held){
            const dir=isBlue?1:-1;
            gk.posVec.x=dir*Math.min(-34,dir*gk.posVec.x+dt*gk.speed*.45);
            gk.posVec.z*=Math.exp(-dt);
          }
          gk.aiDecisionTimer-=dt;
          if(gk.aiDecisionTimer<=0){
            gk.facing=isBlue?Math.PI/2:-Math.PI/2;
            executePass(gk,random()<.3+gk.stats.pas*.002?'lob':'ground',.65);
            gk.aiDecisionTimer=.6;
          }
          return;
        }
        if(gk.diveTimer>0){
          gk.diveTimer=Math.max(0,gk.diveTimer-dt);
          const dz=ball.pos.z-gk.posVec.z;
          if(dz*gk.diveVelZ>0)gk.posVec.z+=Math.sign(dz)*Math.min(Math.abs(dz),Math.abs(gk.diveVelZ)*dt);
          gk.posVec.z=clamp(gk.posVec.z,-7,7);
          return;
        }
        if(backPass(gk)){
          const dx=ball.pos.x-gk.posVec.x,dz=ball.pos.z-gk.posVec.z;
          const t=clamp(-(dx*ball.vel.x+dz*ball.vel.z)/(ball.vel.x**2+ball.vel.z**2||1),0,1.1);
          const x=dx+t*ball.vel.x,z=dz+t*ball.vel.z,d=Math.hypot(x,z);
          if((ball.backTo===gk&&d<16)||d<5){
            const speed=Math.min(gk.speed*.82,d*5)/Math.max(.01,d);
            gk.vel.set(x*speed,0,z*speed);gk.posVec.addScaledVector(gk.vel,dt);
            gk.posVec.x=clamp(gk.posVec.x,-HALF_W+1,HALF_W-1);
            gk.facing=Math.atan2(dx,dz);return;
          }
        }
        const approachingGoal=keeperTrack(gk,dt);
        if(approachingGoal)return;
        // Distances are measured from this keeper's own goal line.
        const dir=isBlue?1:-1, w=ctx.weights[gk.team];
        const depth=HALF_W+dir*ball.pos.x, wide=Math.abs(ball.pos.z);
        const gkInBox=HALF_W+dir*gk.posVec.x<18&&Math.abs(gk.posVec.z)<17;
        const manualRush=!ctx.autoplay?.()&&isBlue&&(keys.KeyG||input.gpGkRush)&&ball.owner?.team!=='blue';
        const keeperRange=gk.posVec.distanceTo(ball.pos);
        const eta=Math.max(0,keeperRange-1.5)/(gk.speed*1.1);
        let next=Infinity,covered=false,square=false;
        for(const q of players){
          if(q===gk)continue;
          if(q.team!==gk.team&&q!==ball.owner&&!q.isGK&&HALF_W+dir*q.posVec.x<14&&Math.abs(q.posVec.z)<10&&q.posVec.z*ball.pos.z<0)square=true;
          const r=q.posVec.distanceTo(ball.pos);
          next=Math.min(next,Math.max(0,r-1.4)/q.speed);
          if(q.team===gk.team && (q.posVec.x-ball.pos.x)*dir<0 &&
             Math.abs(q.posVec.z-ball.pos.z)<4 && r<8)covered=true;
        }
        const free=!ball.owner && (ball.lastTouchTeam!==gk.team||gk.reboundUntil>state.elapsedSec) && depth>0 && depth<w.sweep &&
          ball.pos.y<1.75 && wide<8 && !approachingGoal && eta+w.margin<next &&
          Math.hypot(ball.vel.x,ball.vel.z)<11 && ball.vel.x*dir<2;
        const duel=ball.owner && ball.owner.team!==gk.team && !covered && depth>0 &&
          depth<w.close*(square?.62:1) && wide<6.5 && ball.owner.vel.x*dir<-.8;
        const rushing=!!(manualRush||free||duel);
        if(rushing&&!gk.rushing)ctx.onRush?.(gk,free?'loose':'duel');
        gk.rushing=rushing;
        let targetX=goalX,targetZ=clamp(ball.pos.z*.39,-GOAL_W*.35,GOAL_W*.35);
        if(approachingGoal && w.intercept>0){
          const time=(gk.posVec.x-ball.pos.x)/ball.vel.x;
          if(time>0)targetZ+=(clamp(ball.pos.z+time*ball.vel.z,-4.9,4.9)-targetZ)*w.intercept;
        }
        if(manualRush||free){
          targetX=clamp(ball.pos.x,-HALF_W+1,HALF_W-1);
          targetZ=ball.pos.z;
        }else if(duel){
          targetX=dir*(-HALF_W+clamp(depth*.52,2,6));
          targetZ=clamp(ball.pos.z*.62,-3.6,3.6);
        }
        if(gkInBox && ball.owner && ball.owner.team!==gk.team && keeperRange<2.2 && ball.pos.y<1.4){
          if(executeTackle(gk,false))gk.aiDecisionTimer=.55;
          return;
        }

        if(free){
          const meet=forecast(Math.min(.5,eta));
          targetX=clamp(meet.x,-HALF_W+1,HALF_W-1);targetZ=clamp(meet.z,-10,10);
        }
        gk.intent={x:targetX,z:targetZ,action:rushing?'出击':'封角'};
        const dx = targetX - gk.posVec.x;
        const dz = targetZ - gk.posVec.z;
        const dist = Math.hypot(dx, dz);
        const gkReflex = (gk.stats ? gk.stats.def : 88) / 100;
        const speed = gk.speed * (rushing ? 1.18 : 1.0) * (isBlue ? 1.02 : diff.gkSpeed);

        if (dist > 0.25) {
          gk.vel.x = (dx / dist) * Math.min(speed, dist * 6.5);
          gk.vel.z = (dz / dist) * Math.min(speed, dist * 6.5);
        } else {
          gk.vel.multiplyScalar(0.75);
        }

        gk.posVec.x += gk.vel.x * dt;
        gk.posVec.z += gk.vel.z * dt;
        const faceBall = Math.atan2(ball.pos.x - gk.posVec.x, ball.pos.z - gk.posVec.z);
        gk.facing += angleDiff(faceBall, gk.facing) * Math.min(1, dt * 13);

        // Sweeper tackle on opposing ball carrier when rushing out!
        const ballDist = Math.hypot(ball.pos.x - gk.posVec.x, ball.pos.z - gk.posVec.z);
        if (rushing && ball.owner && ball.owner.team !== gk.team && ballDist < 2.25 && ball.pos.y < 1.5) {
          executeTackle(gk, false);
          if (ball.owner === gk) {
            if (!gkInBox) {
              // Outside penalty box: immediate sweeper foot clearance!
              const outDir = isBlue ? 1 : -1;
              kickBall(gk, outDir * 28, 9.5, (random() - 0.5) * 14, 0.78, 0, 0x38bdf8, 0.92);
              showToast('清道夫门将出击解围！', 1400);
            } else {
              gk.aiDecisionTimer = 0.55;
              showToast('门将果断出击没收！', 1300);
            }
          }
          return;
        }

        if(!backPass(gk)&&!(gk.blockUntil>state.elapsedSec)&&!ball.owner&&gkInBox&&ballDist<1.45&&ball.pos.y<1.7&&Math.hypot(ball.vel.x,ball.vel.z)<3)catchBall(gk);
      }

    // Swept contact keeps fast shots from skipping over the defender between frames.
    function contestFlight(dt){
      const v=ball.vel,b=ball.pos,speed=Math.hypot(v.x,v.z);
      ball.flight=(ball.flight||0)+dt;
      if(ball.owner||speed<3||state.mode!=='playing')return;
      let winner,first=Infinity,height=0;
      for(const p of players){
        if(p.team===ball.lastTouchTeam||p.stunTimer>0||p.blockUntil>state.elapsedSec)continue;
        const dx=p.posVec.x-b.x,dz=p.posVec.z-b.z;
        if(Math.abs(dx)>4+speed*dt||Math.abs(dz)>4+speed*dt)continue;
        const u=clamp((dx*v.x+dz*v.z)/(speed*speed),0,dt);
        const y=Math.max(BALL_R,b.y+v.y*u),d=Math.hypot(dx-u*v.x,dz-u*v.z);
        const skill=p.stats.def*.01,energy=p.stamina/p.maxStamina;
        const diving=p.diveTimer>0;
        const reach=p.isGK?(diving?1.26:.69)+skill*.43:
          .37+skill*.43+energy*.12+(p.pos==='CB'?.15:0);
        const limit=p.isGK?1.46+.4*skill+(diving?p.diveHeight:0):1.18+skill*.68;
        if(d>reach||y>limit||u>=first)continue;
        if(p.isGK&&(Math.abs(p.posVec.x)<HALF_W-16.17||Math.abs(p.posVec.z)>17.92))continue;
        if(!p.isGK&&ball.flight<.08)continue;
        first=u;winner=p;height=y;
      }
      if(!winner)return;
      const p=winner,skill=p.stats.def/100,team=p.team;
      b.x+=v.x*first;b.z+=v.z*first;b.y=height;
      if(p.isGK){
        const grip=.45*skill+.25*p.stats.dri/100+.45*ctx.weights[team].hold;
        if(random()<clamp(grip-speed*.013-(p.diveTimer>0?.12:0),.08,.96)){
          catchBall(p);showToast('门将稳稳抱住！',750);return;
        }
        if(ball.shot){onTarget();ctx.onEvent?.(team,'saves')}
        const side=Math.sign(b.z||1),dir=team==='blue'?1:-1;
        const tip=height>2.16&&speed>18,spill=!tip&&random()>.45+skill*.5;
        if(tip)kickBall(p,-dir*6.4,12,side*2,.4,0,0x38bdf8,1,true);
        else if(spill)kickBall(p,dir*3.6,1.05,side*2,.3,0,0x38bdf8,1,true);
        else kickBall(p,dir*speed*.23,2.9,side*speed*.4,.4,0,0x38bdf8,1,true);
        p.reboundUntil=state.elapsedSec+.95;
        p.diveTimer=Math.min(p.diveTimer||0,.22);
        p.diveCooldown=Math.min(p.diveCooldown||0,.62-.32*skill);
        p.blockUntil=state.elapsedSec+.35;showToast(tip?'托出横梁！':spill?'门将脱手！':'门将扑出！',750);return;
      }
      const shot=!!ball.shot;
      ctx.onEvent?.(team,shot?'blocks':'cuts',p);
      p.takeUntil=state.elapsedSec+.32;p.slideWin=false;
      p.blockUntil=state.elapsedSec+.32;
      clearOffsideState();ball.shot=null;ball.lastTouchTeam=team;ball.lastTouchPlayer=p;
      if(speed<10+skill*5+p.stats.dri*.08&&height<1.3){
        ball.owner=p;v.set(0,0,0);ball.spinY=0;
        if(team==='blue'&&!ctx.autoplay?.())ctx.controlledPlayer=p;
      }else{
        const sign=Math.sign(b.z-p.posVec.z)||1;
        v.set(-v.x*.28,1.2+speed*.043,v.z*.22+sign*speed*.24);
        ball.pickupLock=.14;ball.spinY*=.2;
      }
      if(shot)showToast('封堵射门！',600);
    }
      function resolvePlayerCollisions() {
        for (let i = 0; i < players.length; i++) {
          const a = players[i];
          const inGoalMouth = Math.abs(a.posVec.z) < (GOAL_W / 2 - 0.5);
          const maxX = inGoalMouth ? HALF_W + 2.4 : HALF_W + 1.2;
          a.posVec.x = THREE.MathUtils.clamp(a.posVec.x, -maxX, maxX);
          a.posVec.z = THREE.MathUtils.clamp(a.posVec.z, -HALF_H - 1.5, HALF_H + 1.5);

          for (let j = i + 1; j < players.length; j++) {
            const b = players[j];
            const dx = b.posVec.x - a.posVec.x;
            const dz = b.posVec.z - a.posVec.z;
            const dist = Math.hypot(dx, dz);
            if(ball.held&&(a===ball.owner||b===ball.owner))continue;
            const minDist = PLAYER_R * 2;
            if (dist > 0.001 && dist < minDist) {
              const overlap=minDist-dist;
              const strength=p=>.45+.005*p.stats.phy+.002*p.stats.dri+.003*p.stamina;
              const ma=strength(a),mb=strength(b),share=mb/(ma+mb);
              const nx = dx / dist;
              const nz = dz / dist;
              a.posVec.x-=nx*overlap*share;a.posVec.z-=nz*overlap*share;
              b.posVec.x+=nx*overlap*(1-share);b.posVec.z+=nz*overlap*(1-share);
              const impact=(a.vel.x-b.vel.x)*nx+(a.vel.z-b.vel.z)*nz;
              if(impact>0){
                const impulse=impact*1.06;
                a.vel.x-=nx*impulse*share;a.vel.z-=nz*impulse*share;
                b.vel.x+=nx*impulse*(1-share);b.vel.z+=nz*impulse*(1-share);
                if(impact>6&&a.team!==b.team){
                  const weak=ma<mb?a:b;
                  weak.lostUntil=state.elapsedSec+.26;
                  weak.bumpSide=Math.sign((nx*Math.cos(weak.facing)-nz*Math.sin(weak.facing))*(weak===a?-1:1));
                }
              }
            }
          }
        }
      }
      function updateBall(dt) {
        contacts(dt);
        if(state.foul&&restartFoul())return;
        if(state.mode==='playing'){updateStamina(dt);contestFlight(dt)}
        if (ball.pickupLock > 0) ball.pickupLock = Math.max(0, ball.pickupLock - dt);

        if (ball.owner) {
          const p = ball.owner;
          if(p.isGK&&ball.held){
            ball.pos.set(p.posVec.x+.43*Math.sin(p.facing),1.22,p.posVec.z+.43*Math.cos(p.facing));
            ball.vel.set(0,0,0);ctx.renderBall?.(dt);return;
          }
          const speed=Math.hypot(p.vel.x,p.vel.z);
          const m=p.spinMove;
          const turn=m?m.sign*2*Math.PI*m.progress:0;
          const control=p.stats.dri*.01;
          p.stride=((p.stride||0)+dt*(1.55+1.6*control+speed*.095))%1;
          const tap=.5-.5*Math.cos(p.stride*Math.PI*2);
          const firstTouch=Math.max(0,(p.settleUntil||0)-state.elapsedSec);
          const dribbleDist=m?.success?.53:.48+Math.min(1.65,speed*speed*.006)*(1.32-control*.62)*(.6+tap*.65)+firstTouch*2.8;
          const follow=Math.min(.46,speed*.04);
          const targetX=p.posVec.x+dribbleDist*(Math.sin(p.facing+turn)*(1-follow)+follow*p.vel.x/Math.max(1,speed));
          const targetZ=p.posVec.z+dribbleDist*(Math.cos(p.facing+turn)*(1-follow)+follow*p.vel.z/Math.max(1,speed));

          ball.pos.x += (targetX - ball.pos.x) * Math.min(1, dt * 24);
          ball.pos.z += (targetZ - ball.pos.z) * Math.min(1, dt * 24);
          ball.pos.y = BALL_R;
          ball.vel.set(p.vel.x, 0, p.vel.z);
          ball.spinY = 0;ball.spinX=p.vel.z/BALL_R;ball.spinZ=-p.vel.x/BALL_R;

          if (p.team === 'blue') state.stats.possBlue += dt;
          else state.stats.possRed += dt;

          if (p.team === 'blue' && !p.isGK) ctx.controlledPlayer = p;
        } else {
          const prev={x:ball.pos.x,y:ball.pos.y,z:ball.pos.z};
          const impact=flight(ball,dt);
          if(impact>4)ctx.onImpact?.(impact);
          if(state.mode==='playing'&&goalFrame(ball,prev)){
            sfx.playPostClang();showToast('击中门框！',900);rumbleGamepad(110,.4,.65);
          }
        }

        // Unconditional Goal Detection (works for shots, chips, curls, AND dribbling in!)
        const inGoalZ = Math.abs(ball.pos.z) < (GOAL_W / 2 - BALL_R * 0.3);
        const underBar = ball.pos.y < (GOAL_H - BALL_R * 0.25);

        if (state.mode === 'playing') {
          if (ball.pos.x > HALF_W + BALL_R * 0.35 && inGoalZ && underBar) {
            onTarget();triggerGoal('blue');
          } else if (ball.pos.x < -HALF_W - BALL_R * 0.35 && inGoalZ && underBar) {
            onTarget();triggerGoal('red');
          }
        }

        if (state.mode === 'goal') {
          if(Math.abs(ball.pos.x)>HALF_W+GOAL_D-BALL_R&&ball.pos.x*ball.vel.x>0){
            ctx.onNet?.(ball.pos,Math.abs(ball.vel.x));ball.vel.x*=-.16;ball.vel.y*=.28;ball.vel.z*=.36;
          }
          if(Math.abs(ball.pos.z)>GOAL_W/2-BALL_R)ball.vel.z*=-.22;
          ball.pos.x = THREE.MathUtils.clamp(ball.pos.x, -HALF_W - GOAL_D + BALL_R, HALF_W + GOAL_D - BALL_R);
          ball.pos.z = THREE.MathUtils.clamp(ball.pos.z, -GOAL_W / 2 + BALL_R, GOAL_W / 2 - BALL_R);
          ball.vel.multiplyScalar(Math.exp(-dt*2.8));
        }

        // Out-of-bounds -> Interactive Set-Piece Triggers (Throw-in / Goal Kick / Corner Kick)
        if (state.mode === 'playing') {
          if (Math.abs(ball.pos.z) > HALF_H + 0.5) {
            const sideZ = Math.sign(ball.pos.z) * HALF_H;
            const restartTeam = ball.lastTouchTeam === 'blue' ? 'red' : 'blue';
            const spotX = THREE.MathUtils.clamp(ball.pos.x, -HALF_W + 2.5, HALF_W - 2.5);
            startSetPiece('throwin', restartTeam, new THREE.Vector3(spotX, 2.25, sideZ));
            return;
          } else if (Math.abs(ball.pos.x) > HALF_W + 0.6 && (!inGoalZ || !underBar)) {
            const overRight = ball.pos.x > 0;
            if ((overRight && ball.lastTouchTeam === 'blue') || (!overRight && ball.lastTouchTeam === 'red')) {
              const gkTeam = overRight ? 'red' : 'blue';
              const gkSpotX = overRight ? HALF_W - 5.2 : -HALF_W + 5.2;
              const gkSpotZ = ball.pos.z >= 0 ? 4.0 : -4.0;
              startSetPiece('goalkick', gkTeam, new THREE.Vector3(gkSpotX, BALL_R, gkSpotZ));
              return;
            } else {
              const atkTeam = overRight ? 'blue' : 'red';
              const cx = overRight ? HALF_W - 0.6 : -HALF_W + 0.6;
              const cz = ball.pos.z >= 0 ? HALF_H - 0.6 : -HALF_H + 0.6;
              startSetPiece('corner', atkTeam, new THREE.Vector3(cx, BALL_R, cz));
              return;
            }
          }
        }

        if(state.mode==='playing')headerDuel();
      // Pickup loose ball (also allows aerial header/volley control when low enough)
        if (!ball.owner && state.mode === 'playing' && ball.pickupLock <= 0 && ball.pos.y < 1.55) {
          let picker = null;
          let bestD = Infinity;
          for (const p of players) {
            if(p.isGK&&!backPass(p)&&Math.hypot(ball.vel.x,ball.vel.z)>7)continue;
            if (p.stunTimer > 0||p.blockUntil>state.elapsedSec||p.diveTimer>0) continue;
            const d = Math.hypot(ball.pos.x - p.posVec.x, ball.pos.z - p.posVec.z);
            if(d>1.48)continue;
            const toward=((ball.pos.x-p.posVec.x)*Math.sin(p.facing)+(ball.pos.z-p.posVec.z)*Math.cos(p.facing))/Math.max(.1,d);
            const relative=Math.hypot(p.vel.x-ball.vel.x,p.vel.z-ball.vel.z);
            const cost=d-.18*toward-.004*p.stats.dri+.007*relative;
            if(cost<bestD){
              bestD=cost;
              picker = p;
            }
          }
          if (picker) {
            if (offsideState.active && picker.team === offsideState.passTeam && offsideState.flaggedPlayers.has(picker)) {
              triggerOffside(picker);
              return;
            }
            clearOffsideState();
            if(picker.isGK&&backPass(picker)){
              ball.held=false;ball.backTo=null;picker.aiDecisionTimer=.85;
              if(picker.team==='blue'&&!ctx.autoplay?.())ctx.controlledPlayer=picker;
            }else if(picker.isGK&&Math.abs(picker.posVec.x)>HALF_W-16.17&&Math.abs(picker.posVec.z)<17.92){
              catchBall(picker);ctx.renderBall?.(dt);return;
            }
            const incoming=Math.hypot(ball.vel.x,ball.vel.z);
            const alignment=-(Math.sin(picker.facing)*ball.vel.x+Math.cos(picker.facing)*ball.vel.z)/Math.max(1,incoming);
            const settle=clamp((incoming-7)/34,0,1)*(1-picker.stats.dri*.008)*(.88-.38*alignment);
            picker.settleUntil=state.elapsedSec+settle*.42;
            if(!picker.isGK&&settle>.38&&random()<settle*.65){
              ball.vel.multiplyScalar(.23);ball.vel.y=.95;ball.pickupLock=.18;
              ball.lastTouchPlayer=picker;ball.lastTouchTeam=picker.team;ball.shot=null;
              return;
            }
            ctx.motion?.(picker,ball.pos.y>1.05?'chest':'trap');
            ball.shot=null;ball.owner = picker;
            ball.spinY = 0;
            ball.lastTouchTeam = picker.team;
            ball.lastTouchPlayer = picker;
            if (picker.team === 'blue' && !picker.isGK) ctx.controlledPlayer = picker;
            if (picker.isGK) picker.aiDecisionTimer = 0.55;
          }
        }

        ctx.renderBall?.(dt);
      }
    // All longitudinal comparisons use the attacking team's direction.
    const tactics = {};
    // PHY stores the roster's stamina ceiling. Kickoffs only reset tactics.
    function resetStamina(){
      for(const p of players){
        p.sprintRun=p.burstUsed=0;p.maxStamina=p.stats.phy;
        p.stamina=p.maxStamina;
        p.exhausted=p.sprinting=false;
      }
    }
    function updateStamina(dt){
      for(const p of players){
        const speed=Math.hypot(p.vel.x,p.vel.z);
        const effort=p.sprinting && speed>p.speed*.65;
        const ratio=Math.max(1,p.stats.phy)/70;
        const rate=effort?-8.5/ratio:(speed<1?2:speed<p.speed*.6?1.35:.65)*ratio;
        ctx.travel?.(p,speed*dt,effort,dt);
        if(effort){
          const prior=p.sprintRun||0;
          p.sprintRun=prior+dt;
          const long=Math.min(dt,Math.max(0,p.sprintRun-3));
          drain(p,-rate*(dt-long));drain(p,-rate*long,1.85);
        }else{
          p.sprintRun=0;
          p.stamina=clamp(p.stamina+rate*dt,0,p.maxStamina);
        }
        if(p.stamina<=.01)p.exhausted=true;
        if(p.stamina>=Math.min(9,p.maxStamina*.22))p.exhausted=false;
        p.sprinting=false;
      }
    }
    resetStamina();
    function resetTactics() {
      state.air=null;until=-1;for(const p of players)p.grid=null;history.length=0;ball.spinX=ball.spinZ=0;
      for(const p of players){p.challenge=null;p.intent=null;p.windup=null;p.assignment=null;p.reboundUntil=0}
      ball.shot=null;ball.held=false;ball.flight=0;
      for(const p of players){p.throwUntil=p.stride=p.settleUntil=p.takeUntil=p.lostUntil=p.blockUntil=p.fallUntil=0;p.tackleUntil=p.skillUntil=0;p.spinMove=null;p.rushing=false}
      for (const team of ['blue','red']) tactics[team] = {receiver:null,carrier:null,plan:'press',until:0};
    }
    resetTactics();

    function allocate(team,t,dir){
      const free=[];
      for(const p of players){
        if(p.team!==team)continue;
        p.assignment=null;
        p.role=p.isGK?'守门':t.attacking?(p===ball.owner?'持球':p===t.receiver?'接球':p.pos==='CB'?'留守':'接应'):
          p===t.first?'逼抢':p===t.second?'协防':p===t.anchor?'封射':'补位';
        if(p.role==='接应'&&t.shape==='2-1-3'&&['LW','RW'].includes(p.pos))p.role='插上';
        if(p.role==='补位'&&p.stunTimer<=0)free.push(p);
      }
      t.wings=free.slice().sort((a,b)=>dir*(a.posVec.x-b.posVec.x)).slice(0,2);
      if(t.attacking||!ball.owner)return;
      const danger=q=>-dir*(q.posVec.x+.3*q.vel.x)-Math.abs(q.posVec.z)*.7-.23*q.posVec.distanceTo(ball.pos);
      const targets=players.filter(q=>q.team!==team&&!q.isGK&&q!==ball.owner).sort((a,b)=>danger(b)-danger(a));
      for(const q of targets.slice(0,3)){
        if(!free.length)break;
        const cost=p=>-markingQuality(p,q,dir);
        free.sort((a,b)=>cost(a)-cost(b));
        const p=free.shift();p.assignment=q;p.role='盯人';
      }
    }
    function laneRisk(team,x,z,tx,tz,high){
      const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz)||1;
      if(!high)return 1-passingOdds(players,team,x,z,tx,tz);
      let risk=0;
      for(const q of players){
        if(q.team===team)continue;
        const u=clamp(((q.posVec.x-x)*dx+(q.posVec.z-z)*dz)/(d*d),.06,.96);
        const eta=d*u/(high?29:22);
        if(high&&.5*GRAVITY*eta*(d/29-eta)>2.4)continue;
        const lead=Math.min(.35,eta);
        const gap=Math.hypot(q.posVec.x+lead*q.vel.x-x-u*dx,q.posVec.z+lead*q.vel.z-z-u*dz);
        const reach=1.3+q.speed*.54*Math.max(0,eta-reaction(q));
        risk=Math.max(risk,1-gap/reach);
      }
      return risk;
    }
    function prepareTeams() {
      const last=history[history.length-1];
      if(!last||state.elapsedSec-last.time>=.025){
        const positions=new Map();
        for(const p of players)positions.set(p,{x:p.posVec.x,z:p.posVec.z,vx:p.vel.x,vz:p.vel.z});
        history.push({time:state.elapsedSec,x:ball.pos.x,z:ball.pos.z,positions});
        if(history.length>22)history.shift();
      }
      for (const team of ['blue','red']) {
        const t=tactics[team], dir=team==='blue'?1:-1;
        const owner=ball.owner?.team===team ? ball.owner : null;
        if (ball.owner || state.elapsedSec>t.expires) t.receiver=null;
        if (owner && owner!==t.carrier && !owner.isGK) owner.aiDecisionTimer=.27/DIFF_CONFIG[state.difficulty].aiReaction;
        t.carrier=owner;
        t.attacking=!!(owner||t.receiver);
        const deep=ball.pos.x*dir<-14;
        t.shape=t.attacking?(ball.pos.x*dir>12?'2-1-3':'2-3-1'):(deep?'3-2-1':'2-3-1');
        for(const q of players)if(q.team===team){q.shape=t.shape;q.intent=null}
        // Hand off the press when a defender is beaten or the user steers away.
        if(!t.attacking){
          const v=ball.owner?.vel||ball.vel;
          const landing=aerial();
          const px=landing?.x??(ball.pos.x+v.x*.24), pz=landing?.z??(ball.pos.z+v.z*.24);
          const ranks=[];
          for(const q of players){
            if(q.team!==team||q.isGK||q.stunTimer>0)continue;
            const dx=q.posVec.x-px,dz=q.posVec.z-pz;
            const gap=Math.hypot(dx,dz);
            const bypass=dx*dir>1 && v.x*dir<-2 ? 3 : 0;
            const unavailable=q===ctx.controlledPlayer && ctx.steeringAway?.(dx,dz) ? 30 : 0;
            const cost=gap*11/q.speed+(landing?-.012*(q.stats.dri+q.stats.phy)-energy(q):bypass)+unavailable+(q.exhausted?2:0)-(q===t.first?1.35:0);
            ranks.push({q,cost});
          }
          ranks.sort((a,b)=>a.cost-b.cost);
          t.first=ranks[0]?.q;
          t.second=ranks[1]?.q;
          t.anchor=ranks.slice(2).sort((a,b)=>dir*(a.q.posVec.x-b.q.posVec.x))[0]?.q;
        }
        t.line=Math.max(0,dir*ball.pos.x,dir*getSecondLastDefenderX(dir===1?'red':'blue'));
        if (!t.attacking) t.plan='press';
        else if (t.plan==='press'||state.elapsedSec>=t.until|| (t.plan==='build' && dir*ball.pos.x>-6)) {
          t.plan=dir*ball.pos.x<-16?'build':Math.abs(ball.pos.z)>11?'wing':'central';
          t.until=state.elapsedSec+2;
        }
        if (!t.attacking && ball.owner) {
          let best=-Infinity;
          for(const q of players) {
            if(q.team===team||q.isGK||q===ball.owner) continue;
            const danger=-dir*q.posVec.x*.7-Math.abs(q.posVec.z)*.35-q.posVec.distanceTo(ball.pos)*.45;
            if(danger>best){best=danger;t.mark=q}
          }
        } else t.mark=null;
        if(t.lastShape!==t.shape||t.lastOwner!==ball.owner||t.leader!==t.first||t.back!==t.anchor||t.helper!==t.second||!(state.elapsedSec<t.refresh)){
          allocate(team,t,dir);
          Object.assign(t,{lastShape:t.shape,lastOwner:ball.owner,leader:t.first,back:t.anchor,helper:t.second,refresh:state.elapsedSec+.4});
        }
      }
      ctx.onPlan?.(tactics.red.plan);
    }

    function decide(p,dir,t,w,pressure) {
      const x=p.posVec.x, z=p.posVec.z;
      const distance=Math.hypot(dir*HALF_W-x,z);
      // Prefer a driven finish before pressure closes down the shooting lane.
      if(w.finish && distance<Math.min(w.finish,16+p.stats.sho*.17) && Math.abs(z)<14){
        const power=distance<15?.77:Math.min(.92,w.charge);
        executeShot(p,power,'power');
        return true;
      }
      let action='run', mate=null;
      let best=6+p.stats.dri*.05-pressure*5;
      const flank=Math.abs(z)>12;
      const shot=w.shoot-distance-Math.abs(z)*.56+p.stats.sho*.08+pressure*3;
      if(distance<26 && shot>best){best=shot;action='shoot'}
      for(const m of players) {
        if(m===p||m.team!==p.team||m.isGK||m.stunTimer>0||dir*m.posVec.x>t.line) continue;
        const seen=perceive(p,m);
        const dx=seen.x-x, dz=seen.z-z, d=Math.hypot(dx,dz), advance=dx*dir;
        const cutback=flank&&dir*x>26&&dir*m.posVec.x>22&&Math.abs(m.posVec.z)<10;
        const outlet=(m.pos==='LW'||m.pos==='RW')&&Math.abs(m.posVec.z)>12&&advance>=-3;
        if(d<4||d>52||advance<(cutback?-16:-8)) continue;
        const through=advance>8 && m.pos!=='CB' && m.vel.x*dir>2;
        const high=d>23||cutback&&d>14;
        const tx=seen.x+m.vel.x*.25+(!cutback&&(through||high)?dir*4:0);
        const tz=seen.z+m.vel.z*.25;
        let space=12, blocked=0;
        for(const o of players) {
          if(o.team===p.team) continue;
          const u=o.posVec.x-x,v=o.posVec.z-z;
          space=Math.min(space,Math.hypot(o.posVec.x-tx,o.posVec.z-tz)-o.speed*d/(high?29:21)*.72);
          const f=(u*dx+v*dz)/(d*d);
          if(f>.06&&f<.94&&Math.abs(u*dz-v*dx)/d<2.6) blocked++;
        }
        if(space<(cutback?-.8:.8) || (!high&&blocked)) continue;
        const openGoal=dir*m.posVec.x>30 && Math.abs(m.posVec.z)<10;
        const wall=p.team==='blue'&&state.play?.id===2&&state.play.until>state.elapsedSec&&state.play.runner===m;
        const score=(wall?30:0)+w.pass+space*.65+advance*w.forward-d*.38-blocked*2-laneRisk(p.team,x,z,tx,tz,high)*6+pressure*4+
          (openGoal?5:0)+(outlet&&!flank?w.switchPlay:0)+(cutback?10:0)+(t.plan==='wing'&&Math.abs(tz)<9?2:0)+(p.stats.pas-70)*.045;
        if(score>best){best=score;mate=m;action=high?'lob':through?'through':'ground'}
      }
      if(action==='shoot'){
        const gk=players.find(o=>o.isGK&&o.team!==p.team);
        const chip=distance>12 && Math.abs(gk.posVec.x-dir*HALF_W)>8;
        executeShot(p,(w.charge??.755)+(random()-.5)*.17,chip?'chip':'power');
        return true;
      }
      if(mate){
        executePass(p,action,.55,mate);
        t.runner=p;t.runUntil=state.elapsedSec+1.8;
        return true;
      }
      return false;
    }

    function updateAIOutfield(p,dt) {
      if(advanceRoulette(p,dt))return;
      if(p.stunTimer>0){p.vel.multiplyScalar(.85);p.posVec.addScaledVector(p.vel,dt);return}
      const isBlue=p.team==='blue',dir=isBlue?1:-1;
      const t=tactics[p.team], w=ctx.weights[p.team],diff=DIFF_CONFIG[state.difficulty];
      if(p.windup&&ball.owner===p){p.vel.multiplyScalar(Math.exp(-12*dt));p.posVec.addScaledVector(p.vel,dt);return}
      const observed=p===ball.owner?ball.pos:perceive(p);
      const bx=observed.x,bz=observed.z, x=p.posVec.x,z=p.posVec.z;
      let desiredSpeed=p.speed*(isBlue && !ctx.autoplay?.() ? .96 : diff.aiSpeed);
      let targetX=p.homeX,targetZ=p.homeZ;
      if (p===ball.owner) {
        let pressure=0, dodge=0;
        for(const o of players){
          if(o.team===p.team)continue;
          const dx=(o.posVec.x-x)*dir,dz=o.posVec.z-z;
          if(dx< -1||dx>10)continue;
          const risk=Math.max(0,1-Math.hypot(dx,dz)/10);
          pressure=Math.max(pressure,risk);
          dodge+=(dz>0?-1:1)*risk;
        }
        const winger=p.pos==='LW'||p.pos==='RW';
        if(pressure>.59 && p.stats.dri>=58 && !(p.skillUntil>state.elapsedSec) &&
           random()<1-Math.exp(-(winger?1.2:.36)*dt) && startRoulette(p,dir,-Math.sign(z)*.24))return;
        p.aiDecisionTimer-=dt;
        if(p.aiDecisionTimer<=0||pressure>.7||(Math.hypot(dir*HALF_W-x,z)<13 && p.aiDecisionTimer<.16)){
          if(decide(p,dir,t,w,pressure))return;
          p.aiDecisionTimer=.24/diff.aiReaction;
        }
        targetX=dir* Math.min(HALF_W-3,x*dir+12);
        targetZ=winger && Math.abs(z)>10 && x*dir<29 ?
          Math.sign(z)*Math.max(15,w.width)+dodge*5 : (x*dir>14?0:z*.7)+dodge*8;
        desiredSpeed*=.88;
      } else if (!ball.owner && p===t.receiver) {
        targetX=t.x;targetZ=t.z;
      } else if(t.attacking){
        const side=Math.sign(p.homeZ);
        if(p.pos==='CB'){
          targetX=dir*Math.max(-31,bx*dir*.64-18);
          targetZ=p.homeZ+bz*.2;
        }else if(p.pos==='ST'){
          targetX=bx+dir*(w.run+6);
          targetZ=bz>0?-4:4;
        }else if(p.pos==='CM'){
          targetX=bx+dir*(bx*dir>20?-6:5);
          targetZ=bz>0?-5:5;
        }else{
          targetX=bx+dir*w.run;
          const farPost=bz*side< -12 && bx*dir>19;
          targetZ=side*(farPost?5:Math.max(14,w.width));
          if(!farPost && bx*dir>12)targetX+=dir*4;
        }
        // A midfielder checks toward the ball. Wide runners separate from markers.
        const vision=(p.stats.pas+p.stats.dri)/200, legs=p.stamina/p.maxStamina;
        if(p.pos==='CM')targetX-=dir*w.check*vision;
        if(p.pos!=='CB'){
          let shift=0;
          for(const q of players){
            if(q===p||q.isGK)continue;
            const dx=q.posVec.x-targetX,dz=targetZ-q.posVec.z;
            if(Math.abs(dx)>10||Math.abs(dz)>9)continue;
            shift+=(Math.sign(dz)||side||1)*(9-Math.abs(dz))*(1-Math.abs(dx)/10);
          }
          targetZ+=clamp(shift,-9,9)*w.gap*vision;
          if(ball.owner&&p!==t.receiver&&p.pos!=='ST'){
            const step=(Math.sign(targetZ)||1)*4;
            const danger=laneRisk(p.team,bx,bz,targetX,targetZ,false);
            if(danger>.32){
              const a=laneRisk(p.team,bx,bz,targetX,targetZ+step,false);
              const b=laneRisk(p.team,bx,bz,targetX,targetZ-step,false);
              if(Math.min(a,b)<danger-.12)targetZ+=(a<b?step:-step)*vision;
            }
          }
          const far=side*bz< -7&&dir*bx>7;
          if(far||p.pos==='ST'){
            targetZ*=1-w.burst*.6;
            targetX+=dir*w.burst*(p.stats.pac+p.stats.sho)*.045;
            if(legs>.25&&w.burst>.45&&dir*(targetX-x)>4){p.sprinting=true;desiredSpeed*=1.15}
          }
        }
        if(isBlue && state.play?.until>state.elapsedSec){
          const {id,runner}=state.play;
          if(id===1 && (p.pos==='LW'||p.pos==='RW')){
            targetX=bx+17;targetZ=side*24;
          }
          if(id===2 && p===runner){targetX=bx+10;targetZ=bz+(z>bz?4:-4)}
          if(id===3 && p.pos!=='CB'){targetX=t.line-1;targetZ=z*.55}
          if(id===4){targetX+=p.pos==='CB'?17:8;targetZ*=.8}
          if(!p.exhausted){desiredSpeed*=1.15;p.sprinting=true}
        }
        if(p.pos==='LW'||p.pos==='RW'){
          if(t.shape==='2-3-1')targetX=bx+dir*clamp(w.run*.45,4,9);
          else targetX+=dir*3;
        }
        if(t.runner===p && state.elapsedSec<t.runUntil && p.pos!=='CB') targetX+=dir*6;
        if(ball.owner&&p!==t.receiver&&!(state.play?.until>state.elapsedSec)){
          const spot=bestSpace(p,targetX,targetZ,dir,t.line);targetX=spot.x;targetZ=spot.z;
        }
        targetX=dir*Math.min(targetX*dir,t.line-1,HALF_W-6);
      } else if(p===t.first){
        const v=ball.owner?.vel||ball.vel;
        const lead=clamp(w.press+.07,.16,.4);
        if(ball.owner && w.intercept>.15 && Math.hypot(bx-x,bz-z)<2.2 &&
            Math.sin(p.facing)*(bx-x)+Math.cos(p.facing)*(bz-z)>0)executeTackle(p,false);
        targetX=bx+v.x*lead;
        targetZ=bz+v.z*lead;
        if(p.posVec.distanceTo(ball.pos)>3.2 && !p.exhausted){
          p.sprinting=true;desiredSpeed*=1.22;
        }
        if(ball.owner&&ball.owner.team!==p.team&&p.posVec.distanceTo(ball.pos)<2.36&&
           random()<1-Math.exp(-8*dt*diff.aiReaction))executeTackle(p,random()<.035);
      }else if(p===t.second && w.hunt>.25 && ball.owner && Math.hypot(bx-x,bz-z)<w.hunt*30){
        targetX=bx+ball.owner.vel.x*.2-dir*1.1;targetZ=bz+ball.owner.vel.z*.2;
        if(!p.exhausted){p.sprinting=true;desiredSpeed*=1.22}
        if(Math.hypot(bx-x,bz-z)<2.2)executeTackle(p,false);
      }else if(p===t.second && t.mark){
        // Cover the inside shoulder and close down in our third or by the sideline.
        const trap=Math.abs(bz)>17||bx*dir< -18;
        const lane=clamp((t.mark.posVec.z-bz)*(1-w.cover),-5,5);
        targetX=bx-dir*(trap?2.1:4.4);
        targetZ=bz+clamp(lane*.55-bz*.12,-4,4);
        if(trap && t.first && t.first.posVec.distanceTo(ball.pos)<4.5){
          targetX=bx-dir*1.25;targetZ=bz-Math.sign(bz||1)*1.15;
        }
        if(p.posVec.distanceTo(ball.pos)<2.25 && ball.owner && ball.owner.team!==p.team &&
            random()<1-Math.exp(-6*dt*diff.aiReaction))executeTackle(p,false);
      }else if(p===t.anchor){
        targetX=dir*Math.max(-HALF_W+6,Math.min(-9,dir*bx-w.depth-4));
        targetZ=clamp(bz*.36,-8,8);
      }else{
        targetX=p.homeX*.45+bx*.55-dir*w.depth;
        targetZ=p.homeZ*.56+bz*.44;
      }
      if(!t.attacking&&!p.isGK){
        const read=(p.stats.def*.78+p.stats.pas*.22)/100;
        const energy=.65+.35*p.stamina/p.maxStamina;
        if(ball.owner&&p.assignment&&players.includes(p.assignment)&&p.assignment!==ball.owner){
          const q=p.assignment, lead=.35*read;
          const seen=perceive(p,q);
          const mx=seen.x+q.vel.x*lead,mz=seen.z+q.vel.z*lead;
          const close=clamp(.94-w.lane*.2,.7,.95);
          targetX=bx+(mx-bx)*close-dir*(1.6-w.compact);
          targetZ=bz+(mz-bz)*close;
        }else if(ball.owner&&p!==t.first&&(p.pos==='CB'||p===t.anchor||p===t.second)){
          const goal=-dir*HALF_W, danger=clamp((39-dir*bx)/65,0,1);
          const cover=p===t.anchor||p.pos==='CB'&&Math.sign(p.homeZ)===Math.sign(bz);
          if(cover){
            // Drop onto the line from the carrier to the exposed post.
            const fraction=clamp((targetX-bx)/(goal-bx||1),.14,.72);
            const blend=clamp(w.screen*read*1.35*danger,0,1);
            targetX+=(bx+(goal-bx)*fraction-targetX)*blend;
            targetZ+=((1-fraction)*bz+Math.sign(p.homeZ)*fraction*2-targetZ)*blend;
          }else if(t.mark){
            const blend=w.compact*read;
            targetX+=(bx+(t.mark.posVec.x-bx)*w.lane-targetX)*blend;
            targetZ+=(bz+(t.mark.posVec.z-bz)*w.lane-targetZ)*blend;
          }
        }else if(!ball.owner&&ball.lastTouchTeam!==p.team){
          const vx=ball.vel.x,vz=ball.vel.z;
          const eta=clamp(((x-bx)*vx+(z-bz)*vz)/(vx*vx+vz*vz||1),.03,.65);
          const ix=bx+eta*vx,iz=bz+eta*vz;
          if(Math.hypot(ix-x,iz-z)<1.2+eta*p.speed*energy*(.6+read*w.lane)){
            targetX=ix;targetZ=iz;
          }
        }
        if(t.shape==='3-2-1'&&p!==t.first&&p!==t.second&&p!==t.anchor){
          // Two goal-side markers form the back line with the covering defender.
          const side=Math.sign(p.homeZ)||1;
          const back=t.wings?.includes(p);
          if(back){
            targetX=dir*Math.min(targetX*dir,Math.max(-44,bx*dir-3.5));
            targetZ=targetZ*.7+(bz*.3+side*7)*.3;
          }
        }
        desiredSpeed*=energy*(.92+.12*read);
      }
      if(!ball.owner&&(p===t.first||p===t.receiver)){
        const pt=(p.stats.dri>=75&&p.stats.phy>=70&&!p.exhausted&&aerial())||intercept(p);if(Number.isFinite(pt.t)){targetX=pt.x;targetZ=pt.z}
      }
      if(p.sprinting&&energy(p)<w.reserve&&p!==t.first){p.sprinting=false;desiredSpeed=Math.min(desiredSpeed,p.speed*.85)}
      desiredSpeed*=fatigue(p);
      targetX=clamp(targetX,-HALF_W+.6,HALF_W-.6);
      targetZ=clamp(targetZ,-HALF_H+.6,HALF_H-.6);
      p.intent={x:targetX,z:targetZ,action:p.role};
        const dx = targetX - p.posVec.x;
        const dz = targetZ - p.posVec.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.7) {
          const vx = (dx / dist) * desiredSpeed;
          const vz = (dz / dist) * desiredSpeed;
          p.vel.x += (vx - p.vel.x) * Math.min(1, dt * 8);
          p.vel.z += (vz - p.vel.z) * Math.min(1, dt * 8);
        } else {
          p.vel.multiplyScalar(0.82);
        }

        p.posVec.x += p.vel.x * dt;
        p.posVec.z += p.vel.z * dt;

        const spd = Math.hypot(p.vel.x, p.vel.z);
        if (spd > 0.35) {
          p.facing += angleDiff(Math.atan2(p.vel.x, p.vel.z), p.facing) * Math.min(1, dt * 13);
        } else {
          p.facing += angleDiff(Math.atan2(ball.pos.x - p.posVec.x, ball.pos.z - p.posVec.z), p.facing) * Math.min(1, dt * 8);
        }
      }



    return {interceptTime,intercept,aerial,spaceScore,fatigue,forecast,reaction,sightDelay,perceive,resetRules,callPlay,commitFoul,restartFoul,startPenalty,stepPenalty,headerDuel,startRoulette,advanceRoulette,tackleChance,angleDiff,getClosestPlayer,findPassTarget,clearOffsideState,getSecondLastDefenderX,recordOffsideSnapshot,kickBall,executePass,executeShot,executeTackle,updateGoalkeeper,resolvePlayerCollisions,updateBall,updateAIOutfield,prepareTeams,resetTactics,resetStamina,updateStamina};
  }
  return {motionForces,markingQuality,passingOdds,flight,physics,limits,configure,goalFrame,importProfile,groups,createWorld,validate,schema,defaults,storageKey,BLUE_ROSTER,RED_ROSTER,PITCH_W,PITCH_H,HALF_W,HALF_H,GOAL_W,GOAL_H,GOAL_D,BALL_R,PLAYER_R,GRAVITY,DIFF_CONFIG};
}

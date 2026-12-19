// Cooldowns and skill events are owned by the host, sampled with the pose packet.
const fx33={seq:0,slot:0,skill:0,time:0,trail:[]};
function trigger33(p,id){
 if(!homeLAN||p.star!==id||state.mode!=='playing'||p.starUntil>state.elapsedSec)return false;
 p.starUntil=state.elapsedSec+12;
 startFx33(fx33.seq+1,starters.indexOf(p),id);
 if(channel33?.readyState==='open')channel33.send(JSON.stringify(['fx',fx33.seq,fx33.slot,id]));
 return true;
}
const banner33=document.createElement('b');banner33.id='skill33';banner33.hidden=true;document.body.append(banner33);
const ribbon33=new THREE.Group();scene.add(ribbon33);ribbon33.visible=false;
const gem33=new THREE.OctahedronGeometry(1);
const shards33=Array.from({length:32},(_,i)=>{
 const mesh=new THREE.Mesh(gem33,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}));
 ribbon33.add(mesh);return mesh;
});
function startFx33(seq,slot,skill){
 if(!starters[slot]||!legends33[skill]||!skill||seq===fx33.seq)return;
 Object.assign(fx33,{seq,slot,skill,time:performance.now(),trail:[]});
 const [name,title,,,color]=legends33[skill];
 banner33.textContent=name+'　✦　'+title;banner33.style.color=color;
}
function paint33(now){showCooldown33();
 const {time,skill,slot,trail}=fx33,t=(now-time)/1000;
 const alive=!!skill&&t<1.35;
 banner33.hidden=!alive;ribbon33.visible=alive;
 if(!alive)return;
 const pos=skill===2?starters[slot].group.position:ball.mesh.position;
 trail.unshift(pos.clone());if(trail.length>32)trail.pop();
 shards33.forEach((m,i)=>{
   const f=i/32,a=f*Math.PI*4+t*7;
   m.material.color.set(i%4?legends33[skill][4]:'#ffffff');
   m.material.opacity=Math.min(1,(1.35-t)*3)*(1-f*.7);
   m.position.copy(trail[Math.min(trail.length-1,i)]);
   m.scale.setScalar(.24-f*.14);
   if(skill===1){m.position.y+=i%2?.35:-.05;m.scale.x*=2.5}
   if(skill===2){m.position.copy(pos);m.position.x+=Math.cos(a)*1.25;m.position.z+=Math.sin(a)*1.25;m.position.y+=i<16?.22:1.2}
   if(skill===3){m.position.z+=i%2?.4:-.4;m.scale.x*=2}
   if(skill===4){m.position.y+=f*1.5;m.scale.y*=2.8}
   if(skill===5){m.position.y+=.5*Math.sin(a);m.position.z+=.5*Math.cos(a)}
 });
}
const cooldown33=document.createElement('div');cooldown33.id='cooldown33';cooldown33.hidden=true;document.body.append(cooldown33);
function showCooldown33(){
 const unit=starters.find(p=>p.team===(homeLAN?'blue':'red')&&p.star&&!p.sentOff);
 cooldown33.hidden=!unit||!readyLAN||(homeLAN?state.mode!=='playing':nextLAN?.[946]!==2);
 if(cooldown33.hidden)return;
 const wait=Math.max(0,Math.ceil(homeLAN?unit.starUntil-state.elapsedSec:nextLAN[1028]));
 const text=legends33[unit.star][1]+' · '+(wait?wait+'s':'就绪');
 if(cooldown33.textContent!==text){
   cooldown33.textContent=text;
   cooldown33.style.color=wait?'#c0c9ce':legends33[unit.star][4];
 }
}




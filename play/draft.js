const choices33={blue:[2502,0],red:[2503,0]};
const legends33=[
 ['原班阵容','全员出战','保留班队首发，不替换球员。',0,'#bcfb71'],
 ['罗哥','雷霆重炮','ST · 30 米内普通射门蓄力 65% 起，球速提升 14%，金色闪电。',6,'#ffcb38',91,98,80,88,48,88],
 ['梅东','幻影回旋','CM · 持球按 R 或点回旋，加快转身并提高过人成功率，青色双环。',4,'#43edff',90,91,96,99,46,79],
 ['加泰蓝白球王','穿云直塞','CM · 按 L 或直塞，地面直塞到达速度提高 30%，蓝白引导线。',4,'#81adff',83,87,99,94,63,84],
 ['哈绿德','禁区猎手','ST · 16 米内普通射门，降低出球高度和偏差，绿焰冲击。',6,'#8dff49',94,97,76,82,52,97],
 ['亚麻儿','月牙内切','RW · 距球门 12–28 米、偏离中线 5 米以上，普通射门变为紫色弧线球。',5,'#e388ff',96,89,92,97,45,81]
];
function classPlayer33(row,i){
 const [num,name,pos,pac,sho,pas,dri,def,phy]=row;
 return {...BLUE_ROSTER[i%7],num,name,pos,isGK:pos==='GK',stats:{pac,sho,pas,dri,def,phy},
  ovr:Math.round((pac+sho+pas+dri+def+phy)/6),talent:pos==='GK'?'守门员':pos+' · 班队球员'};
}
for(const [id,rows] of Object.entries(/* CLASSES */)){
 if(id==='2504')rows.push([19,'青训边锋','LW',74,64,68,72,45,70]);
 const order=id==='2501'?[1,4,5,9,8,6,7,11]:[6,4,40,19,15,7,8];
 const ordered=order.map(n=>rows.find(r=>r[0]===n));
 clubs[id]=ordered.slice(0,7).map(classPlayer33);
 reserves[id]=ordered.slice(7);
}
function lineup33(side){
 const [id,star]=choices33[side],all=[...clubs[id],...substitutes(id)];
 if(star){
   const [name,skill,,slot,color,...attrs]=legends33[star];
   const unit=classPlayer33([90+star,name,BLUE_ROSTER[slot].pos,...attrs],slot);
   Object.assign(unit,{ovr:Math.round((attrs[0]+attrs[1]+attrs[2]+attrs[3])/4),boot:parseInt(color.slice(1),16),talent:'★ '+skill,star});
   all.push(all[slot]);all[slot]=unit;
 }
 return all;
}
function draft33(){
 const side=homeLAN?'blue':'red',pick=choices33[side];
 lobby.querySelector('h2').textContent=homeLAN?'蓝队 · 选择阵容':'红队 · 选择阵容';
 hint.textContent='自由选队，可与对手同队。每队可邀请一名球星。';
 const panel=document.createElement('div');panel.id='draft33';
 panel.innerHTML='<div class="teams33"></div><div class="stars33"></div><div id="desc33"></div><p id="eleven33"></p><button id="lock33">确认阵容 →</button>';
 lobby.querySelector('section').insertBefore(panel,formLAN);
 function draw(){
   panel.querySelectorAll('button[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(pick[+b.dataset.pick]===+b.value)));
   const star=legends33[pick[1]];
   byId('desc33').style.borderColor=star[4];byId('desc33').textContent=star[2]+(pick[1]?' 冷却 12 秒。':'');
   byId('eleven33').textContent='首发　'+lineup33(side).slice(0,7).map(p=>p.name).join(' · ');
 }
 function add(k,v,title,skill,color){
   const b=document.createElement('button');b.type='button';b.value=v;b.dataset.pick=k;
   b.innerHTML=title+(skill?'<span style="color:'+color+'">'+skill+'</span>':'');
   b.onclick=()=>{pick[k]=v;draw()};panel.children[k].append(b);
 }
 for(let id=2501;id<=2504;id++)add(0,id,id);
 legends33.forEach(([name,skill,,,color],i)=>add(1,i,name,skill,color));
 draw();
 return new Promise(resolve=>byId('lock33').onclick=()=>{panel.remove();resolve()});
}
let rosterReady33=false;
function accept33(message){
 if(rosterReady33||message.length!==3||![2501,2502,2503,2504].includes(message[1])||!Number.isInteger(message[2])||!legends33[message[2]])return;
 choices33[homeLAN?'red':'blue']=message.slice(1);
 teamPicker.value=club('blue');teamPicker.onchange();
 byId('btn-kickoff').textContent='双人开球　'+club('blue')+' vs '+club('red');
 byId('ai-tactic-pill').textContent=club('red')+' · 防守';
 rosterReady33=true;beat33();status33();
}

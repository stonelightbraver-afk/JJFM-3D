const fs=require('fs');process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
function transform(source,pairs){
 for(const [a,b] of pairs){
  if(!source.includes(a))throw Error('Missing source: '+a);
  source=source.replace(a,()=>b);
 }
 return source;
}
const core=transform(read('../lan/jjfm-core.js'),[
 ['const arrivalSpeed = (throughPass?6:4) + 11*powerFactor;', "const arrivalSpeed = ((throughPass?6:4) + 11*powerFactor)*(throughPass&&ctx.star?.(passer,3)?1.3:1);"],
 ['const theta=inputAngle+',`const starRange=Math.hypot(depth,ball.pos.z);
        const regular=shotType==='power';
        const thunder=regular&&starRange<=30&&power>=.65&&ctx.star?.(shooter,1);
        const hunter=regular&&starRange<=16&&ctx.star?.(shooter,4);
        if(regular&&starRange>=12&&starRange<=28&&Math.abs(ball.pos.z)>=5&&ctx.star?.(shooter,5))shotType='curl';
        const theta=inputAngle+`],
 ['*error*2.3;','*error*(hunter?.65:2.3);'],
 ['18) * (0.84 + shoNorm * 0.25);','18) * (0.84 + shoNorm * 0.25)*(thunder?1.14:1);'],
 ['const vy = clamp(2.8+', 'const vy = hunter?1.7+power*2.3:clamp(2.8+'],
 ['const success=!mark||random()<clamp(.65+', 'const phantom=ctx.star?.(p,2);const success=!mark||random()<clamp((phantom?.89:.65)+'],
 ['duration:.78-.27*ease','duration:(.78-.27*ease)*(phantom?.74:1)']
]);
fs.writeFileSync('core.js',core);
const lan=read('../lan/lan.js').split('function connectLAN')[0]
 .replace(/const homeLAN=.*/, "const homeLAN=!location.hash.startsWith('#join=');")
 .replace(/<form id="joinLAN">.*?<\/form>/,'<form id="joinLAN" hidden></form>')
 .replace(/const roleLAN[\s\S]*?let sock/,'let sock');
const draft=read('draft.js').replace('/* CLASSES */',JSON.stringify(JSON.parse(read('classes.json'))));
const room=transform(read('room.js'),[
 ['if(readyLAN||channel33','if(!rosterReady33||readyLAN||channel33'],
 ["hint.textContent='已连接", "c.send(JSON.stringify(['team',...choices33[homeLAN?'blue':'red']]));hint.textContent='已连接"],
 ['if(m[0]===2)',"if(m[0]==='team'){accept33(m);return}if(m[0]===2)"],
 ['e.data.byteLength===4096','e.data.byteLength===4116'],
 ['prevLAN=nextLAN;', 'if(frame[1027])startFx33(frame[1024],frame[1025],frame[1026]);prevLAN=nextLAN;'],
 ['teamPicker.disabled=true;', "teamPicker.add(new Option('2501','2501'));teamPicker.add(new Option('2504','2504'));teamPicker.disabled=true;"],
 ["lobby.querySelector('h2').textContent=homeLAN?'创建对战　/　2502 蓝队':'加入对战　/　2503 红队';", "formLAN.hidden=true;await draft33();lobby.querySelector('h2').textContent=homeLAN?'创建对战 · '+club('blue')+' 蓝队':'加入对战 · '+club('red')+' 红队';"]
]);
const control=transform(read('../lan/control.js'),[
 ['new Float32Array(1024)','new Float32Array(1029)'],
 ['sock.send(a);',"a.set([fx33.seq,fx33.slot,fx33.skill,Number(now-fx33.time<1200),(starters.find(p=>p.team==='red'&&p.star)?.starUntil||0)-state.elapsedSec],1024);sock.send(a);"],
 ['clubs[club(p.team)].find','lineup33(p.team).find'],
 ["'2502  '+h[944]","club('blue')+'  '+h[944]"],
 ["+'  2503　'+clock","+'  '+club('red')+'　'+clock"],
 ["\\n2503 红队","\\n'+club('red')+' 红队"],
 ['renderer.render(scene,camera);','paint33(now);renderer.render(scene,camera);']
]);
const html=transform(read('../lan/JJFM_7v7.html').replaceAll('src="','src="../lan/'),[
 ['../lan/jjfm-core.js','core.js'],
 ['href="lan.css"','href="../lan/lan.css"><link rel="stylesheet" href="room.css"><link rel="stylesheet" href="stars.css"'],
 ['/* LAN_RUNTIME */',[lan,room,read('wifi.js'),read('invite.js'),control,read('effects.js')].join('\n')],
 ['const rotate=(phone.matches',"const rotate=document.getElementById('lan')?.hidden && (phone.matches"],
 ['2502 对阵 2503 · 七人制','自由组队 · 七人制'],
 ["document.getElementById('club')?.value==='2503'?'2503':'2502'","document.getElementById('club')?.value||'2502'"],
 ["document.getElementById('club')?.value==='2503'?'2502':'2503'","document.getElementById('club')?.dataset.red||'2503'"],
 ["const club=side=>side==='blue'?teamPicker.value:(teamPicker.value==='2502'?'2503':'2502');",draft+"\nconst club=side=>String(choices33[side][0]);"],
 ["const key=p.team+info.name;","p.star=info.star||0;p.starUntil=0;const key=p.team+info.name;"],
 ["const id=club(side);","const id=club(side),roster=lineup33(side);teamPicker.dataset.red=club('red');"],
 ['dress(p,clubs[id][i])','dress(p,roster[i])'],
 ["bench=substitutes(club('blue'))","bench=lineup33('blue').slice(7)"],
 ["redBench=substitutes(club('red'))","redBench=lineup33('red').slice(7)"],
 ['listEl.innerHTML = [...clubs[id],...substitutes(id)]',"listEl.innerHTML = lineup33('blue')"],
 ['onPass:p=>passStart(p)','star:trigger33,onPass:p=>passStart(p)'],
 ['renderer.render(scene, camera);','paint33(timeNow);renderer.render(scene, camera);']
]);
fs.writeFileSync('index.html',html);







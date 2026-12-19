const fs=require('fs'),cp=require('child_process'),path=require('path'),os=require('os');
const procs=[];
function finish(code){for(const p of procs)p.kill();setTimeout(()=>process.exit(code),200)}
function hook(){
 let stage=0,t=0,originX;
 const log=m=>fetch('/log/'+encodeURIComponent(m));
 setInterval(()=>{
 if(!homeLAN && readyLAN && renderer.domElement.getBoundingClientRect().width<10)throw Error("hidden pitch");if(homeLAN){
 if(stage===0&&readyLAN){startMatch();state.scoreBlue=2;remote=ball.owner=players.find(p=>p.team==='red'&&!p.isGK);ball.pos.copy(remote.posVec);originX=remote.posVec.x;stage=1;log('started')}
 else if(stage===1&&bits&4&&remote.posVec.x<originX-.01){log('movement');stage=2;state.scoreRed=1}
 else if(stage===2&&state.stats.shotsRed>0){stage=5;log('shot');sock.close()} else if(stage===5&&!readyLAN){t=state.elapsedSec;stage=3;log('frozen')}
 else if(stage===3&&!readyLAN&&state.elapsedSec!==t)throw Error('clock moved');
 else if(stage===3&&readyLAN){state.scoreRed=2;stage=4;log('resumed')}
 }else if(nextLAN&&guestHUD.textContent.includes('2 : 0')&&!stage){stage=1;keyLAN(2,true);log('score received')}
 else if(stage===1&&guestHUD.textContent.includes('2 : 1')){stage=2;keyLAN(2,false);keyLAN(6,true);setTimeout(()=>keyLAN(6,false),190)}
 else if(stage===2&&guestHUD.textContent.includes('2 : 2')){log('PASS')}
 },90)
}
let source=fs.readFileSync('server.cjs','utf8').replace('5313','15313').replace(/const addresses=.*/,"const addresses=['127.0.0.1'];");
source=source.replace('const peers=',`files.set('/JJFM_7v7.html',files.get('/JJFM_7v7.html').replace('<head>', '<head><script>window.onerror=(m,s,l)=>fetch("/log/"+encodeURIComponent(m+" "+l))</script>').replace('initLAN();', 'initLAN();if(!homeLAN){byId("pinLAN").value="'+pin+'";formLAN.requestSubmit()};').replace('function tick(timeNow) {',()=>hook.toString().slice(16,-1)+'\\nfunction tick(timeNow) {'));
const peers=`).replace('const path=(req.url',`if(req.url.startsWith('/log/')){const msg=decodeURIComponent(req.url.slice(5));console.log(msg);res.end();if(msg==='PASS')finish(0);else if(msg.includes('Error'))finish(2);return}
const path=(req.url`);
new Function('require','__dirname','hook','finish',source)(require,__dirname,hook,finish);
for(const suffix of ['/','/?guest']){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jjfm-lan-'));
 procs.push(cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run','--disable-background-networking','--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=690,410','--user-data-dir='+dir,'http://127.0.0.1:15313'+suffix],{stdio:'ignore'}))
}
setTimeout(()=>finish(1),32000);



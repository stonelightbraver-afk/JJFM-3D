const http=require('node:http'),os=require('node:os'),fs=require('node:fs'),crypto=require('node:crypto');
const {WebSocketServer}=require('./ws');
const port=5313, pin=String(crypto.randomInt(100000,1000000));
const addresses=['127.0.0.1',...new Set(Object.values(os.networkInterfaces()).flat().filter(i=>i.family==='IPv4'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)).map(i=>i.address))];
const files=new Map(['JJFM_7v7.html','jjfm-core.js','three.r128.min.js','player-rig.js','motion-data.js','motion.js','lan.css'].map(f=>['/'+f,fs.readFileSync(__dirname+'/'+f)]));
files.set('/JJFM_7v7.html',files.get('/JJFM_7v7.html').toString().replace('/* LAN_RUNTIME */',()=>['lan.js','control.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')));
const peers={},tickets={},attempts=new Map();
const wss=new WebSocketServer({noServer:true,maxPayload:8192,perMessageDeflate:false});
const send=(s,d)=>{if(s?.readyState===1)s.send(d)};
function status(){
  const ready=!!(peers.host?.active&&peers.away?.active);
  for(const role of ['host','away'])send(peers[role],JSON.stringify({ready,role,...(role==='host'?{pin,urls:addresses.slice(1).map(ip=>'http://'+ip+':'+port)}:{})}));
}
wss.on('connection',(s,req)=>{
  let role;
  s.last=Date.now();
  s.on('error',()=>s.terminate());
  s.on('close',()=>{if(role&&peers[role]===s){delete peers[role];status()}});
  s.on('message',(buf,binary)=>{
    s.last=Date.now();
    if(!role){
      const [side,code,id]=buf.toString().split('/');
      if(!['host','away'].includes(side)||!/^\w{32}$/.test(id))return s.close(4003);
      const ip=req.socket.remoteAddress;
      if(side==='host'&&ip!=='127.0.0.1')return s.close(4003);
      if(side==='away'&&tickets.away!==id){
        const fails=(attempts.get(ip)||[]).filter(t=>Date.now()-t<30000);
        if(fails.length>=8)return s.close(4004);
        if(code!==pin){attempts.set(ip,[...fails,Date.now()]);return s.close(4003)}
      }
      if(tickets[side]!==id&&peers[side])return s.close(4002);
      role=side;tickets[role]=id;
      peers[role]?.terminate();peers[role]=s;
      status();return;
    }
    if(s!==peers[role])return;
    if(!binary&&buf.length===1){
      const active=buf[0]===49;
      if(s.active!==active){s.active=active;status()}send(s,'!');return;
    }
    if(!peers.host?.active||!peers.away?.active)return;
    if(role==='host'&&binary&&buf.length===4096&&peers.away.bufferedAmount<16384)send(peers.away,buf);
    if(role==='away'&&binary&&buf.length===2&&peers.host.bufferedAmount<2048)send(peers.host,buf);
  });
});
setInterval(()=>{for(const s of wss.clients){
  const age=Date.now()-s.last;
  if(age>5000)s.terminate();
  else if(age>1500&&s.active){s.active=false;status()}
}},250);
for(const ip of addresses){
  const address=ip+':'+port;
  const app=http.createServer((req,res)=>{
    const path=(req.url==='/'||req.url==='/?guest')?'/JJFM_7v7.html':req.url;
    if(req.headers.host!==address||!files.has(path)||req.method!=='GET')return res.writeHead(404).end();
    res.writeHead(200,{'Cache-Control':'no-store','Content-Type':(path.endsWith('.html')?'text/html':path.endsWith('.css')?'text/css':'application/javascript')+';charset=utf-8','X-Frame-Options':'DENY'}).end(files.get(path));
  });
  app.on('upgrade',(req,socket,head)=>{
    if(req.headers.host!==address||req.headers.origin!=='http://'+address||req.url!=='/game')return socket.destroy();
    wss.handleUpgrade(req,socket,head,s=>wss.emit('connection',s,req));
  });
  app.on('error',e=>{console.error(address,e.message);if(ip==='127.0.0.1')process.exit(1)});
  app.listen(port,ip,()=>{
    const url='http://'+address+'/';
    console.log(ip==='127.0.0.1'?'房主':'客机',url);
    if(ip==='127.0.0.1'&&process.env.JJFM_OPEN==='1'&&process.platform==='win32')
      require('node:child_process').execFile('explorer.exe',[url],{windowsHide:true},()=>{});
  });
}
console.log('JJFM V3.3 LAN  ·  房间码',pin,'  |  Ctrl+C 结束');
if(addresses.length===1)console.log('未找到局域网 IPv4，请连上 Wi-Fi 后重新启动。');


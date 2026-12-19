const fs=require('fs');process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const lan=read('../lan/lan.js').split('function connectLAN')[0]
 .replace(/const homeLAN=.*/, "const homeLAN=!location.hash.startsWith('#join=');")
 .replace(/const roleLAN[\s\S]*?let sock/,'let sock')
 .replace("if(!readyLAN)e.stopImmediatePropagation()", "if(!readyLAN)e.stopImmediatePropagation()");
const html=read('../lan/JJFM_7v7.html')
 .replaceAll('src="','src="../lan/')
 .replace('href="lan.css"', 'href="../lan/lan.css"><link rel="stylesheet" href="room.css"')
 .replace('/* LAN_RUNTIME */',()=>[lan,read('room.js'),read('../lan/control.js')].join('\n'))
 .replace('const rotate=(phone.matches','const rotate=lobbySafe() && (phone.matches')
 .replace('function syncOrientation() {',"function lobbySafe(){return !!document.getElementById('lan')?.hidden}\n      function syncOrientation() {")
 .replace('if(!readyLAN||document.hidden','if(!readyLAN||document.hidden');
if(!html.includes('function initLAN()'))throw Error('missing runtime');
fs.writeFileSync('index.html',html);

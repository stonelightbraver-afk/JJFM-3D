// An optional, locally supplied peer address for networks that don't resolve .local names.
// Keep the signaled ICE credentials and UDP port. Never publish the address entered here.
function privateV4_33(value){
 const a=value.split('.');
 return a.length===4&&a.every(s=>/^(0|[1-9]\d{0,2})$/.test(s)&&+s<=255)&&
   (a[0]==='10'||a[0]==='192'&&a[1]==='168'||a[0]==='172'&&+a[1]>=16&&+a[1]<=31);
}
function wifiSdp33(sdp,ip){
 if(!privateV4_33(ip))return sdp;
 return sdp.split('\r\n').map(line=>{
   const parts=line.split(' ');
   if(!line.startsWith('a=candidate:')||parts[2]?.toLowerCase()!=='udp'||parts[7]!=='host'||!parts[4]?.endsWith('.local'))return line;
   parts[4]=ip;
   return parts.join(' ');
 }).join('\r\n');
}
function wifiPanel33(retry){
 const panel=document.createElement('div');
 panel.id='wifiPanel33';panel.hidden=true;
 panel.innerHTML='<div id="step33" aria-live="polite"></div><details><summary>同一 Wi-Fi 连不上？用对方的 IPv4 重试</summary><p>查看对方设备的 Wi-Fi 详情，找到 IP 地址。请填对方的局域网 IPv4，别填路由器地址。此项仅在本页使用。</p><input id="peerIp33" placeholder="例如 192.168.1.23" aria-label="对方 Wi-Fi IPv4" inputmode="text" autocomplete="off" maxlength="15"><button type="button" id="applyIp33">应用并重试</button><div id="ipNote33"></div></details>';
 lobby.querySelector('section').insertBefore(panel,formLAN);
 const input=byId('peerIp33'),btn=byId('applyIp33');
 btn.onclick=()=>{
   const value=input.value.trim();
   if(value&&!privateV4_33(value)){byId('ipNote33').textContent='请检查对方的内网 IPv4 地址。';return}
   input.blur();btn.disabled=true;setTimeout(()=>btn.disabled=false,3500);
   byId('ipNote33').textContent=value?'已启用指定地址，正在重试。':'已恢复自动探测。';
   retry(value);
 };
 return panel;
}

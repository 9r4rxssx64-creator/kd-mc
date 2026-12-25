const http=require('http'),fs=require('fs'),path=require('path');
const R=require('path').resolve(__dirname,'../..');
http.createServer((q,s)=>{let u=q.url.split('?')[0];if(u.startsWith('/__')){s.writeHead(200,{'content-type':'application/json'});return s.end('{"ok":false}');}
let f=u.startsWith('/CMCteams/')?path.join(R,u.slice(9)):path.join(R,'arbre',u==='/'?'index.html':u);
fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end();}const t={'.html':'text/html','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.css':'text/css'}[path.extname(f)]||'application/octet-stream';s.writeHead(200,{'content-type':t});s.end(d);});}).listen(8765,()=>console.log('up'));

// 로컬 미리보기: node serve.js → http://localhost:4173
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'dist');const T={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.woff2':'font/woff2','.json':'application/json'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);
if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end('없음');}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(4173,()=>console.log('http://localhost:4173'));

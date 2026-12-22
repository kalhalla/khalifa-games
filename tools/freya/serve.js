const http=require('http'),fs=require('fs'),path=require('path');
const ROOT='/home/claude/khalifa-games',NM='/home/claude/rig/node_modules/three';
const T={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.png':'image/png'};
http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);let f;
 if(u.startsWith('/three/'))f=NM+u.slice(6);else{f=ROOT+u;if(u.endsWith('/'))f+='index.html';}
 fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end();}
  if(f.endsWith('index.html'))b=Buffer.from(b.toString().replace('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js','/three/build/three.module.js').replace('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/','/three/examples/jsm/'));
  r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(b);});}).listen(8123);

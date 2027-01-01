// node build.mjs         makes dist/index.html
// node build.mjs --site  also copies it to ../../glasgow-2030/
import {createRequire} from 'module';import fs from 'fs';const r=createRequire('/opt/npm-tools/node_modules/');const es=r('esbuild');
const o=await es.build({entryPoints:['src/main.js'],bundle:true,minify:!process.argv.includes('--dev'),format:'esm',write:false,target:'es2021',legalComments:'none'});
const js=o.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');fs.mkdirSync('dist',{recursive:true});
const h=fs.readFileSync('src/page.html','utf8').replace('/*GAME*/',()=>js);fs.writeFileSync('dist/index.html',h);console.log((h.length/1024|0)+' KB');
if(process.argv.includes('--site')){fs.mkdirSync('../../glasgow-2030',{recursive:true});fs.writeFileSync('../../glasgow-2030/index.html',h);}

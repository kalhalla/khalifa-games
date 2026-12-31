// node build.mjs [--site]   joins src/*.js in name order into one page. --site writes ../../mars-wars-base/index.html
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {createRequire} from 'module';
const here=path.dirname(fileURLToPath(import.meta.url)),src=here+'/src/';
const parts=fs.readdirSync(src).filter(f=>f.endsWith('.js')).sort();
let js='(()=>{'+parts.map(f=>fs.readFileSync(src+f,'utf8')).join('\n')+'\n})();\n';
let es;for(const p of [here+'/','/home/claude/rt/','/opt/npm-tools/'])try{es=createRequire(p)('esbuild');break}catch{}
if(es)js=es.transformSync(js,{minifyWhitespace:true,charset:'utf8',legalComments:'none'}).code;
else{new Function(js);console.warn('esbuild not found: page left unminified')}
const page=fs.readFileSync(src+'head.html','utf8')+js+'</script>\n</body>\n</html>\n';
const out=process.argv.includes('--site')?here+'/../../mars-wars-base/index.html':here+'/dist/index.html';
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,page);console.log(out,(page.length/1e6).toFixed(2)+' MB');

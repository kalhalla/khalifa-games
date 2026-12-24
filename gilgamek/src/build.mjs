// Bundles src/ into one self-contained page per game: model, fonts and Three.js are embedded.
import {build} from 'esbuild'
import fs from 'node:fs'
const b64=f=>fs.readFileSync(f).toString('base64')
const font=(pkg,file,family,weight,style)=>`@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};font-display:swap;src:url(data:font/woff2;base64,${b64(`node_modules/@fontsource/${pkg}/files/${file}.woff2`)}) format('woff2')}`
const fonts=[font('barlow-condensed','barlow-condensed-latin-700-normal','Barlow Condensed',700,'normal'),font('barlow-condensed','barlow-condensed-latin-800-normal','Barlow Condensed',800,'normal'),
 font('barlow-condensed','barlow-condensed-latin-800-italic','Barlow Condensed',800,'italic'),font('dm-sans','dm-sans-latin-400-normal','DM Sans',400,'normal'),font('dm-sans','dm-sans-latin-700-normal','DM Sans',700,'normal')].join('\n')
const glb=b64('assets/M34.glb'),licence=fs.readFileSync('THREE-LICENSE.txt','utf8')
// Mars Wars: the packed Mars Fleet (tools/fleet-pack.mjs), the astronaut's poses (tools/marine-poses.mjs) and NASA's Mars map (tools/mars-map.py)
const duelData=()=>'window.FLEETP='+fs.readFileSync('assets/fleet-pack.json','utf8')+';window.FLEETB="'+b64('assets/fleet.bin')+'";window.POSES='+fs.readFileSync('assets/marine-poses.json','utf8')+';window.MARS=["data:image/jpeg;base64,'+b64('assets/mars-color.jpg')+'","data:image/jpeg;base64,'+b64('assets/mars-relief.jpg')+'"];'
fs.mkdirSync('dist',{recursive:true})
for(const [entry,html,css,out] of [['src/main.mjs','src/main.html','src/style.css','dist/index.html'],['src/front/main.mjs','src/front/main.html','src/front/style.css','dist/front.html'],['src/duel/main.mjs','src/duel/main.html','src/duel/style.css','dist/duel.html']]){
 if(!fs.existsSync(entry)||process.argv[2]&&!out.includes(process.argv[2]))continue
 const r=await build({entryPoints:[entry],bundle:true,write:false,minify:true,format:'iife',target:'es2020',legalComments:'none'})
 const page=fs.readFileSync(html,'utf8')
  .replace('<!--STYLE-->',()=>'<style>\n'+fonts+'\n'+fs.readFileSync(css,'utf8')+'</style>')
  .replace('<!--APP-->',()=>'<script>/* '+licence+'*/\n'+(out.includes('duel')?duelData():'window.GLB="'+glb+'";'+(out.includes('front')?'window.LOD='+fs.readFileSync('assets/M34-lod.json','utf8')+';':''))+'\n'+r.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
 fs.writeFileSync(out,page);console.log(out,(page.length/1048576).toFixed(2)+' MB')
}

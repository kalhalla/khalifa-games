import {build} from 'esbuild'
import fs from 'node:fs'
let input=process.argv[2]||'battle'
let bin=fs.readFileSync('out/Gilgamek-M34.glb').toString('base64')
let r=await build({entryPoints:[input+'.mjs'],bundle:true,write:false,minify:true,format:'iife',target:'es2020',legalComments:'none'})
let html=fs.readFileSync(input+'.html','utf8').replace('<!--APP-->',()=>'<script>/* '+fs.readFileSync('THREE-LICENSE.txt','utf8')+'*/\nwindow.TRACK="data:audio/mp4;base64,'+fs.readFileSync('test/score.m4a').toString('base64')+'";window.GLB="'+bin+'";\n'+r.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
fs.writeFileSync('out/'+(input=='battle'?'Gilgamek-Uruk':input)+'.html',html)

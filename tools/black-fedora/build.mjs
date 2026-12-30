// Bundles src/ into one self-contained page: Three.js, the model and the fonts are embedded. node build.mjs [--dev]
import {build} from 'esbuild'
import fs from 'node:fs'
const b64=f=>fs.readFileSync(f).toString('base64'),font=(f,fam,w)=>`@font-face{font-family:'${fam}';font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${b64('node_modules/@fontsource/'+f+'.woff2')}) format('woff2')}`
const fonts=[font('jost/files/jost-latin-500-normal','Jost',500),font('jost/files/jost-latin-800-normal','Jost',800),font('yesteryear/files/yesteryear-latin-400-normal','Yesteryear',400)].join('\n')
const r=await build({entryPoints:[process.argv[2]||'src/main.js'],bundle:true,write:false,minify:true,format:'iife',target:'es2020',legalComments:'none'})
const page=fs.readFileSync('src/page.html','utf8').replace('/*FONTS*/',()=>fonts).replace('<!--APP-->',()=>`<script>/* Three.js r160, MIT licence, (c) 2010-2023 three.js authors */\nwindow.MAN="${b64('assets/fedora-man.glb')}";\n${r.outputFiles[0].text.replaceAll('</script','<\\/script')}</script>`)
const out=process.argv[3]||'../../black-fedora/index.html';fs.writeFileSync(out,page);console.log(out,(page.length/1048576).toFixed(2)+' MB')

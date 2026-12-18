// Reuse the actual encounter and camera functions in a headless glTF export.
import fs from 'node:fs'
let base=fs.readFileSync('battle.mjs','utf8')
base=base.replace(/const capture=.*?PI=Math.PI/,'const capture=true, PI=Math.PI')
base=base.slice(0,base.indexOf('const renderer'))+`
const world=new T.Scene(),cam=new T.PerspectiveCamera(40,16/9,.28,370),mars=new T.Group()
let metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.135,roughness:.74})
const paper={paint(){let mat=metal.clone();mat.uniforms={hit:{value:0}};return mat},sand:new T.MeshStandardMaterial({vertexColors:true,roughness:1}),rock:new T.MeshStandardMaterial({vertexColors:true,roughness:.97})}
world.add(mars);land(mars,paper)
`+base.slice(base.indexOf('const gltf='),base.indexOf('function resize()'))
base+=fs.readFileSync('bake-code.txt','utf8')
fs.writeFileSync('scene-compiler.tmp.mjs',base)
try{await import('./scene-compiler.tmp.mjs')}finally{fs.unlinkSync('scene-compiler.tmp.mjs')}

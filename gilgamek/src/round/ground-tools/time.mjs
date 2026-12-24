import {createRequire} from 'node:module'
const root='/home/claude/round/ground/'
const T=await import(root+'node_modules/three/build/three.module.js')
const {useLayout,LAYOUTS,MESAS}=await import(root+'src/duel/sim.mjs'),{buildTerrain}=await import(root+'src/duel/terrain.mjs')
const mat=new T.MeshBasicMaterial(),o=[]
for(let k=0;k<6;k++){let b=1e9;for(let i=0;i<4;i++){const t=performance.now();useLayout(k);const g=buildTerrain(mat,LAYOUTS[k].place);b=Math.min(b,performance.now()-t);g.dispose()}o.push(b.toFixed(0))}
console.log('terrain ms',o.join(' '),'circles',LAYOUTS.map(l=>l.mesas.length).join(' '),'structures',LAYOUTS.map(l=>l.place.build.length).join(' '))

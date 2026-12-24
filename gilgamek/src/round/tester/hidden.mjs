// How many living units a building or a cliff hides from the game's camera. No browser: it builds the copy's own models in Node and casts rays
// from each unit's chest and head to the camera (portrait, looking at the fight). A unit counts as hidden when both are covered.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const [copy,out]=process.argv.slice(2),imp=f=>import(pathToFileURL(path.join(copy,'src/duel',f)).href),R={done:false,places:[]},save=()=>fs.writeFileSync(path.join(out,'hidden.json'),JSON.stringify(R,null,1));save()
const T=await import(pathToFileURL(fs.realpathSync(path.join(copy,'node_modules/three/build/three.module.js'))).href)
const S=await imp('sim.mjs'),{createKit}=await imp('structures.mjs'),G=await imp('terrain.mjs'),{REGIONS,regionPlan,regionPicks}=await imp('regions.mjs'),{F,TYPES,LAYOUTS}=S,{sin,cos,PI}=Math
const mat=new T.MeshBasicMaterial({side:T.DoubleSide}),PITCH=.92,ray=new T.Raycaster(),FW=(x,y,h)=>new T.Vector3(-y,G.groundAt(-y,-x)+h,-x)
for(let k=0;k<LAYOUTS.length;k++){
 const r=Math.max(0,REGIONS.findIndex(q=>q.place===k)),s=S.createBattle({seed:1000+r*7919,plan:regionPlan(r),auto:true,layout:k,def:regionPicks(r)}),L=LAYOUTS[k],sg=L.flip?-1:1,kit=createKit(311+k*7919),land=G.buildTerrain(mat,L.place);land.updateMatrixWorld(true)
 const box=L.place.build.map(([kd,x,y,rot],i)=>{const m=new T.Mesh(kit.make(kd,i*37+k*1009+5),mat),a=rot*sg*PI/180;m.matrixAutoUpdate=false;m.matrix.makeBasis(new T.Vector3(-sin(a),0,-cos(a)),new T.Vector3(0,1,0),new T.Vector3(cos(a),0,-sin(a))).setPosition(FW(x,y*sg,0));m.updateMatrixWorld(true);return m})
 const q={k,name:REGIONS[r].name,looks:[]};R.places.push(q);const by={}
 for(const t of [20,35,50,70]){while(s.time<t&&!s.result)S.step(s);let x=0,y=0,n=0;for(const b of s.shots){x+=b.x1;y+=b.y1;n++}if(!n)for(const c of s.cohorts)if(c.alive){x+=c.mx;y+=c.my;n++}
  const at=FW(x/n,y/n,0),d=150,cam=at.clone().add(new T.Vector3(0,sin(PITCH)*d,cos(PITCH)*d)),up=box.filter((m,i)=>!s.works||s.works[i].alive);let all=0,hid=0,cliff=0
  for(const u of s.units){if(!u.alive||Math.abs(u.x-x/n)>75||Math.abs(u.y-y/n)>42)continue;all++;const Ty=TYPES[u.type],h=Ty.marine?3:(Ty.air||0)+(Ty.h||4);let cov=0,who=null
   for(const f of [.5,.95]){const p=FW(u.x,u.y,h*f),v=cam.clone().sub(p);ray.set(p,v.clone().normalize());ray.near=.3;ray.far=v.length();const hb=ray.intersectObjects(up,false)[0];if(hb){cov++;who??=L.place.build[box.indexOf(hb.object)][0]}else if(ray.intersectObject(land,true)[0]){cov++;who??='cliff'}else break}
   if(cov===2){hid++;if(who==='cliff')cliff++;by[who]=(by[who]||0)+1}}
  q.looks.push({t:+s.time.toFixed(0),all,hid,cliff});if(s.result)break}
 q.by=by;save();console.log(q.name,JSON.stringify(q.looks),JSON.stringify(by))}
R.done=true;save()

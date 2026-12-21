// Packs the 48 Mars Fleet models (assets/fleet/*.glb) into assets/fleet.bin + fleet-pack.json:
// welded vertices (int16 position, part, palette colour), and each rigid part's movement sampled from the Move and Action clips.
import fs from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
globalThis.self=globalThis;globalThis.ProgressEvent=class{}
const D='assets/fleet/',list=JSON.parse(fs.readFileSync(D+'fleet.json')),NM=16,NA=12,bufs=[];let off=0
const put=ta=>{const b=Buffer.from(ta.buffer,ta.byteOffset,ta.byteLength),pad=(4-off%4)%4;if(pad){bufs.push(Buffer.alloc(pad));off+=pad}const o=off;bufs.push(b);off+=b.length;return o}
const pal=[],palIx=new Map(),out=[]
for(const L of list){
 const raw=fs.readFileSync(D+L.path.split('/').pop()),g=await new Promise((ok,no)=>new GLTFLoader().parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'',ok,no))
 const root=g.scene,parts=[];root.updateMatrixWorld(true);root.traverse(o=>{if(o.isMesh)parts.push(o)})
 const mixer=new T.AnimationMixer(root),pose=(n,t)=>{mixer.stopAllAction();const c=g.animations.find(a=>a.name===n);mixer.clipAction(c).play();mixer.setTime(t*c.duration*.99999);root.updateMatrixWorld(true)}
 // geometry, in each part's own space
 let m=0;for(const o of parts){const p=o.geometry.attributes.position;for(let i=0;i<p.count*3;i++)m=Math.max(m,Math.abs(p.array[i]))}
 const pos=[],meta=[],idx=[],q=32000/m
 parts.forEach((o,k)=>{const p=o.geometry.attributes.position,c=o.geometry.attributes.color,seen=new Map(),ix=o.geometry.index,n=ix?ix.count:p.count
  for(let a=0;a<n;a++){const i=ix?ix.getX(a):a,rgb=[c.getX(i),c.getY(i),c.getZ(i)].map(v=>Math.round(v*255)),ck=rgb.join()
   if(!palIx.has(ck)){palIx.set(ck,pal.length);pal.push(rgb)}
   const v=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*q)),key=v.join()+'|'+ck
   if(!seen.has(key)){seen.set(key,pos.length/3);pos.push(...v);meta.push(k,palIx.get(ck))}
   idx.push(seen.get(key))}})
 if(pos.length/3>65535)throw Error('too many vertices')
 // movement
 const fr=[];let mp=0;const P=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3(),snap=()=>parts.map(o=>{o.matrixWorld.decompose(P,Q,S);mp=Math.max(mp,Math.abs(P.x),Math.abs(P.y),Math.abs(P.z));return [Q.x,Q.y,Q.z,Q.w,P.x,P.y,P.z,(S.x+S.y+S.z)/3]})
 pose('Idle',0);const box=new T.Box3().setFromObject(root),rest=snap(),scale=rest.map(r=>r[7]);fr.push(rest)
 let aim=null;root.traverse(o=>{if(!aim&&/^(Torso|Slew)_/.test(o.name))aim=o});const ap=aim?aim.getWorldPosition(new T.Vector3()).toArray():null
 const under=parts.map(o=>{for(let p=o;p;p=p.parent)if(p===aim)return 1;return 0})
 for(let i=0;i<NM;i++){pose('Move',i/NM);fr.push(snap())}
 for(let i=0;i<NA;i++){pose('Action',i/NA);fr.push(snap())}
 const mv=new Int16Array(fr.length*parts.length*7);let w=0;for(const f of fr)for(const r of f){for(let i=0;i<4;i++)mv[w++]=Math.round(r[i]*32000);for(let i=4;i<7;i++)mv[w++]=Math.round(r[i]/mp*32000)}
 out.push({id:L.id,name:L.name,type:L.type,role:L.role,tool:L.tool,scale:L.scale,q:1/q,mp:mp/32000,nv:pos.length/3,ni:idx.length,parts:parts.map(o=>o.name.replace(/_\d+$/,'')),ps:scale.map(v=>+v.toFixed(4)),under,ap:ap&&ap.map(v=>+v.toFixed(3)),
  lo:box.min.toArray().map(v=>+v.toFixed(2)),hi:box.max.toArray().map(v=>+v.toFixed(2)),pos:put(new Int16Array(pos)),meta:put(new Uint8Array(meta)),idx:put(new Uint16Array(idx)),mv:put(mv)})
}
if(pal.length>255)throw Error('palette '+pal.length)
fs.writeFileSync('assets/fleet.bin',Buffer.concat(bufs));fs.writeFileSync('assets/fleet-pack.json',JSON.stringify({pal,NM,NA,units:out}))
console.log(out.length,'vehicles',pal.length,'colours',(off/1048576).toFixed(2)+' MB; max parts',Math.max(...out.map(o=>o.parts.length)))
console.log(pal.map(c=>c.join()).join(' | '))

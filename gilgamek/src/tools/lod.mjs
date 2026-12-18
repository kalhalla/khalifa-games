// Builds a light version of the M-34 for the strategy test, where hundreds are on screen at once.
// Each rigid part is welded by position, simplified, then flat-shaded again with the original paint.
import fs from 'node:fs'
import {MeshoptSimplifier as S} from 'meshoptimizer'
await S.ready
const ratio=+(process.argv[2]||.07),buf=fs.readFileSync('assets/M34.glb'),jl=buf.readUInt32LE(12),j=JSON.parse(buf.slice(20,20+jl).toString()),bin=buf.slice(20+jl+8)
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],off=(v.byteOffset||0)+(a.byteOffset||0)
 const Ty={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}[a.componentType],stride=v.byteStride||n*Ty.BYTES_PER_ELEMENT,out=new Ty(a.count*n)
 for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){const o=off+k*stride+c*Ty.BYTES_PER_ELEMENT;out[k*n+c]=Ty===Float32Array?bin.readFloatLE(o):Ty===Uint16Array?bin.readUInt16LE(o):Ty===Uint32Array?bin.readUInt32LE(o):bin.readUInt8(o)}
 return {data:out,n,norm:a.normalized,type:a.componentType}}
const parts=[];let before=0,after=0
for(const node of j.nodes){if(node.mesh==null)continue
 const pr=j.meshes[node.mesh].primitives[0],P=acc(pr.attributes.POSITION).data,N=acc(pr.attributes.NORMAL).data,Cc=acc(pr.attributes.COLOR_0),I=acc(pr.indices).data
 const cn=Cc.n,cs=Cc.type===5126?255:Cc.type===5123?255/65535:1
 const map=new Map(),remap=new Uint32Array(P.length/3),wp=[],members=[]
 for(let i=0;i<P.length/3;i++){const k=Math.round(P[i*3]*2000)+'/'+Math.round(P[i*3+1]*2000)+'/'+Math.round(P[i*3+2]*2000)
  let w=map.get(k);if(w==null){w=wp.length/3;map.set(k,w);wp.push(P[i*3],P[i*3+1],P[i*3+2]);members.push([])}
  remap[i]=w;members[w].push(i)}
 const wi=new Uint32Array(I.length);for(let i=0;i<I.length;i++)wi[i]=remap[I[i]]
 const target=Math.max(36,Math.floor(I.length*ratio/3)*3)
 let [out]=S.simplify(wi,new Float32Array(wp),3,target,.08)
 if(out.length>target*1.6&&S.simplifySloppy)[out]=S.simplifySloppy(wi,new Float32Array(wp),3,null,target,.2)
 const pos=[],col=[]
 for(let t=0;t<out.length;t+=3){
  const a=[out[t],out[t+1],out[t+2]],v=a.map(w=>[wp[w*3],wp[w*3+1],wp[w*3+2]])
  const e1=[v[1][0]-v[0][0],v[1][1]-v[0][1],v[1][2]-v[0][2]],e2=[v[2][0]-v[0][0],v[2][1]-v[0][1],v[2][2]-v[0][2]]
  let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const l=Math.hypot(...n);if(l<1e-9)continue;n=n.map(x=>x/l)
  // paint: the original vertex at these positions whose normal agrees best with the new face
  let best=-2,c=[200,170,120]
  for(const w of a)for(const i of members[w]){const d=N[i*3]*n[0]+N[i*3+1]*n[1]+N[i*3+2]*n[2];if(d>best){best=d;c=[Cc.data[i*cn]*cs,Cc.data[i*cn+1]*cs,Cc.data[i*cn+2]*cs]}}
  for(const q of v){pos.push(...q);col.push(...c)}
 }
 before+=I.length/3;after+=pos.length/9
 parts.push({name:node.name,pos:Buffer.from(new Float32Array(pos).buffer).toString('base64'),col:Buffer.from(new Uint8Array(col.map(Math.round)).buffer).toString('base64'),tris:pos.length/9})
}
fs.writeFileSync('assets/M34-lod.json',JSON.stringify({parts}))
console.log('triangles',before,'->',after,parts.map(p=>p.name+':'+p.tris).join(' '),'sloppy',!!S.simplifySloppy,(fs.statSync('assets/M34-lod.json').size/1024|0)+' KB')

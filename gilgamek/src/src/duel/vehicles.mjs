// Draws the Mars Fleet. The 48 models arrive packed (tools/fleet-pack.mjs); a vehicle's geometry is unpacked the first time it is
// needed. Each vehicle on the field is one skinned mesh whose rigid parts are bones, so it costs one draw call however many parts it
// has, and a dead one can be blown apart by moving the bones.
import * as T from 'three'
const {sin,cos,min,max,floor}=Math
const ACCENT=new Set([6,9,10,11,12,13,14,15]),CREAM=new Set([2,5])
const PAINT=[{accent:[.05,.5,.43],cream:null},{accent:[.72,.055,.03],cream:.74}]
export function openFleet(pack,buffer){
 const cache=new Map(),anim=new Map()
 const geometry=(i,team)=>{
  const key=i+':'+team;if(cache.has(key))return cache.get(key)
  const U=pack.units[i],pos=new Int16Array(buffer,U.pos,U.nv*3),meta=new Uint8Array(buffer,U.meta,U.nv*2),ix=new Uint16Array(buffer,U.idx,U.ni)
  const p=new Float32Array(U.ni*3),c=new Float32Array(U.ni*3),si=new Float32Array(U.ni*4),sw=new Float32Array(U.ni*4),paint=PAINT[team]
  for(let a=0;a<U.ni;a++){const v=ix[a],k=meta[v*2],ci=meta[v*2+1];let rgb=pack.pal[ci].map(x=>x/255)
   if(paint){if(ACCENT.has(ci))rgb=paint.accent;else if(paint.cream&&CREAM.has(ci))rgb=[rgb[0]*paint.cream,rgb[1]*paint.cream*.9,rgb[2]*paint.cream*.84]}
   p[a*3]=pos[v*3]*U.q;p[a*3+1]=pos[v*3+1]*U.q;p[a*3+2]=pos[v*3+2]*U.q;c.set(rgb,a*3);si[a*4]=k;sw[a*4]=1}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));g.computeVertexNormals()
  cache.set(key,g);return g}
 const mesh=(i,team,mat)=>{const U=pack.units[i],bones=U.parts.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;return b}),m=new T.SkinnedMesh(geometry(i,team),mat);m.bind(new T.Skeleton(bones,bones.map(()=>new T.Matrix4())),new T.Matrix4());m.frustumCulled=false;m.layers.enable(1);return m}
 const qa=new T.Quaternion(),qb=new T.Quaternion(),pa=new T.Vector3(),pb=new T.Vector3(),sc=new T.Vector3(),qy=new T.Quaternion(),Y=new T.Vector3(0,1,0)
 // one part's place in the vehicle's own space. clip 0 rest, 1 Move, 2 Action; ph 0-1 through the clip; yaw turns the turret or torso
 const part=(i,k,clip,ph,yaw,out)=>{
  const U=pack.units[i],n=U.parts.length;if(!anim.has(i))anim.set(i,new Int16Array(buffer,U.mv,(1+pack.NM+pack.NA)*n*7));const A=anim.get(i)
  const N=clip===1?pack.NM:pack.NA,s=clip===1?1:1+pack.NM,f=(((ph%1)+1)%1)*N,f0=clip?s+floor(f)%N:0,f1=clip?s+(floor(f)+1)%N:0,t=clip?f-floor(f):0,o=(f0*n+k)*7,w=(f1*n+k)*7
  qa.set(A[o],A[o+1],A[o+2],A[o+3]).normalize();pa.set(A[o+4],A[o+5],A[o+6]).multiplyScalar(U.mp)
  if(t>0){qb.set(A[w],A[w+1],A[w+2],A[w+3]).normalize();qa.slerp(qb,t);pb.set(A[w+4],A[w+5],A[w+6]).multiplyScalar(U.mp);pa.lerp(pb,t)}
  if(yaw&&U.under[k]&&U.ap){qy.setFromAxisAngle(Y,yaw);qa.premultiply(qy);const x=pa.x-U.ap[0],z=pa.z-U.ap[2],c=cos(yaw),q=sin(yaw);pa.x=U.ap[0]+x*c+z*q;pa.z=U.ap[2]-x*q+z*c}
  return out.compose(pa,qa,sc.setScalar(U.ps[k]))}
 return {units:pack.units,mesh,part}
}
// a pool of vehicles for the battlefield
export function createVehicles(world,paper,fleet){
 let pool=[],used=0;const L=new T.Matrix4()
 return {fleet,
  begin(){used=0;for(const v of pool)v.busy=false},
  // place(k, matrix) may move a part on its own, which is how wrecks come apart
  put(i,team,M,{moving,phase,action,yaw,tone,flash,place}){
   let v=pool.find(v=>!v.busy&&v.i===i&&v.team===team)
   if(!v){const mat=paper.paint();mat.uniforms.uTone={value:new T.Vector4(1,1,1,0)};v={i,team,mat,mesh:fleet.mesh(i,team,mat)};world.add(v.mesh);pool.push(v)}
   v.busy=true;v.mesh.visible=true;v.mat.uniforms.uTone.value.set(tone[0],tone[1],tone[2],flash)
   const U=fleet.units[i],b=v.mesh.skeleton.bones
   for(let k=0;k<b.length;k++){const act=action>=0&&(U.under[k]||!moving);fleet.part(i,k,act?2:moving?1:0,act?action:phase,yaw,L);const W=b[k].matrixWorld;W.multiplyMatrices(M,L);if(place)place(k,W)}},
  end(){for(const v of pool)if(!v.busy)v.mesh.visible=false},
  // a new battle has other vehicles: let go of the ones not on the field
  clear(){for(const v of pool){world.remove(v.mesh);v.mesh.skeleton.dispose();v.mat.dispose()}pool=[]}}
}

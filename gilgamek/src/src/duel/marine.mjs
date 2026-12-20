// Mars marines, made from Khal's rigged astronaut. The model is posed once per frame of a few clips and
// baked to plain geometry, so a squad is drawn as instances with no skinning: at most one draw call per pose.
// What makes him a marine: armour plates in the team's colour, shoulder guards, a pack, and a large rifle
// that both hands are moved onto in every pose.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const SUIT=[.8,.77,.7],PLATE=[.62,.33,.11],DARK=[.045,.045,.06],GREY=[.2,.19,.21],VISOR=[.02,.03,.05],GLOW=[.9,.6,.2]
export const NRUN=8,IDLE=0,CROUCH=1,RUN=2
export function createMarines(world,mat,glbBuffer,{max=48,height=3.3}={}){
 const frames=[]
 const api={ready:false,height,
  begin(){for(const f of frames)f.n=0},
  put(M,frame,r,g,b,flash){const f=frames[frame];if(!f||f.n>=max)return;M.toArray(f.mesh.instanceMatrix.array,f.n*16);const a=f.tone.array,k=f.n*4;a[k]=r;a[k+1]=g;a[k+2]=b;a[k+3]=flash;f.n++},
  end(){for(const f of frames){f.mesh.count=f.n;f.mesh.instanceMatrix.needsUpdate=true;f.tone.needsUpdate=true}}}
 new GLTFLoader().parse(glbBuffer,'',g=>{
  const root=g.scene;let sk=null;root.traverse(o=>{if(o.isSkinnedMesh)sk=o})
  const bone=n=>sk.skeleton.bones.find(b=>b.name===n),wp=n=>bone(n).getWorldPosition(V())
  const mixer=new T.AnimationMixer(root),clip=n=>g.animations.find(a=>a.name===n)
  const pose=(name,t)=>{mixer.stopAllAction();const c=clip(name);if(c){mixer.clipAction(c).reset().play();mixer.setTime(t)}root.updateMatrixWorld(true)}
  // which way he faces and how big he is, from the idle pose
  pose('Idle_Breath',0)
  const up=V(0,1,0),fwd=wp('LeftToeBase').sub(wp('LeftFoot')).add(wp('RightToeBase').sub(wp('RightFoot')));fwd.y=0;fwd.normalize()
  const right=V().crossVectors(fwd,up).normalize();if(right.dot(wp('RightArm').sub(wp('LeftArm')))<0)right.negate()
  const A=wp('RightArm').distanceTo(wp('RightForeArm'))+wp('RightForeArm').distanceTo(wp('RightHand'))
  const src=sk.geometry,pos=src.attributes.position,nv=pos.count,si=src.attributes.skinIndex,sw=src.attributes.skinWeight
  // paint by the bone that owns each vertex
  const col=new Float32Array(nv*3),v=V(),head=new T.Box3()
  const owner=i=>{let b=0,w=-1;for(const [j,k] of [[si.getX(i),sw.getX(i)],[si.getY(i),sw.getY(i)],[si.getZ(i),sw.getZ(i)],[si.getW(i),sw.getW(i)]])if(k>w){w=k;b=j}return sk.skeleton.bones[b].name}
  const world0=new Float32Array(nv*3),names=[]
  for(let i=0;i<nv;i++){v.fromBufferAttribute(pos,i);sk.applyBoneTransform(i,v);v.applyMatrix4(sk.matrixWorld);world0.set([v.x,v.y,v.z],i*3);names.push(owner(i));if(/Head/.test(names[i]))head.expandByPoint(v)}
  const hc=head.getCenter(V()),hs=head.getSize(V())
  for(let i=0;i<nv;i++){
   const n=names[i];let c=SUIT
   if(/Hand|Thumb|Index/.test(n))c=GREY;else if(/Foot|Toe/.test(n))c=GREY
   else if(/^(Left|Right)(Leg|ForeArm)$/.test(n))c=PLATE
   else if(/Head/.test(n)){v.set(world0[i*3],world0[i*3+1],world0[i*3+2]).sub(hc);const f=v.dot(fwd)/(hs.length()*.5),h=v.y/(hs.y*.5);if(f>.28&&h>-.45&&h<.5)c=VISOR}
   col.set(c,i*3)}
  // move an arm so its hand lands on a point: two bones, elbow kept low and out
  const Qa=new T.Quaternion(),Qb=new T.Quaternion(),Qp=new T.Quaternion()
  const swing=(b,from,to)=>{Qa.setFromUnitVectors(from.clone().normalize(),to.clone().normalize());b.getWorldQuaternion(Qb);b.parent.getWorldQuaternion(Qp);b.quaternion.copy(Qp.invert().multiply(Qa.multiply(Qb)));root.updateMatrixWorld(true)}
  const reach=(side,target,sgn)=>{
   const S=wp(side+'Arm'),E=wp(side+'ForeArm'),H=wp(side+'Hand'),l1=S.distanceTo(E),l2=E.distanceTo(H)
   const to=target.clone().sub(S),d=Math.min(to.length(),(l1+l2)*.985),dir=to.normalize(),a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a))
   const pole=up.clone().multiplyScalar(-.8).addScaledVector(right,sgn*.6);pole.addScaledVector(dir,-pole.dot(dir)).normalize()
   const elbow=S.clone().addScaledVector(dir,a).addScaledVector(pole,h),hand=S.clone().addScaledVector(dir,d)
   swing(bone(side+'Arm'),E.clone().sub(S),elbow.clone().sub(S))
   const E2=wp(side+'ForeArm');swing(bone(side+'ForeArm'),wp(side+'Hand').sub(E2),hand.clone().sub(E2))
   return hand}
  // rigid extras, built at the size of his arm and placed in the pose's own space
  const tint=(geo,c)=>{geo=geo.toNonIndexed();geo.deleteAttribute('uv');geo.deleteAttribute('normal');const a=new Float32Array(geo.attributes.position.count*3);for(let i=0;i<a.length;i+=3)a.set(c,i);geo.setAttribute('color',new T.BufferAttribute(a,3));return geo}
  const box=(w,h,d,c,x=0,y=0,z=0)=>tint(new T.BoxGeometry(w*A,h*A,d*A).translate(x*A,y*A,z*A),c)
  // the rifle lies along +z from the grip: stock behind, long barrel ahead
  const rifle=mergeGeometries([box(.17,.26,.85,DARK,0,.02,.22),box(.14,.27,.42,DARK,0,-.04,-.4),box(.1,.1,1.0,GREY,0,.06,1.1),box(.15,.15,.24,DARK,0,.06,1.66),
   box(.11,.34,.17,GREY,0,-.26,.34),box(.1,.11,.4,GREY,0,.21,.14),box(.07,.07,.34,GLOW,0,.06,.82)])
  const chestG=()=>mergeGeometries([box(.72,.52,.3,PLATE,0,.02,.16),box(.3,.14,.06,GLOW,0,.08,.33),box(.62,.72,.34,PLATE,0,.08,-.3),box(.4,.2,.3,DARK,0,.52,-.3),box(.12,.4,.12,GREY,.22,.7,-.3)])
  const padG=()=>tint(new T.SphereGeometry(.27*A,7,5).scale(1.05,.8,1.15),PLATE)
  const lx=V().crossVectors(up,fwd).normalize(),basis=new T.Matrix4().makeBasis(lx,up,fwd),place=(geo,p,m=basis)=>{const M=m.clone().setPosition(p);return geo.clone().applyMatrix4(M)}
  const raw=[]
  const bake=(name,t)=>{
   pose(name,t)
   const C=wp('Spine2'),grip=reach('Right',C.clone().addScaledVector(fwd,.42*A).addScaledVector(right,.26*A).addScaledVector(up,-.3*A),1)
   const fore=reach('Left',C.clone().addScaledVector(fwd,.78*A).addScaledVector(right,.04*A).addScaledVector(up,-.16*A),-1)
   const p=new Float32Array(nv*3)
   for(let i=0;i<nv;i++){v.fromBufferAttribute(pos,i);sk.applyBoneTransform(i,v);v.applyMatrix4(sk.matrixWorld);p[i*3]=v.x;p[i*3+1]=v.y;p[i*3+2]=v.z}
   let body=new T.BufferGeometry();body.setAttribute('position',new T.BufferAttribute(p,3));body.setAttribute('color',new T.BufferAttribute(col,3));body.setIndex(src.index);body=body.toNonIndexed()
   const aim=fore.clone().sub(grip).normalize(),ax=V().crossVectors(up,aim).normalize(),ay=V().crossVectors(aim,ax)
   const parts=[body,place(rifle,grip,new T.Matrix4().makeBasis(ax,ay,aim)),place(chestG(),C),
    place(padG(),wp('LeftArm').addScaledVector(up,.1*A).addScaledVector(right,-.08*A)),place(padG(),wp('RightArm').addScaledVector(up,.1*A).addScaledVector(right,.08*A))]
   const hips=wp('Hips');raw.push({geo:mergeGeometries(parts),hips})
  }
  bake('Idle_Breath',0);bake('Crouch_Loop',0)
  const run=clip('Run_Loop');for(let i=0;i<NRUN;i++)bake('Run_Loop',(run?run.duration:1)*i/NRUN)
  // stand him on the ground at the origin, facing +z like the Meks, at marine height
  raw[0].geo.computeBoundingBox();const bb=raw[0].geo.boundingBox,k=height/(bb.max.y-bb.min.y),turn=basis.clone().invert()
  for(const {geo,hips} of raw){
   const h=hips.clone();h.y=bb.min.y
   geo.translate(-h.x,-h.y,-h.z).applyMatrix4(turn).scale(k,k,k);geo.computeVertexNormals()
   const tone=new T.InstancedBufferAttribute(new Float32Array(max*4),4);tone.setUsage(T.DynamicDrawUsage);geo.setAttribute('tone',tone)
   const mesh=new T.InstancedMesh(geo,mat,max);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.layers.enable(1);mesh.count=0;mesh.name='Marines_'+frames.length;world.add(mesh)
   frames.push({mesh,tone,n:0})}
  api.ready=true
 })
 return api
}

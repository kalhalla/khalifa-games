// Mars marines as astronauts: a white pressure suit built round the joints of Khal's rigged astronaut (assets/marine-poses.json,
// made by tools/marine-poses.mjs). Bubble helmet with a gold visor and lamps, life-support pack, chest controls, ribbed joints,
// gloves, treaded boots, squad-colour bands, and a large rifle held in both hands. One mesh a pose, drawn as instances.
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),UP=V(0,1,0)
const SUIT=[.86,.85,.82],FOLD=[.5,.49,.49],BAND=[.9,.42,.14],DARK=[.03,.03,.04],GREY=[.2,.2,.23],METAL=[.42,.42,.45],GOLD=[.95,.66,.17],SHINE=[1,.93,.68],PACK=[.72,.71,.69],SOLE=[.12,.12,.14],LAMP=[.98,.97,.9],RED=[.7,.05,.04],BLUE=[.06,.25,.6]
export const NRUN=10,IDLE=0,CROUCH=1,AIM=2,RUN=3
export function marineGeometries(poses,height=1){
 const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(typeof c==='function'?c(i,g.attributes.position):c,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
 const box=(w,h,d,c,x=0,y=0,z=0)=>paint(new T.BoxGeometry(w,h,d).translate(x,y,z),c),ball=(r,c,sx=1,sy=1,sz=1,a=9,b=7)=>paint(new T.SphereGeometry(r,a,b).scale(sx,sy,sz),c)
 const frame=(p,x,y,z)=>new T.Matrix4().makeBasis(x,y,z).setPosition(p)
 return [poses.idle,poses.crouch,{...poses.idle,aim:1},...poses.run].map((J,k)=>{
  const list=[],p=n=>V(...J[n]),add=(g,m)=>list.push(m?g.applyMatrix4(m):g)
  // a padded limb between two joints: rows of [along 0-1, radius, colour], ribbed where the suit folds
  const limb=(a,b,rows,n=8)=>{const d=b.clone().sub(a),L=d.length(),pts=rows.map(([t,r])=>new T.Vector2(r,t*L)),g=new T.LatheGeometry(pts,n).toNonIndexed()
   const c=paint(g,(i,P)=>{const j=Math.floor(i/3)*3,y=(P.getY(j)+P.getY(j+1)+P.getY(j+2))/3/L;let q=rows[0][2];for(let r=0;r<rows.length-1;r++)if(y>=rows[r][0]-.001)q=rows[r][2];return q})
   c.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(UP,d.normalize())).setPosition(a));list.push(c)}
  const hips=p('Hips'),chest=p('Spine2'),neck=p('Neck'),spine=neck.clone().sub(hips).normalize(),across=p('LeftArm').sub(p('RightArm')).normalize(),front=V().crossVectors(across,spine).normalize(),side=V().crossVectors(spine,front).normalize()
  const body=at=>frame(at,side,spine,front),torso=hips.clone().lerp(neck,.62)
  // torso: hard upper shell, soft waist, hip block
  add(ball(.13,SUIT,1.08,1.02,.82,10,7),body(torso));add(ball(.115,SUIT,1.06,.78,.86,10,6),body(hips.clone().addScaledVector(spine,.0)))
  add(paint(new T.CylinderGeometry(.112,.112,.035,10,1,true),FOLD),body(hips.clone().lerp(neck,.27)));add(paint(new T.CylinderGeometry(.118,.118,.02,10,1,true),BAND),body(hips.clone().lerp(neck,.36)))
  // chest controls and straps
  add(mergeGeometries([box(.13,.085,.06,PACK,0,-.012,.115),box(.034,.022,.012,RED,-.036,.006,.148),box(.034,.022,.012,BLUE,.008,.006,.148),box(.02,.022,.012,GOLD,.044,.006,.148),box(.1,.016,.012,DARK,0,-.032,.148),
   box(.024,.2,.02,GREY,.082,.03,.092),box(.024,.2,.02,GREY,-.082,.03,.092)]),body(torso))
  // life-support pack: taller than the shoulders, with a squad-colour panel, vents, side tanks and an aerial
  add(mergeGeometries([box(.23,.29,.115,PACK,0,.05,-.165),box(.19,.06,.1,SUIT,0,.215,-.155),box(.15,.1,.012,BAND,0,.09,-.226),box(.15,.012,.014,GREY,0,-.005,-.227),box(.15,.012,.014,GREY,0,-.03,-.227),box(.15,.012,.014,GREY,0,-.055,-.227),
   paint(new T.CylinderGeometry(.03,.03,.22,7).translate(.128,.02,-.165),METAL),paint(new T.CylinderGeometry(.03,.03,.22,7).translate(-.128,.02,-.165),METAL),paint(new T.CylinderGeometry(.004,.006,.2,4).translate(.09,.33,-.17),DARK),ball(.012,RED,1,1,1,5,4).translate(.09,.43,-.17)]),body(torso))
  // helmet: looks where he looks, kept level
  const hd=p('Head').lerp(p('Head_end'),.44),hf=front.clone();hf.y*=.25;hf.normalize();const hx=V().crossVectors(UP,hf).normalize(),hy=V().crossVectors(hf,hx),head=frame(hd,hx,hy,hf)
  add(paint(new T.CylinderGeometry(.088,.096,.03,12),METAL),frame(neck.clone().addScaledVector(UP,.012),hx,hy,hf))
  add(ball(.122,SUIT,1,1.04,1,12,9),head.clone())
  const visor=new T.SphereGeometry(.118,12,8,Math.PI*.5-1.02,2.04,.86,1.12).scale(1.02,1.04,1.13);add(paint(visor.toNonIndexed(),(i,P)=>{const j=Math.floor(i/3)*3,y=(P.getY(j)+P.getY(j+1)+P.getY(j+2))/3,x=(P.getX(j)+P.getX(j+1)+P.getX(j+2))/3;return y>.028&&x>.012&&x<.07?SHINE:y<-.03?[.62,.34,.08]:GOLD}),head.clone())
  add(paint(new T.TorusGeometry(.1,.011,4,14).scale(1.02,.78,1).translate(0,.004,.066),SUIT),head.clone());add(box(.035,.03,.05,GREY,.118,.055,.03),head.clone());add(box(.035,.03,.05,GREY,-.118,.055,.03),head.clone());add(box(.026,.022,.012,LAMP,.118,.055,.06),head.clone());add(box(.026,.022,.012,LAMP,-.118,.055,.06),head.clone());add(box(.03,.016,.2,BAND,0,.124,0),head.clone())
  // arms brought on to the rifle: two bones each, elbows low and out
  const A=p('RightArm').distanceTo(p('RightForeArm'))+p('RightForeArm').distanceTo(p('RightHand')),run=k>=RUN
  const C=chest.clone(),up=J.aim?.3:run?-.02:.02,grip=C.clone().addScaledVector(front,.42*A).addScaledVector(side,-.24*A).addScaledVector(spine,(up-.12)*A),fore=C.clone().addScaledVector(front,.98*A).addScaledVector(side,(J.aim?-.06:.12)*A).addScaledVector(spine,(up+(J.aim?.06:run?.12:-.1))*A)
  const arm=(n,target,sg)=>{const S=p(n+'Arm').addScaledVector(side,sg*.012),l1=p(n+'Arm').distanceTo(p(n+'ForeArm')),l2=p(n+'ForeArm').distanceTo(p(n+'Hand'))*1.08,to=target.clone().sub(S),d=Math.min(to.length(),(l1+l2)*.985),dir=to.normalize(),a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a)),pole=UP.clone().multiplyScalar(-.8).addScaledVector(side,sg*.6);pole.addScaledVector(dir,-pole.dot(dir)).normalize()
   const E=S.clone().addScaledVector(dir,a).addScaledVector(pole,h),H=S.clone().addScaledVector(dir,d)
   add(ball(.066,SUIT,1,1,1,8,6).translate(S.x,S.y,S.z));limb(S,E,[[0,.05,SUIT],[.4,.054,BAND],[.62,.054,SUIT],[.82,.05,FOLD],[.9,.043,FOLD],[1,.046,FOLD]]);add(ball(.047,FOLD,1,1,1,7,5).translate(E.x,E.y,E.z))
   limb(E,H,[[0,.044,FOLD],[.14,.05,SUIT],[.68,.045,METAL],[.8,.047,METAL],[.84,.036,GREY],[1,.034,GREY]]);add(ball(.041,GREY,1,.95,1.15,7,5).translate(H.x,H.y,H.z));return H}
  const gh=arm('Right',grip,-1),fh=arm('Left',fore,1)
  {const aim=fh.clone().sub(gh).normalize(),ax=V().crossVectors(UP,aim).normalize(),ay=V().crossVectors(aim,ax),b=(w,h,d,c,x,y,z)=>box(w*A,h*A,d*A,c,x*A,y*A,z*A)
   add(mergeGeometries([b(.17,.27,.85,GREY,0,.05,.22),b(.13,.25,.45,DARK,0,0,-.42),b(.1,.1,1,METAL,0,.09,1.1),b(.16,.16,.26,DARK,0,.09,1.66),b(.11,.36,.17,DARK,0,-.24,.34),b(.1,.13,.42,DARK,0,.27,.14),b(.11,.05,.36,BAND,.04,.09,.3),b(.05,.05,.06,BLUE,0,.27,.37)]),frame(gh,ax,ay,aim))}
  // legs and boots
  for(const n of ['Left','Right']){const U=p(n+'UpLeg'),K=p(n+'Leg'),Fo=p(n+'Foot'),To=p(n+'ToeBase')
   limb(U,K,[[-.08,.066,SUIT],[.18,.077,SUIT],[.5,.073,BAND],[.62,.071,SUIT],[.84,.06,FOLD],[.92,.053,FOLD],[1,.056,FOLD]]);add(ball(.06,SUIT,1,1,1.05,8,5).translate(K.x,K.y,K.z+.008))
   limb(K,Fo,[[0,.054,FOLD],[.12,.063,SUIT],[.62,.06,FOLD],[.7,.066,SUIT],[1,.062,SUIT]])
   const f=To.clone().sub(Fo),flat=V(f.x,0,f.z).normalize(),tilt=Math.min(.5,Math.max(-1.1,Math.atan2(f.y+.055,Math.hypot(f.x,f.z)))),fz=flat.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(UP,Math.sin(tilt)).normalize(),fx=V().crossVectors(UP,fz).normalize(),fy=V().crossVectors(fz,fx)
   add(mergeGeometries([box(.098,.056,.12,SUIT,0,.002,-.008),ball(.052,SUIT,.98,.66,1.35,8,5).translate(0,-.004,.062),box(.112,.026,.215,SOLE,0,-.04,.024),box(.1,.02,.02,BAND,0,.034,.03)]),frame(Fo.clone().addScaledVector(UP,-.004),fx,fy,fz))}
  const g=mergeGeometries(list);g.scale(height,height,height);return g})
}
export function createMarines(world,mat,poses,{max=64,height=3}={}){
 const frames=marineGeometries(poses,height).map((geo,i)=>{
  const tone=new T.InstancedBufferAttribute(new Float32Array(max*4),4);tone.setUsage(T.DynamicDrawUsage);geo.setAttribute('tone',tone)
  const mesh=new T.InstancedMesh(geo,mat,max);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.layers.enable(1);mesh.count=0;mesh.name='Marines_'+i;world.add(mesh);return {mesh,tone,n:0}})
 return {height,frames,
  begin(){for(const f of frames)f.n=0},
  put(M,frame,r,g,b,flash){const f=frames[frame];if(!f||f.n>=max)return;M.toArray(f.mesh.instanceMatrix.array,f.n*16);const a=f.tone.array,k=f.n*4;a[k]=r;a[k+1]=g;a[k+2]=b;a[k+3]=flash;f.n++},
  end(){for(const f of frames){f.mesh.count=f.n;if(f.n){f.mesh.instanceMatrix.needsUpdate=true;f.tone.needsUpdate=true}}}}
}

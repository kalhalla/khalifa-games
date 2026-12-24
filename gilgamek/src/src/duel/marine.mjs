// Mars marines as astronauts: a white pressure suit built round the joints of Khal's rigged astronaut (assets/marine-poses.json,
// made by tools/marine-poses.mjs). Bubble helmet with a gold visor and lamps, life-support pack, chest controls, ribbed joints,
// gloves, treaded boots, squad-colour shoulders, helmet stripe and pack, and a large rifle held in both hands.
// Every pose has the same parts in the same order, so the poses lie in one texture and the vertex shader picks (and blends) two of
// them: all the men at one level of detail are one draw call, and all their shadows one more.
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),UP=V(0,1,0)
const SUIT=[.86,.85,.82],FOLD=[.5,.49,.49],BAND=[.9,.42,.14],DARK=[.03,.03,.04],GREY=[.2,.2,.23],METAL=[.42,.42,.45],GOLD=[.95,.66,.17],SHINE=[1,.93,.68],PACK=[.72,.71,.69],SOLE=[.12,.12,.14],LAMP=[.98,.97,.9],RED=[.7,.05,.04],BLUE=[.06,.25,.6],AMBER=[.6,.4,.1]
export const NRUN=10,IDLE=0,CROUCH=1,AIM=2,RUN=3
// poses the battle asks for by name (u.act). THROW is the arm drawn back, THROWN the moment after; DRAG is NRUN frames like RUN
export const PRONE=RUN+NRUN,THROW=PRONE+1,THROWN=THROW+1,DOWN=THROW+2,DRAG=DOWN+1
// the same things done another way, so a group doesn't look copied (put() deals them out), and two ways to lie dead
const IDLE2=DRAG+NRUN,CROUCH2=IDLE2+1,AIM2=IDLE2+2,PRONE2=IDLE2+3,DOWN2=IDLE2+4,DEAD=IDLE2+5,DEAD2=IDLE2+6,IDLE3=IDLE2+7
const OTHER={[IDLE]:[IDLE,IDLE2,IDLE3],[CROUCH]:[CROUCH,CROUCH2],[AIM]:[AIM,AIM2],[PRONE]:[PRONE,PRONE2],[DOWN]:[DOWN,DOWN2]}
// --- the poses. x is his left, y up, z ahead; he is 1 tall. Besides the joints: hands {R, L}, gun {at, to} (where it points) or 'back',
// look (which way he faces), and up/lean for how the rifle is carried
const set=(J,o)=>({...J,...o}),move=(J,f)=>Object.fromEntries(Object.entries(J).map(([k,p])=>[k,Array.isArray(p)?f(p,k):p]))
const mirror=J=>Object.fromEntries(Object.entries(J).map(([k,[x,y,z]])=>[k.replace(/^(Left|Right)/,m=>m==='Left'?'Right':'Left'),[-x,y,z]]))
function allPoses({idle,crouch,run}){
 const lean=(J,k,from=.38)=>move(J,([x,y,z],n)=>/Leg|Foot|Toe/.test(n)?[x,y,z]:[x,y,z+(y-from)*k])
 const stand2=set(move(mirror(idle),([x,y,z],n)=>/Leg|Foot|Toe/.test(n)?[x*(n.startsWith('Left')?1.25:1),y,z+(n.startsWith('Left')?.06:-.03)]:[x-.02,y-.005,z]),{hands:{R:[-.13,.5,.13],L:[.12,.66,.17]},gun:{to:[.75,.62,.2]},look:[.45,0,1]})
 const stand3=set(move(idle,([x,y,z],n)=>/Leg|Foot|Toe/.test(n)?[x*1.15,y,z+(n.startsWith('Right')?.07:-.02)]:[x+.015,y,z]),{hands:{R:[-.24,.42,.05],L:[.17,.86,.13]},gun:{to:[-.15,-.75,.65]},look:[-.35,0,1]})
 const brace=set(lean(move(idle,([x,y,z],n)=>/^Left(Leg|Foot|Toe)/.test(n)?[x,y,z+(n==='LeftLeg'?.1:.15)]:/^Right(Leg|Foot|Toe)/.test(n)?[x*1.1,y,z-(n==='RightLeg'?.05:.17)]:[x,y-.03,z]),.28),{aim:1})
 const flat={Hips:[0,.1,-.16],Spine1:[0,.12,-.06],Spine2:[0,.15,.03],Neck:[0,.2,.12],Head:[0,.21,.17],Head_end:[0,.36,.3],LeftArm:[.15,.17,.07],RightArm:[-.15,.17,.06],LeftForeArm:[.24,.06,.16],RightForeArm:[-.24,.06,.14],LeftHand:[.05,.13,.4],RightHand:[-.06,.13,.24],
  LeftUpLeg:[.07,.1,-.19],LeftLeg:[.17,.075,-.36],LeftFoot:[.24,.065,-.52],LeftToeBase:[.31,.03,-.55],RightUpLeg:[-.07,.1,-.19],RightLeg:[-.13,.075,-.37],RightFoot:[-.16,.065,-.54],RightToeBase:[-.24,.03,-.57],hands:{R:[-.06,.15,.25],L:[.04,.15,.42]},gun:{to:[.02,.02,1]},look:[0,.05,1]}
 // one knee drawn up beside him, rolled a little on to the other hip
 const flat2=set(flat,{LeftLeg:[.25,.09,-.16],LeftFoot:[.22,.065,-.33],LeftToeBase:[.3,.03,-.34],Hips:[.02,.11,-.16],RightLeg:[-.09,.075,-.38],RightFoot:[-.07,.065,-.55],RightToeBase:[.0,.03,-.58]})
 const stride=(J,k)=>move(J,([x,y,z],n)=>/^Left(Leg|Foot|Toe)/.test(n)?[x*1.1,y,z+(n==='LeftLeg'?.11:.18)*k]:/^Right(Leg|Foot|Toe)/.test(n)?[x*1.25,y+(n==='RightFoot'?.03:0),z-(n==='RightLeg'?.04:.2)*k]:[x,y-.035,z])
 const twist=(J,k)=>move(J,([x,y,z],n)=>/Arm|Hand/.test(n)?[x,y,z+x*k]:[x,y,z])
 const wind=set(twist(lean(stride(idle,1),-.42),.75),{hands:{R:[-.34,.93,-.42],L:[.2,.74,.24]},gun:'back',look:[.15,.1,1],ball:1})
 const threw=set(twist(lean(stride(idle,1.1),.62),-.75),{hands:{R:[-.02,.6,.5],L:[.33,.55,-.12]},gun:'back',look:[0,-.1,1]})
 // hit: sat on the ground, one leg out, an arm across his belly, propped on the other
 const sat={Hips:[0,.1,-.08],Spine1:[.02,.2,-.13],Spine2:[.04,.27,-.15],Neck:[.07,.36,-.16],Head:[.07,.41,-.13],Head_end:[.05,.6,-.02],LeftArm:[.22,.3,-.2],RightArm:[-.09,.36,-.13],LeftForeArm:[.3,.18,-.2],RightForeArm:[-.18,.22,-.05],LeftHand:[.33,.05,-.26],RightHand:[-.02,.2,.03],
  LeftUpLeg:[.07,.09,-.02],LeftLeg:[.17,.075,.17],LeftFoot:[.24,.07,.35],LeftToeBase:[.29,.15,.38],RightUpLeg:[-.07,.09,-.02],RightLeg:[-.15,.25,.09],RightFoot:[-.17,.075,.2],RightToeBase:[-.21,.01,.29],hands:{L:[.35,.05,-.3],R:[.03,.2,.02]},gun:{at:[-.33,.035,.02],to:[.25,0,1]},look:[-.25,-.35,1]}
 // or curled on his side
 const curled={Hips:[-.02,.11,-.12],Spine1:[.02,.12,-.02],Spine2:[.06,.13,.06],Neck:[.13,.15,.14],Head:[.15,.15,.17],Head_end:[.26,.2,.32],LeftArm:[.17,.07,.02],RightArm:[.03,.25,.12],LeftForeArm:[.25,.06,.05],RightForeArm:[.12,.2,.02],LeftHand:[.2,.06,-.03],RightHand:[.14,.16,-.04],
  LeftUpLeg:[.02,.07,-.15],LeftLeg:[.2,.065,-.17],LeftFoot:[.12,.06,-.33],LeftToeBase:[.19,.04,-.39],RightUpLeg:[-.03,.15,-.16],RightLeg:[.15,.17,-.24],RightFoot:[.02,.1,-.38],RightToeBase:[.09,.07,-.45],hands:{L:[.21,.07,-.05],R:[.16,.17,-.06]},gun:{at:[-.24,.035,.12],to:[-.3,0,1]},look:[.8,.1,.5]}
 // hauling a man along: he walks backwards bent at the knee, leaning away, so the whole pose is turned about
 const haul=run.map((_,k)=>{const J=run[(NRUN*2-k)%NRUN],h=J.Hips;return set(move(J,([x,y,z],n)=>{if(!/Leg|Foot|Toe/.test(n)){const up=idle[n];return [-up[0],up[1]-.075+(h[1]-.4)*.5,-(up[2]-(up[1]-.38)*.55-.02)]}return [-x*1.25,y*.93,-(z*.62+.03)]}),{hands:{R:[.075,.31,-.24],L:[-.075,.31,-.24]},gun:'back',look:[0,-.25,-1]})})
 // dead, as he would stand: put() is given a matrix that lays him on his back
 const dead=set(move(idle,([x,y,z],n)=>[x*(/Leg$/.test(n)&&!/Up/.test(n)?1.5:/Foot|Toe/.test(n)?2.1:1),y,z-.02]),{LeftLeg:[.2,.23,.1],LeftFoot:[.13,.07,-.04],LeftToeBase:[.2,.03,-.02],hands:{R:[-.41,.83,-.06],L:[.36,.5,-.07]},gun:{at:[-.38,.3,-.09],to:[.35,1,0]},look:[.3,0,1]})
 const dead2=set(move(idle,([x,y,z],n)=>[/Foot|Toe/.test(n)?x*1.3+.05:x,y,z-.02]),{RightLeg:[-.26,.27,.06],RightFoot:[-.2,.12,-.05],RightToeBase:[-.27,.08,.0],hands:{R:[-.2,.98,-.05],L:[.05,.52,.16]},gun:{at:[.3,.55,-.09],to:[.7,-.8,0]},look:[-.5,0,1]})
 return [idle,crouch,set(idle,{aim:1}),...run.map(J=>set(J,{run:1})),flat,wind,threw,sat,...haul,stand2,set(mirror(crouch),{hands:null}),brace,flat2,curled,dead,dead2,stand3]}
// one mesh a pose. level 0 is all of it (about 2,700 triangles), 1 for the usual playing distance (about 700), 2 for far off and shadows (about 200)
export function marineGeometries(poses,height=1,level=0){
 const Z0=level===0,Z2=level===2
 const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(typeof c==='function'?c(i,g.attributes.position):c,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
 const box=(w,h,d,c,x=0,y=0,z=0)=>paint(new T.BoxGeometry(w,h,d).translate(x,y,z),c),ball=(r,c,sx=1,sy=1,sz=1,a=9,b=7)=>paint(new T.SphereGeometry(r,a,b).scale(sx,sy,sz),c)
 const frame=(p,x,y,z)=>new T.Matrix4().makeBasis(x,y,z).setPosition(p),join=a=>mergeGeometries(a.filter(Boolean))
 return allPoses(poses).map(J=>{
  const list=[],p=n=>V(...J[n]),add=(g,m)=>list.push(m?g.applyMatrix4(m):g)
  // a padded limb between two joints: rows of [along 0-1, radius, colour], ribbed where the suit folds. Far off, only some of the rows
  const limb=(a,b,rows,n=8)=>{if(level)rows=Z2?[rows[0],rows[rows.length-1]]:rows.filter((r,i)=>i===0||i===rows.length-1||r[3]);const d=b.clone().sub(a);if(level){n=Z2?3:5;a=a.clone().addScaledVector(d,-.1);d.multiplyScalar(1.1)}const L=d.length(),pts=rows.map(([t,r])=>new T.Vector2(r*(Z2?1.2:1),t*L)),g=new T.LatheGeometry(pts,n).toNonIndexed()
   const c=paint(g,(i,P)=>{const j=Math.floor(i/3)*3,y=(P.getY(j)+P.getY(j+1)+P.getY(j+2))/3/L;let q=rows[0][2];for(let r=0;r<rows.length-1;r++)if(y>=rows[r][0]-.001)q=rows[r][2];return q})
   c.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(UP,d.normalize())).setPosition(a));list.push(c)}
  const hips=p('Hips'),chest=p('Spine2'),neck=p('Neck'),spine=neck.clone().sub(hips).normalize(),across=p('LeftArm').sub(p('RightArm')).normalize(),front=V().crossVectors(across,spine).normalize(),side=V().crossVectors(spine,front).normalize()
  const body=at=>frame(at,side,spine,front),torso=hips.clone().lerp(neck,.62)
  // torso: hard upper shell, soft waist, hip block
  if(Z2){add(box(.24,.25,.2,SUIT),body(torso));add(box(.2,.13,.17,FOLD),body(hips))}
  else{add(ball(.13,SUIT,1.08,1.02,.82,Z0?10:7,Z0?7:5),body(torso));add(ball(.115,SUIT,1.06,.78,.86,Z0?10:6,Z0?6:4),body(hips.clone()))}
  if(Z0){add(paint(new T.CylinderGeometry(.112,.112,.035,10,1,true),FOLD),body(hips.clone().lerp(neck,.27)));add(paint(new T.CylinderGeometry(.118,.118,.02,10,1,true),BAND),body(hips.clone().lerp(neck,.36)))}
  // chest controls and straps, pouches at the belt
  if(!Z2)add(join([box(.13,.085,.06,PACK,0,-.012,.115),Z0&&box(.034,.022,.012,RED,-.036,.006,.148),Z0&&box(.034,.022,.012,BLUE,.008,.006,.148),Z0&&box(.02,.022,.012,GOLD,.044,.006,.148),Z0&&box(.1,.016,.012,DARK,0,-.032,.148),
   Z0&&box(.024,.2,.02,GREY,.082,.03,.092),Z0&&box(.024,.2,.02,GREY,-.082,.03,.092)]),body(torso))
  if(Z0)add(join([box(.05,.06,.045,GREY,.1,.02,.07),box(.05,.06,.045,GREY,-.1,.02,.07),box(.06,.05,.04,PACK,.045,.02,.1)]),body(hips))
  // life-support pack: taller than the shoulders, its top and back in the squad's colour, with vents, side tanks and an aerial
  if(Z2)add(join([box(.24,.27,.13,BAND,0,.04,-.16),box(.25,.09,.15,BAND,0,.2,-.16)]),body(torso))
  else add(join([box(.23,.27,.115,PACK,0,.04,-.165),box(.235,.075,.135,BAND,0,.21,-.158),Z0&&box(.09,.02,.07,GREY,-.04,.253,-.158),Z0&&box(.04,.03,.04,METAL,.07,.255,-.158),box(.16,.11,.014,BAND,0,.09,-.227),Z0&&box(.15,.012,.014,GREY,0,-.005,-.227),Z0&&box(.15,.012,.014,GREY,0,-.03,-.227),Z0&&box(.15,.012,.014,GREY,0,-.055,-.227),
   Z0&&paint(new T.CylinderGeometry(.03,.03,.22,7).translate(.128,.02,-.165),METAL),Z0&&paint(new T.CylinderGeometry(.03,.03,.22,7).translate(-.128,.02,-.165),METAL),Z0&&paint(new T.CylinderGeometry(.004,.006,.2,4).translate(.09,.34,-.17),DARK),Z0&&ball(.012,RED,1,1,1,5,4).translate(.09,.44,-.17)]),body(torso))
  // helmet: looks where he looks, kept level
  const hd=p('Head').lerp(p('Head_end'),.44),hf=J.look?V(...J.look):front.clone();if(!J.look)hf.y*=.25;hf.normalize();const hx=V().crossVectors(UP,hf).normalize(),hy=V().crossVectors(hf,hx),head=frame(hd,hx,hy,hf)
  if(Z0)add(paint(new T.CylinderGeometry(.088,.096,.03,12),METAL),frame(neck.clone().addScaledVector(UP,.012),hx,hy,hf))
  add(ball(Z2?.13:.122,SUIT,1,1.04,1,Z0?12:Z2?5:8,Z0?9:Z2?4:6),head.clone())
  if(Z2)add(box(.17,.1,.05,GOLD,0,.0,.1),head.clone())
  else{const visor=new T.SphereGeometry(.118,Z0?12:6,Z0?8:3,Math.PI*.5-1.02,2.04,.86,1.12).scale(1.02,1.04,1.13);add(paint(visor.toNonIndexed(),(i,P)=>{const j=Math.floor(i/3)*3,y=(P.getY(j)+P.getY(j+1)+P.getY(j+2))/3,x=(P.getX(j)+P.getX(j+1)+P.getX(j+2))/3;return y>.028&&x>.012&&x<.07?SHINE:y<-.03?AMBER:GOLD}),head.clone())}
  if(Z0){add(paint(new T.TorusGeometry(.1,.011,4,14).scale(1.02,.78,1).translate(0,.004,.066),SUIT),head.clone());add(join([box(.035,.03,.05,GREY,.118,.055,.03),box(.035,.03,.05,GREY,-.118,.055,.03),box(.026,.022,.012,LAMP,.118,.055,.06),box(.026,.022,.012,LAMP,-.118,.055,.06)]),head.clone())}
  // the stripe over the helmet, front to back
  if(Z2)add(box(.085,.03,.2,BAND,0,.125,-.01),head.clone());else add(paint(new T.CylinderGeometry(.134,.134,.066,Z0?14:6,1,false,.72,2.5).rotateZ(Math.PI/2),BAND),head.clone())
  // arms brought on to the rifle, or wherever the pose wants the hands: two bones each, elbows low and out
  const A=p('RightArm').distanceTo(p('RightForeArm'))+p('RightForeArm').distanceTo(p('RightHand')),reach=.31,hands=J.hands
  const C=chest.clone(),up=J.aim?.3:J.run?-.02:.02,grip=hands?V(...hands.R):C.clone().addScaledVector(front,.42*A).addScaledVector(side,-.24*A).addScaledVector(spine,(up-.12)*A),fore=hands?V(...hands.L):C.clone().addScaledVector(front,.98*A).addScaledVector(side,(J.aim?-.06:.12)*A).addScaledVector(spine,(up+(J.aim?.06:J.run?.12:-.1))*A)
  const arm=(n,target,sg)=>{const S=p(n+'Arm').addScaledVector(side,sg*.012),l1=hands?reach*.55:p(n+'Arm').distanceTo(p(n+'ForeArm')),l2=hands?reach*.5:p(n+'ForeArm').distanceTo(p(n+'Hand'))*1.08,to=target.clone().sub(S),d=Math.min(to.length(),(l1+l2)*.985),dir=to.normalize(),a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a)),pole=UP.clone().multiplyScalar(-.8).addScaledVector(side,sg*.6);pole.addScaledVector(dir,-pole.dot(dir)).normalize()
   const E=S.clone().addScaledVector(dir,a).addScaledVector(pole,h),H=S.clone().addScaledVector(dir,d),out=S.clone().addScaledVector(side,sg*.012).addScaledVector(spine,.014)
   // the shoulder: a big pad in the squad's colour, the first thing you see from above
   if(Z2)add(box(.115,.1,.13,BAND),body(out));else{add(ball(Z0?.078:.092,BAND,1,.92,1.08,Z0?9:6,Z0?6:4),body(out));if(Z0)add(box(.03,.02,.1,SUIT,0,.066,0),body(out))}
   limb(S,E,[[0,.05,SUIT,1],[.4,.054,BAND],[.62,.054,SUIT],[.82,.05,FOLD],[.9,.043,FOLD],[1,.046,FOLD]]);if(Z0)add(ball(.047,FOLD,1,1,1,7,5).translate(E.x,E.y,E.z))
   limb(E,H,[[0,.044,SUIT],[.14,.05,SUIT],[.68,.045,METAL,1],[.8,.047,METAL],[.84,.036,GREY],[1,.034,GREY]]);if(!Z2)add((Z0?ball(.041,GREY,1,.95,1.15,7,5):box(.065,.065,.075,GREY)).translate(H.x,H.y,H.z));return H}
  const gh=arm('Right',grip,-1),fh=arm('Left',fore,1)
  {let at=gh,aim=fh.clone().sub(gh).normalize(),K=A,ax=null;const G=J.gun;if(hands)K=.3
   if(G==='back'){aim=side.clone().multiplyScalar(.62).addScaledVector(spine,.78).normalize();at=torso.clone().addScaledVector(front,-.255).addScaledVector(aim,-.13);ax=front.clone().multiplyScalar(-1)}
   else if(G){if(G.at)at=V(...G.at);aim=V(...G.to).normalize();if(G.at)ax=UP.clone()}
   // flat on the ground or on his back it lies on its side
   ax=ax?ax.addScaledVector(aim,-ax.dot(aim)).normalize():V().crossVectors(Math.abs(aim.y)>.97?front:UP,aim).normalize();const ay=V().crossVectors(aim,ax),b=(w,h,d,c,x,y,z)=>box(w*K,h*K,d*K,c,x*K,y*K,z*K)
   add(join(Z2?[b(.2,.3,1.25,GREY,0,.04,.02),b(.13,.13,1.1,DARK,0,.09,1.2)]:Z0?[b(.17,.27,.85,GREY,0,.05,.22),b(.13,.25,.45,DARK,0,0,-.42),b(.1,.1,1,METAL,0,.09,1.1),b(.16,.16,.26,DARK,0,.09,1.66),b(.11,.36,.17,DARK,0,-.24,.34),b(.1,.13,.42,DARK,0,.27,.14),b(.18,.05,.36,BAND,0,.12,.3),b(.05,.05,.06,BLUE,0,.27,.37)]:[b(.18,.27,1.2,GREY,0,.05,.05),b(.12,.12,1.15,DARK,0,.09,1.2),b(.11,.36,.17,DARK,0,-.24,.34)]),frame(at,ax,ay,aim))
   // what he is about to throw (kept in the hand, and shrunk to nothing, in every other pose)
   if(!Z2){const r=J.ball?.055:.0005;add((Z0?ball(r,DARK,1,1.25,1,7,5):box(r*1.7,r*2.1,r*1.7,DARK)).translate(gh.x,gh.y+(J.ball?.045:0),gh.z))}}
  // legs and boots
  for(const n of ['Left','Right']){const U=p(n+'UpLeg'),K=p(n+'Leg'),Fo=p(n+'Foot'),To=p(n+'ToeBase')
   limb(U,K,[[-.08,.066,SUIT],[.18,.077,SUIT,1],[.5,.073,BAND],[.62,.071,SUIT],[.84,.06,FOLD],[.92,.053,FOLD],[1,.056,FOLD]]);if(Z0){add(ball(.06,SUIT,1,1,1.05,8,5).translate(K.x,K.y,K.z+.008));const s=n==='Left'?1:-1;add(box(.03,.07,.06,GREY,s*.075,0,0).applyMatrix4(frame(U.clone().lerp(K,.45),side,spine,front)))}
   limb(K,Fo,[[0,.054,FOLD],[.12,.063,SUIT,1],[.62,.06,FOLD],[.7,.066,SUIT],[1,.062,SUIT]])
   const f=To.clone().sub(Fo),flat=V(f.x,0,f.z).normalize(),tilt=Math.min(1.1,Math.max(-1.1,Math.atan2(f.y+.055,Math.hypot(f.x,f.z)))),fz=flat.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(UP,Math.sin(tilt)).normalize(),fx=V().crossVectors(UP,fz).normalize(),fy=V().crossVectors(fz,fx)
   add(join([!Z2&&box(.098,.056,.12,SUIT,0,.002,-.008),Z0&&ball(.052,SUIT,.98,.66,1.35,8,5).translate(0,-.004,.062),box(.112,Z2?.05:.026,.215,SOLE,0,Z2?-.02:-.04,.024),Z0&&box(.1,.02,.02,BAND,0,.034,.03)]),frame(Fo.clone().addScaledVector(UP,-.004),fx,fy,fz))}
  const g=mergeGeometries(list);g.scale(height,height,height);return g})
}
const HEAD=`
 uniform highp usampler2D poseMap;uniform vec2 poseInfo; // corners in a pose, metres in one step of the numbers
 attribute vec4 m0,m1,m2,tone,act; // three rows of the matrix; team colour and hit flash; two poses, how far between, a number of his own
 void corner(int id,out vec3 p,out vec3 n){uvec2 q=texelFetch(poseMap,ivec2(id&1023,id>>10),0).rg;p=(vec3(q.x&65535u,q.x>>16,q.y&65535u)-32768.)*poseInfo.y;
 vec2 o=vec2(q.y>>16&255u,q.y>>24)/127.-1.;n=vec3(o,1.-abs(o.x)-abs(o.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);n=normalize(n);}
`
const BODY=`
 {int v=int(position.x),nv=int(poseInfo.x);corner(int(act.x)*nv+v,pos,nor);
 if(act.z>0.){vec3 p2,n2;corner(int(act.y)*nv+v,p2,n2);pos=mix(pos,p2,act.z);nor=mix(nor,n2,act.z);}
 mm=transpose(mat4(m0,m1,m2,vec4(0.,0.,0.,1.)));flashI=tone.a;
 bool gone=tone.r+tone.g+tone.b<.6;
 if(color.r<0.)lin=tone.rgb*(gone?.6:1.);
 else if(gone)lin=lin*.2+vec3(.012,.008,.008); // scorched
 else{lin*=mix(vec3(1.),vec3(.8,.72,.62),act.w*.45);lin=mix(lin,lin*.35+tone.rgb*.4,FARTINT*step(.5,lin.b));lin=mix(vec3(.56,.3,.15)*min(1.,lin.r+.25),lin,smoothstep(-.1,.75,pos.y+act.w*.25));}
 }`
// two poses halfway through this many seconds
const SHIFT=.22
export function createMarines(world,mat,poses,{max=320,height=3,paper}={}){
 const STEP=2*height/65535*1.6,SIZE=20
 const levels=[0,1,2].map(level=>{
  const G=marineGeometries(poses,height,level),n=G[0].attributes.position.count,F=G.map(g=>[g.attributes.position.array,g.attributes.normal.array]),col=G[0].attributes.color.array
  // corners that are the same in every pose are kept once
  const seen=new Map(),keep=[],ix=[];for(let v=0;v<n;v++){let key=col[v*3]+','+col[v*3+1];for(const f of [0,1,RUN+3,PRONE,DOWN]){const [p,m]=F[f];for(let c=0;c<3;c++)key+=','+Math.round(p[v*3+c]*2e3)+','+Math.round(m[v*3+c]*40)}let k=seen.get(key);if(k==null){seen.set(key,k=keep.length);keep.push(v)}ix.push(k)}
  const nv=keep.length,rows=Math.ceil(nv*F.length/1024),data=new Uint32Array(rows*2048),byte=x=>Math.min(254,Math.max(0,Math.round(x*127+127)))
  F.forEach(([p,m],f)=>keep.forEach((v,k)=>{const o=(f*nv+k)*2,P=c=>Math.min(65535,Math.max(0,Math.round(p[v*3+c]/STEP)+32768)),x=m[v*3],y=m[v*3+1],z=m[v*3+2],l=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;let a=x/l,b=y/l;if(z<0){const q=(1-Math.abs(b))*(a<0?-1:1);b=(1-Math.abs(a))*(b<0?-1:1);a=q}
   data[o]=(P(0)|P(1)<<16)>>>0;data[o+1]=(P(2)|byte(a)<<16|byte(b)<<24)>>>0}))
  const tex=new T.DataTexture(data,1024,rows,T.RGIntegerFormat,T.UnsignedIntType);tex.internalFormat='RG32UI';tex.minFilter=tex.magFilter=T.NearestFilter;tex.needsUpdate=true
  const id=new Float32Array(nv*3),c=new Float32Array(nv*3);keep.forEach((v,k)=>{id[k*3]=k;const band=Math.abs(col[v*3]-BAND[0])<1e-4&&Math.abs(col[v*3+1]-BAND[1])<1e-4;c.set(band?[-1,0,0]:[col[v*3],col[v*3+1],col[v*3+2]],k*3)})
  return {tris:n/3,id:new T.BufferAttribute(id,3),col:new T.BufferAttribute(c,3),ix:new T.BufferAttribute(new Uint16Array(ix),1),mat:paper.paintWith({head:HEAD,body:BODY,uniforms:{poseMap:{value:tex},poseInfo:{value:new T.Vector2(nv,STEP)}},defines:{FARTINT:['.0','.12','.5'][level]}})}})
 const crowd=(L,name)=>{const g=new T.InstancedBufferGeometry(),buf=new T.InstancedInterleavedBuffer(new Float32Array(max*SIZE),SIZE);buf.setUsage(T.DynamicDrawUsage);g.setAttribute('position',L.id);g.setAttribute('color',L.col);g.setIndex(L.ix);['m0','m1','m2','tone','act'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(buf,4,i*4)));g.instanceCount=0
  const mesh=new T.Mesh(g,L.mat);mesh.name=name;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;world.add(mesh);return {mesh,g,buf,n:0}}
 const seen=levels.map((L,i)=>crowd(L,'Marines_'+i)),cast=crowd(levels[2],'Marines_shadow');paper.hook(cast.mesh);cast.mesh.layers.set(2)
 const was=new Map(),all=[...seen,cast];let t=null
 return {height,frames:seen,tris:levels.map(L=>L.tris),
  // now: the battle clock. With it, and an id given to put(), a man passes from one pose to the next instead of jumping
  begin(now=null){if(now==null||t!=null&&now<t)was.clear();t=now;for(const l of all)l.n=0},
  // frame may lie between two frames of RUN or DRAG. dist: metres from the camera, for choosing a simpler model
  put(M,frame,r,g,b,flash,dist=0,id=null){
   const e=M.elements,own=id!=null?id:Math.floor(e[12]/3)*31+Math.floor(e[14]/3)*17,h=Math.sin(own*127.1+311.7)*43758.5453,luck=h-Math.floor(h)
   let A=Math.floor(frame),B=A,k=frame-A;const o=OTHER[A];if(r+g+b<.6)A=B=luck<.5?DEAD:DEAD2,k=0;else if(o)A=B=o[Math.floor(luck*o.length)]
   const cycle=A>=RUN&&A<RUN+NRUN?RUN:A>=DRAG&&A<DRAG+NRUN?DRAG:-1;if(cycle>=0)B=cycle+(A-cycle+1)%NRUN;else k=0
   if(id!=null&&t!=null){const kind=cycle>=0?cycle:A;let w=was.get(id);if(!w)was.set(id,w={kind,from:A,t:-9,last:A});if(w.kind!==kind){w.from=w.last;w.kind=kind;w.t=t}w.last=A;const q=(t-w.t)/SHIFT;if(q<1){B=A;A=w.from;k=Math.max(0,q*q*(3-2*q))}}
   const l=seen[dist<55?0:dist<150?1:2]
   for(const c of l===cast?[l]:[l,cast]){if(c.n>=max)continue;const a=c.buf.array,i=c.n++*SIZE;a[i]=e[0];a[i+1]=e[4];a[i+2]=e[8];a[i+3]=e[12];a[i+4]=e[1];a[i+5]=e[5];a[i+6]=e[9];a[i+7]=e[13];a[i+8]=e[2];a[i+9]=e[6];a[i+10]=e[10];a[i+11]=e[14];a[i+12]=r;a[i+13]=g;a[i+14]=b;a[i+15]=flash;a[i+16]=A;a[i+17]=B;a[i+18]=k;a[i+19]=luck}},
  end(){for(const l of all){l.g.instanceCount=l.n;l.mesh.visible=l.n>0;if(l.n)l.buf.needsUpdate=true}}}
}

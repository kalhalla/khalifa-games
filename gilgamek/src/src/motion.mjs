export function refs(root){let r={};root.traverse(o=>r[o.name]=o);return r}
export const stride=3.52
const {cos,sin,sqrt,acos,atan2,PI}=Math, TAU=2*PI
export function pose(r,cycle,walk=1,yaw=0,pitch=0,kick=0,heave=0){
 let u=TAU*cycle, sway=sin(u)*walk
 let y=3.58-.075*cos(2*u)*walk-.065*kick+heave
 r.Hips.position.set(.145*sway,y,-.097*kick)
 r.Carapace.rotation.set(-.065*kick+.024*cos(2*u-.45)*walk,.055*walk*cos(u),-.049*sway)
 r.Turret.rotation.set(.032*kick-.021*cos(2*u-.5)*walk,yaw-r.Carapace.rotation.y,.026*sway)
 r.Trunnion.rotation.x=pitch-.052*kick
 r.Recoil.position.z=-.52*kick
 for(let s of [-1,1]){
  let lr=s==1?'L':'R',p=((cycle+(s==1?0:.5))%1+1)%1
  let dur=.58,f=(p-dur)/(1-dur)
  let a=(p<dur ? (dur/2-p):dur*(f*f*(3-2*f)-.5)-(1-dur)*f*(f-1)*(2*f-1))*stride*walk
  let lift=p<dur?0:sin(f*PI)**2*walk
  let h=y-.072-.51-.665*lift
  let z=a+.097*kick
  let D=Math.min(3.618,sqrt(h*h+z*z)),off=atan2(z,h)
  let hip=-off-acos((D*D+1.66**2-1.96**2)/(2*D*1.66))
  let bend=PI-acos((1.66**2+1.96**2-D**2)/(2*1.66*1.96))
  let lean=-sway*.145/h
  r['Thigh_'+lr].rotation.set(hip,0,lean,'ZXY')
  r['Shin_'+lr].rotation.x=bend
  r['Foot_'+lr].rotation.set(-hip-bend+.23*lift*sin(2*PI*f),s*.081,-lean,'XZY')
  r['Arm_'+lr].rotation.set(.124+s*walk*.286*cos(u-.37)+.088*kick,s*.061,s*(.167+.035*sway*s))
  r['Forearm_'+lr].rotation.x=-.457-s*walk*.167*cos(u+.44)-.16*kick
  r['Claw_'+lr].rotation.set(-.12+walk*.08*cos(u)*s,s*.43,s*.061)
 }
}

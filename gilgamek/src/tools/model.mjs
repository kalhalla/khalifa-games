import * as T from 'three'
import fs from 'node:fs'
import validator from 'gltf-validator'
import {pose,refs} from '../src/motion.mjs'
const pi=Math.PI, {cos,sin}=Math, V=(...a)=>new T.Vector3(...a), Z=V(0,0,1)
const base=0xd9ad76, top=0xf2d29a, warm=0xb78357, side=0xbc8e68, lip=0xffe9bc, red=0xbb4636, crimson=0x772d2b, paint=0xf9edcf, blk=0x211d2a, iron=0x413845, grey=0x69616a, metal=0x988d87, steel=0xc8c6ba, b=0x191726, smoke=0x312b36, rust=0x824d3b, amber=0xffa525, glass=0x225160, led=0x89fcff
let geo,model=new T.Group();model.name='Gilgamek_34'
let meshParts=new Map(),mirror=1, transform=new T.Matrix4(),pal=new Map(),state=413
const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
function use(n){geo=meshParts.get(n);return n}
function part(name,parent=model,x=0,y=0,z=0){
 let n=new T.Object3D();n.name=name;n.position.set(x,y,z);parent.add(n); meshParts.set(n,{p:[],c:[],i:[],n:[],map:new Map()});return use(n)
}
function at(x,y,z,rx,ry,rz,f){
 let old=transform
 transform=old.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z))
 f();transform=old
}
function pair(f){let old=mirror;for(let s of [1,-1]){mirror=s;f(s)}mirror=old}
function face(C,p,shade=1){
 let v=p.map(q=>{let d=V(...q).applyMatrix4(transform);d.x*=mirror;return d})
 if(mirror<0)v.reverse()
 let n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize()
 if(n.lengthSq()<.01)return
 if(!pal.has(C))pal.set(C,new T.Color(C))
 let col=pal.get(C),r=Math.min(255,Math.round(255*col.r*shade)),g=Math.min(255,Math.round(255*col.g*shade)),bl=Math.min(255,Math.round(255*col.b*shade))
 let t=v.map(d=>{
 let key=[d.x,d.y,d.z,n.x,n.y,n.z].map(x=>Math.round(x*100000)).join('/')+'/'+r+'_'+g+'_'+bl
 if(geo.map.has(key))return geo.map.get(key)
 let j=geo.p.length/3;geo.p.push(d.x,d.y,d.z);geo.n.push(n.x,n.y,n.z);geo.c.push(r,g,bl,255);geo.map.set(key,j);return j})
 for(let i=2;i<v.length;i++)if(t[i]!=t[0]&&t[i-1]!=t[0]&&t[i-1]!=t[i])geo.i.push(t[0],t[i-1],t[i])
}
function stitch(a,c,C,shade=1){
 for(let i=0;i<a.length;i++){let j=(i+1)%a.length;face(C,[a[i],a[j],c[j],c[i]],shade)}
}
// Horizontal stacks of eight-sided armour courses. Vertices viewed counterclockwise from above.
function hull(col,rings){
 let last
 for(let [y,w,d,cut=.1,x=0,z=0,c=col,shade=1] of rings){
 let a=w/2,h=d/2,k=Math.min(a*.96,h*.96,Math.max(.0001,cut))
 let rim=[[-a+k,h],[a-k,h],[a,h-k],[a,-h+k],[a-k,-h],[-a+k,-h],[-a,-h+k],[-a,h-k]].map(([i,j])=>[x+i,y,z+j])
 if(last)stitch(last,rim,c,shade);else face(col,[...rim].reverse(),.64)
 last=rim
 }
 face(col,last,1.08)
}
function block(c,x,y,z,w,h,d,k=.04,edge=0){
 let btm=y-h/2,u=y+h/2,e=Math.min(w*.22,d*.22,h*.25,edge)
 if(e)hull(c,[[btm,w-e*2,d-e*2,k*.83,x,z],[btm+e,w,d,k,x,z,c,.69],[u-e,w,d,k,x,z],[u,w-e*2,d-e*2,k*.83,x,z,c,1.35]])
 else hull(c,[[btm,w,d,k,x,z],[u,w,d,k,x,z]])
}
function box(c,x,y,z,w,h,d){
 let a=w/2,h2=h/2,d2=d/2,ring=y=>[[-a,d2],[a,d2],[a,-d2],[-a,-d2]].map(([u,v])=>[x+u,y,z+v]), lo=ring(y-h2),hi=ring(y+h2);stitch(lo,hi,c);face(c,hi);face(c,lo.reverse(),.7)
}
// Flat stamp or shaped armour plate. XY path is counterclockwise.
function plate(col,p,z,t=.02){
 let pts=p.map(v=>new T.Vector2(...v)),a=p.map(q=>[...q,z]),c=p.map(q=>[...q,z+t])
 for(let tri of T.ShapeUtils.triangulateShape(pts,[])){
 face(col,tri.map(i=>c[i]));face(col,tri.reverse().map(i=>a[i]),.6)
 }
 if(T.ShapeUtils.isClockWise(pts)){a.reverse();c.reverse()}stitch(a,c,col,.69)
}
function cyl(c,A,B,r,r2=r,N=12,cap=true){
 let a=V(...A),v=V(...B).sub(a).normalize(),q=new T.Quaternion().setFromUnitVectors(Z,v)
 let l=[],h=[]
 for(let i=0;i<N;i++){let ang=(i+.5)*2*pi/N,d=V(cos(ang),sin(ang),0).applyQuaternion(q)
 l.push(d.clone().multiplyScalar(r).add(a).toArray());h.push(d.multiplyScalar(r2).add(V(...B)).toArray())}
 stitch(l,h,c);if(cap){face(c,h);face(c,l.reverse())}
}
function Y(c,x,z,l,h,r,s=r,n=16){cyl(c,[x,l,z],[x,h,z],r,s,n)}
function F(c,x,y,l,h,r,s=r,n=16){cyl(c,[x,y,l],[x,y,h],r,s,n)}
function X(c,y,z,l,h,r,s=r,n=16){cyl(c,[l,y,z],[h,y,z],r,s,n)}
function tube(c,p,r=.035,n=6){for(let i=1;i<p.length;i++)cyl(c,p[i-1],p[i],r,r,n)}
function bolt(x,y,z,r=.041,c=metal){F(c,x,y,z-.007,z+.023,r,r*.87,6)}
function rivets(x,y,z,w,h,r=.031,c=metal){for(let s of [-1,1])for(let q of [-1,1])bolt(x+s*w/2,y+q*h/2,z,r,c)}
function rail(x,y,z,w,r=.035,c=steel,d=.13){tube(c,[[x-w/2,y,z],[x-w/2,y,z+d*.68],[x-w/2+.05,y,z+d],[x+w/2-.05,y,z+d],[x+w/2,y,z+d*.68],[x+w/2,y,z]],r,7)}
function port(x,y,z,r,c=metal,ins=blk){
 F(blk,x,y,z-.04,z+.035,r*1.07);F(c,x,y,z+.035,z+.092,r,r*.93);F(ins,x,y,z+.092,z+.097,r*.69)
}
function wheel(y,z,x,r){
 X(blk,y,z,x-.12,x+.03,r,r,16);X(grey,y,z,x+.03,x+.11,r*.92,r*.83); X(iron,y,z,x+.108,x+.12,r*.69)
 X(metal,y,z,x+.12,x+.15,r*.44,r*.44,10);X(smoke,y,z,x+.15,x+.155,r*.28,r*.28,6)
 for(let i=-1;i<=1;i++)box(blk,x+.157,y+i*r*.114,z,.012,r*.062,r*.5)
}
function lens(x,y,z,r,col=led){
 port(x,y,z,r,grey,glass);F(col,x,y,z+.097,z+.11,r*.57,r*.47,10)
 F(paint,x-r*.17,y+r*.19,z+.11,z+.113,r*.15,r*.15,7)
}
function mark(x,y,z,r){
 F(blk,x,y,z-.018,z+.007,r,r,32);F(paint,x,y,z+.007,z+.014,r*.91,r*.91,32)
 at(x,y,z+.014,0,0,0,()=>{for(let i=0;i<3;i++)at(0,0,0,0,0,i*2*pi/3+.45,()=>{
 let p=[];for(let k=0;k<=14;k++){let a=pi*(.5+1.13*k/14);p.push([r*(.277*cos(a)),r*(.472+.277*sin(a))])}
 p.push([r*.27,r*.181],[r*.45,r*.114],[r*.596,-.007*r],[r*.7,-r*.168],[r*.73,-r*.198],[r*.765,r*.021],[r*.706,r*.252],[r*.537,r*.452],[r*.329,r*.634],[r*.142,r*.723])
 plate(blk,p,0,.005)})})
}
function serial(x,y,z,h,col){
 at(x,y,z,0,0,0,()=>{for(let [u,v,a,d] of [[-.17,.412,.48,.115],[-.17,0,.43,.108],[-.17,-.41,.48,.12],[.01,.21,.14,.36],[.01,-.21,.14,.36],[.557,0,.144,.939],[.39,-.104,.6,.124]])box(col,(u-.125)*h,v*h,0,a*h,d*h,.01)
 at(.113*h,.208*h,0,0,0,-.54,()=>box(col,0,0,0,.143*h,.629*h,.01))})
}
function scratch(x,y,z,w,h,num,col=iron){for(let i=0;i<num;i++){let u=x+(rand()-.5)*w,v=y+(rand()-.5)*h,d=.015+.095*rand()
 face(col,[[u,v,z],[u+d,v-d*.27,z],[u+d*.25,v+.013,z]]);face(lip,[[u,v-.01,z+.001],[u+d*.1,v-.02,z+.001],[u+d*.8,v-d*.22,z+.001]])}}
const hips=part('Hips',model,0,3.58,0)
Y(blk,0,0,-.12,.33,.79,.79);Y(grey,0,0,.11,.28,.84,.84)
block(iron,0,-.04,0,2.25,.57,1.37,.23,.1)
hull(side,[[-.56,.72,1.08,.12,0,.15],[-.35,1.27,1.37,.22,0,.12],[.12,1.41,1.59,.27,0,.12],[.23,1.24,1.42,.22,0,.12]])
block(blk,0,-.08,.872,.78,.21,.1,.03)
for(let x=-.27;x<=.29;x+=.09)box(grey,x,-.08,.932,.034,.142,.022)
pair(()=>{X(smoke,-.12,.02,.75,1.39,.44,.42);wheel(-.1,0,1.335,.405)
 block(base,.91,.06,.578,.55,.49,.57,.085,.05);block(warm,.91,.08,.868,.37,.24,.058,.02)
 tube(grey,[[.65,.28,.56],[.72,.16,.87],[1.12,.16,.87],[1.24,.28,.6]],.04)})
const body=part('Carapace',hips,0,.26,0)
Y(blk,0,0,-.082,.39,.89,.86,16);Y(metal,0,0,.047,.18,.95,.95)
hull(iron,[[.14,1.59,1.54,.32],[.43,2.39,1.84,.31],[1.34,2.96,2,.36],[1.64,2.73,1.63,.25]])
hull(base,[[.183,1.12,1.12,.26,0,.56],[.34,1.68,1.30,.29,0,.56,side],[1.1,1.86,1.39,.27,0,.515],[1.53,1.68,1.27,.25,0,.515],[1.67,1.55,.96,.24,0,.48,top]])
mark(0,1,1.22,.43)
block(warm,0,.39,1.225,.58,.08,.07,.025)
pair(()=>{block(top,.553,1.38,1.189,.203,.237,.1,.035,.02)
 bolt(.55,.605,1.23);block(smoke,1.267,.88,.5,.78,1.07,1.31,.13,.07)
 hull(base,[[.59,.5,1.17,.12,1.255,.56],[1.16,.79,1.64,.15,1.217,.536],[1.56,.83,1.65,.16,1.2,.48],[1.81,.69,1.51,.12,1.17,.4,top]])
 for(let i=0;i<3;i++){box(warm,1.06+.17*i,1.275,1.356,.14,.269,.048);box(side,1.06+.17*i,1.057,1.334,.14,.103,.041)}
 rail(1.195,1.565,1.31,.51,.032)
 // short secondary sponson cannons
 F(smoke,1.316,.529,.38,1.17,.305,.31);F(grey,1.316,.529,1.17,1.52,.28,.217)
 F(crimson,1.316,.529,1.4,1.455,.251,.23)
 F(metal,1.316,.529,1.52,1.69,.213,.168);F(blk,1.316,.529,1.692,1.7,.13)
 for(let j=0;j<3;j++)tube(grey,[[1.43,.673+.15*j,.61],[1.66,.71+.15*j,.66],[1.69,.98+.16*j,.35]],.075)
 // pack
 at(.81,.738,-1.48,0,pi,0,()=>{box(red,0,0,.008,.456,.149,.042);box(paint,0,0,.03,.363,.045,.017)})
 block(smoke,.89,1.07,-1,.87,1.53,.79,.16,.07);block(side,.89,1.19,-1.24,.741,1.23,.48,.09,.07)
 for(let k=0;k<6;k++)box(iron,.89,.951+k*.12,-1.488,.53,.068,.035)
 Y(grey,1.135,-1.09,.12,.54,.192,.215);Y(blk,1.135,-1.09,.09,.13,.15)
 tube(iron,[[.3,.4,-.65],[.39,.48,-1.29],[.56,.7,-1.34],[.79,.81,-1.25]],.089)
 X(grey,1.4,-.04,1.16,2.07,.45,.42)
})
block(grey,0,.94,-1.12,.74,1.18,.33,.07,.04);for(let j=0;j<4;j++)box(blk,0,.642+.21*j,-1.297,.65,.11,.04)
Y(blk,0,-.023,1.51,2.29,1.048,1.048,20)
for(let i=0;i<3;i++)Y(i==1?iron:grey,0,-.023,1.56+.227*i,1.756+.227*i,1.118,1.118,20)
for(let i=0;i<12;i++)at(0,1.854,0,0,i*pi/6,0,()=>{box(smoke,0,0,1.113,.09,.13,.038);bolt(0,0,1.137,.032)})
Y(blk,0,-.023,2.173,2.339,1.282,1.289,24)
const cap=part('Turret',body,0,2.3,0)
hull(base,[[-.082,2.79,3.29,.43,0,-.31],[.025,3.24,3.58,.51,0,-.225,warm],[.29,3.43,3.73,.52,0,-.18],[.8,3.31,3.67,.49,0,-.198],[1.11,2.882,3.37,.525,0,-.204],[1.21,2.43,2.96,.49,0,-.23,top]])
for(let j of [-1,1]){tube(warm,[[j*.61,1.16,.866],[j*.68,1.179,.765],[j*1.131,1.112,.737],[j*1.37,.962,.702]],.021)
 for(let i of [0,1,2])Y(warm,(.674+i*.191)*j,.849,1.13,1.17,.031,.029,6)}
hull(top,[[1.184,1.77,2.11,.42,0,-.31],[1.256,1.597,1.97,.365,0,-.326]])
// mantlet, commander cupola and front periscope
block(warm,0,.587,1.529,1.24,1.009,.77,.226,.16)
block(iron,0,.594,1.805,.82,.81,.33,.125,.1)
block(base,0,1.202,1.026,.923,.488,1.251,.109,.081)
block(smoke,0,1.193,1.656,.689,.39,.118,.037,.027)
block(glass,0,1.196,1.725,.555,.284,.061,.026,.014)
box(led,-.08,1.266,1.76,.342,.056,.012);box(steel,0,1.417,1.741,.73,.063,.15)
for(let y of [1.084,1.32])bolt(.313,y,1.724,.031)
pair(s=>{
 // lamps
 for(let j=0;j<2;j++){let x=.749+j*.232
 F(grey,x,.972,1.255,1.569,.113,.115,12);lens(x,.972,1.542,.106,j?amber:paint)}
 tube(steel,[[.62,.977,1.435],[.687,1.115,1.452],[1.05,1.115,1.452],[1.118,.95,1.42]],.025)
 bolt(.77,.281,1.683,.047);bolt(1.02,.301,1.681,.047)
 // cheek launchers
 at(1.47,.592,1.22,0,.7,0,()=>{
  block(iron,0,0,0,.499,.887,.37,.072,.04)
  for(let j=0;j<3;j++)at(0,(j-1)*.24,.104,-.229-.126*j,.162,0,()=>{
   F(smoke,0,0,.02,.23,.12,.121,9);F(side,0,0,.189,.69,.121,.102,10)
   F(warm,0,0,.691,.706,.085,.085,9)
  })
 })
 for(let j=0;j<4;j++){
 let z=-.644+j*.38
 block(side,1.702,.439,z,.127,.528,.331,.026,.031)
 block(warm,1.77,.439,z,.041,.381,.279,.01)
 X(metal,.63,z,1.778,1.818,.03,.033,6)
 }
 tube(steel,[[1.377,.998,-.771],[1.597,1.119,-.704],[1.597,1.119,.45],[1.342,1.006,.535]],.049)
 for(let j=0;j<6;j++)box(iron,.977,1.115,-1.34+j*.096,.455,.074,.05)
 rail(.809,.966,-2.04,.737,.04,metal,-.198)
 block(warm,.761,.527,-2.01,1.05,.75,.236,.095,.061)
 for(let j=0;j<4;j++)box(iron,.761,.304+j*.155,-2.134,.839,.092,.02)
 F(iron,1.344,.26,-1.98,-2.164,.11,.094);F(red,1.344,.26,-2.164,-2.19,.078)
 for(let j=0;j<2;j++)box(grey,.742,1.221,-.95+j*1.342,.255,.126,.181)
})
Y(iron,.125,-.365,1.253,1.306,.606,.606,24)
Y(warm,.125,-.365,1.305,1.408,.583,.562,24)
Y(base,.125,-.365,1.406,1.462,.54,.521,24)
tube(grey,[[-.107,1.452,-.338],[-.08,1.55,-.332],[.263,1.55,-.332],[.288,1.452,-.338]],.031)
block(metal,.091,1.394,-.931,.467,.16,.15,.03)
block(smoke,.117,1.347,.19,.31,.171,.161,.02);box(led,.117,1.364,.274,.233,.078,.014)
// six-tube roof pod
X(grey,1.481,-.445,-1.366,-1.082,.242,.25)
block(iron,-1.432,1.373,-.53,.526,.751,.514,.034,.04)
at(-1.581,1.725,-.416,-.084,0,0,()=>{
 block(warm,0,0,0,1.026,1.513,1.83,.154,.09)
 block(base,0,.032,.042,1.054,1.418,1.673,.084,.069)
 block(grey,0,0,.921,.934,1.371,.128,.048,.036)
 for(let x of [-.207,.207])for(let y of [-.421,0,.421]){
  F(blk,x,y,.951,1.016,.194,.193,12);F(crimson,x,y,1.015,1.058,.148,.148,12);F(red,x,y,1.056,1.105,.149,.111,12)
  F(0xe67652,x,y,1.105,1.118,.058,.041,10);F(iron,x,y,-.908,-.934,.168,.175,10)
 }
 for(let s of [-1,1]){at(.531*s,0,0,0,s*pi/2,0,()=>{box(side,0,0,0,1.17,.938,.019);rivets(0,0,.021,1.05,.829)
  box(red,.29,0,.022,.067,.911,.015);serial(-.139,.006,.044,.449,paint)})}
 rail(0,.757,0,.376,.031,grey)
})
// mast and narrow unit pennon
Y(iron,1.11,-1.213,.994,1.56,.112,.077);Y(blk,1.11,-1.213,1.55,2.959,.033,.017,7)
Y(metal,1.11,-1.213,2.954,3.028,.039,.039,7)
at(1.11,2.729,-1.21,0,1.23,-.05,()=>{
 let p=[[0,-.31],[.35,-.26],[.521,-.28],[1.021,-.324],[.85,-.086],[1.049,.177],[.597,.218],[.226,.247],[0,.197]]
 plate(paint,p,-.012,.024)
 for(let d of [-1,1]){box(crimson,.47,.147,d*.014,.78,.041,.008);box(crimson,.47,-.219,d*.014,.78,.041,.008)
 at(.406,-.035,d*.016,0,d==1?0:pi,0,()=>mark(0,0,0,.152))}
})
Y(iron,.85,-1.38,1.13,2.15,.021,.011,6)
const pitch=part('Trunnion',cap,0,.555,1.832)
F(base,0,0,-.11,.299,.394,.351,16);F(iron,0,0,.291,.389,.312,.302,16)
const gun=part('Recoil',pitch)
for(let [c,a,k,r,t]of [[grey,-.6,.411,.271,.262],[base,.394,.641,.288,.285],[top,.64,.711,.293,.293],[base,.709,1.241,.298,.271],[warm,1.237,1.53,.274,.187],[base,1.529,3.932,.187,.147],[red,3.481,3.563,.157,.157],[paint,3.56,3.804,.159,.154],[warm,3.804,4.367,.169,.173],[crimson,4.36,4.421,.176,.176],[grey,4.42,4.547,.181,.165],[b,4.546,4.555,.124,.124]])F(c,0,0,a,k,r,t,16)
for(let k=0;k<4;k++)at(0,0,0,0,0,k*pi/2,()=>{box(side,0,.167,4.183,.047,.026,.374);box(top,0,.29,.963,.079,.032,.398)})
part('Muzzle',gun,0,0,4.55)
for(let s of [-1,1]){
 let lr=s>0?'L':'R'
 mirror=s
 const arm=part('Arm_'+lr,body,s*1.985,1.406,-.084)
 X(smoke,0,0,-.26,.54,.534,.534)
 wheel(0,0,.465,.501)
 // exposed upper arm and fork
 block(iron,.11,-.747,.043,.712,1.504,.761,.141,.119)
 block(grey,.189,-.73,.023,.72,.792,.88,.127,.052)
 X(smoke,-1.33,.072,-.278,.584,.339,.342)
 wheel(-1.337,.072,.559,.333)
 for(let j=0;j<2;j++){let x=.002+.236*j
 Y(metal,x,.414,-1.214,-.423,.089,.09,10);Y(iron,x,.415,-.909,-.212,.128,.131,10);Y(amber,x,.415,-.77,-.687,.128,.125,10)}
 tube(blk,[[.183,-.153,-.4],[.258,-.541,-.661],[.26,-1.318,-.506],[.127,-1.44,.03]],.079)
 // sode with scalloped corners
 at(.451,-.536,.084,0,1.017,.116,()=>{
 let outline=[[-.77,.481],[-.691,.711],[-.451,.594],[.42,.555],[.689,.726],[.818,.595],[.858,-.502],[.69,-.727],[.53,-.604],[-.48,-.636],[-.695,-.721],[-.853,-.498]]
 plate(iron,outline,.059,.134)
 plate(base,outline.map(([x,y])=>[x*.981,y*.969]),.19,.132)
 plate(lip,outline.map(([x,y])=>[x*.931,y*.941]),.321,.018)
 plate(s==1?side:base,outline.map(([x,y])=>[x*.909,y*.917]),.338,.032)
 mark(0,.029,.372,.471)
 for(let y of [.484,-.479])for(let x of [-.584,.584])bolt(x,y,.37,.038)
 scratch(0,-.527,.377,.848,.098,5)
 block(warm,0,-.751,.248,1.19,.297,.27,.059,.043)
 rail(0,-.833,.333,.951,.052,steel,.198)
 box(iron,0,-.762,.389,.45,.13,.021)
 for(let i=0;i<6;i++)box(steel,-.169+i*.065,-.762,.408,.023,.069,.014)
 })
 cyl(iron,[.172,.115,-.382],[.38,.662,-.729],.084,.086,10)
 block(side,.412,.691,-.797,.41,.372,.357,.07,.03)
 const arm2=part('Forearm_'+lr,arm,.164*s,-1.335,.081)
 block(iron,0,-.751,.041,.58,1.311,.69,.104,.064)
 Y(grey,0,0,-1.485,-.834,.31,.28,10)
 hull(base,[[-1.39,.631,.694,.135,0,.091],[-1.31,.818,.874,.136,0,.102,side],[-.41,.935,.992,.196,0,.115],[-.292,.72,.8,.134,0,.097,top]])
 block(side,0,-.837,.603,.612,.803,.076,.029,.019)
 box(red,0,-1.021,.661,.437,.352,.022)
 plate(paint,[[-.188,-1.189],[0,-.867],[.188,-1.189],[.098,-1.189],[0,-1.022],[-.098,-1.189]],.675,.008)
 for(let j of [-1,1]){bolt(j*.335,-.51,.582,.032)
 F(iron,j*.17,-.533,.342,.713,.154,.132,10);F(grey,j*.17,-.533,.686,.787,.147,.14,10);F(blk,j*.17,-.533,.787,.796,.105,.1,10)}
 Y(iron,0,.077,-1.59,-1.381,.305,.312,12)
 let hand=part('Claw_'+lr,arm2,0,-1.515,.096)
 block(grey,0,-.188,0,.737,.441,.49,.083,.041)
 for(let j of [-1,0,1]){let x=j*.228
 X(smoke,-.369,.009,x-.106,x+.106,.116,.11,8)
 at(x,-.365,0,.274,0,.122*j,()=>{block(iron,0,-.197,0,.176,.432,.214,.031,.022)
  block(metal,0,-.198,.074,.14,.28,.098,.031)
  cyl(grey,[0,-.381,.007],[0,-.643,-.174],.114,.024,5)})}
 cyl(smoke,[-.234,-.091,-.09],[-.531,-.39,.07],.121,.113,6)
 cyl(grey,[-.531,-.39,.07],[-.469,-.642,.173],.128,.032,6)
}
mirror=1
for(let s of [-1,1]){
 mirror=s
 let lr=s==1?'L':'R'
 let thigh=part('Thigh_'+lr,hips,s*1.195,-.072,0)
 block(iron,.043,-.836,0,.814,1.429,.864,.183,.089)
 hull(side,[[-1.232,.886,1.013,.14,.079,0],[-.843,1.092,1.223,.204,.088,0],[-.344,1.14,1.286,.243,.064,0],[-.124,.952,1.096,.19,.039,0,base]])
 X(iron,-1.637,0,-.438,.662,.432,.429)
 wheel(-1.638,0,.603,.454)
 for(let j of [-1,1]){let x=.096+.146*j
 Y(steel,x,.516,-1.537,-.573,.09,.093,10);Y(iron,x,.516,-1.207,-.608,.144,.143,10);Y(amber,x,.526,-1.197,-1.021,.12,.125,10)}
 block(base,.163,-.696,.611,.943,.419,.159,.067,.052)
 rail(.163,-.649,.669,.676,.044,steel,.12)
 let leg=part('Shin_'+lr,thigh,s*.145,-1.66,0)
 block(iron,.048,-.906,0,.792,1.774,.912,.123,.099)
 block(warm,.02,-.788,-.123,.986,.964,.932,.109,.053)
 wheel(-.782,-.154,.497,.317)
 block(iron,0,-.817,-.616,.693,.532,.072,.026)
 for(let j=-1;j<2;j++)box(grey,0,-.815+j*.145,-.666,.59,.066,.044)
 tube(metal,[[.422,-1.125,-.426],[.487,-1.245,-.556],[.487,-1.63,-.522],[.353,-1.77,-.435]],.034)
 for(let j of [-1,1]){
 X(grey,-1.798,.026,.028,.613,.312,.303)
 let x=.046+.132*j
 Y(steel,x,.449,-1.955,-1.198,.092,.095,10);Y(iron,x,.449,-1.596,-1.296,.116,.119,10);Y(amber,x,.449,-1.561,-1.421,.119,.125,10)}
 tube(blk,[[.283,-.336,-.289],[.36,-.754,-.685],[.36,-1.687,-.614],[.249,-1.998,-.024]],.076)
 wheel(-1.833,0,.523,.326)
 at(.01,-.68,.393,-.295,.065,-.044,()=>{
 let outline=[[-.772,.834],[-.623,1.001],[-.315,.875],[.338,.875],[.62,1.03],[.757,.828],[.7,.382],[.79,-.289],[.657,-.877],[.455,-.988],[.347,-.717],[.267,-.65],[-.227,-.65],[-.32,-.701],[-.408,-.981],[-.581,-.956],[-.745,-.567],[-.739,.328]]
 plate(iron,outline,.041,.197)
 plate(side,outline.map(([x,y])=>[x*.967,y*.968]),.226,.129)
 plate(lip,outline.map(([x,y])=>[x*.929,y*.938]),.354,.02)
 plate(s==1?side:base,outline.map(([x,y])=>[x*.9,y*.909]),.372,.061)
 if(s==1){
 F(warm,.014,.321,.431,.452,.396,.396,24)
 serial(.014,.321,.459,.41,paint)
 }else{
 box(paint,0,.092,.44,.28,1.397,.009)
 for(let x of [-.184,.184])box(red,x,.091,.441,.055,1.415,.012)
 mark(0,.338,.456,.326)
 }
 for(let k=-1;k<=1;k++){box(warm,k*.207,-.293,.454,.174,.177,.039);box(iron,k*.207,-.344,.475,.133,.04,.011)}
 rivets(0,.132,.437,1.075,1.129,.034,grey)
 rail(0,-.78,.188,.968,.055,steel,.199)
 scratch(-.094,-.521,.438,.72,.165,8)
 })
 const foot=part('Foot_'+lr,leg,.044*s,-1.96,0)
 hull(blk,[[-.51,1.201,1.834,.21,0,.129],[-.331,1.346,2.013,.283,0,.119]])
 hull(grey,[[-.334,1.294,2.036,.257,0,.126],[-.192,1.36,2.008,.246,0,.114],[-.01,1.196,1.776,.255,0,.054,iron]])
 block(iron,0,.087,-.214,.937,.522,1.137,.145,.084)
 block(side,0,-.061,.591,1.036,.326,.876,.152,.038)
 wheel(0,.008,.494,.286)
 for(let i=0;i<4;i++)block(smoke,0,-.45,-.549+i*.405,1.285,.115,.149,.059)
 for(let x of [-.39,.39]){
 block(iron,x,-.185,.958,.371,.355,.409,.055,.053)
 cyl(metal,[x,-.164,1.05],[x,-.411,1.578],.173,.018,5)
 X(grey,-.153,1.048,x-.22,x+.22,.132,.121,8)}
 tube(blk,[[.49,-.085,-.702],[.537,-.085,-1.068],[-.55,-.085,-1.068],[-.489,-.085,-.702]],.062)
}
mirror=1
// Self-contained glTF, one rigid mesh per pivot, linear vertex colours.
const nodes=[],geoms=[],views=[],accessors=[],animations=[],pieces=[]
let size=0,total=0
function store(a,n=3,target=null,norm=false){
 let raw=Buffer.from(a.buffer,a.byteOffset,a.byteLength),padding=(4-raw.length%4)%4,id=views.length
 pieces.push(raw,Buffer.alloc(padding))
 let view={buffer:0,byteOffset:size,byteLength:raw.length}
 if(target)view.target=target
 views.push(view);size+=raw.length+padding
 let ac={bufferView:id,componentType:a instanceof Float32Array?5126:a instanceof Uint8Array?5121:5123,count:a.length/n,type:['','SCALAR','VEC2','VEC3','VEC4'][n]}
 if(norm)ac.normalized=true
 if(a instanceof Float32Array){let lo=Array(n).fill(Infinity),hi=Array(n).fill(-Infinity)
 for(let j=0;j<a.length;j++){let k=j%n;lo[k]=Math.min(lo[k],a[j]);hi[k]=Math.max(hi[k],a[j])}
 ac.min=lo;ac.max=hi}
 accessors.push(ac);return accessors.length-1
}
let rig=refs(model)
pose(rig,0,0)
let list=[];model.traverse(o=>list.push(o))
for(let o of list){let g=meshParts.get(o),n={name:o.name,translation:o.position.toArray(),rotation:o.quaternion.toArray()}
 if(o.children.length)n.children=o.children.map(c=>list.indexOf(c))
 if(g&&g.p.length){
 if(g.p.length/3>65535)throw Error('Index overflow')
 n.mesh=geoms.length
 let p={attributes:{POSITION:store(new Float32Array(g.p),3,34962),NORMAL:store(new Float32Array(g.n),3,34962),COLOR_0:store(new Uint8Array(g.c),4,34962,true)},indices:store(new Uint16Array(g.i),1,34963),material:0}
 geoms.push({name:o.name+'_armour',primitives:[p]});total+=g.i.length/3}
 nodes.push(n)
}
function clip(name,duration,N,fn){
 let t=store(new Float32Array(Array.from({length:N+1},(_,i)=>i*duration/N)),1)
 let ch=[],sa=[]
 let rows=list.map(n=>({translation:[],rotation:[]}))
 for(let i=0;i<=N;i++){fn(i/N)
 list.forEach((o,k)=>{rows[k].translation.push(...o.position.toArray());rows[k].rotation.push(...o.quaternion.toArray())})}
 for(let [i,row] of rows.entries())for(let path in row){
 let n=path=='translation'?3:4,arr=row[path]
 if(arr.every((x,j)=>Math.abs(x-nodes[i][path][j%n])<1e-6))continue
 ch.push({sampler:sa.length,target:{node:i,path}})
 sa.push({input:t,output:store(new Float32Array(arr),n),interpolation:'LINEAR'})}
 animations.push({name,channels:ch,samplers:sa})
}
clip('Walk',1.32,48,t=>pose(rig,t,1))
clip('Standby',4,64,t=>pose(rig,0,0,.39*sin(t*pi*2),.037*sin(t*pi*4),0,.038*sin(t*pi*2)))
clip('Fire',.96,48,t=>pose(rig,0,0,0,-.07,Math.min(1,t*21)*Math.pow(Math.max(0,1-t),5)))
clip('Patrol',5.28,192,t=>{let d=t*4%2;let a=d-.39;pose(rig,t*4,1,.37*sin(2*pi*t),-.027, a>0&&a<.93?Math.min(1,a*20)*(1-a)**6:0)})
const spec={asset:{version:'2.0',generator:'Gilgamek | Uruk Armoured Division',extras:{units:'metres',forward:'+Z',stride:3.52}},scene:0,scenes:[{name:'Gilgamek_M34',nodes:[0]}],nodes,meshes:geoms,animations,materials:[{name:'Sun-bleached enamel',pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:.18,roughnessFactor:.73}}],buffers:[{byteLength:size}],bufferViews:views,accessors}
let str=JSON.stringify(spec);str+=' '.repeat((4-Buffer.byteLength(str)%4)%4)
let js=Buffer.from(str),header=Buffer.alloc(20),bin=Buffer.alloc(8)
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+js.length+size,8);header.writeUInt32LE(js.length,12);header.write('JSON',16);bin.writeUInt32LE(size);bin.write('BIN',4)
let out=Buffer.concat([header,js,bin,...pieces])
let report=await validator.validateBytes(new Uint8Array(out))
console.log('Triangles',total,'bytes',out.length,'nodes',nodes.length,'animations',animations.map(a=>a.name),JSON.stringify(report.issues).slice(0,750))
fs.mkdirSync('generated',{recursive:true});fs.writeFileSync('generated/validation.json',JSON.stringify(report,null,2));fs.writeFileSync('generated/M34.glb',out)

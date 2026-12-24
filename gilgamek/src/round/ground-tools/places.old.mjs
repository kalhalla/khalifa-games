// What stands on each battlefield. Pure data: the rules use the footprints, the view builds the models (structures.mjs) and
// paints the roads (groundmap.mjs). x runs from the landing line (-) to the beacon (+), y across. rot is in degrees.
// Footprints are circles [along, radius] on the structure's long axis. low: blocks the way but not a shot.
export const KIND={
 dome:{foot:[[0,7]]},hall:{foot:[[0,8]]},spire:{foot:[[0,6]]},saucer:{foot:[[0,5.5]]},
 hangar:{foot:[[-8.5,7.5],[0,7.5],[8.5,7.5]]},block:{foot:[[-4.5,6],[4.5,6]]},house:{foot:[[0,5]]},court:{foot:[[-6,6.5],[6,6.5]]},
 tanks:{foot:[[-7,4.2],[0,4.2],[7,4.2]]},refinery:{foot:[[-6,6.5],[5,6]]},green:{foot:[[-8,4.2],[0,4.2],[8,4.2]]},
 solar:{foot:[[-8,4.5],[0,4.5],[8,4.5]],low:1},stack:{foot:[[-2.5,3.6],[2.5,3.6]]},shuttle:{foot:[[-3,4.5],[4,4]]},
 mast:{foot:[[0,3.2]]},drill:{foot:[[0,5]]},crane:{foot:[[0,3.4]]},pipe:{foot:[[-6,1.8],[-2,1.8],[2,1.8],[6,1.8]],low:1},wall:{foot:[[-4.5,1.6],[-1.5,1.6],[1.5,1.6],[4.5,1.6]],low:1},rover:{foot:[[0,2.6]]},
 // added for the agent round of 2026-12-24
 tower:{foot:[[0,6]]},market:{foot:[[-4,4.5],[4,4.5]]},plant:{foot:[[-6,7],[7,6]]},depot:{foot:[[-5,6],[5,6]]},relic:{foot:[[-4,3],[4,3]]},hulk:{foot:[[-10,5],[-1,6],[8,5]]},
 statue:{foot:[[0,3]]},pump:{foot:[[0,2.6]]},bunker:{foot:[[0,5]]},array:{foot:[[0,4.5]]},shack:{foot:[[0,3]]},turbine:{foot:[[0,2.2]]}}
// how much a structure takes before it comes down, and how wide it blows up if it holds fuel
const HP={dome:260,hall:420,spire:300,saucer:220,hangar:420,block:380,house:190,court:360,tanks:170,refinery:300,green:120,solar:80,stack:150,shuttle:160,mast:110,drill:200,crane:150,pipe:70,wall:90,rover:60,
 tower:520,market:120,plant:420,depot:260,relic:400,hulk:500,statue:260,pump:90,bunker:480,array:160,shack:70,turbine:90},FUEL={tanks:15,refinery:15,shuttle:11,pump:9,plant:14,rover:5,pipe:5}
for(const k in KIND){KIND[k].hp=HP[k];KIND[k].fuel=FUEL[k]||0}
const line=(k,x,y,n,dx,dy,rot,skip=[])=>Array.from({length:n},(_,i)=>i).filter(i=>!skip.includes(i)).map(i=>[k,x+i*dx,y+i*dy,rot])
export const PLACE=[
 // --- open desert: a mining outpost beside a long road, sand on every side
 {name:'desert',rim:14,rimH:6,
  rocks:[[-66,58,9],[-55,64,8],[-28,-66,9],[-14,-69,8],[36,66,9],[49,69,7],[118,-58,9],[-92,-60,7],[4,8,5],[78,56,6]],
  roads:[[[-160,2],[-90,-4],[-30,-6],[20,0],[70,4],[98,0]],[[-30,-6],[-38,-30],[-60,-38]],[[20,0],[24,26],[14,44]],[[70,4],[80,-24],[74,-46]],[[70,4],[86,24],[100,40]]],
  pads:[[12,50,12],[-80,30,9]],yards:[[-56,-40,34,24],[74,-48,40,18],[98,42,26,22],[112,0,34,34]],
  build:[['refinery',-50,-46,0],['tanks',-66,-32,90],['drill',-72,-48,0],['crane',-38,-40,0],['shuttle',12,50,20],['saucer',-6,34,0],['saucer',34,40,0],['mast',30,56,0],
   ['hangar',98,48,0],['stack',80,38,0],['stack',88,30,0],['house',112,36,0],['block',52,-20,0],['house',46,16,0],['hall',40,-44,0],['green',14,-34,0],['green',14,-24,0],
   ...line('solar',60,-57,3,26,0,0),...line('solar',60,-46,3,26,0,0,[1]),...line('pipe',-34,-13,3,16,0,0),['rover',-24,10,30],['rover',62,14,-20],['wall',-96,18,60],['wall',60,28,20],['stack',-20,-46,0],['block',-88,-30,90],['mast',-100,36,0]]},
 // --- canyon floor: a highway and a monorail between two far walls
 {name:'canyon',rim:3,rimH:21,
  rocks:[[-74,68,11],[-34,-70,12],[26,71,12],[80,-69,11],[-4,28,6],[4,33,5],[56,-34,6]],
  roads:[[[-160,-8],[-60,-8],[0,-4],[60,-4],[98,0]],[[-60,-8],[-50,26],[-30,46]],[[0,-4],[10,-30],[0,-52]],[[60,-4],[66,24],[56,46]]],
  rail:[[-150,14],[-60,14],[20,10],[90,26],[150,30]],
  pads:[[-26,52,11],[104,-46,10]],yards:[[0,-56,44,18],[56,50,34,20],[112,0,34,34]],
  build:[['hangar',-8,-60,0],['hangar',26,-60,0],['tanks',0,-46,0],['shuttle',-26,52,-30],['saucer',-48,46,0],['block',50,54,0],['block',74,54,0],['house',42,42,0],['mast',78,40,0],['refinery',-70,-44,0],['tanks',-88,-34,0],
   ['stack',30,-46,0],['stack',46,-50,0],['crane',18,-44,0],['green',-20,-30,0],['house',30,-18,0],['saucer',86,-30,0],['court',-84,40,0],['drill',100,60,0],['shuttle',104,-46,60],
   ...line('solar',-106,-56,2,26,0,0),...line('pipe',-56,-24,4,16,0,0,[2]),...line('wall',30,20,3,18,4,10),['rover',-36,4,0],['rover',44,6,10],['spire',90,52,0],['wall',-100,8,70]]},
 // --- colony: a walled town of domes, halls and courts on a street grid
 {name:'colony',rim:16,rimH:5,
  rocks:[[-104,58,7],[128,-60,8],[-90,-66,7]],
  roads:[[[-160,0],[98,0]],[[-64,42],[104,42]],[[-64,-42],[104,-42]],[[-64,-42],[-64,42]],[[-8,-42],[-8,42]],[[46,-42],[46,42]]],
  pads:[[74,60,11],[-90,28,9]],yards:[[-8,0,24,24],[-36,20,26,14],[112,0,34,34],[20,-60,44,16]],
  build:[['hall',-46,24,0],['dome',-26,24,0],['court',-34,-16,0],['house',-50,-30,0],['house',-22,-32,0],['spire',-8,20,0],['block',14,14,0],['dome',32,18,0],['house',14,30,0],['house',32,32,0],
   ['green',12,-14,0],['green',12,-24,0],['hall',34,-20,0],['house',30,-34,0],['block',66,18,90],['dome',84,24,0],['court',66,-20,90],['house',84,-30,0],['spire',84,-14,0],['dome',-46,-60,0],['dome',-28,-62,0],['saucer',-10,-60,0],
   ['hangar',22,-62,0],['tanks',52,-58,0],['refinery',76,-62,0],['hangar',-40,60,0],['stack',-14,58,0],['stack',-2,66,0],['block',14,58,0],['house',32,58,0],['mast',46,60,0],['shuttle',74,60,15],['house',98,60,0],
   ...line('solar',100,-56,1,0,0,90),['shuttle',-90,28,-20],['wall',-76,-20,90],['wall',-76,16,90],['wall',-76,34,90],['wall',-76,-34,90],['rover',-60,6,0],['rover',50,-6,180],['rover',4,-4,0],['crane',58,-46,0]]}]
// circles for the rules: [x, y, radius, kind, structure], kind 0 rock, 2 building, 4 low; structure is its place in P.build, or -1. flip mirrors the whole place left to right.
export function footprints(P,flip){
 const s=flip?-1:1,out=P.rocks.map(([x,y,r])=>[x,y*s,r,0,-1])
 P.build.forEach(([k,x,y,rot],w)=>{const K=KIND[k],a=rot*Math.PI/180*s;for(const [d,r] of K.foot)out.push([Math.round((x+Math.cos(a)*d)*10)/10,Math.round((y*s+Math.sin(a)*d)*10)/10,r,K.low?4:2,w])})
 return out
}

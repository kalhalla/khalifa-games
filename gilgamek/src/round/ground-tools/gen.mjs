import fs from 'node:fs'
import {site,smooth,pd,feet} from './lib.mjs'
import {spawnSync} from 'node:child_process'
const S=[]
// 0 ---------------------------------------------------------------- a mine that sprawled: pit head in the south, workers' huts in the north
S.push({name:'desert, Borehole Nine',rim:10,rimH:7,look:{dune:.8,dir:.35,wash:[.72,.46,.32],stone:.9},
 rocks:[[-70,71,8,9],[-58,77,8],[-80,64,5.5],[-22,24,5.5,6],[-13.5,29.5,4.2],[-2,-73,7.5,10],[-13,-78,7],[44,75,7],[33,79,8,8],[128,-64,9,9],[119,-73,8],[135,-53,6],[131,57,8],[122,66,6.5],[136,70,8,11],[-110,-74,7],[-99,-80,8]],
 roads:[[[-164,40],[-124,35],[-88,17],[-62,-12],[-36,-36],[-2,-39],[28,-22],[42,6],[68,20],[96,8]],[[10,-106],[26,-60],[52,-38],[80,-34],[112,-46],[166,-38]],[[42,6],[30,36],[0,46],[-30,56],[-46,106]],[[-62,-12],[-78,-40],[-94,-60]]],
 roadW:[8.4,6.6,5,4.4],
 ways:[[[-128,34],[-88,17],[-62,-12],[-36,-36],[-2,-39],[28,-22],[42,6],[68,20],[96,8]],[[-128,-20],[-92,-26],[-62,-48],[-28,-60],[0,-58],[28,-57],[52,-38],[80,-34],[104,-15]],[[-128,50],[-88,52],[-52,46],[-30,52],[0,46],[30,38],[56,46],[86,38],[105,13]]],
 pads:[[74,68,9]],
 craters:[[-104,-8,9],[-70,16,5],[36,-6,6.5],[-36,78,7],[110,40,8],[62,28,4],[-30,42,3.6],[84,-66,6],[16,38,4.4]],channels:[],
 fill({lot,find}){
  lot(-14,-27,['plant','tanks','drill'],{r:12});lot(6,-22,['tower'],{r:10});lot(-44,-71,['refinery','stack'],{r:14,rot:4,turn:10});lot(-74,-72,['drill','shack'],{rot:200})
  lot(44,-62,['stack','shack'],{});lot(52,-34,['hangar','tanks'],{r:14});lot(72,-68,['block','stack'],{});lot(34,-26,['pump','rover'],{})
  lot(22,30,['market','house','shack'],{});lot(44,38,['court'],{});lot(44,64,['house','shack'],{});lot(22,64,['dome','shack'],{});lot(8,66,['green','house'],{});lot(-42,34,['shack','statue','shack'],{});lot(-62,58,['house','shack'],{})
  lot(74,68,['shuttle'],{rot:35});lot(94,58,['saucer','mast'],{});lot(66,22,['hall'],{});lot(84,14,['bunker'],{});lot(86,-22,['bunker','house'],{});lot(118,-34,['array','shack'],{});lot(124,32,['stack','block'],{})
  lot(-34,8,['solar'],{turn:60});lot(-8,16,['wall'],{turn:90});lot(28,2,['wall'],{turn:120});lot(16,-14,['wall'],{turn:120});lot(54,-12,['pipe'],{turn:60});lot(-30,-8,['tanks','pump'],{turn:60});lot(-50,14,['wall'],{turn:180});lot(-24,-66,['solar'],{turn:30});lot(48,4,['rover'],{turn:200});lot(-84,34,['turbine'],{});lot(-68,-14,['pipe'],{});lot(100,-68,['turbine'],{});lot(134,4,['turbine'],{});lot(-2,-6,['pipe'],{turn:20});lot(74,-14,['wall'],{rot:80});lot(-34,-62,['rover'],{turn:200});lot(12,-4,['pump'],{})
 }})
// 1 ---------------------------------------------------------------- canyon floor: road and rail thread between fins of rock along a dry river
S.push({name:'canyon, the Narrows',rim:3,rimH:22,look:{dune:.25,dir:1.2,wash:[.66,.33,.2],stone:1.3},
 rocks:[[-78,72,11],[-64,78,10],[-90,79,9],[-86,60,5],[-40,-72,11],[-26,-77,10],[-54,-79,9],[-28,-62,5.5],[-34,10,9,15],[-24,17,7,12],[-43,3,6,9],[-15,23,4.4,7],[24,74,10],[12,79,9],[36,79,8],[30,62,5],[42,-22,6.5,12],[84,-71,10],[98,-77,10],[70,-79,9],[132,62,11],[120,72,10],[140,48,9],[135,-60,10],[143,-46,8],[0,-32,4.5,7]],
 roads:[[[-164,-26],[-122,-20],[-88,-28],[-56,-24],[-24,-40],[10,-50],[42,-44],[62,-24],[80,-8],[98,-2]],[[-88,-28],[-76,6],[-58,36],[-22,47],[14,40],[36,18],[62,-24]],[[14,40],[44,50],[80,44],[110,50],[168,14]]],
 roadW:[8.4,5.6,4.6],
 rail:[[-160,30],[-122,40],[-80,46],[-46,60],[-8,62],[30,54],[64,36],[94,30],[124,36],[164,44]],
 ways:[[[-128,-22],[-88,-28],[-56,-24],[-24,-40],[10,-50],[42,-44],[62,-24],[80,-8],[98,-2]],[[-128,2],[-94,4],[-66,-2],[-46,-14],[-18,-18],[10,-4],[34,6],[62,6],[98,3]],[[-128,16],[-90,16],[-76,8],[-58,36],[-22,47],[14,40],[44,50],[80,44],[104,15]]],
 pads:[[104,-50,9]],
 craters:[[-108,2,6],[-60,-8,3.6],[26,-14,5],[88,20,4.5],[-10,62,4],[62,-26,3.4]],channels:[{w:11,p:[[-170,6],[-120,-4],[-70,-6],[-46,-32],[-14,-28],[8,-12],[30,16],[66,14],[92,-24],[120,-28],[170,-10]]}],
 fill({lot,find}){
  lot(-62,54,['refinery','tanks'],{rot:20});lot(-100,70,['drill'],{});lot(-8,60,['hangar'],{});lot(12,58,['stack','shack'],{});lot(54,64,['tower','house'],{});lot(76,62,['depot','stack'],{});lot(96,50,['court'],{})
  lot(26,28,['market','shack'],{});lot(-2,32,['house','shack'],{});lot(68,30,['house','statue'],{});lot(-52,20,['pump','rover'],{})
  lot(-66,-38,['block','shack'],{});lot(-12,-68,['plant','pump'],{});lot(16,-64,['tanks','crane'],{});lot(34,-66,['stack'],{});lot(56,-58,['hangar','house'],{r:20});lot(30,-20,['hall','stack'],{});lot(26,-34,['depot','stack'],{});lot(66,-34,['green','house'],{});lot(104,-50,['shuttle'],{rot:300});lot(122,-34,['saucer'],{});lot(124,14,['spire'],{})
  lot(74,10,['bunker'],{});lot(84,-22,['bunker','mast'],{});lot(98,28,['array'],{})
  lot(12,18,['wall'],{turn:90});lot(28,-8,['wall'],{turn:90});lot(-4,8,['wall'],{turn:80});lot(-74,-14,['pipe'],{turn:50});lot(-30,-6,['pipe'],{turn:50});lot(58,-34,['pipe'],{turn:90});lot(-86,-60,['solar'],{turn:20});lot(-104,-68,['turbine'],{});lot(-90,34,['turbine'],{});lot(36,-36,['wall'],{turn:120});lot(60,8,['wall'],{turn:50});lot(-2,-24,['rover'],{turn:200});lot(-44,-36,['rover'],{turn:200});lot(90,4,['wall'],{rot:80});lot(112,-26,['turbine'],{});lot(126,-14,['shack','rover'],{})
 }})
// 2 ---------------------------------------------------------------- old colony: lanes fan out from a round square, with half its ring wall gone
S.push({name:'colony, Old Tharsis',rim:18,rimH:6,look:{dune:.45,dir:.1,wash:[.6,.42,.34],stone:.6},
 rocks:[[-88,71,8,8],[-77,77,7],[-60,-75,7],[-70,-79,8,9],[132,-70,9,10],[121,-77,7],[136,66,8]],
 roads:[[[-164,-14],[-120,-12],[-82,2],[-44,3],[-10,-5],[14,-4]],[[26,-2],[50,8],[76,7],[98,1]],[[14,6],[2,26],[-20,38],[-46,60],[-74,106]],[[22,7],[34,30],[28,54],[46,106]],[[12,-14],[-6,-34],[-10,-56],[-30,-106]],[[25,-13],[48,-32],[78,-42],[104,-58],[166,-50]],[[-44,3],[-36,-20],[-6,-34],[22,-46],[48,-32]],[[34,30],[62,38],[88,30],[104,13]],[[78,-42],[90,-26],[103,-13]]],
 roadW:[7.6,7.2,5,4.6,4.8,6,4.2,5.4,4.6],plaza:[20,-3,13],
 ways:[[[-128,-12],[-82,2],[-44,3],[-10,-5],[6,-6],[18,-14],[31,-8],[50,8],[76,7],[98,1]],[[-128,46],[-80,54],[-46,60],[-20,38],[2,27],[34,30],[62,38],[88,30],[104,13]],[[-128,-42],[-84,-44],[-48,-44],[-22,-42],[-6,-34],[22,-46],[48,-32],[78,-42],[90,-26],[103,-13]]],
 pads:[[-72,-60,8.5]],
 craters:[[-108,22,7],[-62,30,5],[60,56,4.4],[122,40,5],[70,-20,3.6],[-96,-66,5]],channels:[],
 fill({lot,find,put}){
  put('statue',20,-3,200)
  lot(4,14,['hall'],{r:9});lot(32,12,['court','house'],{r:14});lot(34,-14,['spire'],{r:12});lot(4,-19,['block','house'],{r:12});lot(-14,8,['market','house'],{r:13});lot(-22,-14,['house','shack'],{r:13})
  lot(14,40,['house','block','shack'],{});lot(48,46,['dome','green'],{});lot(-34,24,['court','house'],{});lot(-22,56,['green','house'],{});lot(8,64,['house','saucer'],{});lot(-62,16,['house','relic'],{});lot(-60,66,['depot','stack'],{})
  lot(12,-60,['hall','house'],{});lot(34,-60,['house','court'],{});lot(28,-32,['dome','shack'],{});lot(58,-52,['tanks','pump'],{});lot(84,-60,['hangar','stack'],{});lot(-26,-60,['green','house'],{});lot(-56,-32,['dome','shack'],{});lot(-52,-18,['tower','shack'],{});lot(-72,-60,['shuttle'],{rot:140})
  lot(62,-16,['market','house'],{});lot(50,22,['house','shack'],{});lot(98,28,['saucer'],{});lot(76,52,['house','spire'],{});lot(78,-10,['bunker'],{});lot(84,18,['bunker'],{});lot(106,54,['plant'],{});lot(124,-34,['array','house'],{});lot(128,14,['mast'],{});lot(104,-70,['stack','shack'],{})
  // the old ring wall, more gap than wall now
  for(const [x,y,t] of [[-74,-14,100],[-77,-28,75],[-74,28,110],[-68,44,130]])lot(x,y,['wall'],{rot:t,turn:14,r:8,same:1});lot(-46,-32,['wall'],{rot:60});lot(44,-8,['wall'],{turn:90});lot(48,-68,['rover'],{turn:200})
 }})
// 3 ---------------------------------------------------------------- dunes: a broken transport across an avenue of something much older
S.push({name:'desert, the Wreck of the Halcyon',rim:22,rimH:5,look:{dune:1.35,dir:.55,wash:[.78,.52,.3],stone:.5},
 rocks:[[-60,-70,8,8],[-49,-76,7],[62,72,9,9],[74,78,8],[50,78,6],[134,-62,8,10],[126,-71,7],[-94,72,7],[20,-34,5,5],[13,-41,4,3.5]],
 roads:[[[-164,-34],[-118,-26],[-80,-34],[-40,-22],[-8,-14],[26,-12],[60,-22],[88,-14],[100,-6]],[[-80,-34],[-62,-6],[-44,16],[-26,20]],[[0,106],[20,64],[52,40],[80,42],[116,64],[130,106]]],
 roadW:[4.8,3.6,4],trail:1,
 ways:[[[-128,-27],[-80,-34],[-40,-22],[-8,-14],[26,-12],[60,-22],[88,-14],[100,-6]],[[-128,10],[-92,12],[-56,-4],[-36,24],[2,40],[40,34],[76,40],[104,14]],[[-128,-48],[-90,-54],[-50,-52],[-16,-58],[20,-62],[56,-56],[88,-44],[106,-16]]],
 pads:[],furrow:[[-100,52],[-62,44],[-24,26],[4,12],[26,6]],
 craters:[[36,2,10],[-104,34,8],[-34,-40,5.5],[66,10,5],[92,62,7],[-10,68,6],[112,-66,6],[-72,20,4]],channels:[],
 fill({lot,find,put}){
  // the wreck: nose, belly and tail along the furrow it cut
  lot(34,8,['hulk'],{rot:-14,turn:6});lot(-6,18,['hulk','stack'],{rot:-38,turn:10,same:1});lot(-52,40,['hulk'],{rot:20,turn:20,same:1});lot(14,22,['tanks'],{rot:50});lot(8,2,['stack','pipe'],{turn:90});lot(-28,38,['rover','stack'],{turn:180});lot(52,14,['crane'],{})
  // the avenue: pairs that no longer match, leading at a slant to the beacon
  lot(-2,-32,['relic'],{rot:20});lot(24,-48,['relic','statue'],{rot:10});lot(44,-34,['statue'],{});lot(52,-8,['relic'],{rot:-30});lot(72,-34,['relic','statue'],{rot:-5});lot(72,2,['statue','relic'],{rot:-20});lot(110,30,['spire'],{});lot(-26,-6,['statue'],{});lot(-22,-32,['relic'],{rot:80});lot(-58,-20,['statue','relic'],{rot:40})
  lot(88,22,['tower'],{});lot(108,-46,['relic'],{rot:40});lot(122,-38,['hall'],{})
  // salvagers
  lot(18,52,['market','shack','pump'],{});lot(48,48,['depot','shack'],{});lot(-12,54,['shack','house'],{});lot(84,56,['mast','shack','tanks'],{});lot(112,48,['bunker','house'],{});lot(68,-68,['dome','pump'],{});lot(38,-72,['shack','rover'],{});lot(-4,-72,['drill','shack'],{});lot(-82,-70,['array','shack'],{});lot(-66,62,['shack','turbine'],{})
  lot(82,-6,['bunker'],{});lot(-34,-72,['solar'],{turn:40});lot(-86,-14,['wall'],{turn:120});lot(-44,8,['wall'],{turn:120});lot(18,-24,['wall'],{turn:60});lot(60,28,['wall'],{turn:120});lot(-18,-44,['wall'],{turn:120});lot(-76,30,['rover'],{turn:200});lot(128,20,['turbine'],{});lot(134,-10,['house','shack'],{});lot(92,2,['wall'],{rot:95});lot(-88,50,['pipe'],{turn:180});lot(66,-46,['wall'],{})
 }})
// 4 ---------------------------------------------------------------- canyon with a breached dam across it and a power house below
S.push({name:'canyon, Hydra Works',rim:4,rimH:24,look:{dune:.15,dir:.9,wash:[.52,.34,.27],stone:1.1},
 rocks:[[-26,76,12],[-18,64,8,17],[-40,80,10],[-20,-74,12],[-12,-62,7.5,16],[-34,-79,10],[-23,33,6.5,13],[-14,-22.5,6,11],[60,77,9],[72,79,10],[50,-77,10],[38,-80,9],[108,75,9],[120,79,10],[138,60,10],[118,-73,10],[132,-66,8.5],[-92,74,9],[-104,79,8],[-84,-73,9],[-72,-79,8]],
 roads:[[[-164,-6],[-120,-10],[-86,2],[-52,10],[-20,6],[10,14],[30,40],[62,50],[92,38],[118,48],[166,40]],[[-86,2],[-66,-26],[-40,-40],[-8,-42],[24,-32],[42,-8],[72,-5],[98,-2]],[[24,-32],[52,-58],[90,-60],[120,-50],[166,-56]]],
 roadW:[8,6.4,5],
 ways:[[[-128,-10],[-86,2],[-52,10],[-20,6],[10,14],[30,40],[62,50],[88,36],[105,13]],[[-128,-38],[-90,-36],[-66,-26],[-40,-40],[-8,-42],[24,-32],[42,-8],[72,-5],[98,-2]],[[-128,40],[-84,40],[-50,46],[-26,49],[4,46],[30,40],[62,50]],[[24,-32],[52,-58],[84,-52],[104,-15]],[[10,14],[30,17],[60,21],[84,10],[98,4]]],
 pads:[[88,64,8.5]],mud:[-78,-4,64,60],sill:[[-27,60],[-20,24],[-15,-8],[-15,-58]],
 craters:[[-104,18,6],[-56,-54,5],[64,-14,4.5],[112,-46,6],[28,62,4]],channels:[{w:13,p:[[-20,-2],[6,-6],[30,18],[58,24],[84,24],[112,34],[170,44]]}],
 fill({lot,find}){
  // what stands of the dam, from wall to wall
  lot(-22,22,['bunker'],{rot:90,r:7});lot(-17,-10,['bunker','tower'],{rot:85,r:9});lot(-15,-54,['bunker'],{r:9});lot(-24,58,['tower'],{r:12,same:1})
  // the power house and its yard
  lot(14,-10,['plant'],{rot:70});lot(66,34,['tanks'],{turn:60});lot(16,28,['plant','pump'],{rot:160,same:1});lot(60,-28,['refinery','stack'],{rot:15});lot(4,-26,['pump','pipe'],{});lot(8,-56,['hangar','house'],{});lot(30,-54,['block','shack'],{});lot(110,-24,['array','house'],{})
  lot(66,-56,['dome','house'],{});lot(86,-54,['court','shack'],{});lot(28,66,['house','shack'],{});lot(6,62,['green','shack'],{});lot(56,66,['market','house'],{});lot(88,64,['shuttle'],{rot:250});lot(44,28,['stack','pump'],{});lot(84,22,['bunker'],{});lot(80,-14,['bunker','statue'],{});lot(118,36,['mast','house'],{});lot(126,-34,['saucer','stack'],{});lot(56,-8,['crane','stack'],{})
  // the dry lake bed above it
  lot(-60,-8,['hulk'],{rot:115});lot(-70,24,['pump','pipe'],{turn:90});lot(-88,-54,['solar'],{turn:40});lot(-48,-22,['wall'],{turn:90});lot(-46,60,['drill','shack'],{});lot(-68,56,['shack','rover'],{});lot(-36,20,['wall'],{turn:60});lot(-44,-6,['wall'],{turn:60});lot(-44,-60,['turbine'],{});lot(-62,42,['turbine'],{});lot(-104,-68,['turbine'],{});lot(26,8,['pipe'],{turn:40});lot(50,4,['wall'],{turn:90});lot(130,8,['turbine'],{});lot(70,-20,['turbine'],{});lot(90,-6,['wall'],{rot:75});lot(-30,-26,['rover'],{turn:200});lot(108,-60,['depot'],{})
 }})
// 5 ---------------------------------------------------------------- spaceport town: a patched runway at a slant, hangars along the bend of the taxiway, a market street behind
S.push({name:'colony, Port Chryse',rim:14,rimH:5,look:{dune:.55,dir:-.3,wash:[.56,.44,.4],stone:.6},
 rocks:[[-96,-74,8,8],[-84,-79,7],[104,76,8,8],[116,79,7],[134,-68,8],[-34,79,6],[-24,76,5]],
 roads:[[[-164,28],[-122,24],[-90,6],[-60,-2],[-34,-16],[-4,-18],[22,-4],[36,22],[62,34],[90,24],[103,11]],[[-34,-16],[-24,-42],[6,-59],[48,-56],[84,-63],[166,-44]],[[-60,-2],[-50,28],[-24,46],[-2,58],[10,106]],[[22,-4],[52,-15],[78,-10],[98,-3]],[[36,22],[24,46],[-2,58]]],
 roadW:[8,6.6,5.4,6,4.4],runway:[-104,-32,-34,-66,12],
 ways:[[[-128,25],[-90,6],[-60,-2],[-34,-16],[-4,-18],[22,-4],[52,-15],[78,-10],[98,-3]],[[-128,48],[-84,46],[-50,28],[-24,46],[-2,58],[24,46],[46,50],[76,46],[104,14]],[[-128,-28],[-96,-34],[-60,-46],[-24,-42],[6,-59],[48,-56],[76,-36],[104,-15]]],
 pads:[[-4,14,12],[-66,62,9.5],[24,-34,9]],
 craters:[[-104,58,6],[66,18,4.6],[-52,-26,4],[122,40,6],[-6,-74,5]],channels:[],
 fill({lot,find}){
  lot(-4,14,['shuttle'],{rot:35,turn:20,r:4});lot(-66,62,['shuttle'],{rot:290,r:4});lot(24,-34,['shuttle'],{rot:165,r:3,same:1})
  lot(20,14,['tower','saucer'],{});lot(-26,18,['hall'],{});lot(-34,2,['hangar'],{});lot(-20,58,['hangar','stack'],{});lot(-68,32,['depot','rover'],{});lot(-44,54,['tanks','pump'],{});lot(-12,-34,['refinery','pump'],{});lot(0,-40,['crane'],{})
  lot(-20,-66,['hangar','stack','crane'],{r:14});lot(26,-70,['depot','stack','stack'],{});lot(44,-36,['tanks','house'],{});lot(50,-20,['court','shack'],{});lot(20,-16,['mast'],{r:18})
  lot(28,58,['block','house'],{});lot(16,30,['market','shack'],{});lot(56,30,['house','market'],{});lot(58,66,['dome','house','shack'],{});lot(80,64,['green','house'],{});lot(60,12,['block','house'],{});lot(80,28,['spire'],{});lot(84,-30,['house','plant'],{});lot(64,-74,['house','shack'],{});lot(66,-44,['court'],{});lot(98,-68,['house','saucer'],{});lot(120,-36,['array'],{});lot(84,8,['bunker'],{});lot(124,20,['hall','shack'],{});lot(84,-46,['bunker'],{});lot(120,58,['house'],{});lot(-2,70,['house','shack'],{})
  lot(42,-10,['wall'],{turn:90});lot(-58,14,['wall'],{turn:90});lot(-74,-16,['wall'],{turn:90});lot(8,-4,['pipe'],{turn:50});lot(-20,-4,['rover'],{turn:200});lot(-78,-4,['rover'],{turn:200});lot(-66,-72,['solar'],{turn:20});lot(74,-20,['wall'],{});lot(2,30,['wall'],{turn:90});lot(-90,66,['turbine'],{});lot(88,-6,['statue'],{})
 }})
export const SPEC=S
const out=S.map((s,i)=>site(4001+i*577+(+process.argv[3]||0),s))
out.forEach((o,i)=>{console.log(i,o.spec.name,o.build.length,'circles',o.circ.length,'unplaced',o.fail.length);for(const f of o.fail)console.log('   ',f.join(' '))
 for(const w of o.ways){let m=1e9,at;for(const [x,y] of w)for(const c of o.circ){const d=Math.hypot(x-c[0],y-c[1])-c[2];if(d<m){m=d;at=[x|0,y|0,c[3],c[4]]}}if(m<5.4)console.log('   way pinched',m.toFixed(1),at.join())}})
if(process.argv[2]==='write'){
 const J=v=>JSON.stringify(v,(k,x)=>typeof x==='number'?Math.round(x*100)/100:x).replace(/"([a-zA-Z]+)":/g,'$1:').replace(/"/g,"'")
 const head=fs.readFileSync(new URL('./head.txt',import.meta.url),'utf8'),tail=fs.readFileSync(new URL('./tail.txt',import.meta.url),'utf8'),note=['a mine that sprawled round its pit head, with the workers\' huts across the road','road and rail thread between fins of rock along a dry river','lanes fan out from a round square; more gap than wall is left of the old ring','a broken transport lies across an avenue of something much older','a breached dam from wall to wall, its power house below and a dry lake above','a patched runway at a slant, three pads, a market street behind']
 const body=out.map((o,i)=>{const s=o.spec,b=o.build;let rows='';for(let k=0;k<b.length;k+=7)rows+='   '+b.slice(k,k+7).map(J).join(',')+(k+7<b.length?',\n':'');const ex=['craters','channels','plaza','furrow','mud','sill','runway','trail'].filter(k=>s[k]).map(k=>k+':'+J(s[k])).join(',')
  return ` // --- ${note[i]}\n {name:'${s.name}',rim:${s.rim},rimH:${s.rimH},look:${J(s.look)},\n  rocks:${J(s.rocks)},\n  roads:${J(s.roads)},\n  roadW:${J(s.roadW)},${s.rail?'\n  rail:'+J(s.rail)+',':''}\n  pads:${J(s.pads)},yards:[],\n  ${ex},\n  build:[\n${rows}]}`}).join(',\n')
 fs.writeFileSync(new URL('../ground/src/duel/places.mjs',import.meta.url),head+'export const PLACE=[\n'+body+']\n'+tail);console.log('written')}
fs.writeFileSync('/tmp/ground.json',JSON.stringify(out.map(o=>({name:o.spec.name,circ:o.circ,roads:o.roads,W:o.spec.roadW,ways:o.ways,build:o.build,pads:o.spec.pads,rail:o.spec.rail,ch:o.spec.channels,cr:o.spec.craters,fail:o.fail}))))
spawnSync('python3',[new URL('./plot.py',import.meta.url).pathname],{stdio:'inherit'})

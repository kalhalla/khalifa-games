// The Mars Fleet: 48 vehicles in six classes. What a vehicle does in battle comes from its class (how tough, how fast,
// does it fly) and its equipment (what it fires, how it helps the squads near it), scaled by its size.
// A squad is worth about the same whatever you pick, so light vehicles come in threes and fours and a heavy one comes alone.
const RAW=[
 ['M01','Rook','Meks','Line infantry','twin',1,1.67,5.34],
 ['M02','Kestrel','Meks','Jump interceptor','rail',0.85,1.63,5.01],
 ['M03','Pilgrim','Meks','Relay guard','shield',1.04,1.79,6.09],
 ['M04','Jackal','Meks','Pursuit','burst',0.94,1.43,5.3],
 ['M05','Bishop','Meks','Mobile jammer','dish',1,1.47,7.45],
 ['M06','Atlas','Meks','Heavy breacher','twin',1.32,2.21,8.2],
 ['M07','Mantis','Meks','Close assault','claw',0.96,1.67,5.13],
 ['M08','Ibex','Meks','Ridge patrol','rail',1.12,1.99,6.56],
 ['M09','Harrier','Meks','Rapid response','burst',0.91,1.41,5.6],
 ['M10','Custodian','Meks','Shield wall','shield',1.17,1.95,6.25],
 ['M11','Harp','Meks','Indirect fire','rocket',1.05,1.6,5.88],
 ['M12','Anvil','Meks','Siege guard','heavy',1.34,2.24,8.19],
 ['M13','Tern','Meks','Scout tripod','eye',0.81,1.42,3.87],
 ['M14','Strider','Meks','Survey tripod','rail',1.08,2.49,5.68],
 ['M15','Bastion','Meks','Fortress tripod','heavy',1.4,3.15,8.27],
 ['M16','Lantern','Meks','Signal tripod','dish',0.94,1.65,6],
 ['M17','Scarab','Meks','Ambush crawler','claw',0.85,1.5,4.06],
 ['M18','Mule','Meks','Supply walker','cargo',1,1.97,4.96],
 ['M19','Oracle','Meks','Long-range spotter','eye',1.17,1.83,8.18],
 ['M20','Goliath','Meks','Heavy siege crawler','rocket',1.4,2.89,7.94],
 ['T01','Flint','Armour','Patrol tank','burst',0.83,1.65,3.43],
 ['T02','Basalt','Armour','Breakthrough tank','heavy',1.04,2.31,4.3],
 ['T03','Rampart','Armour','Armoured shield','shield',1,1.98,4.13],
 ['T04','Sirocco','Armour','Fast tank','rail',0.88,2.47,3.63],
 ['T05','Obsidian','Armour','Heavy destroyer','rocket',1.22,2.71,5.04],
 ['T06','Cairn','Armour','Twin siege tank','twin',1.3,3.05,5.37],
 ['A01','Chord','Artillery','Field gun','rail',1,2.97,6.73],
 ['A02','Vesper','Artillery','Rocket battery','rocket',1,2.13,4.53],
 ['A03','Hammer','Artillery','Heavy howitzer','heavy',1.18,2.91,6.94],
 ['A04','Caldera','Artillery','Twin mortar','twin',1.14,2.54,5.95],
 ['A05','Comet','Artillery','Salvo carrier','rocket',1.25,2.84,7.73],
 ['A06','Quake','Artillery','Siege rail','rail',1.42,4.2,9.56],
 ['D01','Midge','Drones','Scout','eye',0.52,1.21,1.19],
 ['D02','Shrike','Drones','Interceptor','burst',0.7,1.48,1.01],
 ['D03','Kite','Drones','Radar picket','dish',0.85,2.11,1.93],
 ['D04','Finch','Drones','Combat escort','twin',0.93,2.65,1.34],
 ['D05','Petrel','Drones','Attack drone','rocket',1.07,2.26,1.71],
 ['D06','Halo','Drones','Electronic screen','shield',1.26,3.61,2.39],
 ['B01','Pollen','Aerostats','Germ Dart marker','dart',0.95,3.14,8.34],
 ['B02','Samara','Aerostats','Tandem marker','dart',1.05,3.46,9.22],
 ['B03','Thistle','Aerostats','Long-watch marker','dart',1.26,2.81,12.46],
 ['B04','Nimbus','Aerostats','Cluster marker','dart',1.38,4.2,12.11],
 ['R01','Lynx','Rovers','Pathfinder','eye',0.73,1.3,3.32],
 ['R02','Portage','Rovers','Recovery carrier','cargo',0.95,1.79,3.89],
 ['R03','Badger','Rovers','Terrain engineer','claw',1.07,2.36,4.38],
 ['R04','Signal','Rovers','Communications','dish',1,2.12,4.53],
 ['R05','Citadel','Rovers','Troop transport','shield',1.25,2.81,5.12],
 ['R06','Ox','Rovers','Heavy repair','cargo',1.33,3.25,5.85]]
export const CLASSES={
 Meks:{label:'Meks',hp:104,speed:5,acc:1},
 Armour:{label:'Tanks',hp:150,speed:5.6,acc:1},
 Artillery:{label:'Artillery',hp:84,speed:3.6,acc:1,reach:1.25,lob:1},
 Drones:{label:'Drones',hp:42,speed:9,acc:1,air:7},
 Aerostats:{label:'Airships',hp:92,speed:3.8,acc:1,air:5},
 Rovers:{label:'Rovers',hp:92,speed:7.6,acc:1}}
// dmg a shot, fire seconds between shots, range in metres; aura: what it does for the squads around it
export const TOOLS={
 twin:{dmg:8.6,fire:.72,range:26,text:'Twin cannon. Steady fire at medium range.'},
 rail:{dmg:27,fire:2.3,range:35,text:'Rail gun. One hard, accurate shot at long range.'},
 burst:{dmg:4.2,fire:.34,range:24,small:.85,text:'Rotary guns. Shreds infantry and drones.'},
 heavy:{dmg:27,fire:2.4,range:30,splash:3.4,siege:1,text:'Heavy gun. Blast damage, goes for the beacon.'},
 rocket:{dmg:17.5,fire:3,range:32,splash:4,lob:1,siege:1,text:'Rockets. Arc over cliffs into a wide blast.'},
 claw:{dmg:38,fire:1.05,range:9,hp:2.1,quick:1.3,small:.9,text:'Claws. Tough and quick, has to get close.'},
 shield:{dmg:5,fire:.7,range:22,hp:1.35,aura:'shield',text:'Shields. Squads beside it take a third less damage.'},
 dish:{dmg:5,fire:.72,range:24,aura:'jam',text:'Jammer. Enemies near it shoot a third less accurately.'},
 eye:{dmg:7.5,fire:.72,range:28,aura:'spot',text:'Scanner. Squads beside it hit more often.'},
 cargo:{dmg:6,fire:.72,range:22,aura:'repair',text:'Supplies. Repairs and heals the squads beside it.'},
 dart:{dmg:9,fire:1.3,range:30,mark:1,aura:null,text:'Marker darts. What it hits takes a third more damage.'}}
export const AURA_R=15
const round=Math.round,max=Math.max,min=Math.min
// how much each vehicle's numbers are nudged after thousands of test battles, so no pick is a waste (tools/balance.mjs)
export const TUNE={M01:1.06,M02:0.93,M03:0.87,M04:1.07,M05:1.05,M06:0.92,M07:1.39,M08:0.81,M09:1.05,M10:0.77,M11:0.85,M12:1.04,M13:0.92,M14:0.93,M15:1.16,M16:1.16,M17:1.41,M18:1.1,M19:0.96,M20:0.96,T01:1.03,T02:1.17,T03:0.64,T04:0.82,T05:1.07,T06:0.96,A01:0.55,A02:0.96,A03:0.85,A04:0.89,A05:0.85,A06:0.89,D01:1.2,D02:1.22,D03:1.34,D04:1.04,D05:0.87,D06:1.05,B01:1.21,B02:1.14,B03:1.18,B04:1.05,R01:0.92,R02:1.12,R03:1.83,R04:0.98,R05:0.72,R06:0.89}
export const FLEET=RAW.map(([id,name,type,role,tool,scale,r,h],i)=>{
 const C=CLASSES[type],W=TOOLS[tool],z=scale**1.35
 let hp=C.hp*(W.hp||1)*z,dmg=W.dmg*(W.splash?scale:z)*(C.air?.85:1)
 // worth: staying power times hitting power, with something for reach, speed and usefulness to others
 const dps=dmg/W.fire*(W.splash?1.7:1)*(W.mark?1.8:1)*(.55+W.range*(C.reach||1)/58)+(W.aura?5:0),worth=Math.sqrt(hp*dps)*(C.air?1.15:1)
 const n=max(1,min(4,round(74/worth))),even=74/(worth*n),t=(TUNE[id]||1)*even**1.0
 return {id,i,name,type,role,tool,n,hp:round(hp*t),speed:+(C.speed*(W.quick||1)*(1.18-.18*scale)).toFixed(2),range:round(W.range*(C.reach||1)),dmg:+(dmg*Math.sqrt(t)).toFixed(1),fire:W.fire,
  r:min(r,C.air?3:4.2),scale:scale*.92,rank:W.siege?0:W.aura||C.air?2:1,splash:W.splash||0,air:C.air||0,lob:!!(C.lob||W.lob),aura:W.aura||null,mark:!!W.mark,siege:!!W.siege,small:W.small?1:0,gap:max(6.5,min(r,3.4)*2+3),label:name,text:W.text,h,vehicle:true}})
export const byId=Object.fromEntries(FLEET.map(v=>[v.id,v]))
export const DEF_V=[2,19,20],ATT_V=[0,22,36]
// three picks, put right if missing or out of range
export const fixPicks=(p,d)=>[0,1,2].map(k=>{const v=Array.isArray(p)?round(+p[k]):NaN;return v>=0&&v<FLEET.length?v:d[k]})

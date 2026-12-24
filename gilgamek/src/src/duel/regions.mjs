// The regions of Mars you can fight over. Latitude north, longitude east, in degrees; positions are approximate.
// place: 0 open desert with a mine, 1 canyon floor, 2 colony, 3 a crash site in the dunes, 4 a canyon with a broken dam, 5 a port town.
export const REGIONS=[
 {name:'Olympus Mons',lat:18,lon:226,place:0},{name:'Valles Marineris',lat:-13,lon:301,place:1},{name:'Hellas',lat:-42,lon:70,place:3},{name:'Elysium',lat:25,lon:147,place:2},
 {name:'Utopia',lat:47,lon:118,place:5},{name:'Arabia Terra',lat:21,lon:6,place:0},{name:'Syrtis Major',lat:8,lon:70,place:2},{name:'Argyre',lat:-50,lon:318,place:4},
 {name:'Chryse',lat:28,lon:320,place:5},{name:'Gale Crater',lat:-5,lon:137,place:1}]
export const PLACES=['Open desert','Canyon floor','Colony','Open desert','Canyon floor','Colony']
// what the computer fields in each region, as fleet numbers: thirty different vehicles across the ten
const FIELDS=[[11,25,31],[14,22,35],[5,41,28],[0,46,38],[12,27,45],[4,20,40],[16,29,33],[19,24,37],[9,42,36],[17,30,44]]
export const regionPicks=i=>FIELDS[i]||FIELDS[0]
// the computer's defence of a region: the same every time for a given region
export function regionPlan(i){
 let s=(i+1)*2654435761>>>0;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
 return [0,1,2,3,4,5].map(k=>[Math.round(k>=3?86+r()*24:56+r()*36),Math.round((k%3-1)*30+(r()-.5)*24),k===2&&r()<.6?1:0])
}

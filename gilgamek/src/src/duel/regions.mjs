// The regions of Mars you can fight over. Latitude north, longitude east, in degrees; positions are approximate.
// place: 0 open plain with mesas, 1 canyon floor between walls, 2 colony of domes and buildings.
export const REGIONS=[
 {name:'Olympus Mons',lat:18,lon:226,place:0},{name:'Valles Marineris',lat:-13,lon:301,place:1},{name:'Hellas',lat:-42,lon:70,place:0},{name:'Elysium',lat:25,lon:147,place:2},
 {name:'Utopia',lat:47,lon:118,place:2},{name:'Arabia Terra',lat:21,lon:6,place:0},{name:'Syrtis Major',lat:8,lon:70,place:2},{name:'Argyre',lat:-50,lon:318,place:1},
 {name:'Chryse',lat:28,lon:320,place:2},{name:'Gale Crater',lat:-5,lon:137,place:1}]
export const PLACES=['Open plain','Canyon floor','Colony']
// the computer's defence of a region: the same every time for a given region
export function regionPlan(i){
 let s=(i+1)*2654435761>>>0;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
 return [0,1,2,3].map(k=>[Math.round(k===3?38+r()*10:14+r()*32),Math.round((r()-.5)*52),k===2&&r()<.6?1:0])
}

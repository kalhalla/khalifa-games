/* ---------- levels and saved progress ---------- */
var LEVELS=[
  {sec:0,tier:0,n:'Warm-up',r:1.0,m:6,sd:14,limit:0,inc:0,distract:0,seams:2,work:2.4,par:20,hint:'The diamond is stuck in the asteroid. Push into each glowing seam to drill it, then harpoon the diamond when it bursts out and haul it into the ship. Gravity is tiny: drift too far and you are lost to space. No timer.'},
  {sec:0,tier:1,n:'Getting heavier',r:1.4,m:10,sd:18,limit:90,inc:16,distract:0.05,seams:2,work:3,par:20,hint:'Bigger diamond, longer haul. Bots drill slowly, and they can hold the diamond steady, but it takes a person to break it loose. Rocks now fly through: a red ring marks where one will cross. Keep clear, or lose your rope.'},
  {sec:0,tier:2,n:'The big one',r:1.7,m:14,sd:22,limit:90,inc:12,distract:0.12,seams:3,work:3,par:28,hint:'Three seams now, and your mates are getting distracted. Harpoon the diamond as it bursts out, while it is already moving.'},
  {sec:0,tier:3,n:'Oversized',r:2.1,m:20,sd:25,limit:90,inc:10,distract:0.16,seams:3,work:3.6,par:40,hint:'It barely fits the cargo door.'},
  {sec:0,tier:4,n:'Absolute unit',r:2.5,m:28,sd:28,limit:90,inc:8,distract:0.18,seams:4,work:3.6,par:60,hint:'Four seams, the final diamond, and the longest drift.'},
  {sec:1,tier:2,n:'Placeholder 6',r:1.6,m:14,sd:20,limit:100,inc:10,distract:0.1,seams:3,work:3,par:45,hint:'To be written.'},
  {sec:1,tier:3,n:'Placeholder 7',r:1.7,m:15,sd:21,limit:100,inc:10,distract:0.1,seams:3,work:3,par:45,hint:'To be written.'},
  {sec:1,tier:4,n:'Placeholder 8',r:1.8,m:16,sd:22,limit:100,inc:10,distract:0.1,seams:3,work:3,par:45,hint:'To be written.'},
  {sec:1,tier:2,n:'Placeholder 9',r:1.8,m:17,sd:23,limit:100,inc:10,distract:0.1,seams:3,work:3,par:45,hint:'To be written.'},
  {sec:1,tier:3,n:'Placeholder 10',r:1.9,m:18,sd:24,limit:100,inc:10,distract:0.1,seams:3,work:3,par:45,hint:'To be written.'},
  {sec:2,tier:4,n:'Placeholder 11',r:1.6,m:19,sd:25,limit:100,inc:10,distract:0.1,seams:3,work:3,par:45,hint:'To be written.'},
  {sec:2,tier:2,n:'Placeholder 12',r:1.7,m:20,sd:20,limit:100,inc:10,distract:0.1,seams:3,work:3,par:45,hint:'To be written.'},
  {sec:2,tier:3,n:'Placeholder 13',r:1.8,m:21,sd:21,limit:100,inc:10,distract:0.1,seams:3,work:3,par:45,hint:'To be written.'},
  {sec:2,tier:4,n:'Placeholder 14',r:1.8,m:22,sd:22,limit:100,inc:10,distract:0.1,seams:3,work:3,par:45,hint:'To be written.'},
  {sec:2,tier:2,n:'Placeholder 15',r:1.9,m:23,sd:23,limit:100,inc:10,distract:0.1,seams:3,work:3,par:45,hint:'To be written.'}
];
var SECTORS=[{n:'The Belt',d:'Where every crew starts.'},{n:'Placeholder two',d:''},{n:'Placeholder three',d:''}];

/* ---------- hazards ----------
   A level lists them: haz:[{k:'vent',...}]. Every hazard's state must be a pure function of t (the level clock) and its own settings,
   because in co-op the clock is the only thing friends receive. setup and sync run for everyone; step runs only where the physics runs. */
var HAZ={},hazOn=[];
function hazSetup(){
  hazClear();
  (LV.haz||[]).forEach(function(c){var K=HAZ[c.k];if(!K)return;var h={c:c,g:new THREE.Group()};W.add(h.g);K.setup(h,c);hazOn.push(h);});
}
function hazClear(){hazOn.forEach(function(h){W.remove(h.g);h.g.traverse(function(o){if(o.geometry)o.geometry.dispose();});});hazOn=[];}
function hazStep(dt){for(var i=0;i<hazOn.length;i++){var h=hazOn[i];if(HAZ[h.c.k].step)HAZ[h.c.k].step(h,h.c,dt);}}
function hazSync(dt){for(var i=0;i<hazOn.length;i++){var h=hazOn[i];if(HAZ[h.c.k].sync)HAZ[h.c.k].sync(h,h.c,dt);}}
/* bots ask this before they thrust; return a changed {x,z} to make them respect a hazard */
function hazAvoid(p,v){return v;}


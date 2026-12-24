// The judge, part one: rules and layouts, no browser.   node round/tester/rules.mjs <copy folder> [options]
//   --only static,fall,battles,same,link,orders   just some stages (the others print UNTESTED)
//   --battles N    battles per region (default: as many rounds as fit in --budget seconds, at least 1, at most 6)
//   --regions 0,3  battles in these regions only (for quick checks)
//   --budget 180   seconds for the battle stage
//   --save file    write the numbers as JSON; baseline.json beside this file is what "was" refers to
// Imports the game from the folder given, never from its own. Never writes into that folder.
import path from 'node:path'
import fs from 'node:fs'
import {pathToFileURL,fileURLToPath} from 'node:url'
const here=path.dirname(fileURLToPath(import.meta.url)),argv=process.argv.slice(2),copy=path.resolve(argv[0]||'.')
const opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const ALL=['static','fall','battles','same','link','orders'],only=(opt('only','')||ALL.join()).split(','),NB=+opt('battles',0),BUDGET=+opt('budget',180)
const {hypot,min,max,abs,PI,floor,round,cos,sin,atan2,sqrt}=Math,wrap=a=>atan2(sin(a),cos(a)),mean=a=>a.length?a.reduce((p,q)=>p+q,0)/a.length:NaN
const RS=opt('regions','').split(',').filter(Boolean).map(Number),wanted=i=>!RS.length||RS.includes(i)
const out={brk:[],fault:[],small:[],num:[],un:[]},N={},T00=Date.now()
let was={};try{was=JSON.parse(fs.readFileSync(path.join(here,'baseline.json'),'utf8'))}catch{}
const f1=v=>v==null||Number.isNaN(v)?'none':typeof v==='number'?(abs(v)>=100?String(round(v)):String(+v.toFixed(2))):String(v)
const num=(key,label,v,unit='')=>{N[key]=v;const w=was[key];out.num.push(`${label}: ${f1(v)}${unit}${w!=null?`   (base ${f1(w)}${unit})`:''}`)}
const at=(x,y)=>`(${round(x)},${round(y)})`
// gather positions into spots 10 m across, commonest first
const spots=(l,n=6)=>{const m=new Map();for(const q of l){const k=q.w+' '+at(round(q.x/10)*10,round(q.y/10)*10);m.set(k,(m.get(k)||0)+1)}const a=[...m].sort((p,q)=>q[1]-p[1]);return a.slice(0,n).map(([k,c])=>k+(c>1?' x'+c:'')).join('; ')+(a.length>n?`; and ${a.length-n} more places`:'')}
const load=f=>import(pathToFileURL(path.join(copy,'src/duel',f)).href)
let S,P,FL,RG,LK
try{S=await load('sim.mjs');P=await load('places.mjs');FL=await load('fleet.mjs');RG=await load('regions.mjs')}catch(e){console.log('BREAKS THE GAME\n  the rules do not load: '+(e.stack||e).toString().slice(0,600));console.log('Everything else: UNTESTED');process.exit(1)}
try{LK=await load('link.mjs')}catch(e){out.brk.push('link.mjs does not load: '+e.message)}
const {F,TYPES,MESAS,COVER,LAYOUTS,BASES,START}=S,{FLEET}=FL,{REGIONS,regionPlan,regionPicks}=RG,{KIND,PLACE}=P
const src=['sim.mjs','places.mjs','fleet.mjs','regions.mjs'].map(f=>fs.readFileSync(path.join(copy,'src/duel',f),'utf8').replace(/^\s*\/\/.*$/gm,'')).join('\n')
const ground=Object.values(TYPES).filter(t=>!t.air&&!t.marine),wide=ground.reduce((a,b)=>b.r>a.r?b:a),foot=Object.values(TYPES).find(t=>t.marine),wideI=FLEET.findIndex(v=>v.id===wide.id)
const LN=k=>`${k} ${LAYOUTS[k].name}${LAYOUTS[k].flip?' (mirror)':''}`,regOf=k=>max(0,REGIONS.findIndex(R=>R.place===k))
const stage=async(name,f)=>{if(!only.includes(name)){out.un.push(name+': not asked for');return}const t=Date.now();try{await f();out.num.push(`[${name} took ${((Date.now()-t)/1000).toFixed(0)} s]`)}catch(e){out.brk.push(`stage ${name} stopped with an error: ${(e.stack||String(e)).split('\n').slice(0,3).join(' | ').slice(0,400)}`);out.un.push(name+': did not finish')}console.error(name,'done',((Date.now()-T00)/1000).toFixed(0)+'s')}

// --- geometry of a field, worked out here and not with the game's own router
const G=2,GX=floor(F.W/G),GY=floor(F.H/G),cx=i=>-F.W/2+(i+.5)*G,cy=j=>-F.H/2+(j+.5)*G,cellOf=(x,y)=>[max(0,min(GX-1,floor((x+F.W/2)/G))),max(0,min(GY-1,floor((y+F.H/2)/G)))]
function gridFor(pad){const g=new Uint8Array(GX*GY);for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){const x=cx(i),y=cy(j);g[j*GX+i]=abs(x)>F.W/2-2||abs(y)>F.H/2-2||hypot(x-BASES[1].x,y-BASES[1].y)<F.BASE_R+pad-.8||MESAS.some(([a,b,r])=>hypot(x-a,y-b)<r+pad)?1:0}return g}
const free=(g,x,y,R=5)=>{const [a,b]=cellOf(x,y);let best=null,bd=1e9;for(let j=b-R;j<=b+R;j++)for(let i=a-R;i<=a+R;i++)if(i>=0&&j>=0&&i<GX&&j<GY&&!g[j*GX+i]){const d=hypot(i-a,j-b);if(d<bd){bd=d;best=j*GX+i}}return best}
function flood(g,s){const d=new Float32Array(GX*GY).fill(1e9),from=new Int32Array(GX*GY).fill(-1);if(s==null)return {d,from};let q=[s];d[s]=0;while(q.length){const nx=[];for(const n of q){const i=n%GX,j=floor(n/GX);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const x=i+a,y=j+b;if(x<0||y<0||x>=GX||y>=GY)continue;const m=y*GX+x;if(g[m]||a&&b&&(g[j*GX+x]||g[y*GX+i]))continue;const c=d[n]+hypot(a,b);if(c<d[m]-1e-4){d[m]=c;from[m]=n;nx.push(m)}}}q=nx}return {d,from}}
// line of sight past anything tall, and past smoke
const sight=(s,ax,ay,bx,by)=>{const cut=(cx,cy,r)=>{const dx=bx-ax,dy=by-ay,a=dx*dx+dy*dy;if(a<1e-6)return false;const t=max(0,min(1,((cx-ax)*dx+(cy-ay)*dy)/a));return hypot(ax+dx*t-cx,ay+dy*t-cy)<r};for(const m of MESAS)if(m[3]!==4&&cut(m[0],m[1],m[2]))return false;if(s.smokes)for(const m of s.smokes)if(cut(m.x,m.y,m.r))return false;return true}
const label=(k,m)=>m[4]>=0?LAYOUTS[k].place.build[m[4]][0]+'#'+m[4]:'rock'
const legsClear=(pts,a,pad)=>{let bad=0;for(const b of pts){if(!MESAS.every(m=>{const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy||1e-9,t=max(0,min(1,((m[0]-a[0])*dx+(m[1]-a[1])*dy)/q));return hypot(a[0]+dx*t-m[0],a[1]+dy*t-m[1])>=m[2]+pad}))bad++;a=b}return bad}

await stage('static',()=>{
 const same={},spread={},mir={},runs={},twin={}
 out.num.push(`places in PLACE: ${PLACE.length}; layouts that are mirror images: ${LAYOUTS.filter(l=>l.flip).length} of ${LAYOUTS.length}`);if(LAYOUTS.some(l=>l.flip))out.small.push('layouts '+LAYOUTS.map((l,k)=>l.flip?k:-1).filter(k=>k>=0).join(', ')+' are only mirror images of other layouts');
 for(let k=0;k<LAYOUTS.length;k++){
  S.useLayout(k);const L=LAYOUTS[k],B=L.place.build,sg=L.flip?-1:1
  for(const [kd] of B)if(!KIND[kd])out.brk.push(`layout ${LN(k)}: unknown kind "${kd}"`)
  // two things standing in the same spot
  const over=[],gaps=[],road=[],off=[]
  const best=new Map();for(let i=0;i<MESAS.length;i++)for(let j=0;j<i;j++){const a=MESAS[i],b=MESAS[j];if(a[4]===b[4]||a[4]<0&&b[4]<0)continue;const d=hypot(a[0]-b[0],a[1]-b[1])-a[2]-b[2],key=a[4]+':'+(b[4]<0?'r'+j:b[4]);if(!best.has(key)||best.get(key).d>d)best.set(key,{d,a,b})}
  for(const {d,a,b} of best.values()){const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,w=label(k,a)+'/'+label(k,b);if(d<-.5)over.push({d,t:`${w} by ${(-d).toFixed(1)} m ${at(x,y)}`});else if(d>=3&&d<7&&!MESAS.some(m=>m!==a&&m!==b&&hypot(m[0]-x,m[1]-y)<m[2]+d/2-.2))gaps.push({d,t:`${w} ${d.toFixed(1)} m ${at(x,y)}`})}
  for(const m of MESAS)if(m[4]>=0){if(hypot(m[0]-BASES[1].x,m[1]-BASES[1].y)<F.BASE_R+m[2])over.push({d:-9,t:`${label(k,m)} on the beacon`});if(abs(m[0])>F.W/2||abs(m[1])>F.H/2)off.push(label(k,m)+' '+at(m[0],m[1]))
   for(const R of L.place.roads)for(let i=1;i<R.length;i++){const [ax,ay]=R[i-1],[bx,by]=R[i],dx=bx-ax,dy=(by-ay)*sg,t=max(0,min(1,((m[0]-ax)*dx+(m[1]-ay*sg)*dy)/(dx*dx+dy*dy)));if(hypot(ax+dx*t-m[0],ay*sg+dy*t-m[1])<m[2]*.75){road.push(label(k,m));break}}}
  if(over.length&&!L.flip){over.sort((a,b)=>a.d-b.d);const deep=over.filter(o=>o.d<-1.5);if(deep.length)out.fault.push(`layout ${LN(k)}: ${deep.length} pairs of footprints overlap by over 1.5 m: ${deep.slice(0,5).map(o=>o.t).join('; ')}`);if(over.length>deep.length)out.small.push(`layout ${LN(k)}: ${over.length-deep.length} pairs overlap by 0.5 to 1.5 m: ${over.filter(o=>o.d>=-1.5).slice(0,4).map(o=>o.t).join('; ')}`)}
  if(gaps.length&&!L.flip){gaps.sort((a,b)=>a.d-b.d);out.small.push(`layout ${LN(k)}: ${gaps.length} gaps of 3 to 7 m where a vehicle might be drawn in, ${gaps.filter(g=>g.d<2*(wide.r+.8)).length} narrower than the ${wide.name} needs (${(2*(wide.r+.8)).toFixed(1)} m): ${gaps.slice(0,5).map(g=>g.t).join('; ')}`)}
  if(off.length&&!L.flip)out.small.push(`layout ${LN(k)}: outside the field: ${[...new Set(off)].slice(0,5).join('; ')}`)
  if(road.length&&!L.flip)out.small.push(`layout ${LN(k)}: a road runs through ${[...new Set(road)].slice(0,8).join(', ')}`)
  // reach, with a flood on a 2 m grid
  const regs=REGIONS.map((R,i)=>({R,i})).filter(q=>q.R.place===k),goals=[{n:'beacon',x:BASES[1].x-F.BASE_R-6,y:BASES[1].y}];for(const {R,i} of regs)S.fixPlan(regionPlan(i),k).forEach((p,j)=>goals.push({n:`${R.name} squad ${j+1}`,x:p[0],y:p[1]}))
  S.useLayout(k);let ways=0
  for(const [who,Ty] of [['infantry',foot],[`the widest vehicle (${wide.name}, ${(wide.r*2).toFixed(1)} m)`,wide]]){
   const g=gridFor(Ty.r+.8),from=free(g,BASES[0].x+6,0),{d}=flood(g,from),miss=goals.filter(q=>{const c=free(g,q.x,q.y);return c==null||d[c]>1e8}),stmiss=START.filter(([x,y])=>{const c=free(g,x,y);return c==null||d[c]>1e8})
   const lost=miss.some(q=>q.n==='beacon');if(miss.length)out[lost||miss.length>goals.length/3?'brk':'fault'].push(`layout ${LN(k)}: ${who} cannot reach ${miss.length} of ${goals.length} places: ${miss.slice(0,4).map(q=>q.n+' '+at(q.x,q.y)).join('; ')}`)
   if(stmiss.length)out.brk.push(`layout ${LN(k)}: ${who} is shut in at ${stmiss.map(p=>at(...p)).join(' ')}`)
   // separate ways in: take the shortest, wall off 10 m either side of it (not near the ends), look again
   if(Ty===wide&&!lost){const h=Uint8Array.from(g),e=free(g,goals[0].x,goals[0].y);while(ways<9){const r=flood(h,from);if(r.d[e]>1e8)break;ways++;const line=[];for(let n=e;n>=0;n=r.from[n])line.push([cx(n%GX),cy(floor(n/GX))]);let hit=0;for(const [x,y] of line)if(hypot(x-BASES[1].x,y)>28&&hypot(x-BASES[0].x,y)>28)for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++)if(hypot(i,j)<=5){const [a,b]=cellOf(x+i*G,y+j*G);h[b*GX+a]=1;hit=1}if(!hit)break}}}
  num('ways'+k,`layout ${LN(k)}: separate ways in for the widest vehicle (at least 20 m apart)`,ways);if(ways===1)out.fault.push(`layout ${LN(k)}: only one way in for the widest vehicle`)
  // the game's own router
  let bad=0,all=0;for(const [x,y] of START)for(const q of goals){const r=S.route(x,y,q.x,q.y);all++;if(legsClear(r,[x,y],foot.r))bad++}
  if(bad)out[bad/all>.1?'fault':'small'].push(`layout ${LN(k)}: ${bad} of ${all} of the game's routes from the landing squads cut through something solid`)
  for(const [x,y] of START){const m=MESAS.find(m=>hypot(m[0]-x,m[1]-y)<m[2]+3);if(m)out.fault.push(`layout ${LN(k)}: landing squad at ${at(x,y)} starts in ${label(k,m)}`)}
  // sameness: angles, spacing, neighbours, rows, mirrored halves
  let eq=0,pr=0;const mod=a=>((a%180)+180)%180;for(let i=0;i<B.length;i++)for(let j=0;j<i;j++){pr++;const d=abs(mod(B[i][3])-mod(B[j][3]));if(min(d,180-d)<3)eq++}same[k]=eq/pr
  const nn=[];let tw=0;for(let i=0;i<B.length;i++){let bd=1e9,b=-1;for(let j=0;j<B.length;j++)if(j!==i){const d=hypot(B[i][1]-B[j][1],B[i][2]-B[j][2]);if(d<bd){bd=d;b=j}}nn.push(bd);if(b>=0&&B[b][0]===B[i][0])tw++}
  const mu=mean(nn);spread[k]=sqrt(mean(nn.map(v=>(v-mu)**2)))/mu;twin[k]=tw/B.length
  mir[k]=B.filter(([kd,x,y],i)=>B.some(([k2,x2,y2],j)=>j!==i&&k2===kd&&hypot(x2-x,y2+y)<9)).length/B.length
  const inRow=new Set();for(let i=0;i<B.length;i++)for(let j=0;j<B.length;j++)if(j!==i&&B[i][0]===B[j][0]){const m=B.findIndex((q,n)=>n!==i&&n!==j&&q[0]===B[i][0]&&hypot(q[1]-2*B[j][1]+B[i][1],q[2]-2*B[j][2]+B[i][2])<1.5);if(m>=0){inRow.add(i);inRow.add(j);inRow.add(m)}}runs[k]=inRow.size/B.length
 }
 S.useLayout(0)
 const line=(key,label,o,warn)=>{const v=Object.values(o);num('look_'+key,label+' ['+v.map(q=>q.toFixed(2)).join(' ')+'], mean',mean(v));v.forEach((q,k)=>{if(warn(q)&&!LAYOUTS[k].flip)out.small.push(`layout ${LN(k)} still looks regular: ${label} ${q.toFixed(2)}`)})}
 line('angle','share of building pairs at the same angle (within 3 deg)',same,q=>q>.5)
 line('spacing','unevenness of spacing to the nearest neighbour (0 = a grid; 0.5 = scattered)',spread,q=>q<.25)
 line('twin','share whose nearest neighbour is the same kind',twin,q=>q>.35)
 line('rows','share standing in evenly spaced rows of three or more',runs,q=>q>.15)
 line('mirror','share with a mirror partner across the middle',mir,q=>q>.15)
 num('look_builds','structures per layout, mean',mean(LAYOUTS.map(l=>l.place.build.length)))
})

// the field's circles against the state of the structures; pristine is a copy from before the battle
const snap=()=>MESAS.map(m=>[...m]),pristine=[]
for(let k=0;k<LAYOUTS.length;k++){S.useLayout(k);pristine[k]={m:snap(),c:JSON.stringify(COVER)}}
function footCheck(s){const bad=[],m0=pristine[s.layout].m;for(const w of s.works){const a=MESAS.filter(m=>m[4]===w.id),b=m0.filter(m=>m[4]===w.id);if(!w.alive){if(a.some(m=>m[3]!==4))bad.push(`${w.k}#${w.id} has fallen but still blocks shots`)}else if(a.length!==b.length||a.some((m,i)=>abs(m[2]-b[i][2])>.01||m[3]!==b[i][3]||hypot(m[0]-b[i][0],m[1]-b[i][1])>.01))bad.push(`${w.k}#${w.id} stands but its footprint has changed`)}
 if(MESAS.filter(m=>m[4]<0).length!==m0.filter(m=>m[4]<0).length)bad.push('rock has gone missing');return bad}

await stage('fall',()=>{
 if(!S.hurtWork){out.un.push('fall: no hurtWork in the rules');return}
 let falls=0
 for(let k=0;k<LAYOUTS.length;k++){
  const mk=()=>S.createBattle({seed:3,layout:k,def:regionPicks(regOf(k)),plan:regionPlan(regOf(k))}),probe=()=>START.map(([x,y])=>JSON.stringify(S.route(x,y,100,0))).join()
  let s=mk();S.step(s);if(!s.works||!s.works.length){out.un.push(`fall: layout ${k} has no s.works`);continue}
  const before=probe(),b0=footCheck(s);if(b0.length)out.fault.push(`layout ${LN(k)}: at the start ${b0[0]}`)
  // half first, then the rest: routes must hold at each point
  for(const part of [s.works.filter(w=>w.id%2),s.works]){for(const w of part)if(w.alive){S.hurtWork(s,w,1e6,1,.2);falls++}
   const b=footCheck(s);if(b.length)out.fault.push(`layout ${LN(k)}: after buildings fall, ${b.length} footprints are wrong: ${b.slice(0,3).join('; ')}`)
   let cut=0;for(const [x,y] of START)if(legsClear(S.route(x,y,100,0),[x,y],foot.r))cut++;if(cut)out.fault.push(`layout ${LN(k)}: with ${s.works.filter(w=>!w.alive).length} buildings down, ${cut} of ${START.length} routes cut through something solid`)}
  const still=s.works.filter(w=>w.alive).length;if(still)out.small.push(`layout ${LN(k)}: ${still} structures survived 1,000,000 damage`)
  for(let i=0;i<60;i++)S.step(s)
  s=mk();const m=JSON.stringify(MESAS)!==JSON.stringify(pristine[k].m),c=JSON.stringify(COVER)!==pristine[k].c,r=probe()!==before,w=s.works.filter(w=>!w.alive||w.hp!==w.max).length
  if(m||c||r||w)out.brk.push(`layout ${LN(k)}: a new battle on the same ground does not start whole:${m?' footprints differ;':''}${c?' cover differs;':''}${r?' routes differ;':''}${w?` ${w} structures damaged`:''}`)
 }
 out.num.push(`structures felled in the fall test: ${falls}`)
})

const trace=s=>s.units.map(u=>u.x.toFixed(4)+','+u.y.toFixed(4)+','+u.hp.toFixed(2)).join(' ')
const opts=(i,seed)=>({seed,plan:regionPlan(i),auto:true,layout:REGIONS[i].place,def:regionPicks(i)}),LIMIT=F.TIME*F.HZ+45
const first={};REGIONS.forEach((R,i)=>{if(first[R.place]==null)first[R.place]=i})
const traces={}
function plain(o,till=1e9){const s=S.createBattle(o),t=[trace(s)];while(!s.result&&s.tick<LIMIT&&s.time<till-.01){S.step(s);if(s.tick%(5*F.HZ)===0)t.push(trace(s))}if(s.result)t.push(trace(s)+JSON.stringify(s.result));return {s,t}}

await stage('battles',()=>{
 const C={acts:{},actU:{},smoke:0,barks:0,units:0,rif:0,nn:[],area:[],nnF:[],idle:0,inR:0,cover:0,alive:0,dead:0,mute:0,muteR:0,deadR:0,fell:[],fuel:0,shots:0,side:0,rear:0,prone:0,still:0},stuck=[],group=[],inside=[],wedged=[],away=new Set(),res=REGIONS.map(()=>[]),late=[],foots=new Set(),times=[],worst=[];let steps=0
 const t0=Date.now();let rounds=0
 for(let r=0;r<(NB||6);r++){if(!NB&&r>0&&(Date.now()-t0)/1000*(r+1)/r>BUDGET)break;rounds++
  for(let i=0;i<REGIONS.length;i++){if(!wanted(i))continue
   const s=S.createBattle(opts(i,r+1)),k=s.layout,n=s.units.length,tr=r===0&&first[k]===i?[trace(s)]:null,w=REGIONS[i].name
   const fired=new Float64Array(n).fill(-1),ax=Float64Array.from(s.units,u=>u.x),ay=Float64Array.from(s.units,u=>u.y),aT=new Float64Array(n),inn=new Uint8Array(n),wed=new Uint8Array(n),said=new Set(),gA=s.cohorts.map(c=>[c.mx,c.my,0]),act=s.units.map(()=>'')
   C.units+=n;let fuelN=0,wst=0
   while(!s.result&&s.tick<LIMIT){
    const a=performance.now();S.step(s);const dt=performance.now()-a;times.push(dt);wst=max(wst,dt);steps++
    for(const e of s.events){if(e.type==='fire'&&e.id!=null){fired[e.id]=s.time;C.shots++;const u=s.units[e.id],g=u&&u.target>=0?s.units[u.target]:null,c=g&&s.cohorts[g.c];if(c){const q=abs(wrap(atan2(u.y-g.y,u.x-g.x)-c.face));if(q>PI*.67)C.rear++;else if(q>PI/3)C.side++}}
     else if(e.type==='death'&&e.id!=null){const m=TYPES[s.units[e.id].type].marine;C.dead++;if(m)C.deadR++;if(fired[e.id]<0){C.mute++;if(m)C.muteR++}}
     else if(e.type==='bark')C.barks++;else if(e.type==='collapse'&&e.fuel)fuelN++}
    for(const u of s.units){const q=u.alive?u.act||'':'';if(q!==act[u.id]){act[u.id]=q;if(q){C.acts[q]=(C.acts[q]||0)+1;(C.actU[q]??=new Set()).add(r+':'+i+':'+u.id)}}}
    if(tr&&s.tick%(5*F.HZ)===0)tr.push(trace(s))
    if(s.tick%15)continue
    // twice a second, look at everybody
    if(s.smokes)C.smoke=max(C.smoke,s.smokes.length)
    const live=s.units.filter(u=>u.alive)
    for(const u of live){
     const Ty=TYPES[u.type],c=s.cohorts[u.c],id=u.id;C.alive++;if(u.cover)C.cover++
     if(!(abs(u.x)<=F.W/2&&abs(u.y)<=F.H/2)){away.add(`${w} ${Ty.marine?'rifle':Ty.name} ${at(u.x,u.y)}`);continue}
     let near=null,nd=Ty.range;for(const e of live)if(e.team!==u.team){const d=hypot(e.x-u.x,e.y-u.y);if(d<nd&&!(Ty.tool==='claw'&&TYPES[e.type].air)){if(Ty.lob||Ty.air||TYPES[e.type].air||sight(s,u.x,u.y,e.x,e.y)){nd=d;near=e}}}
     const quiet=s.time-max(0,fired[id]),busy=u.act&&u.act!=='prone'
     if(near){C.inR++;if(!busy&&quiet>max(2,Ty.fire*1.6)&&hypot(u.vx,u.vy)<.5)C.idle++}
     // has somewhere to go, nothing to shoot, and has not moved 1.5 m in six seconds
     const slot=u.sx==null?99:hypot(c.x+u.sx-u.x,c.y+u.sy-u.y),want=!c.arrived&&!near&&u.target<0&&!busy&&hypot(c.gx-u.x,c.gy-u.y)>15&&slot>5
     if(!want||hypot(u.x-ax[id],u.y-ay[id])>1.5){ax[id]=u.x;ay[id]=u.y;aT[id]=s.time}else if(s.time-aT[id]>6&&!said.has(id)){said.add(id);stuck.push({w:w+' '+(Ty.marine?'rifle':Ty.name),x:u.x,y:u.y})}
     if(Ty.air)continue
     const touch=[];let into=null;for(const m of MESAS){const d=hypot(u.x-m[0],u.y-m[1]);if(d<m[2]+Ty.r+1.2)touch.push([m,(u.x-m[0])/(d||1),(u.y-m[1])/(d||1)]);if(d<m[2]-.3&&m[3]!==4)into=m}
     if(into){if(++inn[id]===2)inside.push({w:`${w} ${Ty.marine?'rifle':Ty.name} in ${label(k,into)}`,x:u.x,y:u.y})}else inn[id]=0
     let pinch=false;if(!Ty.marine)for(let p=0;p<touch.length&&!pinch;p++)for(let q=0;q<p;q++){const [A,x1,y1]=touch[p],[B,x2,y2]=touch[q];if(A[4]===B[4]&&A[4]>=0)continue;if(x1*x2+y1*y2<-.5&&hypot(A[0]-B[0],A[1]-B[1])-A[2]-B[2]<2*Ty.r){pinch=true;break}}
     if(pinch&&hypot(u.vx,u.vy)<1.5){if(++wed[id]===4)wedged.push({w:w+' '+Ty.name,x:u.x,y:u.y})}else if(!pinch)wed[id]=0
    }
    for(const c of s.cohorts){if(!c.alive)continue;const g=gA[c.id],R=TYPES[c.kind].range;if(c.arrived||hypot(c.mx-g[0],c.my-g[1])>2||hypot(c.gx-c.mx,c.gy-c.my)<15||(c.threat??0)<R*1.4){gA[c.id]=[c.mx,c.my,s.time]}else if(s.time-g[2]>12){group.push({w:`${w} ${c.team?'defending':'attacking'} ${c.name}`,x:c.mx,y:c.my});gA[c.id]=[c.mx,c.my,1e9]}}
    if(s.tick%60===0)for(const c of s.cohorts)if(TYPES[c.kind].marine){const us=c.units.map(q=>s.units[q]).filter(u=>u.alive);if(us.length<8)continue
     const v=mean(us.map(u=>{let d=1e9;for(const o of us)if(o!==u)d=min(d,hypot(o.x-u.x,o.y-u.y));return d}));(c.threat<30?C.nnF:C.nn).push(v)
     const p=us.map(u=>[u.x,u.y]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=q=>{const z=[];for(const e of q){while(z.length>1&&cr(z.at(-2),z.at(-1),e)<=0)z.pop();z.push(e)}z.pop();return z},H=[...h(p),...h([...p].reverse())];let A=0;H.forEach((a,j)=>{const b=H[(j+1)%H.length];A+=a[0]*b[1]-b[0]*a[1]});C.area.push(abs(A)/2)}
   }
   if(!s.result)late.push(`${w} seed ${r+1} was still going at ${round(s.time)} s`);else if(s.result.time>F.TIME+2)late.push(`${w} seed ${r+1} ended at ${s.result.time} s`)
   for(const b of footCheck(s))foots.add(b)
   if(s.works){C.fell.push(s.works.filter(q=>!q.alive).length);C.fuel+=fuelN}
   if(tr){tr.push(trace(s)+JSON.stringify(s.result));traces[k]=tr}
   if(s.result)res[i].push(s.result);worst.push(wst)
  }}
 const nb=rounds*REGIONS.filter((_,i)=>wanted(i)).length
 out.num.push(`battles fought: ${nb}, ${rounds} in each region, computer on both sides, ${round(C.units/nb)} units each. A small, noisy sample: with ${rounds} a region, a win rate means little by itself.`)
 if(late.length)out.brk.push(`battles that do not end by the clock (${F.TIME} s): ${late.slice(0,4).join('; ')}`)
 if(away.size)out.brk.push(`units outside the field: ${[...away].slice(0,5).join('; ')}${away.size>5?` and ${away.size-5} more`:''}`)
 if(foots.size)out.fault.push(`footprints wrong at the end of a battle: ${[...foots].slice(0,3).join('; ')}`)
 const per=(l,what,key)=>{const sh=l.length/C.units;num(key,what+', per 1000 units fielded',sh*1000);if(l.length)out[sh>.01?'fault':'small'].push(`${l.length} ${what} (${(100*sh).toFixed(1)}% of units): ${spots(l)}`)}
 per(inside,'units pushed inside rock or a standing building for over half a second','inside');per(stuck,'units that wanted to move but stayed put over 6 s','stuck');per(wedged,'vehicles wedged for 2 s in a gap narrower than they are','wedged')
 num('groupstuck','whole groups that stood still 12 s with somewhere to go and no enemy near, per battle',group.length/nb);if(group.length)out[group.length/nb>.5?'fault':'small'].push(`${group.length} groups stood still 12 s with somewhere to go and no enemy near: ${spots(group)}`)
 // do they think? A state the code never sets is UNTESTED, one it sets but nobody uses is a fault
 for(const [q,l] of [['prone','go prone'],['throw','throw'],['dive','dive'],['down','are wounded and down'],['drag','drag a mate']]){const n=C.actU[q]?.size||0;if(n)num('act_'+q,`units that ${l}, per battle`,n/nb);else if(new RegExp(`['"\`]${q}['"\`]`).test(src)){out.fault.push(`the code has act '${q}' but no unit did it in ${nb} battles`);num('act_'+q,`units that ${l}, per battle`,0)}else out.un.push(`units that ${l}: the rules never set act '${q}'`)}
 const other=Object.keys(C.acts).filter(q=>!['prone','throw','dive','down','drag'].includes(q));if(other.length)out.num.push('other acts seen: '+other.map(q=>q+' '+(C.actU[q].size/nb).toFixed(1)+' units a battle').join(', '))
 if(/smokes\.push/.test(src))num('smokes','most smoke screens at once',C.smoke);else out.un.push('smoke screens: the rules never add one')
 if(/['"`]bark['"`]/.test(src))num('barks','barks, per battle',C.barks/nb);else out.un.push('barks: the rules never send one')
 if(!/flank/i.test(src))out.un.push("flanking as a decision: no 'flank' in the rules. The share of shots from the side below is measured, not declared")
 num('side','share of shots at a squad from its side (60 to 120 deg off its front)',C.side/C.shots);num('rear','share of shots from behind it (over 120 deg)',C.rear/C.shots)
 num('nn','rifle group, mean distance to the nearest mate, no enemy within 30 m',mean(C.nn),' m');num('nnF','the same with an enemy within 30 m',mean(C.nnF),' m');num('area','ground a rifle group covers (hull)',mean(C.area),' m2')
 num('idle','share of time with an enemy in range and in sight, standing still, not shooting for over 2 s',C.idle/max(1,C.inR));if(C.idle/max(1,C.inR)>.08)out.fault.push(`units stand still with an enemy in range and in sight without shooting ${(100*C.idle/C.inR).toFixed(0)}% of the time`)
 num('cover','share of living time in cover',C.cover/C.alive)
 num('mute','share of the dead who never fired',C.mute/max(1,C.dead));num('muteR','the same for riflemen only',C.muteR/max(1,C.deadR));if(C.mute/max(1,C.dead)>.25)out.fault.push(`${(100*C.mute/C.dead).toFixed(0)}% of the dead never fired a shot`)
 num('fell','structures that fall, per battle',mean(C.fell));num('fuel','of which hold fuel',C.fuel/nb)
 const wins=res.map(l=>l.filter(q=>q.win===0).length)
 REGIONS.forEach((R,i)=>wanted(i)&&out.num.push(`balance ${R.name.padEnd(16)} attacker wins ${wins[i]} of ${res[i].length}, average ${round(mean(res[i].map(q=>q.time)))} s, left ${round(mean(res[i].map(q=>q.left[0])))} v ${round(mean(res[i].map(q=>q.left[1])))}, ${[...new Set(res[i].map(q=>q.why))].join('/')}`))
 const all=res.flat();num('win','attacker win rate over all battles',wins.reduce((a,b)=>a+b,0)/all.length);num('len','average battle length',mean(all.map(q=>q.time)),' s')
 const sw=wins.reduce((a,b)=>a+b,0)/all.length;if(all.length>=10&&(sw>.9||sw<.1))out.fault.push(`the computer against itself is one-sided: the attacker wins ${(100*sw).toFixed(0)}% of ${all.length} battles`)
 times.sort((a,b)=>a-b);num('us','time a step, average',1000*mean(times),' us');num('us99','time a step, slowest 1 in 100',1000*times[floor(times.length*.99)],' us');num('usw','time a step, worst (other programs on this machine count in it)',1000*times.at(-1),' us');out.num.push(`steps timed: ${steps}. A frame at 60 a second is 16,700 us, on a phone several times slower than this machine.`)
})

await stage('same',()=>{
 const ks=Object.keys(first).map(Number).filter(k=>wanted(first[k])),A={};for(const k of ks)A[k]=traces[k]||plain(opts(first[k],1),k<2?1e9:40).t
 // again in the reverse order, so anything left over from another battle shows too
 const c0=process.cpuUsage();let steps=0,ok=0
 for(const k of [...ks].reverse()){const {s,t}=plain(opts(first[k],1),k<2?1e9:40);steps+=s.tick;let d=-1;for(let i=0;i<(k<2?max(t.length,A[k].length):t.length);i++)if(t[i]!==A[k][i]){d=i;break}
  if(d>=0)out.brk.push(`${REGIONS[first[k]].name}: the same seed gives a different battle, from about ${min(d,t.length-1)*5} s`);else ok++}
 const c=process.cpuUsage(c0);num('cpu','processor time a step, not counting waits for other programs',(c.user+c.system)/steps,' us');out.num.push(`same seed twice, positions compared every 5 s (two whole battles, the rest 40 s): ${ok} of ${ks.length} layouts identical`)
 if(/Math\.random|Date\.now|performance\.now/.test(src))out.fault.push('the rules use Math.random or a clock, so replays cannot be trusted')
})

await stage('link',()=>{
 if(!LK){out.un.push('link: did not load');return}
 const {pack,unpack,VERSION,logOrder,readOrders,applyOrder,whyCode}=LK
 REGIONS.forEach((R,i)=>{const c=S.fixPlan(regionPlan(i),R.place),d=unpack(pack({v:VERSION,n:'Test',s:99+i,t:i,f:regionPicks(i),c}));if(!d||d.old||d.t!==i||d.s!==99+i||JSON.stringify(d.c)!==JSON.stringify(c)||JSON.stringify(d.f)!==JSON.stringify(FL.fixPicks(regionPicks(i),FL.DEF_V)))out.brk.push(`${R.name}: a link does not carry the plan back whole`)})
 for(const i of [3]){const d=unpack(pack({v:VERSION,n:'T',s:77,t:i,f:regionPicks(i),c:regionPlan(i)})),L=REGIONS[i].place,att=[19,33,41],s=S.createBattle({seed:d.s,plan:d.c,def:d.f,att,layout:L}),log={list:[],last:0};let given=0
  const give=(cid,kind,x=null,y=null,chase=-1)=>{logOrder(log,s,cid,kind,x,y,chase);applyOrder(s,readOrders(log.list.slice(-5))[0]);given++}
  while(!s.result&&s.tick<LIMIT){if(s.tick===20){give(0,'advance',60,-12);give(1,'advance',60,12);give(4,'advance',50,0)}if(s.tick===300)give(3,'advance',80,-40,9);if(s.tick===900)give(0,'hold');if(s.tick===1200)give(0,'advance',95,0);if(s.tick===1500)give(1,'retreat');S.step(s)}
  if(!s.result){out.brk.push('link: the battle did not end');continue}
  const e=unpack(pack({...d,r:{a:'Sam',w:s.result.win,y:whyCode(s.result.why),t:s.result.time,l:s.result.left,b:50,k:1,f:att,o:log.list}})),os=readOrders(e.r.o),q=S.createBattle({seed:e.s,plan:e.c,def:e.f,att:e.r.f,layout:L});let k=0
  while(!q.result&&q.tick<LIMIT){while(k<os.length&&os[k].tick<=q.tick)applyOrder(q,os[k++]);S.step(q)}
  if(os.length!==given)out.brk.push(`link: ${os.length} of ${given} orders came back`);if(JSON.stringify(q.result)!==JSON.stringify(s.result)||trace(q)!==trace(s))out.brk.push(`link on ${REGIONS[i].name}: the replay does not match the battle (${JSON.stringify(s.result)} then ${JSON.stringify(q.result)})`);else out.num.push(`link round trip on ${REGIONS[i].name}: replay identical`)}
})

await stage('orders',()=>{
 const late=[],far=[],tm=[]
 for(let k=0;k<LAYOUTS.length;k++){if(LAYOUTS[k].flip)continue
  const s=S.createBattle({seed:9,layout:k,plan:[[100,-24,0],[100,24,0],[118,0,0],[120,-36,0],[122,20,0],[124,36,0]],def:regionPicks(regOf(k)),att:[wideI,20,26]}),ld=LN(k)
  const foes=s.cohorts.filter(c=>c.team===1),go={}
  const open=(x,y,cl)=>!MESAS.some(m=>hypot(m[0]-x,m[1]-y)<m[2]+cl)&&foes.every(e=>hypot(e.x-x,e.y-y)>65)
  for(const cid of [0,3]){const c=s.cohorts[cid];let best=null,bs=-1e9;for(let x=-70;x<=30;x+=5)for(let y=-60;y<=60;y+=5){const d=hypot(x-c.x,y-c.y),o=go[0];if(d<45||!open(x,y,TYPES[c.kind].marine?9:11)||o&&hypot(o.x-x,o.y-y)<35)continue;const v=-abs(d-65);if(v>bs){bs=v;best={x,y}}}
   if(!best){out.un.push(`orders on layout ${ld}: no open spot for ${c.name}`);continue}
   let a=[c.x,c.y],L=0;for(const b of S.route(c.x,c.y,best.x,best.y)){L+=hypot(b[0]-a[0],b[1]-a[1]);a=b}
   go[cid]={...best,L,exp:L/(TYPES[c.kind].speed*.92),t:0,far:0};S.order(s,cid,'advance',best.x,best.y)}
  const T1=max(...Object.values(go).map(g=>g.exp))*2.2+15;const mid=c=>{const us=c.units.map(i=>s.units[i]).filter(u=>u.alive);return us.length?[mean(us.map(u=>u.x)),mean(us.map(u=>u.y)),us]:null}
  while(s.time<T1&&!s.result&&!(Object.values(go).every(g=>g.t)&&s.time>max(...Object.values(go).map(g=>g.t))+6)){S.step(s);for(const id in go){const g=go[id],m=mid(s.cohorts[id]);if(m&&!g.t&&hypot(m[0]-g.x,m[1]-g.y)<8)g.t=s.time}}
  for(const id in go){const c=s.cohorts[id],g=go[id],m=mid(c);if(!m){out.small.push(`orders on ${ld}: ${c.name} died on the way to a clear spot`);continue}
   g.far=hypot(m[0]-g.x,m[1]-g.y);far.push(g.far);if(g.t)tm.push(g.t/g.exp)
   if(!g.t||g.far>14)out.fault.push(`orders on ${ld}: ${c.name} sent ${round(g.L)} m to ${at(g.x,g.y)} ${g.t?'came, then left it':'never got there'}: the middle of the squad is ${round(g.far)} m away after ${round(s.time)} s`)
   else if(g.t>g.exp*1.7+4)late.push(`${ld} ${c.name} took ${round(g.t)} s for a ${round(g.exp)} s walk`)}
  // hold: stop where you are. Then retreat: back to the landing line
  S.order(s,0,'advance',go[0]?go[0].x+40:0,0);for(let i=0;i<60;i++)S.step(s);S.order(s,0,'hold');let p=mid(s.cohorts[0]);for(let i=0;i<300;i++)S.step(s);let q=mid(s.cohorts[0]);if(p&&q&&hypot(p[0]-q[0],p[1]-q[1])>12)out.fault.push(`orders on ${ld}: told to hold, 1st Rifles still moved ${round(hypot(p[0]-q[0],p[1]-q[1]))} m in 10 s`)
  for(const id of [0,3])S.order(s,id,'retreat');const t2=s.time,back=max(...[0,3].map(id=>{const c=s.cohorts[id];return hypot(c.x-BASES[0].x,c.y)/(TYPES[c.kind].speed*.92)}))*1.6+12;while(s.time<t2+back&&!s.result&&![0,3].every(id=>(mid(s.cohorts[id])||[-200])[0]<BASES[0].x+20))S.step(s);for(const id of [0,3]){const m=mid(s.cohorts[id]);if(m&&m[0]>BASES[0].x+26)out.fault.push(`orders on ${ld}: ${s.cohorts[id].name} told to fall back, and ${round(back)} s later is at ${at(m[0],m[1])}`)}
  // attack one squad, not the nearest: does it go for that one?
  const s2=S.createBattle({seed:9,layout:k,plan:[[70,-40,0],[70,36,0],[118,0,0],[120,-36,0],[122,20,0],[124,36,0]],def:regionPicks(regOf(k)),att:[wideI,20,26]}),me=s2.cohorts[0],foe=s2.cohorts.filter(c=>c.team===1)[1];S.order(s2,0,'advance',round(foe.mx),round(foe.my),foe.id);let hit=0,oth=0
  while(s2.time<75&&hit<60&&!s2.result&&me.alive&&foe.alive){S.step(s2);for(const e of s2.events)if(e.type==='fire'&&e.id!=null){const u=s2.units[e.id];if(u.c===me.id&&u.target>=0)s2.units[u.target].c===foe.id?hit++:oth++}}
  if(!hit)out.fault.push(`orders on ${ld}: told to attack ${foe.name}, 1st Rifles never fired at it in ${round(s2.time)} s (${oth} shots at others)`);else out.num.push(`orders on ${ld}: attacking a chosen squad, ${hit} shots at it and ${oth} at others`)
 }
 num('o_time','time to reach an ordered spot, against a straight march',mean(tm),' x');num('o_far','how far the middle of the squad ends from the spot',mean(far),' m');if(late.length)out.small.push('slow to obey: '+late.join('; '))
})

const show=(t,l)=>console.log(`\n${t} (${l.length})\n`+(l.length?l.map(x=>'  - '+x).join('\n'):'  none found'))
console.log(`Mars Wars tester, rules part. Copy: ${copy}. ${((Date.now()-T00)/1000).toFixed(0)} s.`)
show('BREAKS THE GAME',out.brk);show('CERTAIN FAULTS',out.fault);show('SMALLER',out.small);show('NUMBERS',out.num);show('UNTESTED',out.un)
if(opt('save'))fs.writeFileSync(opt('save'),JSON.stringify(N,null,1))
process.exit(out.brk.length?1:0)

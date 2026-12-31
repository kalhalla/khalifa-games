// node tools/fields.mjs   checks every field: clashes, ore that can be reached, room at home. Draws a plan of each to dist/.
import R from './sim.mjs';import fs from 'fs';
fs.mkdirSync('dist',{recursive:true});let svg='';
R.MAPS.forEach((m,k)=>{const s=R.createMatch({map:k,seed:3}),bad=[],H=Math.hypot;
 const C=[...m.rocks.map(r=>['rock',...r]),...s.derelict.flatMap(d=>d.c.map(c=>[d.k,...c]))];
 for(const o of m.ore){for(const c of C){const g=H(o[0]-c[1],o[1]-c[2])-o[2]-c[3];if(g<-2)bad.push(`ore ${o.slice(0,2).map(Math.round)} under ${c[0]} ${g.toFixed(1)}`)}for(const p of m.ore)if(p!==o&&H(p[0]-o[0],p[1]-o[1])<o[2]+p[2])bad.push('ore on ore '+o.slice(0,2).map(Math.round))}
 for(const d of s.derelict)for(const c of d.c){for(const r of m.rocks)if(H(c[0]-r[0],c[1]-r[1])<c[2]+r[2])bad.push(`${d.k} ${d.x|0},${d.y|0} in rock`);for(const e of s.derelict)if(e.x<d.x||(e.x===d.x&&e.y<d.y))for(const q of e.c)if(H(c[0]-q[0],c[1]-q[1])<c[2]+q[2])bad.push(`${d.k} ${d.x|0},${d.y|0} in ${e.k} ${e.x|0},${e.y|0}`)}
 for(const h of m.hq)for(const c of C)if(H(h[0]-c[1],h[1]-c[2])<c[3]+22)bad.push('crowded home: '+c[0]);
 const D=R.flow(s,R.cellOf(m.hq[0][0]+14,m.hq[0][1]),true);const far=D[R.cellOf(m.hq[1][0]-14,m.hq[1][1])];
 const cut=m.ore.filter(o=>D[R.cellOf(o[0],o[1])]>1e8).length;
 console.log(m.id,'home to home',far|0,'ore fields',m.ore.length,'nodes',s.ore.length,'cut off',cut,'open ground',(100*(1-s.solid.reduce((a,b)=>a+b)/R.N)).toFixed(0)+'%\n  ',[...new Set(bad)].join('\n   ')||'clean');
 const y=k*250;svg+=`<g transform="translate(215 ${120+y}) scale(1 -1)"><rect x="-215" y="-120" width="430" height="240" fill="#c98452"/>${m.roads.map((r,i)=>`<polyline fill="none" stroke="#f1cf9c" stroke-width="${m.roadW[i]}" points="${r.map(p=>p.join()).join(' ')}"/>`).join('')}${m.craters.map(c=>`<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}" fill="none" stroke="#a5653a"/>`).join('')}${m.ore.map(c=>`<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}" fill="#3b4470"/>`).join('')}${m.rocks.map(c=>`<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}" fill="#5f3220"/>`).join('')}${s.derelict.flatMap(d=>d.c).map(c=>`<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}" fill="#998"/>`).join('')}${m.hq.map(c=>`<circle cx="${c[0]}" cy="${c[1]}" r="9" fill="#2bb"/>`).join('')}</g>`});
fs.writeFileSync('dist/fields.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="860" height="1480" viewBox="0 0 430 740">${svg}</svg>`);

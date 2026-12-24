// layout rules, read from the finished data: overlaps, squeeze gaps, landing and beacon clear, separate broad ways, sameness
import {PLACE,KIND,footprints} from '../ground/src/duel/places.mjs'
const {hypot}=Math
PLACE.forEach((P,k)=>{const M=footprints(P,false),of=P.build.map(()=>[]);const bad=[];M.forEach(m=>m[4]>=0&&of[m[4]].push(m))
 const id=(m,i)=>m[4]>=0?m[4]:'r'+i,gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])-a[2]-b[2],pair=new Map()
 M.forEach((a,i)=>M.forEach((b,j)=>{const p=id(a,i),q=id(b,j);if(j<=i||p===q)return;const key=p+'|'+q,g=gap(a,b);if(g<(pair.get(key)??99))pair.set(key,g)}))
 const nb={};for(const [key,g] of pair)if(g<3){const [p,q]=key.split('|');(nb[p]??=new Set()).add(q);(nb[q]??=new Set()).add(p)}
 const nm=x=>x[0]==='r'?'rock':P.build[x][0];let over=0,trap=0,pocket=0,least=9
 for(const [key,g] of pair){const [p,q]=key.split('|');if(p[0]==='r'&&q[0]==='r')continue;least=Math.min(least,g);if(g<.8){over++;bad.push('overlap '+nm(p)+' '+nm(q)+' '+g.toFixed(1))}
  if(g>=3&&g<8){if([...(nb[p]||[])].some(x=>nb[q]?.has(x)))pocket++;else{trap++;bad.push('trap '+nm(p)+' '+nm(q)+' '+g.toFixed(1))}}}
 for(const [x,y,r,,w] of M){if(x-r<-96&&Math.abs(y)-r<55)bad.push('landing '+(w<0?'rock':P.build[w][0]));if(hypot(x-112,y)-r<14)bad.push('beacon '+(w<0?'rock':P.build[w][0]))}
 // ways 10 m clear that share no ground between the landing side and 30 m from the beacon
 // (the outermost clear path is taken first, then the next one in, as many as fit; tried from either edge)
 const W=285,H=160,X=i=>i-142,Y=j=>j-79.5;let ways=0,len=[];for(const side of [0,1,-1]){const free=new Uint8Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++)free[j*W+i]=M.every(([x,y,r])=>hypot(X(i)-x,Y(j)-y)>=r+5)?1:0
 let n0=0;const ln=[];for(;n0<9;){const from=new Int32Array(W*H).fill(-2),dist=new Float32Array(W*H).fill(1e9),B=[];const push=(n,d)=>{(B[Math.floor(d)]??=[]).push(n)};for(let j=25;j<135;j++){const n=j*W+20;if(free[n]){from[n]=-1;dist[n]=0;push(n,0)}}
  let end=-1;const done=new Uint8Array(W*H);for(let d0=0;d0<B.length&&end<0;d0++){const L=B[d0]||[];for(let h=0;h<L.length;h++){const n=L[h];if(done[n])continue;done[n]=1;const i=n%W,j=(n/W)|0;if(hypot(X(i)-112,Y(j))<20){end=n;break}for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const c=i+a,d=j+b,m=d*W+c;if(c<0||d<0||c>=W||d>=H||!free[m])continue;const q=dist[n]+1+(side&&X(c)<84?(80-side*Y(d))/14:0);if(q<dist[m]){dist[m]=q;from[m]=n;push(m,q)}}}}
  if(end<0)break;n0++;let n=end,l=0;const path=[];while(n>=0){path.push([n%W,(n/W)|0]);n=from[n];l++}ln.push(l)
  for(const [i,j] of path){if(X(i)<-95||hypot(X(i)-112,Y(j))<32)continue;for(let b=-10;b<=10;b++)for(let a=-10;a<=10;a++)if(a*a+b*b<=100){const c=i+a,d=j+b;if(c>=0&&d>=0&&c<W&&d<H)free[d*W+c]=0}}}
 if(n0>ways){ways=n0;len=ln}}
 // nearest neighbours of one kind, and how square the turns are
 let twins=0;P.build.forEach((a,i)=>{let b=null,bd=1e9;P.build.forEach((c,j)=>{const d=hypot(a[1]-c[1],a[2]-c[2]);if(i!==j&&d<bd){bd=d;b=c}});if(b[0]===a[0])twins++})
 const turns=new Set(P.build.map(b=>((b[3]%90)+90)%90)),kinds=new Set(P.build.map(b=>b[0])),open=M.filter(m=>m[0]>20).reduce((a,m)=>a+Math.PI*m[2]**2,0)/(122*160)
 console.log(k,P.name,'|',P.build.length,'structures,',kinds.size,'kinds,',turns.size,'different angles | overlaps',over,'closest',least.toFixed(1),'traps',trap,'pockets',pocket,'| broad ways',ways,len.join('/'),'| built over beyond x=20',(100*open).toFixed(0)+'%, nearest is its twin',twins,bad.length?'\n   '+bad.join('; '):'')})

// the real ground: heights, buildings, movement grid, paths. No graphics in here.
import {W,H,M,GW,GH,HW,HH,HS,CS,RECTS,POLYS,HEIGHTS,CELLS} from './data.js';
const bin=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;};
const HT=new Uint16Array(bin(HEIGHTS)),R=new Int16Array(bin(RECTS)),P=new Int16Array(bin(POLYS));
export const cells=new Uint8Array(bin(CELLS));
export {W,H,M,GW,GH,HW,HH,HS,CS};
export const X0=-W/2,Z0=-H/2;
export const px=(x,y)=>[(x-W/M/2)*M,(y-H/M/2)*M];       // map pixel to metres
export function hAt(i,j){i=i<0?0:i>=HW?HW-1:i;j=j<0?0:j>=HH?HH-1:j;return HT[j*HW+i]/100;}
export function ground(x,z){
  const u=(x-X0)/HS,v=(z-Z0)/HS,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j;
  // the same two triangles the ground is drawn with, so things sit exactly on it
  const b=hAt(i+1,j),c=hAt(i,j+1);if(f+g<=1){const a=hAt(i,j);return a+(b-a)*f+(c-a)*g;}const d=hAt(i+1,j+1);return d+(c-d)*(1-f)+(b-d)*(1-g);
}
export const rects=[],polys=[];
for(let i=0;i<R.length;i+=8){const f=R[i+5],r=R[i+7];
  rects.push({x:R[i]/10,z:R[i+1]/10,w:R[i+2]/10,d:R[i+3]/10,a:R[i+4]/5000,st:f&15,hip:f>>4&1,chim:f>>5&1,h:R[i+6]/10,rh:(r&127)/10,seed:r>>7&255,id:i/8});}
{let k=1;for(let i=0;i<P[0];i++){const o={x:P[k++]/10,z:P[k++]/10,st:P[k++],h:P[k++]/10,seed:P[k++],rings:[],id:rects.length+i};let n=P[k++];
  while(n--){let m=P[k++];const r=[];while(m--)r.push([P[k++]/10,P[k++]/10]);o.rings.push(r);}polys.push(o);}}
export const NB=rects.length+polys.length;
// buildings by 80 m tile, for blast damage and for cover
const TS=80,TW=Math.ceil(W/TS),TH=Math.ceil(H/TS),tiles=Array.from({length:TW*TH},()=>[]);
const put=b=>{const i=Math.min(TW-1,Math.max(0,(b.x-X0)/TS|0)),j=Math.min(TH-1,Math.max(0,(b.z-Z0)/TS|0));tiles[j*TW+i].push(b);};
rects.forEach(put);polys.forEach(put);
export function near(x,z,r,f){
  for(let j=Math.max(0,(z-r-Z0)/TS-1|0);j<=Math.min(TH-1,(z+r-Z0)/TS+1|0);j++)for(let i=Math.max(0,(x-r-X0)/TS-1|0);i<=Math.min(TW-1,(x+r-X0)/TS+1|0);i++)
    for(const b of tiles[j*TW+i]){const q=Math.hypot(b.x-x,b.z-z)-Math.min(18,(b.w||30)/3);if(q<r)f(b,Math.max(0,q));}
}
const ci=(x,z)=>{const i=(x-X0)/CS|0,j=(z-Z0)/CS|0;return i<0||j<0||i>=GW||j>=GH?-1:j*GW+i;};
export const kind=(x,z)=>{const c=ci(x,z);return c<0?0:cells[c]>>4;};
export const dens=(x,z)=>{const c=ci(x,z);return c<0?0:(cells[c]&15)/15;};
// how built up the ground is around a point, 0 open to 1 packed
export function urban(x,z){let s=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)s+=dens(x+i*CS,z+j*CS);return Math.min(1,s/25*2.6);}
export function woods(x,z){let s=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)s+=kind(x+i*CS,z+j*CS)===2?1:0;return s/9;}
// how much masonry stands on the line between two points
export function screen(ax,az,bx,bz){const n=Math.max(2,Math.min(16,Math.hypot(bx-ax,bz-az)/40|0));let s=0;
  for(let i=1;i<n;i++){const t=i/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;s+=dens(x,z);
    const g=ground(x,z)-(ground(ax,az)*(1-t)+ground(bx,bz)*t);if(g>9)s+=.9;}
  return s;}
// --- finding a way: coarse grid, two cells to a step
const AW=GW>>1,AH=GH>>1,costF=new Float32Array(AW*AH),costV=new Float32Array(AW*AH);
for(let j=0;j<AH;j++)for(let i=0;i<AW;i++){let b=0,road=0,wat=0,wd=0;
  for(let q=0;q<4;q++){const c=cells[(j*2+(q>>1))*GW+i*2+(q&1)];b+=(c&15)/60;const k=c>>4;if(k===1)road++;if(k===3)wat++;if(k===2)wd++;}
  const s=Math.abs(ground(X0+(i+.5)*CS*2+14,Z0+(j+.5)*CS*2)-ground(X0+(i+.5)*CS*2-14,Z0+(j+.5)*CS*2))/28;
  let f=1.5+b*6+wd*.12+s*4,v=1.9+b*22+wd*.5+s*6; if(road){f=1.05+b*2;v=1+b*4;} if(wat>=3&&!road){f=v=1e9;} else if(wat&&!road){f+=6;v+=12;}
  costF[j*AW+i]=f;costV[j*AW+i]=v;}
const g=new Float32Array(AW*AH),from=new Int32Array(AW*AH),mark=new Int32Array(AW*AH);let stamp=0;
let hk=[],hv=[];
const push=(k,v)=>{let i=hk.length;hk.push(k);hv.push(v);while(i){const p=(i-1)>>1;if(hk[p]<=k)break;hk[i]=hk[p];hv[i]=hv[p];i=p;}hk[i]=k;hv[i]=v;};
const pop=()=>{const v=hv[0],k=hk.pop(),l=hv.pop(),n=hk.length;if(n){let i=0;for(;;){let c=i*2+1;if(c>=n)break;if(c+1<n&&hk[c+1]<hk[c])c++;if(hk[c]>=k)break;hk[i]=hk[c];hv[i]=hv[c];i=c;}hk[i]=k;hv[i]=l;}return v;};
const D8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.42],[1,-1,1.42],[-1,1,1.42],[-1,-1,1.42]];
export function path(ax,az,bx,bz,veh){
  const cost=veh?costV:costF,S=CS*2,cl=(v,n)=>v<0?0:v>=n?n-1:v;
  let si=cl((ax-X0)/S|0,AW),sj=cl((az-Z0)/S|0,AH),ei=cl((bx-X0)/S|0,AW),ej=cl((bz-Z0)/S|0,AH);
  if(cost[ej*AW+ei]>1e8){let best=1e9,o=[ei,ej];for(let r=1;r<20&&best>1e8;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const a=cl(ei+i,AW),b=cl(ej+j,AH);if(cost[b*AW+a]<1e8){const q=i*i+j*j;if(q<best){best=q;o=[a,b];}}}[ei,ej]=o;bx=X0+(ei+.5)*S;bz=Z0+(ej+.5)*S;}
  const s=sj*AW+si,e=ej*AW+ei;stamp++;hk=[];hv=[];g[s]=0;from[s]=-1;mark[s]=stamp;push(0,s);const closed=stamp;let ok=false,it=0;
  while(hk.length&&it++<40000){const c=pop();if(c===e){ok=true;break;}const x=c%AW,y=c/AW|0;
    for(const [dx,dy,l] of D8){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=AW||Y>=AH)continue;const k=Y*AW+X,q=cost[k];if(q>1e8)continue;
      const v=g[c]+q*l;if(mark[k]!==closed||v<g[k]-1e-4){mark[k]=closed;g[k]=v;from[k]=c;push(v+Math.hypot(X-ei,Y-ej)*1.02,k);}}}
  if(!ok)return [[bx,bz]];
  let p=[],c=e;while(c>=0){p.push([X0+(c%AW+.5)*S,Z0+((c/AW|0)+.5)*S]);c=from[c];}
  p.reverse();p[p.length-1]=[bx,bz];p.shift();
  // smooth the stair steps a little
  for(let q=0;q<2;q++)for(let i=1;i<p.length-1;i++){p[i]=[(p[i-1][0]+p[i][0]*2+p[i+1][0])/4,(p[i-1][1]+p[i][1]*2+p[i+1][1])/4];}
  return p.length?p:[[bx,bz]];
}

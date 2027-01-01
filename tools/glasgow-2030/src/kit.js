// small modelling kit: solid shapes with colours, joined into one mesh
import * as THREE from 'three';
export class Kit{
 constructor(){this.p=[];this.n=[];this.c=[];this.e=[];this.m=null;this.x=0;}
 tri(a,b,c,col){const A=this.t(a),B=this.t(b),C=this.t(c),u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[C[0]-A[0],C[1]-A[1],C[2]-A[2]];
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
  const s=this.snow&&n[1]/l>.72?[.86,.89,.93]:col;
  for(const q of [A,B,C]){this.p.push(...q);this.n.push(n[0]/l,n[1]/l,n[2]/l);this.c.push(...s);this.e.push(this.x);}}
 t(a){if(!this.m)return a;const v=new THREE.Vector3(...a).applyMatrix4(this.m);return [v.x,v.y,v.z];}
 at(x,y,z,ry=0,rx=0,rz=0,s=1){this.m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(s,s,s));return this;}
 quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col);}
 box(x,y,z,w,h,d,col){const X=w/2,Y=h/2,Z=d/2,q=(i,j,k)=>[x+i*X,y+j*Y,z+k*Z];
  this.quad(q(-1,1,1),q(1,1,1),q(1,1,-1),q(-1,1,-1),col);this.quad(q(-1,-1,1),q(1,-1,1),q(1,1,1),q(-1,1,1),col);this.quad(q(1,-1,-1),q(-1,-1,-1),q(-1,1,-1),q(1,1,-1),col);
  this.quad(q(1,-1,1),q(1,-1,-1),q(1,1,-1),q(1,1,1),col);this.quad(q(-1,-1,-1),q(-1,-1,1),q(-1,1,1),q(-1,1,-1),col);return this;}
 // side profile [z,y] (any order round), pushed out to width w about x; taper narrows the top
 prism(pr,w,x,col,taper=0){let a=0;for(let i=0;i<pr.length;i++){const p=pr[i],q=pr[(i+1)%pr.length];a+=p[0]*q[1]-q[0]*p[1];}if(a<0)pr=[...pr].reverse();
  const ys=pr.map(p=>p[1]),y0=Math.min(...ys),y1=Math.max(...ys),hw=y=>w/2-taper*(y-y0)/(y1-y0||1);
  const L=pr.map(p=>[x-hw(p[1]),p[1],p[0]]),R=pr.map(p=>[x+hw(p[1]),p[1],p[0]]);
  for(let i=1;i<pr.length-1;i++){this.tri(L[0],L[i],L[i+1],col);this.tri(R[0],R[i+1],R[i],col);}
  for(let i=0;i<pr.length;i++){const j=(i+1)%pr.length;this.quad(L[i],R[i],R[j],L[j],col);}return this;}
 // round bar from a to b
 bar(a,b,r,col,n=6,r2=r){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A).normalize(),u=Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),s=u.clone().cross(d).normalize(),t=d.clone().cross(s);
  const P=(c,r,i)=>{const q=i/n*6.2832;return c.clone().addScaledVector(s,Math.cos(q)*r).addScaledVector(t,Math.sin(q)*r).toArray();};
  for(let i=0;i<n;i++){const p=P(A,r,i),q=P(A,r,i+1),v=P(B,r2,i),w=P(B,r2,i+1);if(r2>.001)this.quad(p,q,w,v,col);else this.tri(p,q,v,col);if(r2>.001)this.tri(B.toArray(),v,w,col);this.tri(A.toArray(),q,p,col);}return this;}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('aX',new THREE.Float32BufferAttribute(this.e,1));return g;}
}

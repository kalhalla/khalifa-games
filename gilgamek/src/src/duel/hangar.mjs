// The hangar: one vehicle at a time on a turntable, drawn with the globe's renderer.
import * as T from 'three'
export function createHangar(renderer,fleet){
 const scene=new T.Scene();scene.background=new T.Color(0x1c0d10);scene.fog=new T.Fog(0x1c0d10,30,64)
 const cam=new T.PerspectiveCamera(28,1,.1,200),mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.78,metalness:.06})
 scene.add(new T.HemisphereLight(0xffd9b8,0x51303a,1.5));const key=new T.DirectionalLight(0xffe2bd,3.2);key.position.set(6,9,7);scene.add(key);const rim=new T.DirectionalLight(0xff6a3c,2.2);rim.position.set(-8,5,-7);scene.add(rim)
 const floor=new T.Mesh(new T.CircleGeometry(60,48).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x6b3424,roughness:1}));floor.position.y=-.02;scene.add(floor)
 const pad=new T.Mesh(new T.CylinderGeometry(1,1.03,.16,48),new T.MeshStandardMaterial({color:0x2d2027,roughness:.7}));pad.position.y=-.08;scene.add(pad)
 const ring=new T.Mesh(new T.RingGeometry(.93,.96,64).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xd8b784}));ring.position.y=.02;scene.add(ring)
 const shade=new T.Mesh(new T.CircleGeometry(1,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x0c0507,transparent:true,opacity:.45,depthWrite:false}));shade.position.y=.03;scene.add(shade)
 let cur=null,i=-1,t=0,yaw=.6,spin=.35,R=4,H=4;const M=new T.Matrix4(),L=new T.Matrix4()
 return {
  show(k){if(k===i)return;if(cur){scene.remove(cur);cur.skeleton.dispose()}i=k;t=0;cur=fleet.mesh(k,-1,mat);scene.add(cur);const U=fleet.units[k];R=Math.max(-U.lo[0],U.hi[0],-U.lo[2],U.hi[2],2);H=U.hi[1]
   pad.scale.set(R*1.12,1,R*1.12);ring.scale.set(R*1.12,1,R*1.12);shade.scale.setScalar(R*.8)},
  turn(dx){yaw+=dx*.011;spin=0},
  frame(dt){
   if(!cur)return;t+=dt;yaw+=spin*dt
   const U=fleet.units[i],cyc=t%7,clip=cyc<4.2||/Drones|Aerostats/.test(U.type)&&cyc<5?1:2,ph=clip===1?t/1.12:Math.min(.999,(cyc-4.2)/1.38);M.makeRotationY(yaw)
   cur.skeleton.bones.forEach((b,k)=>{fleet.part(i,k,clip===2&&cyc-4.2>1.38?0:clip,ph,0,L);b.matrixWorld.multiplyMatrices(M,L)})
   const w=innerWidth,h=innerHeight;cam.aspect=w/h;const f=cam.fov*Math.PI/360,fw=Math.atan(Math.tan(f)*cam.aspect),wide=w>h,d=Math.max(R*1.12/Math.tan(fw*(wide?.5:.94)),(H*.62+R*.35)/Math.tan(f*(wide?.62:.5)))+R*.4
   scene.fog.near=d*1.15;scene.fog.far=d*2.6
   // the vehicle sits in the open part of the screen, above the list (or beside it on a wide screen)
   cam.position.set(0,H*.5+d*.36,d*.93);cam.lookAt(0,H*.45,0);cam.setViewOffset(w,h,wide?w*.2:0,wide?0:h*.17,w,h);cam.updateProjectionMatrix();renderer.render(scene,cam)}}
}

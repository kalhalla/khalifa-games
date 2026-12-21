// Reduces Khal's rigged astronaut to what the game needs: where each joint is in a few poses. Writes assets/marine-poses.json.
import fs from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
globalThis.self=globalThis;globalThis.ProgressEvent=class{}
const raw=fs.readFileSync('assets/astronaut.glb'),g=await new Promise((ok,no)=>new GLTFLoader().parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'',ok,no))
const root=g.scene,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),bone=n=>{let b;root.traverse(o=>{if(o.name===n&&o.isBone)b=o});return b}
const J=['Hips','Spine1','Spine2','Neck','Head','Head_end','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase']
const mixer=new T.AnimationMixer(root),pose=(n,t)=>{mixer.stopAllAction();const c=g.animations.find(a=>a.name===n);mixer.clipAction(c).play();mixer.setTime(t*c.duration*.9999);root.updateMatrixWorld(true)}
const wp=n=>bone(n).getWorldPosition(V())
pose('Idle_Breath',0)
const up=V(0,1,0),fwd=wp('LeftToeBase').sub(wp('LeftFoot')).add(wp('RightToeBase').sub(wp('RightFoot')));fwd.y=0;fwd.normalize()
const side=V().crossVectors(up,fwd).normalize(),floor=Math.min(wp('LeftToeBase').y,wp('RightToeBase').y),k=1/(wp('Head_end').y-floor)
const snap=()=>{const h=wp('Hips');return Object.fromEntries(J.map(n=>{const p=wp(n).sub(V(h.x,floor,h.z));return [n,[p.dot(side)*k,p.y*k,p.dot(fwd)*k].map(v=>+v.toFixed(4))]}))}
const o={idle:snap()};pose('Crouch_Loop',0);o.crouch=snap();o.run=[];for(let i=0;i<10;i++){pose('Run_Loop',i/10);o.run.push(snap())}
fs.writeFileSync('assets/marine-poses.json',JSON.stringify(o));console.log(JSON.stringify(o.idle),'\n',JSON.stringify(o.crouch))

import {PLACE} from '../ground/src/duel/places.mjs'
import {smooth} from '../ground/src/duel/terrain.mjs'
PLACE.forEach((P,k)=>P.roads.forEach((R,i)=>{let m=99,at;for(const [x,y] of smooth(R))for(const [a,b,r] of P.rocks){const d=Math.hypot(x-a,y-b)-r-P.roadW[i]/2;if(d<m){m=d;at=[x|0,y|0,a,b]}}if(m<.5)console.log(k,'road',i,m.toFixed(1),at.join())}))

// The parts of Mars Wars that One War uses, handed to the page as window.MARS.
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {ink} from '../../../gilgamek/src/src/ink.mjs'
import {createFx} from '../../../gilgamek/src/src/fx.mjs'
import {createBoom} from '../../../gilgamek/src/src/duel/boom.mjs'
import {openFleet,createVehicles} from '../../../gilgamek/src/src/duel/vehicles.mjs'
import {buildTerrain,groundAt} from '../../../gilgamek/src/src/duel/terrain.mjs'
import {paintGround,MARGIN} from '../../../gilgamek/src/src/duel/groundmap.mjs'
import {createMarines,NRUN,IDLE,CROUCH,AIM,RUN,THROW} from '../../../gilgamek/src/src/duel/marine.mjs'
import {createKit} from '../../../gilgamek/src/src/duel/structures.mjs'
import {F,MESAS} from './field.mjs'
const raw=Uint8Array.from(atob(__BIN__),c=>c.charCodeAt(0)).buffer
window.MARS={T,mergeGeometries,ink,createFx,createBoom,openFleet:()=>openFleet(__PACK__,raw),createVehicles,buildTerrain,groundAt,paintGround,MARGIN,createKit,F,MESAS,createMarines:(w,m,p)=>createMarines(w,m,__POSES__,{max:60,height:2.1,paper:p}),POSE:{NRUN,IDLE,CROUCH,AIM,RUN,THROW}}

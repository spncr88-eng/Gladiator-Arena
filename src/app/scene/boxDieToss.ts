import * as THREE from 'three'
import { startDieToss } from './tabletopSelection'
import { TRAY_D8_TIP_WORLD } from './diceDimensions'
import { BOX_SCALE } from './diceBoxPlacement'

export function startBoxDieToss(mesh:THREE.Mesh,piece:THREE.Object3D,box:THREE.Object3D,halfW:number,halfD:number,random=Math.random) {
 const toss=startDieToss(mesh,random,piece)
 if(!toss)return null
 // Move the entire selectable die, preserving the mesh's resting height.
 const angle=random()*Math.PI*2,distance=.28+random()*.42
 let dx=Math.cos(angle)*distance,dz=Math.sin(angle)*distance
 if(piece.parent===box){
  const margin=.22+TRAY_D8_TIP_WORLD/BOX_SCALE/2+.025
  const reflect=(v:number,limit:number)=>v>limit?2*limit-v:v< -limit?-2*limit-v:v
  dx=THREE.MathUtils.clamp(reflect(piece.position.x+dx,halfW-margin),-halfW+margin,halfW-margin)-piece.position.x
  dz=THREE.MathUtils.clamp(reflect(piece.position.z+dz,halfD-margin),-halfD+margin,halfD-margin)-piece.position.z
 }
 toss.travel.set(dx,0,dz)
 toss.height=.25+random()*.25
 return toss
}

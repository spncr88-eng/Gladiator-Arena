import * as THREE from 'three'
import { dropSurfaceY } from './dropSurface'
export const BOX_SCALE=.92
/** Sample the whole footprint so even a box straddling the arena edge clears the tiles. */
export function diceBoxRestPosition(scene:THREE.Object3D,p:THREE.Vector3,halfW:number,halfD:number) {
 const w=halfW*BOX_SCALE,d=(halfD+1.24)*BOX_SCALE
 const x=THREE.MathUtils.clamp(p.x,-13+w+.1,13-w-.1),z=THREE.MathUtils.clamp(p.z,-13+d+.1,13-d-.1)
 scene.updateMatrixWorld(true)
 let top=-Infinity
 const nx=Math.ceil(w*2/.4),nz=Math.ceil(d*2/.4)
 for(let ix=0;ix<=nx;ix++)for(let iz=0;iz<=nz;iz++)top=Math.max(top,dropSurfaceY(scene,x-w+ix*2*w/nx,z-d+iz*2*d/nz))
 return new THREE.Vector3(x,top+.12*BOX_SCALE+.008,z)
}

/** Preserve a die's world size when taking it out or returning it to the scaled tray. */
export function dropBoxDie(scene:THREE.Object3D,box:THREE.Object3D,piece:THREE.Object3D,world:THREE.Vector3,halfW:number,halfD:number) {
 const local=box.worldToLocal(world.clone())
 if(Math.abs(local.x)<halfW-.45&&Math.abs(local.z)<halfD-.45){box.attach(piece);return box.localToWorld(new THREE.Vector3(local.x,.015,local.z))}
 scene.attach(piece);return new THREE.Vector3(world.x,dropSurfaceY(scene,world.x,world.z)+.008,world.z)
}

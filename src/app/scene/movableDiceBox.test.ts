import { expect,it } from 'vitest'
import * as THREE from 'three'
import { createBeveledOctahedron } from '../dice/geometry/beveledOctahedron'
import { startDieToss,advanceDieToss } from './tabletopSelection'
it('carries local-space dice with the box before, during and after a roll',()=>{
 const scene=new THREE.Group(),box=new THREE.Group(),slot=new THREE.Group(),shape=createBeveledOctahedron(.42,.032),die=new THREE.Mesh(shape.geometry)
 scene.add(box);box.add(slot);slot.add(die);box.scale.setScalar(.92);slot.position.set(.92,.015,-.92)
 die.quaternion.setFromUnitVectors(shape.faceNormals[0],new THREE.Vector3(0,1,0));die.position.y=.42/Math.sqrt(3);die.userData.rollNormals=shape.faceNormals
 scene.updateMatrixWorld(true)
 const toss=startDieToss(die,()=>.3)!;toss.travel.set(0,0,0)
 for(const t of [0,.25,2]){
  advanceDieToss(toss,t);scene.updateMatrixWorld(true);const before=die.getWorldPosition(new THREE.Vector3())
  box.position.add(new THREE.Vector3(2,0,1));scene.updateMatrixWorld(true)
  expect(die.getWorldPosition(new THREE.Vector3()).sub(before).toArray()).toEqual([2,0,1])
 }
 expect(die.position.x).toBe(0);expect(die.position.z).toBe(0);shape.geometry.dispose()
})

import { diceBoxRestPosition,BOX_SCALE } from './diceBoxPlacement'
import { TABLE } from './TableSurface'
it('rests its underside above the table and raised tiles, including partial overlap',()=>{
 const scene=new THREE.Scene(),tile=new THREE.Mesh(new THREE.BoxGeometry(2,.3,2));tile.position.set(0,.15,0);scene.add(tile)
 const flat=diceBoxRestPosition(scene,new THREE.Vector3(8,0,8),2.15,1.7)
 expect(flat.y-.12*BOX_SCALE).toBeCloseTo(TABLE.topY+.008)
 for(const x of [0,2.5]){const raised=diceBoxRestPosition(scene,new THREE.Vector3(x,0,0),2.15,1.7);expect(raised.y-.12*BOX_SCALE).toBeCloseTo(.308)}
 const movedBox=new THREE.Mesh(new THREE.BoxGeometry(4,2,4));movedBox.userData.tabletopPiece=true;scene.add(movedBox)
 expect(diceBoxRestPosition(scene,new THREE.Vector3(),2.15,1.7).y-.12*BOX_SCALE).toBeCloseTo(.308)
})

import { dropBoxDie } from './diceBoxPlacement'
it('detaches dice without changing size and carries them again after returning to the tray',()=>{
 const scene=new THREE.Scene(),box=new THREE.Group(),die=new THREE.Group();box.position.set(3,.4,2);box.scale.setScalar(BOX_SCALE);box.userData.tabletopPiece=true;scene.add(box);box.add(die);scene.updateMatrixWorld(true)
 const put=(world:THREE.Vector3)=>{const target=dropBoxDie(scene,box,die,world,2.15,1.7);die.position.copy(die.parent!.worldToLocal(target));scene.updateMatrixWorld(true)}
 put(new THREE.Vector3(8,1,8));expect(die.parent).toBe(scene);expect(die.getWorldScale(new THREE.Vector3()).x).toBeCloseTo(BOX_SCALE)
 box.position.x+=1;scene.updateMatrixWorld(true);expect(die.getWorldPosition(new THREE.Vector3()).x).toBeCloseTo(8)
 put(box.localToWorld(new THREE.Vector3(.5,.5,0)));expect(die.parent).toBe(box);expect(die.position.y).toBeCloseTo(.015);expect(die.getWorldScale(new THREE.Vector3()).x).toBeCloseTo(BOX_SCALE)
 const before=die.getWorldPosition(new THREE.Vector3());box.position.x+=2;scene.updateMatrixWorld(true);expect(die.getWorldPosition(new THREE.Vector3()).x-before.x).toBeCloseTo(2)
})

import { startBoxDieToss } from './boxDieToss'
it('tosses dice sideways and keeps repeated rolls inside the tray',()=>{
 const box=new THREE.Group(),piece=new THREE.Group(),shape=createBeveledOctahedron(.42,.032),die=new THREE.Mesh(shape.geometry)
 box.add(piece);piece.add(die);die.userData.rollNormals=shape.faceNormals;piece.position.set(1.65,.015,1.2);die.scale.setScalar(.44)
 die.quaternion.setFromUnitVectors(shape.faceNormals[0],new THREE.Vector3(0,1,0));die.position.y=.42*.44/Math.sqrt(3)
 let seed=12;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<100;i++){
  box.updateMatrixWorld(true);const toss=startBoxDieToss(die,piece,box,2.15,1.7,random)!
  expect(toss.travel.length()).toBeGreaterThan(.001)
  for(let frame=0;frame<90;frame++){advanceDieToss(toss,1/60);expect(Math.abs(piece.position.x)).toBeLessThan(1.73);expect(Math.abs(piece.position.z)).toBeLessThan(1.28)}
  expect(piece.position.y).toBeCloseTo(.015)
 }
 shape.geometry.dispose()
})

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

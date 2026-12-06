import { expect,it } from 'vitest'
import * as THREE from 'three'
import { formationDelta,insideSelection,startDieToss,advanceDieToss } from './tabletopSelection'
import { createBeveledOctahedron } from '../dice/geometry/beveledOctahedron'
it('clamps a group together so table edges never change its formation',()=>{
 const points=[new THREE.Vector3(11,0,1),new THREE.Vector3(12,0,2)],delta=formationDelta(points,5,2)
 expect(delta.x).toBe(.5);expect(delta.z).toBe(2)
 expect(points[1].clone().add(delta).sub(points[0].clone().add(delta)).toArray()).toEqual([1,0,1])
})
it('selects projected pieces in either drag direction and excludes offscreen pieces',()=>{
 const camera=new THREE.PerspectiveCamera(40,1,.1,100);camera.position.set(0,10,10);camera.lookAt(0,0,0);camera.updateMatrixWorld()
 const rect={left:0,top:0,width:800,height:800}
 expect(insideSelection(new THREE.Vector3(),camera,rect,{x:440,y:440},{x:360,y:360})).toBe(true)
 expect(insideSelection(new THREE.Vector3(10,0,0),camera,rect,{x:360,y:360},{x:440,y:440})).toBe(false)
})
it('tosses upward, tumbles, and settles each possible D8 face without changing its tabletop location',()=>{
 const shape=createBeveledOctahedron(.42,.032)
 for(let i=0;i<8;i++){
  const mesh=new THREE.Mesh(shape.geometry),parent=new THREE.Group();parent.scale.setScalar(.42);parent.add(mesh);parent.updateMatrixWorld(true)
  mesh.position.set(2,.5,3);mesh.userData.rollNormals=shape.faceNormals
  const toss=startDieToss(mesh,()=> (i+.1)/8)!
  const initial=mesh.position.y;advanceDieToss(toss,toss.duration*.36);expect(mesh.position.y).toBeGreaterThan(initial)
  advanceDieToss(toss,toss.duration)
  expect(shape.faceNormals[i].clone().applyQuaternion(mesh.quaternion).y).toBeCloseTo(1)
  expect(mesh.position.x).toBe(2);expect(mesh.position.z).toBe(3)
 }
 shape.geometry.dispose()
})

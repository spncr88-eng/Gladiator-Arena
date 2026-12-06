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
it('tosses upward, tumbles, and settles each possible D8 face with bounded sideways scatter',()=>{
 const shape=createBeveledOctahedron(.42,.032)
 for(let i=0;i<8;i++){
  const mesh=new THREE.Mesh(shape.geometry),parent=new THREE.Group();parent.scale.setScalar(.42);parent.add(mesh);parent.updateMatrixWorld(true)
  mesh.position.set(2,.5,3);mesh.userData.rollNormals=shape.faceNormals
  const toss=startDieToss(mesh,()=> (i+.1)/8)!
  const initial=mesh.position.y;advanceDieToss(toss,toss.duration*.36);expect(mesh.position.y).toBeGreaterThan(initial)
  advanceDieToss(toss,toss.duration)
  expect(shape.faceNormals[i].clone().applyQuaternion(mesh.quaternion).y).toBeCloseTo(1)
  const distance=Math.hypot(mesh.position.x-2,mesh.position.z-3)*.42;expect(distance).toBeGreaterThanOrEqual(.35);expect(distance).toBeLessThanOrEqual(.85)
 }
 shape.geometry.dispose()
})
it('moves the whole selectable die under rotated boards and keeps its final position on another roll',()=>{
 const shape=createBeveledOctahedron(.42,.032),board=new THREE.Group(),root=new THREE.Group(),mesh=new THREE.Mesh(shape.geometry)
 board.rotation.y=Math.PI/2;board.scale.setScalar(.42);board.add(root);root.add(mesh);board.updateMatrixWorld(true)
 mesh.userData.rollNormals=shape.faceNormals
 const initial=root.getWorldPosition(new THREE.Vector3())
 const toss=startDieToss(mesh,()=>.25,root,()=>0)!
 advanceDieToss(toss,toss.duration)
 const landed=root.getWorldPosition(new THREE.Vector3())
 expect(landed.distanceTo(initial)).toBeCloseTo(.475)
 expect(mesh.position.x).toBe(0);expect(mesh.position.z).toBe(0)
 const next=startDieToss(mesh,()=>.25,root,()=>0)!
 advanceDieToss(next,0)
 expect(root.getWorldPosition(new THREE.Vector3()).distanceTo(landed)).toBeLessThan(1e-8)
 shape.geometry.dispose()
})
it('rebounds twice, settles on the landing surface, and is independent of frame rate',()=>{
 const shape=createBeveledOctahedron(.42,.032)
 const make=()=>{const parent=new THREE.Group(),mesh=new THREE.Mesh(shape.geometry);parent.add(mesh);mesh.userData.rollNormals=shape.faceNormals;return startDieToss(mesh,()=>.4,mesh,()=>0)!}
 const a=make(),b=make()
 const gap=(t:ReturnType<typeof make>)=>{const vertices=t.mesh.geometry.getAttribute('position'),v=new THREE.Vector3();let low=Infinity;for(let i=0;i<vertices.count;i++)low=Math.min(low,v.fromBufferAttribute(vertices,i).applyQuaternion(t.mesh.quaternion).y+t.mesh.position.y);return low-t.floor}
 advanceDieToss(a,a.duration*.58);expect(gap(a)).toBeCloseTo(0)
 advanceDieToss(a,a.duration*.135);expect(gap(a)).toBeGreaterThan(.1)
 advanceDieToss(a,a.duration)
 for(let i=0;i<200;i++)advanceDieToss(b,b.duration/120)
 expect(a.mesh.position.distanceTo(b.mesh.position)).toBeLessThan(1e-8)
 expect(gap(a)).toBeCloseTo(0)
 expect(a.mesh.quaternion.angleTo(b.mesh.quaternion)).toBeLessThan(1e-7)
 shape.geometry.dispose()
})

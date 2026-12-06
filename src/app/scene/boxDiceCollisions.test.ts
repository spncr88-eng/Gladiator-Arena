import { expect,it } from 'vitest'
import * as THREE from 'three'
import { stepBoxDiceCollisions,type BoxDiceBody } from './boxDiceCollisions'
function setup(x:number,v:number,box:THREE.Group):BoxDiceBody {const piece=new THREE.Group(),mesh=new THREE.Mesh(new THREE.OctahedronGeometry(.18));piece.add(mesh);box.add(piece);piece.position.set(x,.015,0);return {piece,mesh,velocity:new THREE.Vector2(v,0)}}
it('separates head-on dice and transfers a gentle rebound without gaining energy',()=>{
 const box=new THREE.Group(),a=setup(-.2,1,box),b=setup(.2,-1,box)
 stepBoxDiceCollisions([a,b],box,2.15,1.7,.05)
 expect(a.piece.position.distanceTo(b.piece.position)).toBeGreaterThanOrEqual(.376-1e-6)
 expect(a.velocity.x).toBeLessThan(0);expect(b.velocity.x).toBeGreaterThan(0)
 expect(a.velocity.lengthSq()+b.velocity.lengthSq()).toBeLessThan(2)
})
it('resolves overlapping resting dice near the wall and remains stable across low frame rates',()=>{
 const box=new THREE.Group(),bodies=[setup(1.7,2,box),setup(1.7,0,box),setup(1.5,1,box)]
 for(let frame=0;frame<120;frame++)stepBoxDiceCollisions(bodies,box,2.15,1.7,1/30)
 for(const a of bodies){expect(Math.abs(a.piece.position.x)).toBeLessThanOrEqual(2.15-.22-.188+1e-5);for(const b of bodies)if(a!==b)expect(a.piece.position.distanceTo(b.piece.position)).toBeGreaterThanOrEqual(.376-1e-5)}
})
it('leaves picked-up and detached dice under pointer control',()=>{
 const box=new THREE.Group(),a=setup(0,0,box),b=setup(0,0,box);a.piece.position.y=.515;const before=a.piece.position.clone();stepBoxDiceCollisions([a,b],box,2.15,1.7,.016);expect(a.piece.position.toArray()).toEqual(before.toArray())
})

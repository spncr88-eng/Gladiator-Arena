import {afterEach,beforeEach,expect,test,vi} from 'vitest'
import * as THREE from 'three'
const shared=vi.hoisted(()=>({values:{} as Record<string,unknown>,write:vi.fn()}))
vi.mock('./client',()=>({roomStatus:()=>({active:true,connected:true}),readShared:(key:string)=>shared.values[key],writeShared:shared.write}))
import {connectPiece} from './pieces'
beforeEach(()=>{vi.useFakeTimers();shared.values={};shared.write.mockReset()})
afterEach(()=>vi.useRealTimers())
function fixture(){const scene=new THREE.Scene(),parent=new THREE.Group(),root=new THREE.Group(),face=new THREE.Group();parent.position.set(3,0,2);parent.rotation.y=.5;parent.scale.setScalar(.42);scene.add(parent);parent.add(root);root.add(face);return{scene,parent,root,face,card:{key:'test'}}}
test('receives world movement, card flips and die results without echoing them',()=>{
 const p=fixture(),die=new THREE.Mesh();die.userData.rollNormals=[];p.face.add(die)
 const stop=connectPiece(p),pose={source:'remote-player',detached:false,p:[4,1,6],q:[0,0,0,1],face:[0,0,1,0],dice:[[1,0,0,0]]}
 shared.values['piece:test']=pose;vi.advanceTimersByTime(240)
 expect(p.root.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(4,1,6))).toBeLessThan(.00001)
 expect(p.face.quaternion.z).toBe(1);expect(die.quaternion.x).toBe(1);expect(shared.write).not.toHaveBeenCalled()
 p.root.position.x+=2;vi.advanceTimersByTime(120);expect(shared.write).toHaveBeenCalledOnce();stop()
})
test('restores dice detached from the tray, then carries them when returned',()=>{
 const p=fixture(),stop=connectPiece(p)
 const pose={source:'remote-player',detached:true,p:[1,2,3],q:[0,0,0,1],face:[0,0,0,1],dice:[]}
 shared.values['piece:test']=pose;vi.advanceTimersByTime(120);expect(p.root.parent).toBe(p.scene)
 shared.values['piece:test']={...pose,detached:false};vi.advanceTimersByTime(120);expect(p.root.parent).toBe(p.parent)
 expect(p.root.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(1,2,3))).toBeLessThan(.00001);stop()
})

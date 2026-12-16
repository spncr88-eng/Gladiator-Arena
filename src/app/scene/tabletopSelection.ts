import * as THREE from 'three'
import { TABLE } from './TableSurface'
export function formationDelta(points:readonly THREE.Vector3[],dx:number,dz:number,half=12.5){
 return new THREE.Vector3(THREE.MathUtils.clamp(dx,-half-Math.min(...points.map(p=>p.x)),half-Math.max(...points.map(p=>p.x))),0,THREE.MathUtils.clamp(dz,-half-Math.min(...points.map(p=>p.z)),half-Math.max(...points.map(p=>p.z))))
}
export function insideSelection(world:THREE.Vector3,camera:THREE.Camera,rect:{left:number;top:number;width:number;height:number},a:{x:number;y:number},b:{x:number;y:number}){
 const p=world.clone().project(camera),x=rect.left+(p.x+1)*rect.width/2,y=rect.top+(1-p.y)*rect.height/2
 return p.z>=-1&&p.z<=1&&x>=Math.min(a.x,b.x)&&x<=Math.max(a.x,b.x)&&y>=Math.min(a.y,b.y)&&y<=Math.max(a.y,b.y)
}
export type DieToss={mesh:THREE.Mesh;elapsed:number;start:THREE.Quaternion;target:THREE.Quaternion;spin:THREE.Vector3;floor:number;height:number;duration:number;mover:THREE.Object3D;origin:THREE.Vector3;travel:THREE.Vector3;floors:number[]}
function bottom(mesh:THREE.Mesh){const p=mesh.geometry.getAttribute('position'),v=new THREE.Vector3();let min=Infinity;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).multiply(mesh.scale).applyQuaternion(mesh.quaternion);min=Math.min(min,v.y)}return min}
export function startDieToss(mesh:THREE.Mesh,random= Math.random,mover:THREE.Object3D=mesh,surface?:(x:number,z:number)=>number):DieToss|null{
 const normals=mesh.userData.rollNormals as THREE.Vector3[]|undefined
 if(!normals?.length)return null
 const normal=normals[Math.floor(random()*normals.length)]
 const target=new THREE.Quaternion().setFromUnitVectors(normal,new THREE.Vector3(0,1,0))
 target.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),random()*Math.PI*2))
 const scale=mesh.parent!.getWorldScale(new THREE.Vector3()).y
 const origin=mover.position.clone(),world=mover.getWorldPosition(new THREE.Vector3())
 const angle=random()*Math.PI*2,distance=.35+random()*.5
 const destination=world.clone().add(new THREE.Vector3(Math.cos(angle)*distance,0,Math.sin(angle)*distance))
 destination.x=THREE.MathUtils.clamp(destination.x,-TABLE.width/2+.7,TABLE.width/2-.7);destination.z=THREE.MathUtils.clamp(destination.z,-TABLE.depth/2+.7,TABLE.depth/2-.7)
 const travel=mover.parent!.worldToLocal(destination.clone()).sub(origin)
 const floors:number[]=[]
 // Sample the short landing path once, never raycast the scene every animation frame.
 const contact=mesh.getWorldPosition(new THREE.Vector3())
 for(let i=0;i<=8;i++){
  const x=contact.x+(destination.x-world.x)*i/8,z=contact.z+(destination.z-world.z)*i/8
  // A socket pose is intentionally recessed. Rolls land on the real surface,
  // not at that old embedded height. Convert world contact into mesh-parent space.
  floors.push(surface?mesh.parent!.worldToLocal(new THREE.Vector3(x,surface(x,z)+.008,z)).y:mesh.position.y+bottom(mesh))
 }
 const floor=floors[0]
 return {mesh,mover,origin,travel,floors,elapsed:0,start:mesh.quaternion.clone(),target,spin:new THREE.Vector3(2+random()*3,2+random()*3,2+random()*3),floor,height:(.55+random()*.25)/scale,duration:1.1+random()*.25}
}
export function advanceDieToss(t:DieToss,delta:number){
 t.elapsed=Math.min(t.duration,t.elapsed+delta);const p=t.elapsed/t.duration
 const progress=1-Math.pow(1-p,2)
 t.mover.position.copy(t.origin).addScaledVector(t.travel,progress)
 const spin=new THREE.Quaternion().setFromEuler(new THREE.Euler(t.spin.x*Math.PI*2*progress,t.spin.y*Math.PI*2*progress,t.spin.z*Math.PI*2*progress))
 t.mesh.quaternion.copy(t.start).multiply(spin)
 if(p>.6)t.mesh.quaternion.slerp(t.target,Math.min(1,(p-.6)/.4))
 // Gravity-shaped flight followed by two smaller rebounds and frictional settling.
 const phase=p<.58?p/.58:p<.85?(p-.58)/.27:(p-.85)/.15
 const bounce=4*phase*(1-phase)*(p<.58?1:p<.85?.2:.045)
 const sample=progress*8,index=Math.min(7,Math.floor(sample))
 const floor=THREE.MathUtils.lerp(t.floors[index],t.floors[index+1],sample-index)
 t.mesh.position.y=floor-bottom(t.mesh)+Math.max(0,bounce)*t.height
 t.mover.updateMatrixWorld(true)
 return p===1
}

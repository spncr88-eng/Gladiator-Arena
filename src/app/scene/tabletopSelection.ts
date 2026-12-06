import * as THREE from 'three'
export function formationDelta(points:readonly THREE.Vector3[],dx:number,dz:number,half=12.5){
 return new THREE.Vector3(THREE.MathUtils.clamp(dx,-half-Math.min(...points.map(p=>p.x)),half-Math.max(...points.map(p=>p.x))),0,THREE.MathUtils.clamp(dz,-half-Math.min(...points.map(p=>p.z)),half-Math.max(...points.map(p=>p.z))))
}
export function insideSelection(world:THREE.Vector3,camera:THREE.Camera,rect:{left:number;top:number;width:number;height:number},a:{x:number;y:number},b:{x:number;y:number}){
 const p=world.clone().project(camera),x=rect.left+(p.x+1)*rect.width/2,y=rect.top+(1-p.y)*rect.height/2
 return p.z>=-1&&p.z<=1&&x>=Math.min(a.x,b.x)&&x<=Math.max(a.x,b.x)&&y>=Math.min(a.y,b.y)&&y<=Math.max(a.y,b.y)
}
export type DieToss={mesh:THREE.Mesh;elapsed:number;start:THREE.Quaternion;target:THREE.Quaternion;spin:THREE.Vector3;floor:number;height:number;duration:number}
function bottom(mesh:THREE.Mesh){const p=mesh.geometry.getAttribute('position'),v=new THREE.Vector3();let min=Infinity;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).multiply(mesh.scale).applyQuaternion(mesh.quaternion);min=Math.min(min,v.y)}return min}
export function startDieToss(mesh:THREE.Mesh,random= Math.random):DieToss|null{
 const normals=mesh.userData.rollNormals as THREE.Vector3[]|undefined
 if(!normals?.length)return null
 const normal=normals[Math.floor(random()*normals.length)]
 const target=new THREE.Quaternion().setFromUnitVectors(normal,new THREE.Vector3(0,1,0))
 target.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),random()*Math.PI*2))
 const scale=mesh.parent!.getWorldScale(new THREE.Vector3()).y
 return {mesh,elapsed:0,start:mesh.quaternion.clone(),target,spin:new THREE.Vector3(2+random()*3,2+random()*3,2+random()*3),floor:mesh.position.y+bottom(mesh),height:.85/scale,duration:1.05+random()*.25}
}
export function advanceDieToss(t:DieToss,delta:number){
 t.elapsed=Math.min(t.duration,t.elapsed+delta);const p=t.elapsed/t.duration
 const spin=new THREE.Quaternion().setFromEuler(new THREE.Euler(t.spin.x*Math.PI*2*p,t.spin.y*Math.PI*2*p,t.spin.z*Math.PI*2*p))
 t.mesh.quaternion.copy(t.start).multiply(spin)
 if(p>.65)t.mesh.quaternion.slerp(t.target,Math.min(1,(p-.65)/.35))
 const bounce=p<.72?Math.sin(p/.72*Math.PI):.16*Math.sin((p-.72)/.28*Math.PI)
 t.mesh.position.y=t.floor-bottom(t.mesh)+Math.max(0,bounce)*t.height
 return p===1
}

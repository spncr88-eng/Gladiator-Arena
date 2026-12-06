import * as THREE from 'three'

export type BoxDiceBody={piece:THREE.Object3D;mesh:THREE.Mesh;velocity:THREE.Vector2}
/** Conservative footprints keep spinning corners apart, with soft equal-mass impacts. */
export function stepBoxDiceCollisions(bodies:BoxDiceBody[],box:THREE.Object3D,halfW:number,halfD:number,dt:number) {
 const active=bodies.filter(b=>b.piece.parent===box&&b.piece.position.y<.1)
 const radius=(b:BoxDiceBody)=>{
  if(!b.mesh.geometry.boundingSphere)b.mesh.geometry.computeBoundingSphere()
  return b.mesh.geometry.boundingSphere!.radius*Math.max(b.mesh.scale.x,b.mesh.scale.y,b.mesh.scale.z)*b.piece.scale.x+.008
 }
 const radii=active.map(radius),steps=Math.max(1,Math.ceil(Math.min(dt,.1)*120)),h=Math.min(dt,.1)/steps
 const wall=(b:BoxDiceBody,r:number)=>{
  const x=halfW-.22-r,z=halfD-.22-r,p=b.piece.position,v=b.velocity
  if(p.x>x){p.x=x;if(v.x>0)v.x*=-.25}if(p.x< -x){p.x=-x;if(v.x<0)v.x*=-.25}
  if(p.z>z){p.z=z;if(v.y>0)v.y*=-.25}if(p.z< -z){p.z=-z;if(v.y<0)v.y*=-.25}
 }
 for(let step=0;step<steps;step++){
  for(const b of active){b.piece.position.x+=b.velocity.x*h;b.piece.position.z+=b.velocity.y*h;b.velocity.multiplyScalar(Math.exp(-3.2*h))}
  for(let pass=0;pass<12;pass++){
   active.forEach((b,i)=>wall(b,radii[i]))
   for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
    const a=active[i],b=active[j],dx=b.piece.position.x-a.piece.position.x,dz=b.piece.position.z-a.piece.position.z,d=Math.hypot(dx,dz),minimum=radii[i]+radii[j]
    if(d>=minimum)continue
    const nx=d>1e-8?dx/d:1,nz=d>1e-8?dz/d:0,push=(minimum-d+.00001)/2
    a.piece.position.x-=nx*push;a.piece.position.z-=nz*push;b.piece.position.x+=nx*push;b.piece.position.z+=nz*push
    const closing=(b.velocity.x-a.velocity.x)*nx+(b.velocity.y-a.velocity.y)*nz
    if(closing<0){const impulse=-closing*.625;a.velocity.x-=impulse*nx;a.velocity.y-=impulse*nz;b.velocity.x+=impulse*nx;b.velocity.y+=impulse*nz}
   }
  }
 }
}

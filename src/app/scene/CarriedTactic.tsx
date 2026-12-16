import { DigitalCardMaterial, CardBody } from './cardRendering/cardRendering'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Mesh, Plane, Raycaster, Vector2, Vector3, type Texture } from 'three'
import { TABLE } from './TableSurface'
import { dropSurfaceY } from './dropSurface'

/** Click-to-place card. Right/middle mouse and wheel remain camera controls. */
export function CarriedTactic({map,width,yaw,start,onPlace,onCancel}:{map:Texture;width:number;yaw:number;start:[number,number];onPlace:(point:Vector3)=>void;onCancel:()=>void}) {
  const {camera,gl,scene}=useThree()
  const mesh=useRef<Mesh>(null)
  const pointer=useRef(start)
  const ray=useMemo(()=>new Raycaster(),[])
  const plane=useMemo(()=>new Plane(new Vector3(0,1,0),-TABLE.topY),[])
  const project=()=>{
    const rect=gl.domElement.getBoundingClientRect()
    ray.setFromCamera(new Vector2((pointer.current[0]-rect.left)/rect.width*2-1,1-(pointer.current[1]-rect.top)/rect.height*2),camera)
    const hit=ray.ray.intersectPlane(plane,new Vector3())
    if(hit)hit.y=dropSurfaceY(scene,hit.x,hit.z)+.012
    return hit
  }
  useFrame(()=>{const p=project();if(mesh.current&&p){mesh.current.position.copy(p);mesh.current.position.y+=.35}})
  useEffect(()=>{
    const move=(e:PointerEvent)=>{pointer.current=[e.clientX,e.clientY]}
    const down=(e:PointerEvent)=>{
      if(e.button!==0||e.target!==gl.domElement)return
      pointer.current=[e.clientX,e.clientY]
      const point=project();if(!point)return
      e.preventDefault();e.stopImmediatePropagation();onPlace(point)
    }
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();onCancel()}}
    window.addEventListener('pointermove',move);window.addEventListener('pointerdown',down,true);window.addEventListener('keydown',key)
    return()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerdown',down,true);window.removeEventListener('keydown',key)}
  })
  return <mesh ref={mesh} name="CarriedFaceDownTactic" userData={{tabletopPiece:true}} rotation={[-Math.PI/2,0,yaw]} raycast={()=>{}}>
    <planeGeometry args={[width,width*1.45]}/><CardBody width={(width)} height={(width*1.45)} thickness={.001} /><DigitalCardMaterial map={map} />
  </mesh>
}

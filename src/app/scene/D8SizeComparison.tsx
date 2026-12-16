import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { createBeveledOctahedron } from '../dice/geometry/beveledOctahedron'
import { ARENA_BOARD_SCALE, CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { TabletopPiece } from './TabletopPieces'
import { TABLE } from './TableSurface'
import { BOARD_D8_TIP_WORLD, TRAY_D8_TIP_WORLD, STANDARD_D8_TIP_WORLD, tipToFaceMm } from './diceDimensions'

function labelTexture(lines: string[], color = '#eee2c9') {
  const canvas = document.createElement('canvas'); canvas.width=1024; canvas.height=256
  const ctx=canvas.getContext('2d')!; ctx.fillStyle=color; ctx.textAlign='center'; ctx.textBaseline='middle'
  ctx.font=lines.some(line=>line.length>60)?'28px Georgia':'bold 66px Georgia'
  lines.forEach((line,i)=>ctx.fillText(line,512,128+(i-(lines.length-1)/2)*85,990))
  const map=new THREE.CanvasTexture(canvas); map.colorSpace=THREE.SRGBColorSpace
  return map
}
function Label({lines,x=0,z,width=3}: {lines:string[];x?:number;z:number;width?:number}) {
  const text=lines.join('|')
  const map=useMemo(()=>labelTexture(text.split('|')),[text])
  useEffect(()=>()=>map.dispose(),[map])
  return <mesh position={[x,.014,z]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[width,width/4]}/><meshBasicMaterial map={map} transparent depthWrite={false}/></mesh>
}
export function NumberedReferenceD8({diameter, x=0,z=0,color='#eee5cc',floor=0}: {diameter:number;x?:number;z?:number;color?:string;floor?:number}) {
  const shape=useMemo(()=>createBeveledOctahedron(.42,.032),[])
  const q=useMemo(()=>new THREE.Quaternion().setFromUnitVectors(shape.faceNormals[0],new THREE.Vector3(0,1,0)),[shape])
  const materials=useMemo(()=>{
    const faces=[1,2,3,4,6,5,8,7].map(n=>{
      const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256
      const ctx=canvas.getContext('2d')!;ctx.fillStyle=color;ctx.fillRect(0,0,256,256)
      ctx.fillStyle='#181711';ctx.font='bold 74px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(n),128,134)
      const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace
      return new THREE.MeshStandardMaterial({map,roughness:.4})
    });return [...faces,new THREE.MeshStandardMaterial({color,roughness:.4})]
  },[color])
  useEffect(()=>()=>{shape.geometry.dispose();materials.forEach(m=>{m.map?.dispose();m.dispose()})},[shape,materials])
  return <TabletopPiece position={[x,floor,z]}><mesh userData={{rollNormals:shape.faceNormals}} name="Numbered_D8_size_reference" position={[0,diameter/(2*Math.sqrt(3))+.003,0]} quaternion={q} scale={diameter/.84} geometry={shape.geometry} material={materials} castShadow receiveShadow/></TabletopPiece>
}
/** South of the red board's tray, along the same table edge. */
export const DICE_SIZE_REFERENCE_POS = { x: CHARACTER_MAT_PLACEMENTS.A.x, z: 8.6 } as const

export function DiceSizeReference() {
  const samples=[{name:'Player board',tip:BOARD_D8_TIP_WORLD,x:-4,color:'#97b890'},{name:'Standard reference',tip:STANDARD_D8_TIP_WORLD,x:0,color:'#eee5cc'},{name:'Roll box',tip:TRAY_D8_TIP_WORLD,x:4,color:'#dc8164'}]
  return <group name="D8_size_comparison" position={[DICE_SIZE_REFERENCE_POS.x,TABLE.topY+.012,DICE_SIZE_REFERENCE_POS.z]} rotation={[0,-Math.PI/2,0]} scale={ARENA_BOARD_SCALE}>
    <mesh position={[0,-.025,0]} receiveShadow><boxGeometry args={[12,.05,5.4]}/><meshStandardMaterial color="#25221b" roughness={.85}/></mesh>
    <Label lines={['D8 SIZE COMPARISON']} z={-2.05} width={8}/>
    {samples.map(s=><group key={s.name}><NumberedReferenceD8 x={s.x} z={-.25} diameter={s.tip/ARENA_BOARD_SCALE} color={s.color}/><Label x={s.x} z={1.4} lines={[s.name,tipToFaceMm(s.tip).toFixed(1)+' mm face-to-face']} width={3.6}/></group>)}
    <Label lines={['Scale anchored to 41 mm equipment cards. Reference = 16 mm across opposite faces.']} z={2.25} width={11}/>
  </group>
}

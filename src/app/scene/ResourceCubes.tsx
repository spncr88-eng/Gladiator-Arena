import { useCallback, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { TabletopPiece } from './TabletopPieces'
import { cubeSurface, initialResourceCubes, resourceCubeDrop, RESOURCE_CUBE, type ResourceCube, type ResourceCounts } from './resourceCubeLayout'
import type { Player } from './tabletopEquipment'

function CubePiece({cube,cubes,geometry,material}:{cube:ResourceCube;cubes:{current:ResourceCube[]};geometry:THREE.BufferGeometry;material:THREE.Material}){
  // Initial JSX position stays fixed; the shared drag controller owns later transforms.
  const origin=useMemo(()=>[cube.position.x,cube.position.surfaceY,cube.position.z] as [number,number,number],[])
  const drop=useCallback((world:THREE.Vector3,group:boolean,player:Player)=>{
    const current=cubes.current.find(c=>c.id===cube.id)!
    const position=group?{x:world.x,z:world.z,...cubeSurface(world.x,world.z),slot:null}:resourceCubeDrop(current,world.x,world.z,cubes.current,player)
    if(!position)return null
    cubes.current=cubes.current.map(c=>c.id===cube.id?{...c,position}:c)
    return new THREE.Vector3(position.x,position.surfaceY,position.z)
  },[cube.id,cubes])
  return <TabletopPiece position={origin} onDrop={drop}>
    <mesh name={`ResourceCube_${cube.id}`} geometry={geometry} material={material}
      position={[0,RESOURCE_CUBE.edge/2,0]} rotation={[0,cube.position.yaw,0]} castShadow receiveShadow/>
  </TabletopPiece>
}
export function ResourceCubes({counts}:{counts:ResourceCounts}){
  const signature=JSON.stringify(counts)
  const cubes=useRef(initialResourceCubes(counts)),previous=useRef(signature)
  if(previous.current!==signature){
    cubes.current=initialResourceCubes(counts).map(c=>cubes.current.find(old=>old.id===c.id)??c)
    previous.current=signature
  }
  const initial=cubes.current
  const geometry=useMemo(()=>new RoundedBoxGeometry(RESOURCE_CUBE.edge,RESOURCE_CUBE.edge,RESOURCE_CUBE.edge,2,RESOURCE_CUBE.bevel),[])
  const materials=useMemo(()=>({stamina:new THREE.MeshPhysicalMaterial({color:'#ffb600',roughness:.3,metalness:.05,clearcoat:.3,clearcoatRoughness:.25}),focus:new THREE.MeshPhysicalMaterial({color:'#790fc0',roughness:.3,metalness:.05,clearcoat:.3,clearcoatRoughness:.25})}),[])
  useEffect(()=>()=>{geometry.dispose();Object.values(materials).forEach(m=>m.dispose())},[geometry,materials])
  return <group name="ResourceCubes">{initial.map(cube=><CubePiece key={cube.id} cube={cube} cubes={cubes} geometry={geometry} material={materials[cube.kind]}/>)}</group>
}

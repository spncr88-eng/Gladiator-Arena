import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { approvedDice, approvedFaceIndex, type ApprovedDieId } from './approvedDice'

const resources = new Map<ApprovedDieId, { geometry: THREE.BufferGeometry; material: THREE.Material; normals: THREE.Vector3[] }>()
export function useApprovedDie(id: ApprovedDieId) {
  const spec = approvedDice[id]
  const { scene } = useGLTF(`/models/dice/finalized/${id}.glb`)
  return useMemo(() => {
    let shared = resources.get(id)
    if (!shared) {
      const geometry = new ConvexGeometry(spec.supportPoints.map(p => new THREE.Vector3(...p as [number, number, number])))
      const material = new THREE.MeshBasicMaterial({ visible: false })
      const normals = spec.normals.map(p => new THREE.Vector3(...p as [number, number, number]).normalize())
      shared = { geometry, material, normals }; resources.set(id, shared)
    }
    const model = scene.clone(true)
    model.scale.multiplyScalar(spec.scale)
    model.position.sub(new THREE.Vector3(...spec.sceneCenter as [number, number, number]).multiplyScalar(spec.scale))
    model.traverse(object => { if (object instanceof THREE.Mesh) { object.castShadow = true; object.receiveShadow = true } })
    return { ...shared, model }
  }, [id, scene, spec])
}

export function ApprovedDie({ id, faces, diameter = 1.8, x = 0, z = 0, floor = 0, index = 0, studyFace, rollable = true }: {
  id: ApprovedDieId; faces: readonly string[]; diameter?: number; x?: number; z?: number; floor?: number; index?: number; studyFace?: number; rollable?: boolean
}) {
  const asset = useApprovedDie(id), scale = diameter / .84
  const normals = useMemo(() => faces.map((face, i) => asset.normals[approvedFaceIndex(id, face, i)]!), [asset.normals, faces, id])
  const pose = useMemo(() => {
    const normal = normals[studyFace ?? (index + 3) % normals.length]!
    const target = studyFace === undefined ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(2.5, 3.15, 4.7).normalize()
    const q = new THREE.Quaternion().setFromUnitVectors(normal, target)
    if (studyFace === undefined) q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), .25 + (index % 3) * .21))
    const p = asset.geometry.getAttribute('position'), v = new THREE.Vector3(); let bottom = Infinity
    for (let i = 0; i < p.count; i++) bottom = Math.min(bottom, v.fromBufferAttribute(p, i).applyQuaternion(q).y)
    return { q, y: floor - bottom * scale + .002 }
  }, [asset.geometry, floor, index, normals, scale, studyFace])
  return <mesh name={`${id}_Approved_D8`} userData={rollable ? { rollNormals: normals, rollSymbols: faces } : { inventoryDie: true }} geometry={asset.geometry} material={asset.material}
    quaternion={pose.q} scale={scale} position={[x, pose.y, z]} dispose={null}>
    <primitive object={asset.model} dispose={null} />
  </mesh>
}

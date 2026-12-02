import * as THREE from 'three'

/** Preserve each exported transform, including mesh quantization transforms.
 * Close meshes are the approved sculptures; distant meshes share the same maps.
 * Never mutate or dispose useGLTF's cached meshes/materials.
 */
export function createPerimeterPresentation(scene: THREE.Object3D, unlit = false, scale = 1) {
  scene.updateMatrixWorld(true)
  const root = new THREE.Group()
  root.name = 'CompleteArenaPerimeter'
  const converted = new Map<THREE.Material, THREE.Material>()
  const near: THREE.Mesh[] = []
  const far = new Map<string, THREE.Mesh>()
  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    if (object.userData.lod === 1) far.set(object.userData.sourceNode, object)
    else near.push(object)
  })

  const material = (source: THREE.Material) => {
    if (!unlit) return source
    let result = converted.get(source)
    if (!result) {
      const stone = source as THREE.MeshStandardMaterial
      result = new THREE.MeshBasicMaterial({map: stone.map, color: stone.color, toneMapped: false})
      converted.set(source,result)
    }
    return result
  }
  for (const source of near) {
    const distant = far.get(source.name)
    if (!distant) throw new Error(`Missing distant perimeter mesh: ${source.name}`)
    const lod = new THREE.LOD()
    lod.name = source.name
    // Use each exported origin, including quantization offsets, as its LOD center.
    const origin = source.getWorldPosition(new THREE.Vector3())
    lod.position.copy(origin)
    const toLocal = new THREE.Matrix4().makeTranslation(-origin.x,-origin.y,-origin.z)
    for (const [index, original] of [source,distant].entries()) {
      const mesh = new THREE.Mesh(original.geometry, Array.isArray(original.material)
        ? original.material.map(material) : material(original.material))
      mesh.name = original.name
      mesh.matrix.copy(toLocal).multiply(original.matrixWorld)
      mesh.matrixAutoUpdate = false
      mesh.castShadow = !unlit
      mesh.receiveShadow = !unlit
      mesh.raycast = () => undefined
      lod.addLevel(mesh, index === 0 ? 0 : 12 * scale, .12)
    }
    // Both the LOD container and its children are decorative only.
    lod.raycast = () => undefined
    root.add(lod)
  }
  return {root,materials:[...converted.values()]}
}


import * as THREE from 'three'

export type DeferredNearLevel = {
  lod: THREE.LOD
  source: THREE.Mesh
  origin: THREE.Vector3
  material: (source: THREE.Material) => THREE.Material
  unlit: boolean
}

/** Preserve each exported transform, including mesh quantization transforms.
 * Close meshes are the approved sculptures; distant meshes share the same maps.
 * Never mutate or dispose useGLTF's cached meshes/materials.
 *
 * Mount path: far (LOD1) levels first so the ring appears without uploading
 * ~4.8M high-detail triangles. Near levels stay deferred until the camera
 * approaches; `attachNearPerimeterLevel` adds them one mesh at a time.
 */
export function createPerimeterPresentation(
  scene: THREE.Object3D,
  unlit = false,
  scale = 1,
  options: { includeNear?: boolean } = {},
) {
  const includeNear = options.includeNear === true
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
      result = new THREE.MeshBasicMaterial({ map: stone.map, color: stone.color, toneMapped: false })
      converted.set(source, result)
    }
    return result
  }

  const deferredNear: DeferredNearLevel[] = []
  const farDistance = 12 * scale

  for (const source of near) {
    const distant = far.get(source.name)
    if (!distant) throw new Error(`Missing distant perimeter mesh: ${source.name}`)
    const lod = new THREE.LOD()
    lod.name = source.name
    // Use each exported origin, including quantization offsets, as its LOD center.
    const origin = source.getWorldPosition(new THREE.Vector3())
    lod.position.copy(origin)
    const toLocal = new THREE.Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z)

    const farMesh = makePerimeterMesh(distant, material, toLocal, unlit)
    // Decorative ring: never cast into the 3k shadow map (sustained playtest lag).
    farMesh.castShadow = false
    farMesh.receiveShadow = !unlit

    if (includeNear) {
      const nearMesh = makePerimeterMesh(source, material, toLocal, unlit)
      nearMesh.castShadow = false
      nearMesh.receiveShadow = !unlit
      lod.addLevel(nearMesh, 0, 0.2)
      lod.addLevel(farMesh, farDistance, 0.2)
    } else {
      // Far-only ring until near levels are attached across later frames.
      lod.addLevel(farMesh, 0, 0.2)
      deferredNear.push({ lod, source, origin, material, unlit })
    }

    lod.raycast = () => undefined
    root.add(lod)
  }
  return { root, materials: [...converted.values()], deferredNear, farDistance }
}

function makePerimeterMesh(
  original: THREE.Mesh,
  material: (source: THREE.Material) => THREE.Material,
  toLocal: THREE.Matrix4,
  unlit: boolean,
) {
  const mesh = new THREE.Mesh(
    original.geometry,
    Array.isArray(original.material) ? original.material.map(material) : material(original.material),
  )
  mesh.name = original.name
  mesh.matrix.copy(toLocal).multiply(original.matrixWorld)
  mesh.matrixAutoUpdate = false
  mesh.castShadow = false
  mesh.receiveShadow = !unlit
  mesh.raycast = () => undefined
  mesh.frustumCulled = true
  return mesh
}

/** Attach one high-detail LOD level without rebuilding the far ring. */
export function attachNearPerimeterLevel(job: DeferredNearLevel, farDistance: number) {
  const { lod, source, origin, material, unlit } = job
  if (lod.levels.length > 1) return
  const farMesh = lod.levels[0]?.object
  if (!farMesh) return
  lod.removeLevel(0)
  const toLocal = new THREE.Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z)
  const nearMesh = makePerimeterMesh(source, material, toLocal, unlit)
  lod.addLevel(nearMesh, 0, 0.2)
  lod.addLevel(farMesh, farDistance, 0.2)
}

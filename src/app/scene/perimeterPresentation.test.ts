import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { attachNearPerimeterLevel, createPerimeterPresentation } from './perimeterPresentation'

describe('decorative perimeter LODs', () => {
  function fixture() {
    const scene = new THREE.Group()
    const source = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())
    source.name = 'gate_00'
    source.position.set(8,1,0)
    source.scale.setScalar(2)
    const distant = source.clone()
    distant.name = 'gate_00_LOD1'
    distant.position.x += .01 // LOD quantization need not use identical origins.
    distant.userData = {lod:1,sourceNode:source.name}
    scene.add(source,distant)
    return {scene,source,distant}
  }
  it('preserves both exported transforms without mutating the cached scene', () => {
    const {scene,source,distant} = fixture()
    const {root} = createPerimeterPresentation(scene, false, 1, { includeNear: true })
    root.updateMatrixWorld(true)
    const lod = root.children[0] as THREE.LOD
    expect(lod.levels[0].object.matrixWorld.elements).toEqual(source.matrixWorld.elements)
    expect(lod.levels[1].object.matrixWorld.elements).toEqual(distant.matrixWorld.elements)
    expect(scene.children).toEqual([source,distant])
    expect((lod.levels[0].object as THREE.Mesh).geometry).toBe(source.geometry)
  })
  it('switches detail with camera distance and never intercepts a gameplay ray', () => {
    const {scene} = fixture()
    const {root} = createPerimeterPresentation(scene, false, 1, { includeNear: true })
    const lod = root.children[0] as THREE.LOD
    root.updateMatrixWorld(true)
    const camera = new THREE.PerspectiveCamera()
    camera.position.set(8,1,4)
    camera.updateMatrixWorld(true)
    lod.update(camera)
    expect(lod.getCurrentLevel()).toBe(0)
    camera.position.z = 30
    camera.updateMatrixWorld(true)
    lod.update(camera)
    expect(lod.getCurrentLevel()).toBe(1)
    const ray = new THREE.Raycaster(new THREE.Vector3(8,1,4),new THREE.Vector3(0,0,-1))
    expect(ray.intersectObject(root,true)).toHaveLength(0)
  })
  it('shares unlit material conversions while retaining cached materials', () => {
    const {scene,source} = fixture()
    const original = source.material
    const {root,materials} = createPerimeterPresentation(scene,true, 1, { includeNear: true })
    expect(materials).toHaveLength(1)
    expect(materials[0]).toBeInstanceOf(THREE.MeshBasicMaterial)
    expect(source.material).toBe(original)
    root.traverse(obj=>{
      if(obj instanceof THREE.Mesh) expect(obj.castShadow || obj.receiveShadow).toBe(false)
    })
  })
  it('mounts far-only first then attaches near detail without casting shadows', () => {
    const {scene,source} = fixture()
    const {root, deferredNear, farDistance} = createPerimeterPresentation(scene, false, 1, { includeNear: false })
    const lod = root.children[0] as THREE.LOD
    expect(lod.levels).toHaveLength(1)
    expect(deferredNear).toHaveLength(1)
    expect((lod.levels[0].object as THREE.Mesh).castShadow).toBe(false)
    attachNearPerimeterLevel(deferredNear[0]!, farDistance)
    expect(lod.levels).toHaveLength(2)
    expect((lod.levels[0].object as THREE.Mesh).geometry).toBe(source.geometry)
    lod.traverse(obj => {
      if (obj instanceof THREE.Mesh) expect(obj.castShadow).toBe(false)
    })
  })
  it('keeps deferred near jobs until attach so default orbit can stay far-only', () => {
    const {scene, source} = fixture()
    const {deferredNear, farDistance} = createPerimeterPresentation(scene, false, 1, { includeNear: false })
    expect(deferredNear[0]!.origin.x).toBeCloseTo(source.position.x)
    expect(farDistance).toBe(12)
    // Unattached: only far level exists — default playtest camera never pays ~4.8M near tris.
    expect(deferredNear[0]!.lod.levels).toHaveLength(1)
  })
})

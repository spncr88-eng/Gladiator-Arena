import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { cubeSurface, initialResourceCubes, resourceCubeDrop, RESOURCE_CUBE, type ResourceCube, type CubePosition, type ResourceCounts } from './resourceCubeLayout'

type OrbitLike = { enabled: boolean }
// Imperative browser/Three adapters; these are not React-owned immutable state.
function cursor(canvas: HTMLCanvasElement, value: string) { canvas.style.cursor = value }
function enableOrbit(orbit: OrbitLike, enabled: boolean) { orbit.enabled = enabled }
type Gesture = {
  id: string; pointer: number; startX: number; startY: number
  offsetX: number; offsetZ: number; plane: THREE.Plane
  controls: OrbitLike | null; enabled: boolean; cursor: string; moved: boolean
}

/** Physical square cubes; bevels soften only edges, never the XYZ proportions. */
export function ResourceCubes({ counts }: { counts: ResourceCounts }) {
  const signature = JSON.stringify(counts)
  const [inventory, setInventory] = useState(() => ({signature, cubes: initialResourceCubes(counts)}))
  const cubes = inventory.cubes
  const setCubes = (next: ResourceCube[]) => setInventory(previous => ({...previous, cubes: next}))
  const [preview, setPreview] = useState<{ id: string; position: CubePosition } | null>(null)
  const cubesRef = useRef(cubes)
  if (inventory.signature !== signature) {
    const next = initialResourceCubes(counts).map(cube => cubes.find(old => old.id === cube.id) ?? cube)
    cubesRef.current = next
    setInventory({ signature, cubes: next })
  }
  const gesture = useRef<Gesture | null>(null)
  const { camera, gl, controls } = useThree()
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const project = useCallback((clientX: number, clientY: number, plane: THREE.Plane) => {
    const rect = gl.domElement.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2((clientX - rect.left) / rect.width * 2 - 1,
      -(clientY - rect.top) / rect.height * 2 + 1), camera)
    return ray.ray.intersectPlane(plane, new THREE.Vector3())
  }, [camera, gl, ray])
  const release = useCallback(() => {
    const active = gesture.current
    if (!active) return
    gesture.current = null
    if (active.controls) enableOrbit(active.controls, active.enabled)
    cursor(gl.domElement, active.cursor)
    if (gl.domElement.hasPointerCapture(active.pointer)) gl.domElement.releasePointerCapture(active.pointer)
    setPreview(null)
  }, [gl])
  // Local manual props: native listeners retain the drag outside a tiny cube's hit area.
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const active = gesture.current
      if (!active || event.pointerId !== active.pointer) return
      if (Math.hypot(event.clientX - active.startX, event.clientY - active.startY) < 3 && !active.moved) return
      active.moved = true
      const point = project(event.clientX, event.clientY, active.plane)
      if (!point) return
      const x = point.x + active.offsetX, z = point.z + active.offsetZ
      setPreview({ id: active.id, position: { x, z, ...cubeSurface(x, z), slot: null } })
    }
    const up = (event: PointerEvent) => {
      const active = gesture.current
      if (!active || event.pointerId !== active.pointer) return
      const point = project(event.clientX, event.clientY, active.plane)
      const cube = cubesRef.current.find(item => item.id === active.id)
      if (!cube) { release(); return }
      if (active.moved && point) {
        const position = resourceCubeDrop(cube, point.x + active.offsetX, point.z + active.offsetZ, cubesRef.current)
        if (position) {
          const next = cubesRef.current.map(item => item.id === cube.id ? { ...item, position } : item)
          cubesRef.current = next
          setCubes(next)
        }
      }
      release()
    }
    const cancelPointer = (event: PointerEvent) => {
      if (gesture.current?.pointer === event.pointerId) release()
    }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') release() }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancelPointer)
    window.addEventListener('blur', release)
    window.addEventListener('keydown', escape)
    gl.domElement.addEventListener('lostpointercapture', cancelPointer)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancelPointer)
      window.removeEventListener('blur', release)
      window.removeEventListener('keydown', escape)
      gl.domElement.removeEventListener('lostpointercapture', cancelPointer)
      release()
    }
  }, [gl, project, release])

  const start = (event: ThreeEvent<PointerEvent>, cube: ResourceCube) => {
    if (event.button !== 0 || gesture.current || event.isPrimary === false) return
    event.stopPropagation()
    const orbit = controls as OrbitLike | null
    // A different interaction holding the camera lock owns this pointer sequence.
    if (orbit && !orbit.enabled) return
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -event.point.y)
    gesture.current = {
      id: cube.id, pointer: event.pointerId, startX: event.clientX, startY: event.clientY,
      offsetX: cube.position.x - event.point.x, offsetZ: cube.position.z - event.point.z, plane,
      controls: orbit, enabled: orbit?.enabled ?? true, cursor: gl.domElement.style.cursor, moved: false,
    }
    if (orbit) enableOrbit(orbit, false)
    gl.domElement.setPointerCapture(event.pointerId)
    cursor(gl.domElement, 'grabbing')
  }
  const geometry = useMemo(() => new RoundedBoxGeometry(
    RESOURCE_CUBE.edge, RESOURCE_CUBE.edge, RESOURCE_CUBE.edge, 2, RESOURCE_CUBE.bevel,
  ), [])
  const materials = useMemo(() => ({
    stamina: new THREE.MeshPhysicalMaterial({ color: '#ffb600', roughness: 0.3, metalness: 0.05, clearcoat: 0.3, clearcoatRoughness: 0.25 }),
    focus: new THREE.MeshPhysicalMaterial({ color: '#790fc0', roughness: 0.3, metalness: 0.05, clearcoat: 0.3, clearcoatRoughness: 0.25 }),
  }), [])
  useEffect(() => () => {
    geometry.dispose()
    Object.values(materials).forEach(material => material.dispose())
  }, [geometry, materials])

  return <group name="ResourceCubes">
    {cubes.map(cube => {
      const active = preview?.id === cube.id
      const position = active ? preview.position : cube.position
      return <mesh key={cube.id} name={`ResourceCube_${cube.id}`}
      geometry={geometry} material={materials[cube.kind]}
      position={[position.x, position.surfaceY + RESOURCE_CUBE.edge / 2 + (active ? RESOURCE_CUBE.lift : 0), position.z]}
      rotation={[0, position.yaw, 0]} castShadow receiveShadow
      onPointerDown={event => start(event, cube)} onClick={event => event.stopPropagation()}
      onPointerOver={event => { event.stopPropagation(); if (!gesture.current) cursor(gl.domElement, 'grab') }}
      onPointerOut={() => { if (!gesture.current) cursor(gl.domElement, '') }} />
    })}
  </group>
}

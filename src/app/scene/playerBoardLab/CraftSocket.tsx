import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { createBeveledOctahedron } from '../../dice/geometry/beveledOctahedron'
import { facesForColor } from '../../../data'
import { edgeMaterial, faceTexture } from '../../dice/materials/faceTexture'
import { STANDARD_D8_TIP_LAB } from '../diceDimensions'
import { chamferedRectShape } from '../../dice/floatingTray/createFloatingTrayGeometry'
import { bodyMaterial, CRAFT } from './craftMaterials'
import { dieScale, halfD8Well } from './halfD8Well'

/** Temporary diagnostic colors — one per triangular cavity face. */
export const DIAG_FACE_COLORS = ['#ff2d2d', '#39ff14', '#00e5ff', '#ff4dff'] as const

function extrude(shape: THREE.Shape, depth: number, bevel: number) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0.001, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 2, curveSegments: 1,
  })
  geo.rotateX(-Math.PI / 2)
  geo.computeVertexNormals()
  return geo
}

function plaqueMap(label: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 640; canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#0c0e12'
  ctx.fillRect(0, 0, 640, 128)
  ctx.fillStyle = '#d8dde6'
  ctx.font = '600 40px "Segoe UI", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, 320, 64)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

type Mode = 'gunmetal' | 'diagnostic'

/** Hollow socket: pyramid cavity is open space — no solid deck filling the well. */
export function CraftSocketBlock({
  occupied = false,
  label,
  position = [0, 0, 0],
  mode = 'gunmetal',
  crossSection = false,
}: {
  occupied?: boolean
  label: string
  position?: [number, number, number]
  mode?: Mode
  crossSection?: boolean
}) {
  const well = halfD8Well()
  const half = Math.max(well.openingDepth, well.openingWidth) * 0.82
  const surfaceY = well.depth + 0.08
  const mouthY = surfaceY
  const tipY = mouthY - well.depth

  // Bottom pad sits under the tip only — does not fill the pyramid volume.
  const bottom = useMemo(() => {
    const geo = extrude(chamferedRectShape(half, half, 0.12), Math.max(0.05, tipY - 0.02), 0.012)
    return geo
  }, [half, tipY])

  // Outer wall ring — diamond hole matches the pyramid mouth (no square shaft).
  const wall = useMemo(() => {
    const outer = chamferedRectShape(half, half, 0.12)
    const holePts = well.opening.map(p => new THREE.Vector2(p.x * 1.02, -p.y * 1.02))
    let area = 0
    for (let i = 0; i < holePts.length; i++) {
      const n = holePts[(i + 1) % holePts.length]
      area += holePts[i].x * n.y - n.x * holePts[i].y
    }
    if (area > 0) holePts.reverse()
    outer.holes.push(new THREE.Path(holePts))
    const geo = extrude(outer, surfaceY - tipY + 0.02, 0.014)
    geo.translate(0, tipY - 0.01, 0)
    return geo
  }, [half, well.opening, surfaceY, tipY])

  const clip = useMemo(() => {
    if (!crossSection) return null
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)
    return plane
  }, [crossSection])

  const mats = useMemo(() => {
    const applyClip = (m: THREE.Material) => {
      if (clip) {
        m.clippingPlanes = [clip]
        m.clipShadows = true
      }
      return m
    }
    const body = applyClip(bodyMaterial())
    const deck = applyClip(bodyMaterial(CRAFT.lip))
    const cavityGun = applyClip(new THREE.MeshStandardMaterial({
      color: '#2c333c',
      roughness: 0.55,
      metalness: 0.4,
      side: THREE.DoubleSide,
      flatShading: true,
    }))
    const diag = DIAG_FACE_COLORS.map(color => applyClip(new THREE.MeshBasicMaterial({
      color, side: THREE.DoubleSide, toneMapped: false,
    })))
    const edge = applyClip(new THREE.LineBasicMaterial({ color: mode === 'diagnostic' ? '#ffffff' : '#c5d0dc' }))
    const pad = applyClip(bodyMaterial('#12151a'))
    return { body, deck, cavityGun, diag, edge, pad }
  }, [clip, mode])

  const cavityEdges = useMemo(() => new THREE.EdgesGeometry(well.geometry, 20), [well.geometry])
  const die = useMemo(() => createBeveledOctahedron(0.42, 0.032), [])
  const dieMats = useMemo(() => {
    const faces = facesForColor('black', 'E', 'doubleHeavy').map(f => new THREE.MeshStandardMaterial({
      map: faceTexture('black', f.symbol), roughness: 0.32, metalness: 0.18,
    }))
    return [...faces, edgeMaterial('black')]
  }, [])
  const plaque = useMemo(() => plaqueMap(label), [label])

  useEffect(() => () => {
    bottom.dispose(); wall.dispose(); cavityEdges.dispose()
    mats.body.dispose(); mats.deck.dispose(); mats.cavityGun.dispose(); mats.edge.dispose(); mats.pad.dispose()
    mats.diag.forEach(m => m.dispose())
    die.geometry.dispose()
    for (const m of new Set(dieMats)) {
      if ('map' in m && m.map) m.map.dispose()
      m.dispose()
    }
    plaque.dispose()
  }, [bottom, wall, cavityEdges, mats, die, dieMats, plaque])

  const scale = dieScale(STANDARD_D8_TIP_LAB)
  const cavityMats = mode === 'diagnostic' ? mats.diag : mats.cavityGun

  return <group position={position} name={`CraftSocket_${mode}_${occupied ? 'full' : 'empty'}`}>
    <mesh geometry={bottom} material={mats.body} castShadow receiveShadow />
    <mesh geometry={wall} material={mats.body} castShadow receiveShadow />
    {/* Tiny pad under the apex — not a floor across the mouth. */}
    <mesh position={[0, tipY + 0.008, 0]} material={mats.pad} receiveShadow>
      <cylinderGeometry args={[0.045, 0.045, 0.016, 12]} />
    </mesh>
    <mesh geometry={well.deckGeometry} material={mats.deck} position={[0, mouthY, 0]} castShadow receiveShadow />
    <group position={[0, mouthY, 0]}>
      <mesh geometry={well.geometry} material={cavityMats} receiveShadow />
      <lineSegments geometry={cavityEdges} material={mats.edge} />
    </group>
    {!occupied && mode === 'gunmetal' && (
      <pointLight color="#fff4e0" intensity={1.35} distance={3.2} decay={2} position={[0.55, mouthY + 0.75, 0.65]} />
    )}
    {mode === 'diagnostic' && (
      <pointLight color="#ffffff" intensity={3.2} distance={4} decay={2} position={[0.4, mouthY + 1.1, 0.55]} />
    )}
    {occupied && <mesh
      geometry={die.geometry}
      material={dieMats}
      quaternion={well.pose}
      scale={scale}
      position={[0, mouthY, 0]}
      castShadow
      receiveShadow
    />}
    <group position={[0, 0.18, half + 0.22]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.22, 0.06]} />
        <meshStandardMaterial color={CRAFT.body} roughness={0.55} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.034]}>
        <planeGeometry args={[1.6, 0.16]} />
        <meshStandardMaterial map={plaque} roughness={0.5} metalness={0.05} />
      </mesh>
    </group>
    {crossSection && <mesh position={[0, mouthY - well.depth / 2, 0]} rotation={[0, 0, 0]}>
      <planeGeometry args={[half * 2.2, well.depth + 0.3]} />
      <meshBasicMaterial color="#ffe566" transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>}
  </group>
}

export function CraftSocketStudy() {
  const well = halfD8Well()
  const gap = Math.max(well.openingDepth, well.openingWidth) * 1.95
  return <group name="CraftSocketStudy">
    <CraftSocketBlock occupied={false} label="EMPTY · GUNMETAL" position={[-gap / 2, 0, 0]} mode="gunmetal" />
    <CraftSocketBlock occupied label="OCCUPIED · STANDARD D8" position={[gap / 2, 0, 0]} mode="gunmetal" />
  </group>
}

/** Temporary: four bright face colors + optional cutaway. */
export function CraftSocketDiagnostic({ crossSection = false }: { crossSection?: boolean }) {
  return <group name="CraftSocketDiagnostic">
    <CraftSocketBlock
      occupied={false}
      label={crossSection ? 'DIAG · CROSS SECTION' : 'DIAG · 4 FACE COLORS'}
      mode="diagnostic"
      crossSection={crossSection}
    />
  </group>
}

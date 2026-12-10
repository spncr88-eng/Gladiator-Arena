import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { DieColor, FaceSymbol } from '../../../data'
import { createBeveledOctahedron } from '../geometry/beveledOctahedron'
import {
  dieSurfaceProps,
  edgeMaterial,
  faceTexture,
} from '../materials/faceTexture'
import { drawCombatSymbol } from '../symbols/drawSymbol'
import type { FloatingTrayInterior } from './floatingTrayTypes'

type Sample =
  | {
      kind: 'combat'
      color: DieColor
      symbol: FaceSymbol
      x: number
      z: number
      yaw: number
    }
  | {
      kind: 'white'
      symbol: FaceSymbol
      x: number
      z: number
      yaw: number
    }

const SAMPLES: Sample[] = [
  { kind: 'combat', color: 'black', symbol: 'hit', x: -0.85, z: 0.25, yaw: 0.4 },
  { kind: 'white', symbol: 'hit', x: -0.15, z: -0.35, yaw: -0.6 },
  {
    kind: 'combat',
    color: 'red',
    symbol: 'doubleHit',
    x: 0.7,
    z: 0.15,
    yaw: 0.9,
  },
  {
    kind: 'combat',
    color: 'bronze',
    symbol: 'shield',
    x: 0.2,
    z: 0.55,
    yaw: -0.2,
  },
  {
    kind: 'combat',
    color: 'wood',
    symbol: 'shield',
    x: -0.55,
    z: -0.55,
    yaw: 1.1,
  },
]

function paintWhiteFace(symbol: FaceSymbol): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#e8e6e1'
  ctx.fillRect(0, 0, size, size)
  const polish = ctx.createRadialGradient(
    size * 0.35,
    size * 0.3,
    size * 0.05,
    size * 0.5,
    size * 0.5,
    size * 0.75,
  )
  polish.addColorStop(0, 'rgba(255,255,255,0.55)')
  polish.addColorStop(0.5, 'rgba(255,255,255,0.08)')
  polish.addColorStop(1, 'rgba(0,0,0,0.14)')
  ctx.fillStyle = polish
  ctx.fillRect(0, 0, size, size)
  drawCombatSymbol(ctx, symbol, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function SampleDieMesh({
  materials,
  position,
  yaw,
}: {
  materials: THREE.Material[]
  position: [number, number, number]
  yaw: number
}) {
  const { geometry } = useMemo(() => createBeveledOctahedron(0.38, 0.045), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh
      geometry={geometry}
      material={materials}
      position={position}
      rotation={[0.38, yaw, 0.12]}
      castShadow
      receiveShadow
    />
  )
}

function WhiteDie({
  symbol,
  position,
  yaw,
}: {
  symbol: FaceSymbol
  position: [number, number, number]
  yaw: number
}) {
  const materials = useMemo(() => {
    const map = paintWhiteFace(symbol)
    const face = new THREE.MeshStandardMaterial({
      map,
      roughness: 0.28,
      metalness: 0.12,
    })
    const edge = new THREE.MeshStandardMaterial({
      color: '#ddd9d0',
      roughness: 0.32,
      metalness: 0.15,
    })
    return [face, face, face, face, face, face, face, face, edge] as THREE.Material[]
  }, [symbol])

  useEffect(
    () => () => {
      const face = materials[0] as THREE.MeshStandardMaterial
      face.map?.dispose()
      // Shared face material instance ×8 — dispose once.
      face.dispose()
      materials[8]?.dispose()
    },
    [materials],
  )

  return <SampleDieMesh materials={materials} position={position} yaw={yaw} />
}

function CombatSampleDie({
  color,
  symbol,
  position,
  yaw,
}: {
  color: DieColor
  symbol: FaceSymbol
  position: [number, number, number]
  yaw: number
}) {
  const materials = useMemo(() => {
    const surface = dieSurfaceProps(color)
    const face = new THREE.MeshStandardMaterial({
      map: faceTexture(color, symbol),
      roughness: surface.roughness,
      metalness: surface.metalness,
    })
    return [
      face,
      face,
      face,
      face,
      face,
      face,
      face,
      face,
      edgeMaterial(color),
    ] as THREE.Material[]
  }, [color, symbol])

  useEffect(
    () => () => {
      // Cached faceTexture maps — dispose materials only.
      materials[0]?.dispose()
      materials[8]?.dispose()
    },
    [materials],
  )

  return <SampleDieMesh materials={materials} position={position} yaw={yaw} />
}

/** Static sample dice for tray readability (no physics / roll wiring). */
export function PreviewDiceInTray({
  interior,
  floorY,
  visible,
}: {
  interior: FloatingTrayInterior
  floorY: number
  visible: boolean
}) {
  if (!visible) return null
  const y = floorY + 0.38
  const scaleX = Math.min(1, interior.halfW / 1.6)
  const scaleZ = Math.min(1, interior.halfD / 1.0)

  return (
    <group>
      {SAMPLES.map((s, i) => {
        const pos: [number, number, number] = [s.x * scaleX, y, s.z * scaleZ]
        if (s.kind === 'white') {
          return (
            <WhiteDie key={i} symbol={s.symbol} position={pos} yaw={s.yaw} />
          )
        }
        return (
          <CombatSampleDie
            key={i}
            color={s.color}
            symbol={s.symbol}
            position={pos}
            yaw={s.yaw}
          />
        )
      })}
    </group>
  )
}

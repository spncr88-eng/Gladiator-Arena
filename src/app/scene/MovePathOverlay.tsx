import { useMemo, useRef } from 'react'
import { Line } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import { flatTopCorners } from './deploymentZoneGeometry'
import { hexToWorld } from './hexMath'
import { HEX_OVERLAY_LIFT, HEX_PATH_OVERLAY, hexOverlayY } from './hexOverlayTokens'

const PATH_Y = hexOverlayY(HEX_OVERLAY_LIFT.path)

function outline(hex: HexCoord, y: number): [number, number, number][] {
  const corners = flatTopCorners(hex, ARENA_CONFIG.hexSize, 1)
  const pts = corners.map((c) => [c.x, y, c.z] as [number, number, number])
  pts.push(pts[0]!)
  return pts
}

function GlowLine({
  points,
  color,
  lineWidth,
  opacity,
  additive = false,
  strength = 1,
}: {
  points: [number, number, number][]
  color: string
  lineWidth: number
  opacity: number
  additive?: boolean
  strength?: number | (() => number)
}) {
  const material = useRef<THREE.Material | null>(null)
  useFrame(() => {
    if (material.current) material.current.opacity = opacity * (typeof strength === 'function' ? strength() : strength)
  })
  return (
    <Line
      points={points}
      color={color}
      lineWidth={lineWidth}
      transparent
      opacity={opacity * (typeof strength === 'function' ? strength() : strength)}
      depthWrite={false}
      toneMapped={false}
      raycast={() => null}
      onUpdate={(obj: THREE.Object3D) => {
        const mat = (obj as THREE.Object3D & { material?: THREE.Material }).material
        if (!mat) return
        material.current = mat
        mat.depthWrite = false
        mat.transparent = true
        if (additive) mat.blending = THREE.AdditiveBlending
      }}
    />
  )
}

function HexRing({
  hex,
  destination,
  onClick,
  onHover,
  color,
  destinationColor,
  strength,
}: {
  hex: HexCoord
  destination: boolean
  onClick?: () => void
  onHover?: (hex: HexCoord) => void
  color: string
  destinationColor: string
  strength: number | (() => number)
}) {
  const core = useMemo(() => outline(hex, PATH_Y), [hex])
  const halo = useMemo(() => outline(hex, PATH_Y - HEX_OVERLAY_LIFT.pathHaloBelow), [hex])
  const glow = destination ? HEX_PATH_OVERLAY.destinationGlow : HEX_PATH_OVERLAY.glow
  const [x, , z] = hexToWorld(hex, ARENA_CONFIG.hexSize)
  const choose = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onClick?.()
  }
  return (
    <group>
      {glow.map((layer, i) => (
        <GlowLine
          key={i}
          points={halo}
          color={HEX_PATH_OVERLAY.glowColor}
          lineWidth={layer.width}
          opacity={layer.opacity}
          strength={strength}
          additive
        />
      ))}
      <GlowLine
        points={core}
        color={destination ? destinationColor : color}
        lineWidth={destination ? HEX_PATH_OVERLAY.destinationWidth : HEX_PATH_OVERLAY.stepWidth}
        opacity={destination ? HEX_PATH_OVERLAY.destinationOpacity : HEX_PATH_OVERLAY.stepOpacity}
        strength={strength}
      />
      {onClick && (
        <mesh
          position={[x, PATH_Y, z]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={choose}
          onPointerOver={(event) => {
            event.stopPropagation()
            document.body.style.cursor = 'pointer'
            onHover?.(hex)
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto'
          }}
        >
          <circleGeometry args={[ARENA_CONFIG.hexSize * HEX_PATH_OVERLAY.hitRadius, 6]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

/** White hex outlines for a movement preview. A click commits the bright destination. */
export function MovePathOverlay({
  hexes,
  onClick,
  onHover,
  color = HEX_PATH_OVERLAY.stepColor,
  destinationColor = HEX_PATH_OVERLAY.destinationColor,
  strength = 1,
  strengthAt,
}: {
  hexes: readonly HexCoord[]
  strength?: number
  /** Animated passage uses the same approved rings without making them interactive. */
  strengthAt?: (index: number) => number
  onClick?: () => void
  /** The hex under the pointer, including one already lit, so the path can shorten. */
  onHover?: (hex: HexCoord) => void
  /** Step-ring color. Default is the approved off-white path. */
  color?: string
  /** Last-hex color. Default is the approved white destination. */
  destinationColor?: string
}) {
  if (hexes.length === 0) return null
  const last = hexes.length - 1
  return (
    <group>
      {hexes.map((hex, i) => (
        <HexRing
          key={`${hex.q},${hex.r}`}
          hex={hex}
          destination={i === last}
          onClick={onClick}
          onHover={onHover}
          color={color}
          destinationColor={destinationColor}
          strength={strengthAt ? () => strength * strengthAt(i) : strength}
        />
      ))}
    </group>
  )
}

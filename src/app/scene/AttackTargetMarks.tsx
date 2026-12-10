import { useMemo, useRef } from 'react'
import { Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Line2 } from 'three-stdlib'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import { flatTopCorners } from './deploymentZoneGeometry'
import { HEX_OVERLAY_LIFT, HEX_TARGET_MARK, hexOverlayY } from './hexOverlayTokens'

const MARK_Y = hexOverlayY(HEX_OVERLAY_LIFT.mark)
const CORNERS = [0, 1, 2, 3, 4, 5]

function worldStroke(hex: HexCoord, vertex: number, y: number): [number, number, number][] {
  const corners = flatTopCorners(hex, ARENA_CONFIG.hexSize, HEX_TARGET_MARK.cornerScale)
  const tip = corners[vertex]!
  const prev = corners[(vertex + 5) % 6]!
  const next = corners[(vertex + 1) % 6]!
  const start = {
    x: tip.x + (prev.x - tip.x) * HEX_TARGET_MARK.reach,
    z: tip.z + (prev.z - tip.z) * HEX_TARGET_MARK.reach,
  }
  const end = {
    x: tip.x + (next.x - tip.x) * HEX_TARGET_MARK.reach,
    z: tip.z + (next.z - tip.z) * HEX_TARGET_MARK.reach,
  }
  return [
    [start.x, y, start.z],
    [tip.x, y, tip.z],
    [end.x, y, end.z],
  ]
}

function GlowLine({
  points,
  lineWidth,
  opacity,
  color,
}: {
  points: [number, number, number][]
  lineWidth: number
  opacity: number
  color: string
}) {
  const ref = useRef<Line2>(null)
  useFrame(({ clock }) => {
    const mat = ref.current?.material
    if (!mat || Array.isArray(mat)) return
    const wave = 0.5 + 0.5 * Math.sin(clock.elapsedTime * HEX_TARGET_MARK.breathSpeed)
    mat.opacity = opacity * (HEX_TARGET_MARK.breathOpacity.min + HEX_TARGET_MARK.breathOpacity.span * wave)
    mat.linewidth = lineWidth * (HEX_TARGET_MARK.breathWidth.min + HEX_TARGET_MARK.breathWidth.span * wave)
  })
  return (
    <Line
      ref={ref}
      points={points}
      color={color}
      lineWidth={lineWidth}
      transparent
      opacity={opacity}
      depthWrite={false}
      toneMapped={false}
      raycast={() => null}
      onUpdate={(obj: THREE.Object3D) => {
        const mat = (obj as THREE.Object3D & { material?: THREE.Material }).material
        if (!mat) return
        mat.depthWrite = false
        mat.transparent = true
        mat.blending = THREE.AdditiveBlending
      }}
    />
  )
}

function BracketStroke({ hex, vertex, color }: { hex: HexCoord; vertex: number; color: string }) {
  const core = useMemo(() => worldStroke(hex, vertex, MARK_Y), [hex, vertex])
  const halo = useMemo(
    () => worldStroke(hex, vertex, MARK_Y - HEX_OVERLAY_LIFT.markHaloBelow),
    [hex, vertex],
  )
  return (
    <group>
      <GlowLine
        points={halo}
        lineWidth={HEX_TARGET_MARK.halo[0].width}
        opacity={HEX_TARGET_MARK.halo[0].opacity}
        color={color}
      />
      <GlowLine
        points={halo}
        lineWidth={HEX_TARGET_MARK.halo[1].width}
        opacity={HEX_TARGET_MARK.halo[1].opacity}
        color={color}
      />
      <Line
        points={core}
        color={color}
        lineWidth={HEX_TARGET_MARK.coreWidth}
        transparent
        opacity={HEX_TARGET_MARK.coreOpacity}
        depthWrite={false}
        toneMapped={false}
        raycast={() => null}
      />
    </group>
  )
}

function TargetHex({ hex, color }: { hex: HexCoord; color: string }) {
  return (
    <group>
      {CORNERS.map((vertex) => (
        <BracketStroke key={vertex} hex={hex} vertex={vertex} color={color} />
      ))}
    </group>
  )
}

export type TargetMarkColor = 'white' | 'red'

function markInk(color: TargetMarkColor | string): string {
  if (color === 'red') return HEX_TARGET_MARK.standoutRed
  if (color === 'white') return HEX_TARGET_MARK.white
  return color
}

/** Corner marks around hexes that can be attacked this turn. */
export function AttackTargetMarks({
  hexes,
  color = 'white',
}: {
  hexes: HexCoord[]
  /** Named toggle colors, or any hex string for a future ability. */
  color?: TargetMarkColor | string
}) {
  if (hexes.length === 0) return null
  const ink = markInk(color)
  return (
    <group>
      {hexes.map((hex) => (
        <TargetHex key={`${hex.q},${hex.r}`} hex={hex} color={ink} />
      ))}
    </group>
  )
}

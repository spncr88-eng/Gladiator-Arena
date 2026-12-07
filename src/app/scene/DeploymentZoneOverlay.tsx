import { useEffect, useMemo, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import { hexKey, inArena } from '../../rules'
import { TILE_METRICS, tileSurfaceY } from './beveledHexGeometry'
import { hexToWorld, worldToHex } from './hexMath'
import {
  flatTopCorners,
  outlinePolylines,
} from './deploymentZoneGeometry'

const ZONE_Y = tileSurfaceY(ARENA_CONFIG.hexSize, TILE_METRICS)

export type DeploymentZoneSpec = {
  color: string
  hexes: HexCoord[]
  /** Hexes that should stay brighter (placed gladiators). */
  occupiedKeys: ReadonlySet<string>
}

type HexVisualState = 'idle' | 'hover' | 'occupied'

/** Subtle team wash — same across states so stone stays readable in the center. */
const ZONE_TINT = 0.1

type EdgeStyle = {
  /** Bright core border on the hex rim. */
  coreWidth: number
  coreOpacity: number
  /** Soft halo just outside the rim. */
  outerGlowWidth: number
  outerGlowOpacity: number
  /** Soft band fading from rim toward center (outer→inner scale). */
  inwardOuter: number
  inwardInner: number
  inwardPeak: number
}

const EDGE: Record<Exclude<HexVisualState, 'idle'>, EdgeStyle> = {
  hover: {
    coreWidth: 2.4,
    coreOpacity: 0.92,
    outerGlowWidth: 5.2,
    outerGlowOpacity: 0.2,
    inwardOuter: 0.995,
    inwardInner: 0.78,
    inwardPeak: 0.16,
  },
  occupied: {
    coreWidth: 3.1,
    coreOpacity: 1,
    outerGlowWidth: 6.4,
    outerGlowOpacity: 0.3,
    inwardOuter: 0.995,
    inwardInner: 0.72,
    inwardPeak: 0.26,
  },
}

const ZONE_OUTLINE = {
  coreWidth: 2.1,
  coreOpacity: 0.78,
  glowWidth: 4.6,
  glowOpacity: 0.18,
}

function hexFillGeometry(hex: HexCoord, y: number, scale: number): THREE.BufferGeometry {
  const corners = flatTopCorners(hex, ARENA_CONFIG.hexSize, scale)
  const [cx, , cz] = hexToWorld(hex, ARENA_CONFIG.hexSize)
  const positions = [cx, y, cz]
  for (const c of corners) positions.push(c.x, y, c.z)
  const indices: number[] = []
  for (let i = 0; i < 6; i++) indices.push(0, i + 1, (i + 1) % 6 + 1)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  return geo
}

/**
 * Annular band lit at the rim and fading to black toward the center.
 * Used with AdditiveBlending so the stone mid-hex stays untouched.
 */
function hexInwardGlowGeometry(
  hex: HexCoord,
  y: number,
  outerScale: number,
  innerScale: number,
  peak: number,
): THREE.BufferGeometry {
  const outer = flatTopCorners(hex, ARENA_CONFIG.hexSize, outerScale)
  const inner = flatTopCorners(hex, ARENA_CONFIG.hexSize, innerScale)
  const positions: number[] = []
  const colors: number[] = []
  for (let i = 0; i < 6; i++) {
    const o = outer[i]!
    const n = inner[i]!
    positions.push(o.x, y, o.z, n.x, y, n.z)
    colors.push(peak, peak, peak, 0, 0, 0)
  }
  const indices: number[] = []
  for (let i = 0; i < 6; i++) {
    const o0 = i * 2
    const i0 = o0 + 1
    const o1 = ((i + 1) % 6) * 2
    const i1 = o1 + 1
    indices.push(o0, i0, o1, i0, i1, o1)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  return geo
}

function hexOutlinePoints(
  hex: HexCoord,
  y: number,
  scale = 1,
): [number, number, number][] {
  const corners = flatTopCorners(hex, ARENA_CONFIG.hexSize, scale)
  const pts = corners.map((c) => [c.x, y, c.z] as [number, number, number])
  pts.push(pts[0]!)
  return pts
}

function ZoneHex({
  hex,
  color,
  visual,
  interactive,
  onHexClick,
}: {
  hex: HexCoord
  color: string
  visual: HexVisualState
  interactive: boolean
  onHexClick?: (hex: HexCoord) => void
}) {
  const fillGeo = useMemo(
    () => hexFillGeometry(hex, ZONE_Y + 0.008, 0.985),
    [hex],
  )
  const rim = useMemo(
    () => hexOutlinePoints(hex, ZONE_Y + 0.017, 1),
    [hex],
  )
  const outerGlow = useMemo(
    () => hexOutlinePoints(hex, ZONE_Y + 0.014, 1.02),
    [hex],
  )
  const edge = visual === 'idle' ? null : EDGE[visual]
  const inwardGeo = useMemo(() => {
    if (!edge) return null
    return hexInwardGlowGeometry(
      hex,
      ZONE_Y + 0.01,
      edge.inwardOuter,
      edge.inwardInner,
      edge.inwardPeak,
    )
  }, [hex, edge])

  const handle = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive || !onHexClick) return
    e.stopPropagation()
    onHexClick(hex)
  }

  return (
    <group>
      <mesh
        geometry={fillGeo}
        onClick={handle}
        onPointerOver={(e) => {
          if (!interactive) return
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        <meshBasicMaterial
          color={color}
          transparent
          opacity={ZONE_TINT}
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {edge && inwardGeo && (
        <mesh geometry={inwardGeo}>
          <meshBasicMaterial
            color={color}
            transparent
            depthWrite={false}
            toneMapped={false}
            side={THREE.DoubleSide}
            vertexColors
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}

      {edge && (
        <>
          <Line
            points={outerGlow}
            color={color}
            lineWidth={edge.outerGlowWidth}
            transparent
            opacity={edge.outerGlowOpacity}
            depthWrite={false}
            toneMapped={false}
          />
          <Line
            points={rim}
            color={color}
            lineWidth={edge.coreWidth}
            transparent
            opacity={edge.coreOpacity}
            depthWrite={false}
            toneMapped={false}
          />
        </>
      )}
    </group>
  )
}

function ZonePerimeter({ hexes, color }: { hexes: HexCoord[]; color: string }) {
  const polylines = useMemo(
    () => outlinePolylines(hexes, ARENA_CONFIG.hexSize, ZONE_Y + 0.018),
    [hexes],
  )
  const softPolylines = useMemo(
    () => outlinePolylines(hexes, ARENA_CONFIG.hexSize, ZONE_Y + 0.015),
    [hexes],
  )
  return (
    <group>
      {softPolylines.map((points, i) => (
        <Line
          key={`glow-${i}`}
          points={points}
          color={color}
          lineWidth={ZONE_OUTLINE.glowWidth}
          transparent
          opacity={ZONE_OUTLINE.glowOpacity}
          depthWrite={false}
          toneMapped={false}
        />
      ))}
      {polylines.map((points, i) => (
        <Line
          key={`core-${i}`}
          points={points}
          color={color}
          lineWidth={ZONE_OUTLINE.coreWidth}
          transparent
          opacity={ZONE_OUTLINE.coreOpacity}
          depthWrite={false}
          toneMapped={false}
        />
      ))}
    </group>
  )
}

/** Pointer → table plane → hex, so drag-over highlights work even when the mini blocks the tile. */
function usePointerHexKey(enabled: boolean): string | null {
  const { camera, gl } = useThree()
  const [key, setKey] = useState<string | null>(null)
  const scratch = useMemo(
    () => ({
      ndc: new THREE.Vector2(),
      raycaster: new THREE.Raycaster(),
      plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -ZONE_Y),
      hit: new THREE.Vector3(),
      pointer: { x: 0, y: 0, active: false },
    }),
    [],
  )

  useEffect(() => {
    if (!enabled) {
      setKey(null)
      return
    }
    const el = gl.domElement
    const onMove = (event: PointerEvent) => {
      scratch.pointer.x = event.clientX
      scratch.pointer.y = event.clientY
      scratch.pointer.active = true
    }
    const onLeave = () => {
      scratch.pointer.active = false
      setKey(null)
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [enabled, gl, scratch])

  useFrame(() => {
    if (!enabled || !scratch.pointer.active) {
      return
    }
    const rect = gl.domElement.getBoundingClientRect()
    scratch.ndc.set(
      ((scratch.pointer.x - rect.left) / rect.width) * 2 - 1,
      -((scratch.pointer.y - rect.top) / rect.height) * 2 + 1,
    )
    scratch.raycaster.setFromCamera(scratch.ndc, camera)
    const hit = scratch.raycaster.ray.intersectPlane(scratch.plane, scratch.hit)
    if (!hit) {
      setKey((prev) => (prev === null ? prev : null))
      return
    }
    const hex = worldToHex(hit.x, hit.z, ARENA_CONFIG.hexSize)
    const next = inArena(hex) ? hexKey(hex) : null
    setKey((prev) => (prev === next ? prev : next))
  })

  return key
}

type Props = {
  zones: DeploymentZoneSpec[]
  onHexClick?: (hex: HexCoord) => void
}

/**
 * Unified outer perimeter + edge-lit hover/occupied states.
 * Stone texture stays intact toward hex centers; intensity lives on the rim glow.
 */
export function DeploymentZoneOverlay({ zones, onHexClick }: Props) {
  const zoneKeySet = useMemo(() => {
    const set = new Set<string>()
    for (const zone of zones) for (const hex of zone.hexes) set.add(hexKey(hex))
    return set
  }, [zones])
  const occupiedAll = useMemo(() => {
    const set = new Set<string>()
    for (const zone of zones) for (const key of zone.occupiedKeys) set.add(key)
    return set
  }, [zones])

  const pointerKey = usePointerHexKey(zones.length > 0)
  const hoverKey =
    pointerKey && zoneKeySet.has(pointerKey) && !occupiedAll.has(pointerKey)
      ? pointerKey
      : null

  return (
    <group>
      {zones.map((zone) => (
        <group key={zone.color + zone.hexes.map(hexKey).join('|')}>
          {zone.hexes.map((hex) => {
            const key = hexKey(hex)
            const visual: HexVisualState = zone.occupiedKeys.has(key)
              ? 'occupied'
              : hoverKey === key
                ? 'hover'
                : 'idle'
            return (
              <ZoneHex
                key={key}
                hex={hex}
                color={zone.color}
                visual={visual}
                interactive={Boolean(onHexClick)}
                onHexClick={onHexClick}
              />
            )
          })}
          <ZonePerimeter hexes={zone.hexes} color={zone.color} />
        </group>
      ))}
    </group>
  )
}

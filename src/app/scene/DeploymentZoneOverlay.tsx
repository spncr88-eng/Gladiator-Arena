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

/** Full-hex team tint — never a nested smaller hex. */
const TINT: Record<HexVisualState, number> = {
  idle: 0.12,
  hover: 0.22,
  occupied: 0.28,
}

/** Full-hex cool brighten pass over the stone texture. */
const BRIGHTEN: Record<HexVisualState, number> = {
  idle: 0,
  hover: 0.2,
  occupied: 0.34,
}

const HEX_LINE: Record<Exclude<HexVisualState, 'idle'>, { width: number; opacity: number; glowWidth: number; glowOpacity: number }> = {
  hover: { width: 2.5, opacity: 0.95, glowWidth: 4.2, glowOpacity: 0.22 },
  occupied: { width: 3.2, opacity: 1, glowWidth: 5.6, glowOpacity: 0.32 },
}

const ZONE_OUTLINE = { width: 2.1, opacity: 0.78 }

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
  // Full cell fill (slightly inset only so the perimeter stroke stays readable).
  const fillGeo = useMemo(
    () => hexFillGeometry(hex, ZONE_Y + 0.008, 0.985),
    [hex],
  )
  const outline = useMemo(
    () => hexOutlinePoints(hex, ZONE_Y + 0.016, 1),
    [hex],
  )
  const glowOutline = useMemo(
    () => hexOutlinePoints(hex, ZONE_Y + 0.013, 1.02),
    [hex],
  )
  const handle = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive || !onHexClick) return
    e.stopPropagation()
    onHexClick(hex)
  }
  const accent = visual === 'idle' ? null : HEX_LINE[visual]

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
          opacity={TINT[visual]}
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {BRIGHTEN[visual] > 0 && (
        <mesh geometry={fillGeo}>
          <meshBasicMaterial
            color="#e8f4ff"
            transparent
            opacity={BRIGHTEN[visual]}
            depthWrite={false}
            toneMapped={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}

      {accent && (
        <>
          <Line
            points={glowOutline}
            color={color}
            lineWidth={accent.glowWidth}
            transparent
            opacity={accent.glowOpacity}
            depthWrite={false}
            toneMapped={false}
          />
          <Line
            points={outline}
            color={color}
            lineWidth={accent.width}
            transparent
            opacity={accent.opacity}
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
  return (
    <group>
      {polylines.map((points, i) => (
        <Line
          key={i}
          points={points}
          color={color}
          lineWidth={ZONE_OUTLINE.width}
          transparent
          opacity={ZONE_OUTLINE.opacity}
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
 * Unified outer perimeter + full-hex idle/hover/occupied lighting
 * (no nested smaller hex — the whole tile brightens).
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

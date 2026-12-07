import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { type ThreeEvent } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import { hexKey } from '../../rules'
import { TILE_METRICS, tileSurfaceY } from './beveledHexGeometry'
import { hexToWorld } from './hexMath'
import {
  clearPendingOccupiedIfMatched,
  getDeploymentDragHover,
  getPendingOccupiedKey,
  getSuppressOccupiedKey,
  subscribeDeploymentDragHover,
} from './deploymentDragHover'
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

type GlowStroke = { scale: number; width: number; opacity: number }

/**
 * Neon-rim look (approx bloom without a post pass):
 * crisp border + layered additive outer strokes + optional thin inward bleed.
 * Centers stay stone — no foggy fill.
 */
type HexStyle = {
  fill: number
  rimWidth: number
  rimOpacity: number
  outerGlow: GlowStroke[]
  /** Narrow edge bleed into the stone; null = none. */
  bleed: { inner: number; peak: number } | null
}

/** Same layer count for hover→occupied so release is a prop tweak, not a remount hitch. */
const STYLE: Record<HexVisualState, HexStyle> = {
  idle: {
    // Soft team wash matching the zone perimeter color; stone stays readable.
    fill: 0.12,
    rimWidth: 0,
    rimOpacity: 0,
    outerGlow: [],
    bleed: null,
  },
  hover: {
    fill: 0.14,
    rimWidth: 2.4,
    rimOpacity: 1,
    outerGlow: [
      { scale: 1.008, width: 3.6, opacity: 0.38 },
      { scale: 1.02, width: 5.8, opacity: 0.18 },
      { scale: 1.036, width: 8.5, opacity: 0.07 },
      { scale: 1.05, width: 11, opacity: 0.03 },
    ],
    bleed: { inner: 0.9, peak: 0.12 },
  },
  occupied: {
    fill: 0.16,
    rimWidth: 3.0,
    rimOpacity: 1,
    outerGlow: [
      { scale: 1.01, width: 4.2, opacity: 0.48 },
      { scale: 1.024, width: 6.8, opacity: 0.26 },
      { scale: 1.042, width: 10, opacity: 0.12 },
      { scale: 1.06, width: 14, opacity: 0.05 },
    ],
    bleed: { inner: 0.84, peak: 0.2 },
  },
}

/** Outer zone silhouette — thick enough to read; rich hue with a light lift. */
const ZONE_OUTLINE = {
  coreWidth: 2.8,
  coreOpacity: 0.92,
  /** Extra saturation / slightly lower lightness vs fill color. */
  saturate: 1.2,
  darken: 0.88,
  /** Small lift toward white after saturate — just a touch of brightness. */
  brighten: 0.1,
  glow: [
    { width: 4.6, opacity: 0.22 },
    { width: 7.2, opacity: 0.1 },
  ] as { width: number; opacity: number }[],
}

function perimeterTeamColor(color: string): string {
  const c = new THREE.Color(color)
  const hsl = { h: 0, s: 0, l: 0 }
  c.getHSL(hsl)
  c.setHSL(
    hsl.h,
    Math.min(1, hsl.s * ZONE_OUTLINE.saturate),
    Math.max(0.08, hsl.l * ZONE_OUTLINE.darken),
  )
  c.lerp(new THREE.Color('#ffffff'), ZONE_OUTLINE.brighten)
  return `#${c.getHexString()}`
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

/** Thin additive band just inside the rim — light bleeding onto the stone edge. */
function hexBleedGeometry(
  hex: HexCoord,
  y: number,
  innerScale: number,
  peak: number,
): THREE.BufferGeometry {
  const outer = flatTopCorners(hex, ARENA_CONFIG.hexSize, 0.995)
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

function SoftLine({
  points,
  color,
  lineWidth,
  opacity,
  additive = false,
}: {
  points: [number, number, number][]
  color: string
  lineWidth: number
  opacity: number
  additive?: boolean
}) {
  return (
    <Line
      points={points}
      color={color}
      lineWidth={lineWidth}
      transparent
      opacity={opacity}
      depthWrite={false}
      toneMapped={false}
      onUpdate={(obj: THREE.Object3D) => {
        const mat = (obj as THREE.Object3D & { material?: THREE.Material }).material
        if (!mat) return
        mat.depthWrite = false
        mat.transparent = true
        if (additive) mat.blending = THREE.AdditiveBlending
      }}
    />
  )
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
  const style = STYLE[visual]
  const fillGeo = useMemo(
    () => hexFillGeometry(hex, ZONE_Y + 0.008, 0.985),
    [hex],
  )
  const rim = useMemo(
    () => hexOutlinePoints(hex, ZONE_Y + 0.018, 1),
    [hex],
  )
  const glowPts = useMemo(
    () =>
      style.outerGlow.map((g) => ({
        ...g,
        points: hexOutlinePoints(hex, ZONE_Y + 0.014, g.scale),
      })),
    [hex, style.outerGlow],
  )
  const bleedGeo = useMemo(() => {
    if (!style.bleed) return null
    return hexBleedGeometry(hex, ZONE_Y + 0.01, style.bleed.inner, style.bleed.peak)
  }, [hex, style.bleed])

  const handle = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive || !onHexClick) return
    e.stopPropagation()
    onHexClick(hex)
  }

  return (
    <group>
      {/* Hit target + barely-there zone tint */}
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
          opacity={style.fill}
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Slight light bleeding inward from the lit edge */}
      {bleedGeo && (
        <mesh geometry={bleedGeo}>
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

      {/* Soft halo just outside the border (layered = faux bloom) */}
      {glowPts.map((g, i) => (
        <SoftLine
          key={i}
          points={g.points}
          color={color}
          lineWidth={g.width}
          opacity={g.opacity}
          additive
        />
      ))}

      {/* Crisp neon rim — brightest part */}
      {style.rimWidth > 0 && (
        <SoftLine
          points={rim}
          color={color}
          lineWidth={style.rimWidth}
          opacity={style.rimOpacity}
        />
      )}
    </group>
  )
}

function ZonePerimeter({ hexes, color }: { hexes: HexCoord[]; color: string }) {
  const borderColor = useMemo(() => perimeterTeamColor(color), [color])
  const polylines = useMemo(
    () => outlinePolylines(hexes, ARENA_CONFIG.hexSize, ZONE_Y + 0.019),
    [hexes],
  )
  const softPolylines = useMemo(
    () => outlinePolylines(hexes, ARENA_CONFIG.hexSize, ZONE_Y + 0.015),
    [hexes],
  )
  return (
    <group>
      {ZONE_OUTLINE.glow.map((g, gi) =>
        softPolylines.map((points, i) => (
          <SoftLine
            key={`glow-${gi}-${i}`}
            points={points}
            color={borderColor}
            lineWidth={g.width}
            opacity={g.opacity}
            additive
          />
        )),
      )}
      {polylines.map((points, i) => (
        <SoftLine
          key={`core-${i}`}
          points={points}
          color={borderColor}
          lineWidth={ZONE_OUTLINE.coreWidth}
          opacity={ZONE_OUTLINE.coreOpacity}
        />
      ))}
    </group>
  )
}

type Props = {
  zones: DeploymentZoneSpec[]
  onHexClick?: (hex: HexCoord) => void
}

/**
 * Zone perimeter + neon-rim states.
 * Hover lights only while a gladiator is dragged over a hex — not from bare mouse travel.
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

  const drag = useSyncExternalStore(
    subscribeDeploymentDragHover,
    getDeploymentDragHover,
    getDeploymentDragHover,
  )
  const pendingOccupied = useSyncExternalStore(
    subscribeDeploymentDragHover,
    getPendingOccupiedKey,
    getPendingOccupiedKey,
  )
  const suppressOccupied = useSyncExternalStore(
    subscribeDeploymentDragHover,
    getSuppressOccupiedKey,
    getSuppressOccupiedKey,
  )

  useEffect(() => {
    clearPendingOccupiedIfMatched(occupiedAll)
  }, [occupiedAll])

  const dragHoverKey =
    drag?.hoverKey && zoneKeySet.has(drag.hoverKey) ? drag.hoverKey : null
  const stickyOccupied =
    pendingOccupied && zoneKeySet.has(pendingOccupied) ? pendingOccupied : null
  const suppressedKey = suppressOccupied ?? drag?.sourceKey ?? null

  return (
    <group>
      {zones.map((zone) => (
        <group key={zone.color + zone.hexes.map(hexKey).join('|')}>
          {zone.hexes.map((hex) => {
            const key = hexKey(hex)
            // Suppress lift-off hex through the drop handoff so stale occupiedKeys can't flash it.
            const occupied =
              stickyOccupied === key ||
              (zone.occupiedKeys.has(key) && key !== suppressedKey)
            const visual: HexVisualState = occupied
              ? 'occupied'
              : dragHoverKey === key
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

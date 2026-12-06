import { useMemo, useState } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import { hexKey } from '../../rules'
import { TILE_METRICS, tileSurfaceY } from './beveledHexGeometry'
import { hexToWorld } from './hexMath'
import {
  buildPerimeterRibbonGeometry,
  flatTopCorners,
  perimeterLoops,
} from './deploymentZoneGeometry'

const ZONE_Y = tileSurfaceY(ARENA_CONFIG.hexSize, TILE_METRICS)

export type DeploymentZoneSpec = {
  color: string
  hexes: HexCoord[]
  /** Hexes that should stay brighter (placed gladiators). */
  occupiedKeys: ReadonlySet<string>
}

const FILL = 0.16
const FILL_HOVER = 0.3
const FILL_OCCUPIED = 0.28
const OUTLINE_OPACITY = 0.72
const RIBBON_HALF = 0.035

function hexFillGeometry(hex: HexCoord, y: number): THREE.BufferGeometry {
  const corners = flatTopCorners(hex, ARENA_CONFIG.hexSize, 0.96)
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

function ZoneFillHex({
  hex,
  color,
  occupied,
  interactive,
  onHexClick,
}: {
  hex: HexCoord
  color: string
  occupied: boolean
  interactive: boolean
  onHexClick?: (hex: HexCoord) => void
}) {
  const [hovered, setHovered] = useState(false)
  const geometry = useMemo(
    () => hexFillGeometry(hex, ZONE_Y + 0.008),
    [hex],
  )

  const opacity = occupied ? FILL_OCCUPIED : hovered ? FILL_HOVER : FILL
  const handle = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive || !onHexClick) return
    e.stopPropagation()
    onHexClick(hex)
  }

  return (
    <mesh
      geometry={geometry}
      onClick={handle}
      onPointerOver={(e) => {
        if (!interactive) return
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = 'auto'
      }}
    >
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        toneMapped={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

function ZoneOutline({ hexes, color }: { hexes: HexCoord[]; color: string }) {
  const geometry = useMemo(() => {
    const loops = perimeterLoops(hexes, ARENA_CONFIG.hexSize, 0.992)
    const { positions, indices } = buildPerimeterRibbonGeometry(
      loops,
      ZONE_Y + 0.014,
      RIBBON_HALF,
    )
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setIndex(new THREE.BufferAttribute(indices, 1))
    return geo
  }, [hexes])

  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <meshBasicMaterial
        color={color}
        transparent
        opacity={OUTLINE_OPACITY}
        depthWrite={false}
        toneMapped={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

type Props = {
  zones: DeploymentZoneSpec[]
  onHexClick?: (hex: HexCoord) => void
}

/** Unified deployment fills + continuous perimeter; hover/occupied brighten a single hex. */
export function DeploymentZoneOverlay({ zones, onHexClick }: Props) {
  return (
    <group>
      {zones.map((zone) => (
        <group key={zone.color + zone.hexes.map(hexKey).join('|')}>
          <ZoneOutline hexes={zone.hexes} color={zone.color} />
          {zone.hexes.map((hex) => {
            const key = hexKey(hex)
            return (
              <ZoneFillHex
                key={key}
                hex={hex}
                color={zone.color}
                occupied={zone.occupiedKeys.has(key)}
                interactive={Boolean(onHexClick)}
                onHexClick={onHexClick}
              />
            )
          })}
        </group>
      ))}
    </group>
  )
}

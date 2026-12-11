import { useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import {
  TILE_METRICS,
  createBeveledFlatTopHexGeometry,
  rotateHexUvs,
  tileSurfaceY,
} from './beveledHexGeometry'
import {
  DeploymentZoneOverlay,
  type DeploymentZoneSpec,
} from './DeploymentZoneOverlay'
import { SEAM_DISC_RADIUS } from './arenaSandRing'
import { hexesInRadius, hexKey, hexToWorld } from './hexMath'
import {
  STONE_TEST_CLUSTER,
  STONE_TOP_FILES,
  STONE_TOP_BASE,
  assignStoneBoard,
} from './stoneTopAssignment'

const STONE_URLS = STONE_TOP_FILES.map((f) => `${STONE_TOP_BASE}/${f}`)
const RESPONSE_BASE = '/models/arena/stone-response'
const NORMAL_URLS = STONE_TOP_FILES.map((f) => `${RESPONSE_BASE}/${f.replace('_color', '_normal')}`)
const ROUGHNESS_URLS = STONE_TOP_FILES.map((f) => `${RESPONSE_BASE}/${f.replace('_color', '_roughness')}`)
const EDGE_BASE = '/models/arena/tile-edges/sandstone-edge-'
const EDGE_URLS = ['color', 'normal', 'roughness'].map((channel) => `${EDGE_BASE}${channel}.png`)

/** World Y of flat stone tops — miniatures sit flush here. */
export const STONE_TILE_TOP_Y = tileSurfaceY(ARENA_CONFIG.hexSize, TILE_METRICS)

function StoneHex({
  hex,
  position,
  geometry,
  topMap,
  topNormal,
  topRoughness,
  edgeMap,
  edgeNormal,
  edgeRoughness,
  unlit,
  highlight,
  highlightColor = '#d4c45a',
  /** When true, hex stays clickable but skips the per-hex marker (zone overlay owns visuals). */
  zoneMember = false,
  onHexClick,
  onHexHover,
}: {
  hex: HexCoord
  position: [number, number, number]
  geometry: THREE.BufferGeometry
  topMap: THREE.Texture
  topNormal: THREE.Texture
  topRoughness: THREE.Texture
  edgeMap: THREE.Texture
  edgeNormal: THREE.Texture
  edgeRoughness: THREE.Texture
  unlit: boolean
  highlight: boolean
  highlightColor?: string
  zoneMember?: boolean
  onHexClick?: (hex: HexCoord) => void
  onHexHover?: (hex: HexCoord) => void
}) {
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onHexClick || !highlight) return
    e.stopPropagation()
    onHexClick(hex)
  }

  const materials = useMemo(() => {
    const top = unlit
      ? new THREE.MeshBasicMaterial({
          map: topMap,
          color: 0xffffff,
          toneMapped: false,
        })
      : new THREE.MeshStandardMaterial({
          map: topMap,
          color: 0xffffff,
          // Aligned, restrained relief; approved color artwork stays untouched.
          normalMap: topNormal,
          normalScale: new THREE.Vector2(0.55, 0.55),
          roughnessMap: topRoughness,
          roughness: 1,
          metalness: 0,
        })
    // Independent edge materials — quieter than tops, no face cracks
    const mkEdge = (normalStrength: number) =>
      unlit
        ? new THREE.MeshBasicMaterial({
            map: edgeMap,
            color: 0xffe3bd,
            toneMapped: false,
          })
        : new THREE.MeshStandardMaterial({
            map: edgeMap,
            color: 0xffe3bd,
            normalMap: edgeNormal,
            normalScale: new THREE.Vector2(normalStrength, normalStrength),
            roughnessMap: edgeRoughness,
            roughness: 1,
            metalness: 0,
          })
    return [top, mkEdge(0.18), mkEdge(0.65)]
  }, [topMap, topNormal, topRoughness, edgeMap, edgeNormal, edgeRoughness, unlit])

  const showMarker = highlight && !zoneMember

  return (
    <group>
      <mesh
        geometry={geometry}
        position={[position[0], 0, position[2]]}
        material={materials}
        castShadow={!unlit}
        receiveShadow={!unlit}
        onClick={handleClick}
        onPointerOver={() => {
          onHexHover?.(hex)
          if (highlight) document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      />
      {showMarker && (
        <mesh
          position={[position[0], STONE_TILE_TOP_Y + 0.012, position[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={handleClick}
        >
          <circleGeometry args={[ARENA_CONFIG.hexSize * 0.55, 6]} />
          <meshBasicMaterial
            color={highlightColor}
            transparent
            opacity={0.55}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  )
}

export type HexHighlight = HexCoord | { hex: HexCoord; color?: string }

function normalizeHighlights(legalHexes: HexHighlight[]): Map<string, string> {
  const map = new Map<string, string>()
  for (const entry of legalHexes) {
    if ('hex' in entry) {
      map.set(hexKey(entry.hex), entry.color ?? '#d4c45a')
    } else {
      map.set(hexKey(entry), '#d4c45a')
    }
  }
  return map
}

type Props = {
  legalHexes: HexHighlight[]
  onHexClick: (hex: HexCoord) => void
  /** Fires for every stone hex the pointer enters, including hexes outside a highlight. */
  onHexHover?: (hex: HexCoord) => void
  /** Unified deployment zones (outline + tint). Suppresses per-hex markers for those cells. */
  zones?: DeploymentZoneSpec[]
  /** Diagnostic: MeshBasicMaterial, no lighting contribution. */
  unlit?: boolean
}

export function HexBoard({ legalHexes, onHexClick, onHexHover, zones = [], unlit = false }: Props) {
  const highlightByKey = useMemo(
    () => normalizeHighlights(legalHexes),
    [legalHexes],
  )
  const zoneKeySet = useMemo(() => {
    const set = new Set<string>()
    for (const zone of zones) {
      for (const hex of zone.hexes) set.add(hexKey(hex))
    }
    return set
  }, [zones])

  const baseGeometry = useMemo(
    () => createBeveledFlatTopHexGeometry(ARENA_CONFIG.hexSize, TILE_METRICS),
    [],
  )

  const maps = useTexture([...STONE_URLS, ...EDGE_URLS, ...NORMAL_URLS, ...ROUGHNESS_URLS])

  const { preparedTops, edgeMap, edgeNormal, edgeRoughness, topNormals, topRoughness } = useMemo(() => {
    const tops = maps.slice(0, STONE_URLS.length).map((t) => {
      t.colorSpace = THREE.SRGBColorSpace
      t.wrapS = THREE.ClampToEdgeWrapping
      t.wrapT = THREE.ClampToEdgeWrapping
      t.anisotropy = 16
      t.generateMipmaps = true
      t.minFilter = THREE.LinearMipmapLinearFilter
      t.magFilter = THREE.LinearFilter
      t.flipY = true
      t.needsUpdate = true
      return t
    })
    const edges = maps.slice(STONE_URLS.length, STONE_URLS.length + EDGE_URLS.length)
    edges.forEach((edge, i) => {
      edge.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace
      edge.wrapS = edge.wrapT = THREE.RepeatWrapping
      edge.anisotropy = 8
      edge.generateMipmaps = true
      edge.flipY = true
      edge.needsUpdate = true
    })
    const response = maps.slice(STONE_URLS.length + EDGE_URLS.length)
    response.forEach((map) => {
      map.colorSpace = THREE.NoColorSpace
      map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping
      map.anisotropy = 16
      map.generateMipmaps = true
      map.flipY = true
      map.needsUpdate = true
    })
    return {
      preparedTops: tops, edgeMap: edges[0], edgeNormal: edges[1], edgeRoughness: edges[2],
      topNormals: response.slice(0, STONE_URLS.length),
      topRoughness: response.slice(STONE_URLS.length),
    }
  }, [maps])

  const tiles = useMemo(() => {
    // Retain the approved diagnostic while rendering the existing gameplay disk
    // by default. This never changes board dimensions or logical coordinates.
    const diagnostic = typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('stoneTest') === '1'
    const hexes = diagnostic ? STONE_TEST_CLUSTER : hexesInRadius(ARENA_CONFIG.radius)
    const rotations = Array.from({ length: 6 }, (_, step) => rotateHexUvs(baseGeometry, step))
    return assignStoneBoard(hexes).map(({ hex, textureIndex, uvSteps }) => {
      return {
        hex,
        position: hexToWorld(hex, ARENA_CONFIG.hexSize),
        textureIndex,
        geometry: rotations[uvSteps],
      }
    })
  }, [baseGeometry])

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.001, 0]}
        receiveShadow
      >
        <circleGeometry args={[SEAM_DISC_RADIUS, 48]} />
        {/* Warm dark fill in the tile seams. It stops inside the wall. */}
        <meshStandardMaterial color="#5a4330" roughness={1} metalness={0} />
      </mesh>

      {tiles.map(({ hex, position, textureIndex, geometry }) => {
        const key = hexKey(hex)
        const color = highlightByKey.get(key)
        const inZone = zoneKeySet.has(key)
        return (
        <StoneHex
          key={key}
          hex={hex}
          position={position}
          geometry={geometry}
          topMap={preparedTops[textureIndex]}
          topNormal={topNormals[textureIndex]}
          topRoughness={topRoughness[textureIndex]}
          edgeMap={edgeMap}
          edgeNormal={edgeNormal}
          edgeRoughness={edgeRoughness}
          unlit={unlit}
          highlight={color !== undefined || inZone}
          highlightColor={color}
          zoneMember={inZone}
          onHexClick={onHexClick}
          onHexHover={onHexHover}
        />
        )
      })}
      {zones.length > 0 && (
        <DeploymentZoneOverlay zones={zones} onHexClick={onHexClick} />
      )}
    </group>
  )
}

export type { DeploymentZoneSpec }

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
import { hexKey, hexToWorld } from './hexMath'
import {
  STONE_TEST_CLUSTER,
  STONE_TOP_FILES,
  STONE_TOP_BASE,
  assignStoneTop,
} from './stoneTopAssignment'

const STONE_URLS = STONE_TOP_FILES.map((f) => `${STONE_TOP_BASE}/${f}`)
/** Quiet averaged edge map derived from stone_edge_color (no face cracks). */
const STONE_EDGE_URL = '/models/arena/original/stone_edge_quiet.png'

/** World Y of flat stone tops — miniatures sit flush here. */
export const STONE_TILE_TOP_Y = tileSurfaceY(ARENA_CONFIG.hexSize, TILE_METRICS)

function StoneHex({
  hex,
  position,
  geometry,
  topMap,
  edgeMap,
  unlit,
  highlight,
  onHexClick,
}: {
  hex: HexCoord
  position: [number, number, number]
  geometry: THREE.BufferGeometry
  topMap: THREE.Texture
  edgeMap: THREE.Texture
  unlit: boolean
  highlight: boolean
  onHexClick?: (hex: HexCoord) => void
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
          // Lower roughness lets warm tonal variation and scratches read
          roughness: 0.72,
          metalness: 0,
        })
    // Independent edge materials — quieter than tops, no face cracks
    const mkEdge = () =>
      unlit
        ? new THREE.MeshBasicMaterial({
            map: edgeMap,
            color: 0xffffff,
            toneMapped: false,
          })
        : new THREE.MeshStandardMaterial({
            map: edgeMap,
            color: 0xffffff,
            roughness: 0.9,
            metalness: 0,
          })
    return [top, mkEdge(), mkEdge()]
  }, [topMap, edgeMap, unlit])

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
          if (highlight) document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      />
      {highlight && (
        <mesh
          position={[position[0], STONE_TILE_TOP_Y + 0.012, position[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={handleClick}
        >
          <circleGeometry args={[ARENA_CONFIG.hexSize * 0.55, 6]} />
          <meshBasicMaterial
            color="#d4c45a"
            transparent
            opacity={0.55}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  )
}

type Props = {
  legalHexes: HexCoord[]
  onHexClick: (hex: HexCoord) => void
  /** Diagnostic: MeshBasicMaterial, no lighting contribution. */
  unlit?: boolean
}

export function HexBoard({ legalHexes, onHexClick, unlit = false }: Props) {
  const legalSet = useMemo(
    () => new Set(legalHexes.map(hexKey)),
    [legalHexes],
  )

  const baseGeometry = useMemo(
    () => createBeveledFlatTopHexGeometry(ARENA_CONFIG.hexSize, TILE_METRICS),
    [],
  )

  const maps = useTexture([...STONE_URLS, STONE_EDGE_URL])

  const { preparedTops, edgeMap } = useMemo(() => {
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
    const edge = maps[STONE_URLS.length]
    edge.colorSpace = THREE.SRGBColorSpace
    edge.wrapS = THREE.RepeatWrapping
    edge.wrapT = THREE.ClampToEdgeWrapping
    edge.anisotropy = 8
    edge.generateMipmaps = true
    edge.flipY = true
    edge.needsUpdate = true
    return { preparedTops: tops, edgeMap: edge }
  }, [maps])

  const tiles = useMemo(() => {
    return STONE_TEST_CLUSTER.map((hex) => {
      const neighbors = STONE_TEST_CLUSTER.filter(
        (n) => n.q !== hex.q || n.r !== hex.r,
      )
      const { textureIndex, uvSteps } = assignStoneTop(hex, neighbors)
      const geometry = rotateHexUvs(baseGeometry, uvSteps)
      return {
        hex,
        position: hexToWorld(hex, ARENA_CONFIG.hexSize),
        textureIndex,
        geometry,
      }
    })
  }, [baseGeometry])

  const floorR = ARENA_CONFIG.radius * ARENA_CONFIG.hexSize * 2.2

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.001, 0]}
        receiveShadow
      >
        <circleGeometry args={[floorR, 48]} />
        {/* Warm dark fill in seams — avoids heavy gray outlining */}
        <meshStandardMaterial color="#5a4330" roughness={1} metalness={0} />
      </mesh>

      {tiles.map(({ hex, position, textureIndex, geometry }) => (
        <StoneHex
          key={hexKey(hex)}
          hex={hex}
          position={position}
          geometry={geometry}
          topMap={preparedTops[textureIndex]}
          edgeMap={edgeMap}
          unlit={unlit}
          highlight={legalSet.has(hexKey(hex))}
          onHexClick={onHexClick}
        />
      ))}
    </group>
  )
}

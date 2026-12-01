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

/** Neutral warm stone for tile sides — not from the original pack. */
const SIDE_COLOR = '#6e5842'

const STONE_URLS = STONE_TOP_FILES.map((f) => `${STONE_TOP_BASE}/${f}`)

/** World Y of flat stone tops — miniatures sit flush here. */
export const STONE_TILE_TOP_Y = tileSurfaceY(ARENA_CONFIG.hexSize, TILE_METRICS)

function StoneHex({
  hex,
  position,
  geometry,
  map,
  unlit,
  highlight,
  onHexClick,
}: {
  hex: HexCoord
  position: [number, number, number]
  geometry: THREE.BufferGeometry
  map: THREE.Texture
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
          map,
          color: 0xffffff,
          toneMapped: false,
        })
      : new THREE.MeshStandardMaterial({
          map,
          color: 0xffffff,
          roughness: 0.82,
          metalness: 0,
        })
    const side = unlit
      ? new THREE.MeshBasicMaterial({
          color: SIDE_COLOR,
          toneMapped: false,
        })
      : new THREE.MeshStandardMaterial({
          color: SIDE_COLOR,
          roughness: 0.95,
          metalness: 0,
        })
    return [top, side]
  }, [map, unlit])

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

  const maps = useTexture(STONE_URLS)

  const preparedMaps = useMemo(() => {
    return maps.map((t) => {
      t.colorSpace = THREE.SRGBColorSpace
      t.wrapS = THREE.ClampToEdgeWrapping
      t.wrapT = THREE.ClampToEdgeWrapping
      t.anisotropy = 8
      t.generateMipmaps = true
      t.flipY = true
      t.needsUpdate = true
      return t
    })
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
      {/* Existing ground — unchanged for this isolated top-texture test */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.001, 0]}
        receiveShadow
      >
        <circleGeometry args={[floorR, 48]} />
        <meshStandardMaterial color="#3a342c" roughness={1} />
      </mesh>

      {tiles.map(({ hex, position, textureIndex, geometry }) => (
        <StoneHex
          key={hexKey(hex)}
          hex={hex}
          position={position}
          geometry={geometry}
          map={preparedMaps[textureIndex]}
          unlit={unlit}
          highlight={legalSet.has(hexKey(hex))}
          onHexClick={onHexClick}
        />
      ))}
    </group>
  )
}

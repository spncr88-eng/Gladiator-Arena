import { Suspense, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import type { GameState } from '../../rules'
import { HexBoard } from './HexBoard'
import { GladiatorMesh } from './GladiatorMesh'
import { hexToWorld } from './hexMath'

type Props = {
  state: GameState
  legalHexes: HexCoord[]
  attackTargetIds: string[]
  onSelect: (id: string) => void
  onClearSelection: () => void
  onMoveTo: (hex: HexCoord) => void
  /** Playtest yaw offsets (radians) keyed by gladiator id. */
  yawOffsets: Record<string, number>
  /** Stone-top diagnostic: base-color only (no lighting on tiles). */
  stoneUnlit?: boolean
}

export function ArenaScene({
  state,
  legalHexes,
  attackTargetIds,
  onSelect,
  onClearSelection,
  onMoveTo,
  yawOffsets,
  stoneUnlit = false,
}: Props) {
  const attackSet = new Set(attackTargetIds)

  const faceById = useMemo(() => {
    const map = new Map<string, [number, number] | null>()
    for (const g of state.gladiators) {
      if (g.defeated) {
        map.set(g.id, null)
        continue
      }
      // Face nearest living fighter on the other team
      let best: [number, number] | null = null
      let bestDist = Infinity
      const [x0, , z0] = hexToWorld(g.position, ARENA_CONFIG.hexSize)
      for (const other of state.gladiators) {
        if (other.id === g.id || other.defeated || other.team === g.team) continue
        const [x1, , z1] = hexToWorld(other.position, ARENA_CONFIG.hexSize)
        const d = (x1 - x0) ** 2 + (z1 - z0) ** 2
        if (d < bestDist) {
          bestDist = d
          best = [x1, z1]
        }
      }
      map.set(g.id, best)
    }
    return map
  }, [state.gladiators])

  return (
    <Canvas
      shadows
      camera={{ position: [8, 11, 10], fov: 40, near: 0.1, far: 80 }}
      onPointerMissed={onClearSelection}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <color attach="background" args={['#1c1a17']} />
      {/* Restrained neutral fill — textures already carry warm sandstone */}
      <ambientLight intensity={stoneUnlit ? 0 : 0.42} />
      <directionalLight
        castShadow={!stoneUnlit}
        position={[7, 14, 5]}
        intensity={stoneUnlit ? 0 : 0.95}
        color="#fff6ea"
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00025}
      />
      <hemisphereLight
        args={['#d8dce4', '#4a4036', stoneUnlit ? 0 : 0.28]}
      />

      <Suspense fallback={null}>
        <HexBoard
          legalHexes={legalHexes}
          onHexClick={onMoveTo}
          unlit={stoneUnlit}
        />
        {state.gladiators.map((g) => (
          <GladiatorMesh
            key={g.id}
            gladiator={g}
            selected={state.selectedId === g.id}
            attackTarget={attackSet.has(g.id)}
            onSelect={onSelect}
            faceWorld={faceById.get(g.id) ?? null}
            yawOffset={yawOffsets[g.id] ?? 0}
          />
        ))}
      </Suspense>

      <OrbitControls
        makeDefault
        enablePan={false}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.4}
        minDistance={6}
        maxDistance={22}
        target={[0, 0, 0]}
      />
    </Canvas>
  )
}

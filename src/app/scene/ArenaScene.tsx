import { Suspense, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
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

  const closeCam =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('cam') === 'close'

  return (
    <Canvas
      shadows
      camera={{
        position: closeCam ? [2.2, 2.4, 2.8] : [8, 11, 10],
        fov: closeCam ? 35 : 40,
        near: 0.1,
        far: 80,
      }}
      onPointerMissed={onClearSelection}
      style={{ width: '100%', height: '100%', display: 'block' }}
      gl={{
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.55,
      }}
    >
      <color attach="background" args={['#2a241c']} />
      {/* Warm key sunlight + strong neutral fill — maps stay white-tint */}
      <ambientLight intensity={stoneUnlit ? 0 : 1.15} color="#f7f3eb" />
      <directionalLight
        castShadow={!stoneUnlit}
        position={[11, 20, 8]}
        intensity={stoneUnlit ? 0 : 2.6}
        color="#ffd19a"
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00012}
        shadow-normalBias={0.02}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-12, 12, 12, -12, 0.5, 40]}
        />
      </directionalLight>
      <hemisphereLight
        args={['#f0f4fa', '#8a7a64', stoneUnlit ? 0 : 0.7]}
      />
      {!stoneUnlit && (
        <directionalLight
          position={[-8, 10, -6]}
          intensity={0.55}
          color="#e8eef6"
        />
      )}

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
        minDistance={closeCam ? 1.2 : 6}
        maxDistance={22}
        target={closeCam ? [1.2, 0.05, 0] : [0, 0, 0]}
      />
    </Canvas>
  )
}

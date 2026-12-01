import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { HexCoord } from '../../data'
import type { GameState } from '../../rules'
import { HexBoard } from './HexBoard'
import { GladiatorMesh } from './GladiatorMesh'

type Props = {
  state: GameState
  legalHexes: HexCoord[]
  attackTargetIds: string[]
  onSelect: (id: string) => void
  onClearSelection: () => void
  onMoveTo: (hex: HexCoord) => void
}

export function ArenaScene({
  state,
  legalHexes,
  attackTargetIds,
  onSelect,
  onClearSelection,
  onMoveTo,
}: Props) {
  const attackSet = new Set(attackTargetIds)

  return (
    <Canvas
      shadows
      camera={{ position: [8, 11, 10], fov: 40, near: 0.1, far: 80 }}
      onPointerMissed={onClearSelection}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <color attach="background" args={['#1c1a17']} />
      <ambientLight intensity={0.55} />
      <directionalLight
        castShadow
        position={[6, 12, 4]}
        intensity={1.15}
        shadow-mapSize={[1024, 1024]}
      />
      <hemisphereLight args={['#c8d0e0', '#3a342c', 0.35]} />

      <HexBoard legalHexes={legalHexes} onHexClick={onMoveTo} />

      <Suspense fallback={null}>
        {state.gladiators.map((g) => (
          <GladiatorMesh
            key={g.id}
            gladiator={g}
            selected={state.selectedId === g.id}
            attackTarget={attackSet.has(g.id)}
            onSelect={onSelect}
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

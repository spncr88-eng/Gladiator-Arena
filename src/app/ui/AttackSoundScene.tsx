import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import { ARENA_CONFIG } from '../../data'
import { GladiatorMesh } from '../scene/GladiatorMesh'
import { HexBoard } from '../scene/HexBoard'
import { ArenaTerrain } from '../scene/ArenaTerrain'
import { TableLighting } from '../scene/lighting/TableLighting'
import { hexToWorld } from '../scene/hexMath'
import type { AttackSoundPreview } from '../scene/attackSoundPreview'

const ignore = () => {}

export default function AttackSoundScene({ preview }: { preview: AttackSoundPreview }) {
  const points = preview.fighters.map(g => hexToWorld(g.position, ARENA_CONFIG.hexSize))
  const center: [number, number, number] = [(points[0][0] + points[1][0]) / 2, .35, (points[0][2] + points[1][2]) / 2]
  return <Canvas shadows dpr={[1, 2]} camera={{ position: [center[0] + 2.8, 4, center[2] + 4.5], fov: 42 }}>
    <color attach="background" args={['#241e17']} />
    <TableLighting />
    <Suspense fallback={<Html center><span className="attack-sound-loading">Loading gladiators…</span></Html>}>
      <HexBoard legalHexes={[]} onHexClick={ignore} />
      <ArenaTerrain />
      {preview.fighters.map((fighter, index) => <GladiatorMesh key={fighter.id}
        gladiator={fighter} miniature={index === 0 ? 'felix' : 'cassius'}
        selected={false} allowDrag={false} onSelect={ignore} onPlace={ignore}
        faceWorld={[points[1 - index][0], points[1 - index][2]]} yawOffset={0}
        hammerImpact={preview.impact} />)}
    </Suspense>
    <OrbitControls makeDefault target={center} minDistance={2.5} maxDistance={14}
      maxPolarAngle={Math.PI / 2 - .08} />
  </Canvas>
}

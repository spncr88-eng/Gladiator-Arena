import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, useProgress } from '@react-three/drei'
import { GladiatorModel } from './GladiatorMesh'
import { GLADIATOR_MODELS, miniatureId, type MiniatureId } from './gladiatorModels'

/** Embeddable miniatures tab body (Asset Studio Miniatures tab). */
export function MiniatureGalleryView() {
  const { active } = useProgress()
  const [id, setId] = useState<MiniatureId>(
    miniatureId(new URLSearchParams(location.search).get('model') ?? '') ?? 'varro',
  )
  return (
    <main
      className="miniature-gallery"
      style={{ height: '100%', background: '#292621', color: '#eee2cc', fontFamily: 'system-ui' }}
    >
      <header style={{ position: 'absolute', zIndex: 2, padding: 20 }}>
        <h1 style={{ margin: '0 0 12px', fontSize: 24 }}>Gladiator miniatures</h1>
        <label>
          Gladiator{' '}
          <select
            aria-label="Gladiator"
            value={id}
            onChange={(e) => setId(e.target.value as MiniatureId)}
            style={{ padding: 8, fontSize: 16 }}
          >
            {Object.keys(GLADIATOR_MODELS).map((name) => (
              <option key={name} value={name}>
                {name[0].toUpperCase() + name.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <p>Drag to rotate · Scroll to zoom</p>
        {active && <p role="status">Loading miniature…</p>}
        <a style={{ color: '#e8c885' }} href={`/?cam=close&miniatureA=${id}&miniatureB=varro`}>
          View in the arena
        </a>
      </header>
      <Canvas shadows camera={{ position: [0.1, 0.85, 2.5], fov: 32 }}>
        <color attach="background" args={['#292621']} />
        <ambientLight intensity={0.8} />
        <directionalLight
          position={[3, 5, 4]}
          intensity={2}
          castShadow
          shadow-mapSize={[2048, 2048]}
        />
        <directionalLight position={[-3, 2, -2]} intensity={0.8} />
        <Suspense fallback={null}>
          <GladiatorModel key={id} url={GLADIATOR_MODELS[id]} opacity={1} />
        </Suspense>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#484037" roughness={1} />
        </mesh>
        <OrbitControls
          target={[0, 0.45, 0]}
          minDistance={0.7}
          maxDistance={6}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>
    </main>
  )
}

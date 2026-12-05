import { Component, Suspense, useMemo, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { Html, OrbitControls, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { HeroEnvironment } from './HeroBoard'
import { GLADIATOR_MODELS, miniatureId } from '../gladiatorModels'

export function gladiatorModelUrl(id: string) {
  const key = miniatureId(id)
  return key ? GLADIATOR_MODELS[key] : undefined
}

function Miniature({ url }: { url: string }) {
  const { scene } = useGLTF(url)
  const model = useMemo(() => {
    const root = scene.clone(true)
    root.traverse(object => {
      if (object instanceof THREE.Mesh) { object.castShadow = true; object.receiveShadow = true }
    })
    root.updateWorldMatrix(true, true)
    const bounds = new THREE.Box3().setFromObject(root)
    const center = bounds.getCenter(new THREE.Vector3())
    root.position.set(-center.x, -bounds.min.y, -center.z)
    return root
  }, [scene])
  return <primitive object={model} dispose={null}/>
}

class PreviewBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <p role="alert">The miniature could not load. Switch back to the card, then try again.</p> : this.props.children }
}

export function GladiatorPreview({ id, title }: { id: string; title: string }) {
  const url = gladiatorModelUrl(id)
  if (!url) return <p>No miniature available for this gladiator.</p>
  return <><PreviewBoundary key={id}><div className="piece-preview" aria-label={`${title} interactive 3D miniature`}>
    <Canvas shadows camera={{ position: [1.25, .95, 2.2], fov: 32 }} dpr={[1, 1.5]}>
      <color attach="background" args={['#201c17']}/>
      <ambientLight intensity={.7}/>
      <directionalLight position={[-3, 5, 4]} intensity={2.5} castShadow shadow-mapSize={[1024, 1024]}/>
      <directionalLight position={[3, 2, -2]} intensity={1}/>
      <Suspense fallback={<Html center><span role="status">Loading miniature…</span></Html>}>
        <HeroEnvironment/><Miniature url={url}/>
      </Suspense>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.002, 0]} receiveShadow>
        <planeGeometry args={[200, 200]}/><meshStandardMaterial color="#28231d" roughness={1}/>
      </mesh>
      <OrbitControls target={[0, .48, 0]} minDistance={1.1} maxDistance={5} maxPolarAngle={Math.PI / 2 - .03} enablePan={false}/>
    </Canvas><span>Drag to rotate · Scroll to zoom</span>
  </div></PreviewBoundary><a className="component-download" href={url} download={`${id}.glb`}>Save 3D miniature (.glb) ↓</a></>
}

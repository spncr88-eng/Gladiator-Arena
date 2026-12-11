import { Component, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, useGLTF, useProgress } from '@react-three/drei'
import * as THREE from 'three'
import { PiecePreview } from './ComponentPieces'
import { HeroEnvironment } from './HeroBoard'
import { BY_ID } from './componentCatalog'
import { WOOD_DEFENSE_APPROVED } from './libraryReviewCandidates'

function ApprovedModel({ onReady }: { onReady?: () => void }) {
  const { scene } = useGLTF(WOOD_DEFENSE_APPROVED.modelUrl)
  const model = useMemo(() => {
    // Clone object transforms only; retain the original meshes and embedded PBR materials.
    const root = scene.clone(true)
    const bounds = new THREE.Box3().setFromObject(root)
    const center = bounds.getCenter(new THREE.Vector3())
    const scale = 2.3 / Math.max(...bounds.getSize(new THREE.Vector3()).toArray())
    const display = new THREE.Group()
    root.position.add(new THREE.Vector3(-center.x, -bounds.min.y, -center.z))
    display.add(root)
    display.scale.setScalar(scale)
    return display
  }, [scene])
  useEffect(() => { onReady?.() }, [onReady])
  return <primitive object={model} dispose={null}/>
}

function ApprovedLoading() {
  const { progress } = useProgress()
  return <span role="status" className="wood-review-loading">Loading approved 3D model… {Math.round(progress)}%</span>
}

class ReviewPreviewBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <p role="alert">The approved 3D preview could not load. You can still inspect its face sheet or download the GLB below.</p> : this.props.children
  }
}

export function WoodDefenseApprovedPreview() {
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  return <ReviewPreviewBoundary><div className="piece-preview wood-review-canvas" aria-label="Wood Defense Die — Approved interactive 3D preview">
    <Canvas frameloop="demand" camera={{ position: [2.5, 3.8, 4.7], fov: 35 }} dpr={[1, 1.5]}>
      <color attach="background" args={['#201c17']}/>
      <ambientLight intensity={.65}/>
      <directionalLight position={[-3, 7, 5]} intensity={3}/>
      <directionalLight position={[3, 2, -2]} intensity={1}/>
      <Suspense fallback={null}><HeroEnvironment/><ApprovedModel onReady={onReady}/></Suspense>
      <OrbitControls target={[0, 1.15, 0]} minDistance={3.5} maxDistance={12} minPolarAngle={.05} maxPolarAngle={Math.PI - .05} enablePan={false}/>
    </Canvas>
    {!ready&&<div className="wood-review-loading-overlay"><ApprovedLoading/></div>}
    <span>Drag to turn · Scroll to zoom · Rotate underneath to inspect all faces</span>
  </div></ReviewPreviewBoundary>
}

export function WoodDefenseComparison() {
  return <div className="wood-defense-comparison" aria-label="Approved and previous wooden Defense dice comparison">
    <article><span className="wood-review-badge">Previous approved · In game</span><h3>Wood defense · d8</h3><PiecePreview spec={BY_ID.wood}/></article>
    <article><span className="wood-review-badge approved">Current approved · Master Design Lab</span><h3>{WOOD_DEFENSE_APPROVED.title}</h3><WoodDefenseApprovedPreview/></article>
  </div>
}

import { useGLTF } from '@react-three/drei'
import { Component, useEffect, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import type { FloatingTrayParams } from './floatingTrayTypes'
import { createTripoMaterial, fitTripoGeometry, TRIPO_TRAY_URL } from './tripoTrayVisual'

/** A failed experimental asset must never take down the game or remove the tray. */
export class TripoTrayFallback extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error) { console.warn('Experimental tray unavailable; showing original.', error) }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export function TripoTrayShell({ params }: { params: FloatingTrayParams }) {
  const { scene } = useGLTF(TRIPO_TRAY_URL)
  const source = useMemo(() => {
    let found: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | undefined
    scene.traverse(object => {
      if ((object as THREE.Mesh).isMesh) found = object as typeof found
    })
    if (!found || Array.isArray(found.material) || !found.material.isMeshStandardMaterial)
      throw new Error('Unsupported experimental tray asset')
    return found
  }, [scene])
  const geometry = useMemo(() => fitTripoGeometry(source.geometry, params),
    // Visual fitting depends only on dimensions; changing team colors must not rebuild it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source, params.width, params.depth, params.floorThickness, params.wallHeight])
  const appearance = useMemo(() => createTripoMaterial(source.material), [source])
  useEffect(() => {
    appearance.setTeamGlow(params.glowColor, params.glowIntensity)
  }, [appearance, params.glowColor, params.glowIntensity])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => appearance.material.dispose(), [appearance])
  return <mesh name="Experimental Tripo visual shell" geometry={geometry} material={appearance.material}
    castShadow receiveShadow raycast={() => {}} dispose={null} />
}

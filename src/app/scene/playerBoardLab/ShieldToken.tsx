import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { APPROVED_ARMOR_FINISHES, defenseShieldArtwork } from './tanWoodDice'

const shieldImages = new Map<string, Promise<HTMLImageElement>>()

function loadShieldImage(url: string) {
  let pending = shieldImages.get(url)
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error(`Failed to load ${url}`))
      img.src = url
    })
    shieldImages.set(url, pending)
  }
  return pending
}

/**
 * Defense-track shield markers. Must NOT use Suspense/useTexture — that used to
 * bubble into the CharacterMats Suspense and blank the whole limestone board
 * (appear → disappear → remount hitch) when armor-*-shield-matched.png loaded.
 */
export function ShieldToken({id}: {id:string}) {
  const url = '/models/props/player-board-lab/hero/components/' + (id === 'wood' ? 'armor-shield-matched.png' : 'armor-bronze-shield-matched.png')
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    let cancelled = false
    void loadShieldImage(url).then(img => { if (!cancelled) setSource(img) })
    return () => { cancelled = true }
  }, [url])

  const map = useMemo(() => {
    if (!source) return null
    const texture = new THREE.CanvasTexture(defenseShieldArtwork(source, id, APPROVED_ARMOR_FINISHES[id]))
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 16
    return texture
  }, [source, id])
  const geometry = useMemo(() => {
    // Same silhouette and coordinates as the shield cropped from the approved dice artwork.
    const shape = new THREE.Shape(), x = (v: number) => v - 57, y = (v: number) => 61.5 - v
    shape.moveTo(x(57), y(3)); shape.quadraticCurveTo(x(38), y(18), x(5), y(17))
    shape.quadraticCurveTo(x(0), y(18), x(2), y(29)); shape.lineTo(x(4), y(63))
    shape.quadraticCurveTo(x(8), y(96), x(56), y(119)); shape.quadraticCurveTo(x(104), y(98), x(109), y(65))
    shape.lineTo(x(110), y(19)); shape.quadraticCurveTo(x(78), y(19), x(57), y(3)); shape.closePath()
    const g = new THREE.ExtrudeGeometry(shape, { depth: 23, bevelEnabled: false, curveSegments: 16 })
    const positions = g.getAttribute('position'), uv = g.getAttribute('uv')
    for (let i = 0; i < positions.count; i++) uv.setXY(i, (positions.getX(i) + 57) / 114, (positions.getY(i) + 61.5) / 123)
    g.scale(.0029, .0029, .0029)
    return g
  }, [])
  useEffect(() => () => { map?.dispose() }, [map])
  useEffect(() => () => geometry.dispose(), [geometry])
  if (!map) return null
  return <mesh name={id + '_shield_token'} geometry={geometry} position={[0, .003, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
    <meshStandardMaterial attach="material-0" map={map} transparent alphaTest={.1} roughness={.65}/>
    <meshStandardMaterial attach="material-1" color={id === 'wood' ? '#6b4b2e' : id === 'bronze' ? '#8d6035' : '#777a79'} roughness={.65}/>
  </mesh>
}

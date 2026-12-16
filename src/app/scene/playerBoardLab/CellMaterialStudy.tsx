import { useMemo } from 'react'
import * as THREE from 'three'
import { EnergyCell } from './ResourceChamber'
import { ENERGY_COLORS, glassLensMaterial, glassMaterial } from './energyCellMaterials'

/**
 * Isolated close-up: one active + one inactive energy cell under a glass lens.
 * Material quality gate before applying to full chambers.
 */
export function CellMaterialStudy({
  palette = ENERGY_COLORS.health,
}: {
  palette?: typeof ENERGY_COLORS.health
}) {
  const cellW = 0.55
  const cellH = 0.48
  const cellD = 0.48
  const gap = 0.85

  const glass = useMemo(() => glassMaterial(), [])
  const lens = useMemo(() => glassLensMaterial(), [])
  const bed = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#080a0e', roughness: 0.88, metalness: 0.06,
  }), [])
  const rail = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#1a1f26', roughness: 0.4, metalness: 0.6,
  }), [])
  const plaqueOn = useMemo(() => plaque('ACTIVE · INTERNAL CORE', palette.glow), [palette.glow])
  const plaqueOff = useMemo(() => plaque('INACTIVE · ENERGY OFF', '#8a9098'), [])

  return <group name="CellMaterialStudy">
    <mesh position={[0, -0.08, 0]} receiveShadow material={bed}>
      <boxGeometry args={[3.2, 0.12, 1.6]} />
    </mesh>
    <mesh position={[0, 0.02, 0]} castShadow receiveShadow material={rail}>
      <boxGeometry args={[2.6, 0.1, 1.05]} />
    </mesh>

    {/* Active cell */}
    <group position={[-gap / 2, 0.42, 0]}>
      <EnergyCell width={cellW} height={cellH} depth={cellD} color={palette.mid} palette={palette} active />
      <mesh position={[0, cellH * 0.55, 0]} material={lens}>
        <sphereGeometry args={[0.38, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
      </mesh>
      <mesh position={[0, 0.02, 0.62]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.1, 0.2]} />
        <meshBasicMaterial map={plaqueOn} transparent toneMapped={false} />
      </mesh>
    </group>

    {/* Inactive cell — same shell, energy off */}
    <group position={[gap / 2, 0.42, 0]}>
      <EnergyCell width={cellW} height={cellH} depth={cellD} color={palette.mid} palette={palette} active={false} />
      <mesh position={[0, cellH * 0.55, 0]} material={glass}>
        <sphereGeometry args={[0.38, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
      </mesh>
      <mesh position={[0, 0.02, 0.62]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.1, 0.2]} />
        <meshBasicMaterial map={plaqueOff} transparent toneMapped={false} />
      </mesh>
    </group>
  </group>
}

function plaque(text: string, ink: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, 768, 128)
  ctx.fillStyle = ink
  ctx.font = '700 42px "Segoe UI", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 384, 64)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.needsUpdate = true
  return map
}

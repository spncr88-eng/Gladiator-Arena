import { useMemo } from 'react'
import * as THREE from 'three'
import { ResourceChamber } from './ResourceChamber'
import { CRAFT } from './craftMaterials'
import { ENERGY_COLORS } from './energyCellMaterials'

export type VitalResource = {
  id: string
  label: string
  value: number
  max: number
  color: string
  icon: 'heart' | 'bolt' | 'star'
}

export type CraftVitalsDisplayProps = {
  resources: VitalResource[]
  width: number
  height: number
  /** Local Y of the panel face (top of housing). */
  faceY: number
  position?: [number, number, number]
  /**
   * Inspection scale — enlarges chamber thickness for the isolated study.
   * Board integration keeps the default; the vitals lab uses a larger factor.
   */
  chamberScale?: number
}

export const PREVIEW_VITALS: VitalResource[] = [
  { id: 'health', label: 'HEALTH', value: 10, max: 10, color: ENERGY_COLORS.health.mid, icon: 'heart' },
  { id: 'stamina', label: 'STAMINA', value: 4, max: 6, color: ENERGY_COLORS.stamina.mid, icon: 'bolt' },
  { id: 'focus', label: 'FOCUS', value: 3, max: 8, color: ENERGY_COLORS.focus.mid, icon: 'star' },
]

/** Alternate maxima to prove cells scale with max, not a hardcoded count. */
export const ALT_MAX_VITALS: VitalResource[] = [
  { id: 'health', label: 'HEALTH', value: 13, max: 13, color: ENERGY_COLORS.health.mid, icon: 'heart' },
  { id: 'stamina', label: 'STAMINA', value: 7, max: 10, color: ENERGY_COLORS.stamina.mid, icon: 'bolt' },
  { id: 'focus', label: 'FOCUS', value: 8, max: 8, color: ENERGY_COLORS.focus.mid, icon: 'star' },
]

export const ALT_MAX_VITALS_20: VitalResource[] = [
  { id: 'health', label: 'HEALTH', value: 16, max: 20, color: ENERGY_COLORS.health.mid, icon: 'heart' },
  { id: 'stamina', label: 'STAMINA', value: 6, max: 10, color: ENERGY_COLORS.stamina.mid, icon: 'bolt' },
  { id: 'focus', label: 'FOCUS', value: 2, max: 8, color: ENERGY_COLORS.focus.mid, icon: 'star' },
]

function paintIcon(ctx: CanvasRenderingContext2D, icon: VitalResource['icon'], x: number, y: number, size: number, color: string) {
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  if (icon === 'heart') {
    const s = size * 0.5
    ctx.beginPath()
    ctx.moveTo(x, y + s * 0.35)
    ctx.bezierCurveTo(x, y - s * 0.15, x - s * 1.05, y - s * 0.15, x - s * 1.05, y + s * 0.2)
    ctx.bezierCurveTo(x - s * 1.05, y + s * 0.6, x, y + s * 1.05, x, y + s * 1.25)
    ctx.bezierCurveTo(x, y + s * 1.05, x + s * 1.05, y + s * 0.6, x + s * 1.05, y + s * 0.2)
    ctx.bezierCurveTo(x + s * 1.05, y - s * 0.15, x, y - s * 0.15, x, y + s * 0.35)
    ctx.fill()
  } else if (icon === 'bolt') {
    ctx.beginPath()
    ctx.moveTo(x - size * 0.1, y - size * 0.6)
    ctx.lineTo(x + size * 0.35, y - size * 0.02)
    ctx.lineTo(x + size * 0.05, y - size * 0.02)
    ctx.lineTo(x + size * 0.22, y + size * 0.6)
    ctx.lineTo(x - size * 0.35, y + size * 0.02)
    ctx.lineTo(x - size * 0.05, y + size * 0.02)
    ctx.closePath()
    ctx.fill()
  } else {
    // 8-pointed star
    const outer = size * 0.55
    const inner = size * 0.22
    ctx.beginPath()
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI / 2
      const rr = i % 2 === 0 ? outer : inner
      const px = x + Math.cos(a) * rr
      const py = y + Math.sin(a) * rr
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
  }
}

/** Self-lit HUD: crisp white labels, prominent colored value (minimal white bloom). */
function paintRowHud(r: VitalResource): THREE.CanvasTexture {
  const px = 1536
  const py = 240
  const canvas = document.createElement('canvas')
  canvas.width = px
  canvas.height = py
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, px, py)

  paintIcon(ctx, r.icon, px * 0.075, py * 0.5, py * 0.7, r.color)

  // Crisp label — no soft white bloom
  ctx.font = `italic 800 ${Math.round(py * 0.46)}px "Segoe UI", system-ui, sans-serif`
  ctx.fillStyle = '#eef0f3'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(r.label, px * 0.16, py * 0.5)

  // Prominent value: large current, quieter max
  const valueStr = `${r.value}`
  const maxStr = ` / ${r.max}`
  ctx.textAlign = 'right'
  ctx.font = `800 ${Math.round(py * 0.78)}px "Segoe UI", system-ui, sans-serif`
  ctx.fillStyle = r.color
  ctx.shadowColor = r.color
  ctx.shadowBlur = 10
  const maxW = ctx.measureText(maxStr).width
  ctx.font = `600 ${Math.round(py * 0.42)}px "Segoe UI", system-ui, sans-serif`
  const maxWActual = ctx.measureText(maxStr).width
  ctx.font = `800 ${Math.round(py * 0.78)}px "Segoe UI", system-ui, sans-serif`
  ctx.fillText(valueStr, px * 0.96 - maxWActual, py * 0.52)
  ctx.shadowBlur = 0
  ctx.font = `600 ${Math.round(py * 0.42)}px "Segoe UI", system-ui, sans-serif`
  ctx.fillStyle = r.color
  ctx.globalAlpha = 0.75
  ctx.fillText(maxStr, px * 0.96, py * 0.55)
  ctx.globalAlpha = 1
  void maxW

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}

function VitalRow({
  resource, width, rowDepth, z, faceY, chamberScale,
}: {
  resource: VitalResource
  width: number
  rowDepth: number
  z: number
  faceY: number
  chamberScale: number
}) {
  const hud = useMemo(() => paintRowHud(resource), [resource])
  const accent = useMemo(() => new THREE.MeshStandardMaterial({
    color: resource.color,
    emissive: resource.color,
    emissiveIntensity: 0.4,
    roughness: 0.45,
    metalness: 0.15,
    toneMapped: false,
  }), [resource.color])
  const well = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#040506', roughness: 0.92, metalness: 0.04,
  }), [])

  const chamberH = Math.min(0.4 * chamberScale, rowDepth * 0.48)
  const chamberD = Math.min(0.36 * chamberScale, rowDepth * 0.4)
  const hudH = Math.max(0.3, rowDepth * 0.28)
  const contentW = width * 0.92
  const hudZ = -rowDepth * 0.32
  const chamberZ = rowDepth * 0.14
  const chamberCenterY = faceY + chamberH * 0.38

  // Thin electronic accent lines — not thick rectangular section borders
  const lineT = 0.008
  const lineW = width * 0.94
  const lineInset = rowDepth * 0.46

  return <group position={[0, 0, z]}>
    <mesh position={[0, faceY + 0.01, -lineInset]} material={accent}>
      <boxGeometry args={[lineW, 0.006, lineT]} />
    </mesh>
    <mesh position={[0, faceY + 0.01, lineInset]} material={accent}>
      <boxGeometry args={[lineW, 0.006, lineT]} />
    </mesh>
    <mesh position={[-lineW / 2, faceY + 0.01, 0]} material={accent}>
      <boxGeometry args={[lineT, 0.006, lineInset * 2]} />
    </mesh>
    <mesh position={[lineW / 2, faceY + 0.01, 0]} material={accent}>
      <boxGeometry args={[lineT, 0.006, lineInset * 2]} />
    </mesh>
    {/* HUD plaque — label band only */}
    <mesh position={[0, faceY + 0.012, hudZ]} material={well} receiveShadow>
      <boxGeometry args={[contentW + 0.06, 0.014, hudH + 0.06]} />
    </mesh>
    <mesh
      position={[0, faceY + 0.024, hudZ]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={5}
    >
      <planeGeometry args={[contentW, hudH]} />
      <meshBasicMaterial map={hud} transparent toneMapped={false} depthWrite={false} />
    </mesh>
    <ResourceChamber
      value={resource.value}
      max={resource.max}
      color={resource.color}
      width={contentW}
      height={chamberH}
      depth={chamberD}
      position={[0, chamberCenterY, chamberZ]}
    />
  </group>
}

/**
 * Digital vitals module: gunmetal housing + per-row HUD + chunky 3D energy chambers.
 * Self-illuminated; independent of arena lighting.
 */
export function CraftVitalsDisplay({
  resources,
  width,
  height,
  faceY,
  position = [0, 0, 0],
  chamberScale = 1,
}: CraftVitalsDisplayProps) {
  const rowPitch = height / resources.length
  const housing = useMemo(() => new THREE.MeshStandardMaterial({
    color: CRAFT.gunmetal, roughness: 0.42, metalness: 0.62,
  }), [])
  const bevel = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#2a3038', roughness: 0.38, metalness: 0.7,
  }), [])
  const recess = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#030406', roughness: 0.9, metalness: 0.06,
  }), [])

  const rim = 0.14
  return <group position={position} name="CraftVitalsDisplay">
    <mesh position={[0, faceY + 0.01, -(height / 2 + rim / 2)]} castShadow receiveShadow material={housing}>
      <boxGeometry args={[width + rim * 2, 0.06, rim]} />
    </mesh>
    <mesh position={[0, faceY + 0.01, height / 2 + rim / 2]} castShadow receiveShadow material={housing}>
      <boxGeometry args={[width + rim * 2, 0.06, rim]} />
    </mesh>
    <mesh position={[-(width / 2 + rim / 2), faceY + 0.01, 0]} castShadow receiveShadow material={housing}>
      <boxGeometry args={[rim, 0.06, height]} />
    </mesh>
    <mesh position={[width / 2 + rim / 2, faceY + 0.01, 0]} castShadow receiveShadow material={housing}>
      <boxGeometry args={[rim, 0.06, height]} />
    </mesh>
    <mesh position={[0, faceY + 0.03, -(height / 2 + rim / 2)]} material={bevel}>
      <boxGeometry args={[width + rim * 1.4, 0.02, rim * 0.55]} />
    </mesh>
    <mesh position={[0, faceY + 0.03, height / 2 + rim / 2]} material={bevel}>
      <boxGeometry args={[width + rim * 1.4, 0.02, rim * 0.55]} />
    </mesh>
    <mesh position={[0, faceY - 0.12, 0]} receiveShadow material={recess}>
      <boxGeometry args={[width * 0.98, 0.14, height * 0.98]} />
    </mesh>
    {resources.map((r, i) => {
      const z = -height / 2 + rowPitch * (i + 0.5)
      return (
        <VitalRow
          key={r.id}
          resource={r}
          width={width}
          rowDepth={rowPitch * 0.94}
          z={z}
          faceY={faceY}
          chamberScale={chamberScale}
        />
      )
    })}
  </group>
}

import * as THREE from 'three'

/** Saturated H1 palette — deep crimson / rich gold / violet (not pastel). */
export const ENERGY_COLORS = {
  health: {
    body: '#8e1218',
    mid: '#c41e28',
    core: '#ff6a5c',
    glow: '#e53935',
  },
  stamina: {
    body: '#a67a0a',
    mid: '#d4a017',
    core: '#ffe066',
    glow: '#f0b429',
  },
  focus: {
    body: '#5b21b6',
    mid: '#7c3aed',
    core: '#d8b4fe',
    glow: '#a855f7',
  },
} as const

export type EnergyPalette = (typeof ENERGY_COLORS)[keyof typeof ENERGY_COLORS]

/** Map a display hex to the closest H1 palette. */
export function paletteForColor(hex: string): EnergyPalette {
  const c = new THREE.Color(hex)
  const hsl = { h: 0, s: 0, l: 0 }
  c.getHSL(hsl)
  if (hsl.h < 0.08 || hsl.h > 0.92) return ENERGY_COLORS.health
  if (hsl.h > 0.08 && hsl.h < 0.2) return ENERGY_COLORS.stamina
  return ENERGY_COLORS.focus
}

/** Noisy plasma emissive map for active cell cores. */
export function paintPlasmaMap(mid: string, core: string, body: string): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size * 0.5, size * 0.45, size * 0.05, size * 0.5, size * 0.5, size * 0.55)
  g.addColorStop(0, core)
  g.addColorStop(0.35, mid)
  g.addColorStop(0.75, body)
  g.addColorStop(1, '#0a0608')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  // Internal energy filaments
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 18; i++) {
    const x0 = size * (0.2 + Math.random() * 0.6)
    const y0 = size * (0.2 + Math.random() * 0.6)
    const x1 = x0 + (Math.random() - 0.5) * size * 0.35
    const y1 = y0 + (Math.random() - 0.5) * size * 0.35
    ctx.strokeStyle = i % 3 === 0 ? core : mid
    ctx.globalAlpha = 0.18 + Math.random() * 0.22
    ctx.lineWidth = 1 + Math.random() * 2.5
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.quadraticCurveTo((x0 + x1) / 2 + (Math.random() - 0.5) * 12, (y0 + y1) / 2, x1, y1)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function glassMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: '#c8d4e4',
    metalness: 0,
    roughness: 0.05,
    transmission: 0.88,
    thickness: 0.12,
    ior: 1.5,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    reflectivity: 0.65,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    side: THREE.DoubleSide,
  })
}

export function glassLensMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: '#eef3f8',
    metalness: 0,
    roughness: 0.02,
    transmission: 0.92,
    thickness: 0.04,
    ior: 1.52,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    reflectivity: 0.8,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    side: THREE.DoubleSide,
  })
}

export function inactiveShellMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: '#1a1e26',
    metalness: 0.15,
    roughness: 0.28,
    transmission: 0.25,
    thickness: 0.05,
    transparent: true,
    opacity: 0.72,
    depthWrite: true,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
  })
}

export function activeShellMaterial(palette: EnergyPalette) {
  // Translucent tinted glass shell — plasma core shows through.
  return new THREE.MeshPhysicalMaterial({
    color: palette.body,
    emissive: palette.mid,
    emissiveIntensity: 0.12,
    metalness: 0.02,
    roughness: 0.18,
    transmission: 0.35,
    thickness: 0.06,
    transparent: true,
    opacity: 0.55,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    depthWrite: false,
    toneMapped: false,
  })
}

export function activeCoreMaterial(palette: EnergyPalette, map: THREE.Texture) {
  return new THREE.MeshStandardMaterial({
    color: palette.mid,
    map,
    emissive: palette.core,
    emissiveMap: map,
    emissiveIntensity: 2.1,
    roughness: 0.4,
    metalness: 0,
    toneMapped: false,
  })
}

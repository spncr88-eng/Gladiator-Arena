import * as THREE from 'three'
import { DEFAULT_FLOATING_TRAY } from '../../dice/floatingTray/floatingTrayTypes'

/** Shared craft language with the floating dice tray. */
export const CRAFT = {
  body: DEFAULT_FLOATING_TRAY.bodyColor,
  gunmetal: '#2a2e34',
  /** Raised frames / lips — reads lighter against the body. */
  frame: '#4a525e',
  recess: '#0a0c10',
  deck: '#1c1f24',
  lip: '#3a424c',
  glow: DEFAULT_FLOATING_TRAY.glowColor,
  bodyRoughness: DEFAULT_FLOATING_TRAY.bodyRoughness,
  bodyMetalness: DEFAULT_FLOATING_TRAY.bodyMetalness,
  floorRoughness: DEFAULT_FLOATING_TRAY.floorRoughness,
  glowIntensity: 0.85,
} as const

export function frameMaterial(color: string = CRAFT.frame) {
  return new THREE.MeshStandardMaterial({
    color, roughness: 0.42, metalness: 0.55,
  })
}

/** Subtle brushed-metal variation for raised gunmetal panels. */
export function brushedGunmetalMaterial(color: string = CRAFT.frame) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = color
  ctx.fillRect(0, 0, size, size)
  for (let y = 0; y < size; y++) {
    const shade = 120 + ((y * 17) % 40)
    ctx.fillStyle = `rgba(${shade},${shade + 4},${shade + 8},${0.04 + (y % 3) * 0.015})`
    ctx.fillRect(0, y, size, 1)
  }
  for (let i = 0; i < 80; i++) {
    const y = (i * 37) % size
    ctx.strokeStyle = `rgba(255,255,255,${0.03 + (i % 5) * 0.008})`
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(size, y + ((i % 3) - 1))
    ctx.stroke()
  }
  const map = new THREE.CanvasTexture(canvas)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(4, 4)
  map.anisotropy = 8
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({
    map, color, roughness: 0.48, metalness: 0.52,
  })
}

export function bodyMaterial(color = CRAFT.body) {
  return new THREE.MeshStandardMaterial({
    color, roughness: CRAFT.bodyRoughness, metalness: CRAFT.bodyMetalness,
  })
}

export function recessMaterial(color: string = CRAFT.recess) {
  return new THREE.MeshStandardMaterial({
    color, roughness: 0.92, metalness: 0.12,
  })
}

export function gunmetalMaterial() {
  return new THREE.MeshStandardMaterial({
    color: CRAFT.gunmetal, roughness: 0.48, metalness: 0.55,
  })
}

export function rimMaterial(intensity: number = CRAFT.glowIntensity) {
  return new THREE.MeshStandardMaterial({
    color: CRAFT.glow,
    emissive: CRAFT.glow,
    emissiveIntensity: 2.4 * intensity,
    roughness: 0.25,
    metalness: 0.1,
    toneMapped: false,
  })
}

export function softRimMaterial(intensity: number = CRAFT.glowIntensity) {
  return new THREE.MeshBasicMaterial({
    color: CRAFT.glow,
    transparent: true,
    opacity: 0.2 * intensity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
}

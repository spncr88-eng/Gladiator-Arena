import * as THREE from 'three'
import type { DieColor, FaceSymbol } from '../../../data'
import { drawCombatSymbol } from '../symbols/drawSymbol'
import { ensureFinesseGlyphs } from '../symbols/glyphImages'

// Begin loading reference-traced Finesse glyphs ASAP; bust cache when ready
void ensureFinesseGlyphs().then(() => {
  clearFaceTextureCache()
})

/** Higher-res for detailed Finesse / Mastery glyphs. */
function textureSize(color: DieColor): number {
  return color === 'blue' || color === 'green' ? 512 : 256
}

const BODY: Record<
  DieColor,
  { base: string; vein: string; highlight: string; paleVeins?: boolean }
> = {
  // LOCKED red palette — do not retune
  red: {
    base: '#6e1518',
    vein: '#3a0a0c',
    highlight: '#a82830',
  },
  // Rich sapphire with pale marble veining (matches Finesse reference)
  blue: {
    base: '#123f86',
    vein: '#b7d0ef',
    highlight: '#2f6db8',
    paleVeins: true,
  },
  // Polished black obsidian
  black: {
    base: '#121214',
    vein: '#3a3a42',
    highlight: '#6a6a72',
    paleVeins: true,
  },
  // Deep emerald / jade
  green: {
    base: '#0d4a32',
    vein: '#8ecfad',
    highlight: '#1f8a58',
    paleVeins: true,
  },
}

function paintMarble(
  ctx: CanvasRenderingContext2D,
  color: DieColor,
  size: number,
): void {
  const c = BODY[color]
  ctx.fillStyle = c.base
  ctx.fillRect(0, 0, size, size)

  // Soft radial polish — same treatment for both colors
  const polish = ctx.createRadialGradient(
    size * 0.35,
    size * 0.3,
    size * 0.05,
    size * 0.5,
    size * 0.5,
    size * 0.75,
  )
  polish.addColorStop(0, 'rgba(255,255,255,0.18)')
  polish.addColorStop(0.45, 'rgba(255,255,255,0.04)')
  polish.addColorStop(1, 'rgba(0,0,0,0.35)')
  ctx.fillStyle = polish
  ctx.fillRect(0, 0, size, size)

  if (c.paleVeins) {
    // Pale organic marble veins (blue only) — same rhythm as red, light ink
    ctx.globalAlpha = 0.32
    ctx.strokeStyle = c.vein
    ctx.lineWidth = Math.max(1.6, size / 160)
    for (let i = 0; i < 7; i++) {
      ctx.beginPath()
      const y0 = size * (0.1 + i * 0.12)
      ctx.moveTo(0, y0 + Math.sin(i) * (size * 0.03))
      ctx.bezierCurveTo(
        size * 0.3,
        y0 + size * 0.07,
        size * 0.6,
        y0 - size * 0.055,
        size,
        y0 + size * 0.04,
      )
      ctx.stroke()
    }
    ctx.globalAlpha = 0.14
    ctx.strokeStyle = c.highlight
    ctx.lineWidth = Math.max(1.1, size / 220)
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      const x0 = size * (0.15 + i * 0.2)
      ctx.moveTo(x0, 0)
      ctx.bezierCurveTo(
        x0 + size * 0.08,
        size * 0.4,
        x0 - size * 0.06,
        size * 0.7,
        x0 + size * 0.03,
        size,
      )
      ctx.stroke()
    }
  } else {
    // LOCKED red veining path
    ctx.globalAlpha = 0.35
    ctx.strokeStyle = c.vein
    ctx.lineWidth = 2
    for (let i = 0; i < 7; i++) {
      ctx.beginPath()
      const y0 = size * (0.1 + i * 0.12)
      ctx.moveTo(0, y0 + Math.sin(i) * 8)
      ctx.bezierCurveTo(
        size * 0.3,
        y0 + 18,
        size * 0.6,
        y0 - 14,
        size,
        y0 + 10,
      )
      ctx.stroke()
    }
    ctx.globalAlpha = 0.2
    ctx.strokeStyle = c.highlight
    ctx.lineWidth = 1.2
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      const x0 = size * (0.15 + i * 0.2)
      ctx.moveTo(x0, 0)
      ctx.bezierCurveTo(x0 + 20, size * 0.4, x0 - 16, size * 0.7, x0 + 8, size)
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 1

  // Engraved well
  const well = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.05,
    size / 2,
    size / 2,
    size * 0.2,
  )
  well.addColorStop(0, 'rgba(0,0,0,0.18)')
  well.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = well
  ctx.fillRect(0, 0, size, size)
}

const cache = new Map<string, THREE.CanvasTexture>()
/** Blue Finesse glyph refresh; red keys stay on prior art via locked drawers. */
const TEX_VERSION = 'v8-four-colors'

export function clearFaceTextureCache(): void {
  for (const tex of cache.values()) {
    tex.dispose()
  }
  cache.clear()
}

export function faceTexture(
  color: DieColor,
  symbol: FaceSymbol,
): THREE.CanvasTexture {
  const size = textureSize(color)
  const key = `${TEX_VERSION}:${color}:${symbol}:${size}`
  const hit = cache.get(key)
  if (hit) return hit

  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  paintMarble(ctx, color, size)
  drawCombatSymbol(ctx, symbol, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.needsUpdate = true
  cache.set(key, tex)
  return tex
}

export function edgeMaterial(color: DieColor): THREE.MeshStandardMaterial {
  const c = BODY[color]
  const glossy = color === 'black' || color === 'green' || color === 'blue'
  return new THREE.MeshStandardMaterial({
    color: c.base,
    roughness: glossy ? (color === 'black' ? 0.18 : 0.26) : 0.28,
    metalness: glossy ? (color === 'black' ? 0.35 : 0.24) : 0.22,
    flatShading: false,
  })
}

/** Rasterize a face for the preview sheet (same pipeline as 3D dice). */
export function renderFacePreview(
  color: DieColor,
  symbol: FaceSymbol,
  size = 256,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  paintMarble(ctx, color, size)
  drawCombatSymbol(ctx, symbol, size)
  return canvas
}

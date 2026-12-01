import * as THREE from 'three'
import type { DieColor, FaceSymbol } from '../../../data'
import { drawCombatSymbol } from '../symbols/drawSymbol'

const SIZE = 256

const BODY: Record<DieColor, { base: string; vein: string; highlight: string }> = {
  red: {
    base: '#6e1518',
    vein: '#3a0a0c',
    highlight: '#a82830',
  },
  blue: {
    base: '#153a72',
    vein: '#0a1e42',
    highlight: '#2a62b0',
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

  // Soft radial polish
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

  // Vein strokes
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
  ctx.globalAlpha = 1

  // Engraved well — matches UV triangle inradius (~0.22)
  const well = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.06,
    size / 2,
    size / 2,
    size * 0.22,
  )
  well.addColorStop(0, 'rgba(0,0,0,0.18)')
  well.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = well
  ctx.fillRect(0, 0, size, size)
}

const cache = new Map<string, THREE.CanvasTexture>()
/** Bump when glyph layout / UVs change so hot-reload picks up new art. */
const TEX_VERSION = 'v2-fit'

export function faceTexture(
  color: DieColor,
  symbol: FaceSymbol,
): THREE.CanvasTexture {
  const key = `${TEX_VERSION}:${color}:${symbol}`
  const hit = cache.get(key)
  if (hit) return hit

  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  paintMarble(ctx, color, SIZE)
  drawCombatSymbol(ctx, symbol, SIZE)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.needsUpdate = true
  cache.set(key, tex)
  return tex
}

export function edgeMaterial(color: DieColor): THREE.MeshStandardMaterial {
  const c = BODY[color]
  return new THREE.MeshStandardMaterial({
    color: c.base,
    roughness: 0.28,
    metalness: 0.22,
    flatShading: false,
  })
}

import * as THREE from 'three'
import { isArmorDieColor, type DieColor, type FaceSymbol } from '../../../data'
import { drawCombatSymbol } from '../symbols/drawSymbol'
import { ensureFinesseGlyphs } from '../symbols/glyphImages'

// Begin loading reference-traced Precision glyph ASAP; bust cache when ready
void ensureFinesseGlyphs().then(() => {
  clearFaceTextureCache()
})

/** Higher-res for detailed skill / mastery / armor glyphs. */
function textureSize(color: DieColor): number {
  return color === 'blue' || color === 'green' || isArmorDieColor(color)
    ? 512
    : 256
}

type BodySpec = {
  base: string
  vein: string
  highlight: string
  paleVeins?: boolean
  metallic?: boolean
  /** Face map / edge roughness override. */
  roughness?: number
  /** Face map / edge metalness override. */
  metalness?: number
}

/**
 * Defense visual tiers (rulebook Wood / Bronze / Iron / Steel).
 * Color ids stay bronze / silver / gold until gameplay renames tray wiring:
 *   bronze → Bronze
 *   silver → Iron
 *   gold   → Steel
 * Body tones match Design Lab APPROVED_ARMOR_FINISHES:
 * Dark walnut · Aged bronze · Polished black iron · Neutral brushed steel.
 * Color ids: wood · bronze · silver(=Iron) · gold(=Steel).
 */
const DEFENSE_BODY = {
  wood: {
    base: '#49301e',
    vein: '#6e4a2e',
    highlight: '#8a6340',
    paleVeins: true,
    metallic: false,
    roughness: 0.52,
    metalness: 0.08,
  },
  bronze: {
    base: '#59351d',
    vein: '#8a5a28',
    highlight: '#c49a5a',
    paleVeins: true,
    metallic: true,
    roughness: 0.3,
    metalness: 0.68,
  },
  iron: {
    base: '#151616',
    vein: '#3a3c3e',
    highlight: '#6a6e72',
    paleVeins: true,
    metallic: true,
    roughness: 0.22,
    metalness: 0.78,
  },
  steel: {
    base: '#5c5e60',
    vein: '#9a9ea2',
    highlight: '#c8ccd0',
    paleVeins: true,
    metallic: true,
    roughness: 0.34,
    metalness: 0.62,
  },
} as const satisfies Record<string, BodySpec>

const BODY: Record<DieColor, BodySpec> = {
  white: { base: '#eee7d9', vein: '#c4bda9', highlight: '#fff9ee' },
  // LOCKED red palette — do not retune
  red: {
    base: '#6e1518',
    vein: '#3a0a0c',
    highlight: '#a82830',
  },
  // Rich sapphire with pale marble veining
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
  wood: DEFENSE_BODY.wood,
  bronze: DEFENSE_BODY.bronze,
  // Color id `silver` rolls Iron — render as Iron
  silver: DEFENSE_BODY.iron,
  // Color id `gold` rolls Steel — render as Steel
  gold: DEFENSE_BODY.steel,
}

function paintMarble(
  ctx: CanvasRenderingContext2D,
  color: DieColor,
  size: number,
): void {
  const c = BODY[color]
  ctx.fillStyle = c.base
  ctx.fillRect(0, 0, size, size)

  const polish = ctx.createRadialGradient(
    size * 0.35,
    size * 0.3,
    size * 0.05,
    size * 0.5,
    size * 0.5,
    size * 0.75,
  )
  if (c.metallic) {
    polish.addColorStop(0, 'rgba(255,255,255,0.42)')
    polish.addColorStop(0.35, 'rgba(255,255,255,0.12)')
    polish.addColorStop(0.7, 'rgba(0,0,0,0.12)')
    polish.addColorStop(1, 'rgba(0,0,0,0.38)')
  } else {
    polish.addColorStop(0, 'rgba(255,255,255,0.18)')
    polish.addColorStop(0.45, 'rgba(255,255,255,0.04)')
    polish.addColorStop(1, 'rgba(0,0,0,0.35)')
  }
  ctx.fillStyle = polish
  ctx.fillRect(0, 0, size, size)

  if (c.paleVeins) {
    ctx.globalAlpha = c.metallic ? 0.22 : 0.32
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
    ctx.globalAlpha = c.metallic ? 0.18 : 0.14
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
const TEX_VERSION = 'v10-defense-tiers'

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

/** Face + edge PBR props for the shared octahedron set. */
export function dieSurfaceProps(color: DieColor): {
  roughness: number
  metalness: number
} {
  const c = BODY[color]
  if (c.metallic) {
    return {
      roughness: c.roughness ?? 0.24,
      metalness: c.metalness ?? 0.65,
    }
  }
  const glossy = color === 'black' || color === 'green' || color === 'blue'
  return {
    roughness:
      c.roughness ?? (glossy ? (color === 'black' ? 0.18 : 0.26) : 0.28),
    metalness:
      c.metalness ?? (glossy ? (color === 'black' ? 0.35 : 0.24) : 0.22),
  }
}

export function edgeMaterial(color: DieColor): THREE.MeshStandardMaterial {
  const c = BODY[color]
  const surface = dieSurfaceProps(color)
  return new THREE.MeshStandardMaterial({
    color: c.base,
    roughness: c.metallic
      ? Math.max(0.16, surface.roughness - 0.04)
      : surface.roughness,
    metalness: c.metallic
      ? Math.min(0.85, surface.metalness + 0.08)
      : surface.metalness,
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

import { CanvasTexture, SRGBColorSpace, LinearMipmapLinearFilter, LinearFilter } from 'three'
import { RESOURCE_IDS, formatValue, normalizeResource, type FocusColor, type Resources } from './resource'

export const ASSET_ROOT = '/models/props/digital-status/'
export const CROP = { x: 210, y: 26, width: 1120, height: 952 }
export const SCALE = 2
// Interior apertures measured in the supplied 1536 x 1024 reference artwork.
// The metallic housings remain in the original image outside these masks.
export const BARS = [
  { x: 563, y: 210, width: 693, height: 95 },
  { x: 563, y: 492, width: 693, height: 98 },
  { x: 563, y: 770, width: 693, height: 96 },
] as const

function canvas(width: number, height: number): HTMLCanvasElement {
  const result = document.createElement('canvas'); result.width = width; result.height = height
  return result
}
function context(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('The digital screen needs Canvas 2D support.')
  return ctx
}
function image(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const result = new Image()
    result.onload = () => resolve(result)
    result.onerror = () => reject(new Error(`Could not load reference artwork: ${url}`))
    result.src = url
  })
}

// Hue replacement is restricted to violet pixels. Gold laurels and white
// highlights retain their source pixels. Saturation/value are preserved.
function blueVariant(source: HTMLCanvasElement): HTMLCanvasElement {
  const result = canvas(source.width, source.height), ctx = context(result)
  ctx.drawImage(source, 0, 0)
  const pixels = ctx.getImageData(0, 0, result.width, result.height)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const r = pixels.data[i], g = pixels.data[i + 1], b = pixels.data[i + 2]
    if (b > g * 1.25 + 8 && b > r * .65 && r > g * 1.1) {
      const hi = Math.max(r, g, b), lo = Math.min(r, g, b)
      pixels.data[i] = lo
      pixels.data[i + 1] = lo + (hi - lo) * .45
      pixels.data[i + 2] = hi
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return result
}

export type Artwork = {
  base: HTMLCanvasElement
  blueBase: HTMLCanvasElement
  fills: HTMLCanvasElement[]
  blueFill: HTMLCanvasElement
}

export async function loadArtwork(): Promise<Artwork> {
  const [empty, full] = await Promise.all([image(ASSET_ROOT + 'zero.png'), image(ASSET_ROOT + 'full.png')])
  const base = canvas(1536, 1024), ctx = context(base)
  ctx.drawImage(empty, 0, 0)
  for (const bar of BARS) {
    // Erase the baked numbers AND every gray/colored pixel in the aperture.
    // Zero means black, including after a transition from a filled state.
    ctx.fillStyle = '#000'
    ctx.beginPath(); ctx.roundRect(bar.x, bar.y, bar.width, bar.height, bar.height / 2); ctx.fill()
  }
  const fills = BARS.map(bar => {
    const fill = canvas(bar.width, bar.height), f = context(fill)
    f.drawImage(full, bar.x, bar.y, bar.width, bar.height, 0, 0, bar.width, bar.height)
    // Separate illuminated art from the baked numeral glyphs. Preserve both
    // end caps; reconstruct only the text-covered center from a clean lit strip.
    // This is source-image sampling, not a generated gradient or a static state.
    f.drawImage(full, 650, bar.y, 112, bar.height, 205, 0, 290, bar.height)
    return fill
  })
  return { base, blueBase: blueVariant(base), fills, blueFill: blueVariant(fills[2]) }
}

export function createDisplay(width: number = CROP.width, height: number = CROP.height) {
  const surface = canvas(width * SCALE, height * SCALE)
  const texture = new CanvasTexture(surface)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 16
  return { surface, texture }
}
export type Display = ReturnType<typeof createDisplay>

export function drawDisplay(display: Display, art: Artwork, resources: Resources, fractions: number[], focus: FocusColor, glow: number) {
  const ctx = context(display.surface)
  ctx.setTransform(SCALE, 0, 0, SCALE, -CROP.x * SCALE, -CROP.y * SCALE)
  ctx.drawImage(focus === 'blue' ? art.blueBase : art.base, 0, 0)
  BARS.forEach((bar, i) => {
    const fraction = Math.max(0, Math.min(1, fractions[i]))
    if (fraction > 0) {
      ctx.save()
      ctx.beginPath(); ctx.roundRect(bar.x, bar.y, bar.width, bar.height, bar.height / 2); ctx.clip()
      // Clip the FULL-SIZE artwork at x + innerWidth * current / max.
      // No resizing, rounded moving cap, minimum sliver, or light in the empty area.
      ctx.beginPath(); ctx.rect(bar.x, bar.y, bar.width * fraction, bar.height); ctx.clip()
      const fill = i === 2 && focus === 'blue' ? art.blueFill : art.fills[i]
      ctx.drawImage(fill, bar.x, bar.y)
      if (glow > 0) {
        ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = Math.min(.25, Math.max(0, glow))
        ctx.drawImage(fill, bar.x, bar.y)
      }
      ctx.restore()
    }
    const value = normalizeResource(resources[RESOURCE_IDS[i]])
    const text = `${formatValue(value.current)} / ${formatValue(value.max)}`
    ctx.save()
    ctx.font = 'bold 88px "Times New Roman", Georgia, serif'
    const fontSize = Math.min(88, 88 * (bar.width - 40) / ctx.measureText(text).width)
    ctx.font = `bold ${fontSize}px "Times New Roman", Georgia, serif`
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
    const metrics = ctx.measureText(text)
    const y = bar.y + bar.height / 2 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
    ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = '#080604'
    ctx.shadowColor = '#000'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3
    ctx.strokeText(text, bar.x + bar.width / 2, y)
    ctx.fillStyle = '#fffdf5'; ctx.fillText(text, bar.x + bar.width / 2, y)
    ctx.restore()
  })
  display.texture.needsUpdate = true
}

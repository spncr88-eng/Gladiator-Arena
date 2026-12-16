import { BARS, SCALE, type Artwork, type Display } from './artwork'
import { RESOURCE_IDS, normalizeResource, formatValue, type FocusColor, type Resources } from './resource'

export const PORTRAIT = { width: 1120, height: 1514 }
const PANEL_COLOR = '#08090b'
const PANEL_RGB = [8, 9, 11] as const
const EMBLEMS = [[270, 102, 280, 267], [270, 389, 280, 260], [270, 667, 280, 264]] as const
const LABELS = [[580, 104, 346, 78], [585, 393, 382, 77], [585, 671, 292, 77]] as const
const HOUSINGS = [[548, 190, 729, 134], [548, 474, 729, 132], [548, 751, 729, 132]] as const

// The reference crops include dark leather behind their artwork. Remove that
// low-contrast texture as well as the repeated background tile, so rectangles
// around the labels/emblems cannot show through on the smooth charcoal screen.
function cleanArtwork(source: HTMLCanvasElement): HTMLCanvasElement {
  const result = document.createElement('canvas')
  result.width = source.width; result.height = source.height
  const ctx = result.getContext('2d')!
  ctx.drawImage(source, 0, 0)
  const pixels = ctx.getImageData(0, 0, result.width, result.height)
  const smooth = (value: number, low: number, high: number) => {
    const t = Math.max(0, Math.min(1, (value - low) / (high - low)))
    return t * t * (3 - 2 * t)
  }
  for (let i = 0; i < pixels.data.length; i += 4) {
    const r = pixels.data[i], g = pixels.data[i + 1], b = pixels.data[i + 2]
    const peak = Math.max(r, g, b), chroma = peak - Math.min(r, g, b)
    // Keep bright highlights and saturated gold/flame pixels. Feather the
    // dark artwork edges into the panel tint without a hard cutout or pale halo.
    const keep = Math.max(smooth(peak, 40, 72), smooth(chroma, 18, 38))
    pixels.data[i] = PANEL_RGB[0] + (r - PANEL_RGB[0]) * keep
    pixels.data[i + 1] = PANEL_RGB[1] + (g - PANEL_RGB[1]) * keep
    pixels.data[i + 2] = PANEL_RGB[2] + (b - PANEL_RGB[2]) * keep
  }
  ctx.putImageData(pixels, 0, 0)
  return result
}

// Reflow the approved artwork rather than stretching a landscape display into
// the board's portrait opening. Emblems, text and housings keep their aspect.
export function portraitBase(source: HTMLCanvasElement): HTMLCanvasElement {
  const artwork = cleanArtwork(source)
  const result = document.createElement('canvas')
  result.width = PORTRAIT.width * SCALE; result.height = PORTRAIT.height * SCALE
  const ctx = result.getContext('2d')!
  ctx.scale(SCALE, SCALE)
  ctx.fillStyle = PANEL_COLOR; ctx.fillRect(0, 0, PORTRAIT.width, PORTRAIT.height)
  EMBLEMS.forEach(([sx, sy, sw, sh], i) => {
    const y = 90 + i * 456
    const emblemHeight = sh * 240 / sw
    ctx.save()
    // The Focus crop touches the reference's outer frame at its lower corner.
    // Keep only the oval emblem footprint so that unrelated gold cannot leak in.
    ctx.beginPath(); ctx.ellipse(225, y + emblemHeight / 2, 120, emblemHeight / 2, 0, 0, Math.PI * 2); ctx.clip()
    ctx.drawImage(artwork, sx, sy, sw, sh, 105, y, 240, emblemHeight)
    ctx.restore()
    const [lx, ly, lw, lh] = LABELS[i]
    ctx.drawImage(artwork, lx, ly, lw, lh, 380, y + 64, lw * 1.3, lh * 1.3)
    const [hx, hy, hw, hh] = HOUSINGS[i]
    ctx.save()
    ctx.beginPath(); ctx.roundRect(90, y + 242, 940, hh * 940 / hw, hh * 470 / hw); ctx.clip()
    ctx.drawImage(artwork, hx, hy, hw, hh, 90, y + 242, 940, hh * 940 / hw)
    ctx.restore()
  })
  return result
}

export function portraitBars() {
  return BARS.map((bar, i) => {
    const [hx, hy, hw] = HOUSINGS[i], scale = 940 / hw
    return { x: 90 + (bar.x - hx) * scale, y: 332 + i * 456 + (bar.y - hy) * scale,
      width: bar.width * scale, height: bar.height * scale }
  })
}

export function drawPortrait(display: Display, art: Artwork, backgrounds: Record<FocusColor, HTMLCanvasElement>,
  resources: Resources, fractions: number[], focus: FocusColor, glow: number) {
  const ctx = display.surface.getContext('2d')!
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(backgrounds[focus], 0, 0)
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0)
  portraitBars().forEach((bar, i) => {
    const fraction = Math.max(0, Math.min(1, fractions[i]))
    ctx.save()
    ctx.beginPath(); ctx.roundRect(bar.x, bar.y, bar.width, bar.height, bar.height / 2); ctx.clip()
    ctx.fillStyle = '#000'; ctx.fillRect(bar.x, bar.y, bar.width, bar.height)
    if (fraction > 0) {
      ctx.save()
      ctx.beginPath(); ctx.rect(bar.x, bar.y, bar.width * fraction, bar.height); ctx.clip()
      const fill = i === 2 && focus === 'blue' ? art.blueFill : art.fills[i]
      ctx.drawImage(fill, bar.x, bar.y, bar.width, bar.height)
      if (glow > 0) {
        ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = Math.min(.25, Math.max(0, glow))
        ctx.drawImage(fill, bar.x, bar.y, bar.width, bar.height)
      }
      ctx.restore()
    }
    ctx.restore()
    // Numerals stay centered on the entire housing, independent of its fill.
    const value = normalizeResource(resources[RESOURCE_IDS[i]])
    const label = `${formatValue(value.current)} / ${formatValue(value.max)}`
    ctx.save()
    ctx.font = 'bold 112px "Times New Roman", Georgia, serif'
    const fontSize = Math.min(112, 112 * (bar.width - 48) / ctx.measureText(label).width)
    ctx.font = `bold ${fontSize}px "Times New Roman", Georgia, serif`
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
    const metrics = ctx.measureText(label)
    const y = bar.y + bar.height / 2 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
    ctx.strokeStyle = '#080604'; ctx.lineWidth = 6; ctx.lineJoin = 'round'
    ctx.shadowColor = '#000'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3
    ctx.strokeText(label, bar.x + bar.width / 2, y)
    ctx.fillStyle = '#fffdf5'; ctx.fillText(label, bar.x + bar.width / 2, y)
    ctx.restore()
  })
  display.texture.needsUpdate = true
}

import { applyHealthBadge } from './healthBadge'
/** Shared by game cards, standalone previews, and downloadable card renders. */
export function renderGladiatorCard(source: HTMLImageElement, id: string) {
  const canvas = document.createElement('canvas')
  canvas.width = source.naturalWidth || source.width
  canvas.height = source.naturalHeight || source.height
  canvas.getContext('2d')!.drawImage(source, 0, 0)
  applyStaminaBadgeColor(canvas, id, canvas.width, canvas.height)
  return canvas
}

/** Match the stamina resource color in the rendered card, retaining the original artwork. */
export function applyStaminaBadgeColor(canvas: HTMLCanvasElement, id: string, sourceWidth: number, sourceHeight: number) {
  applyHealthBadge(canvas, id, sourceWidth, sourceHeight)
  const ctx = canvas.getContext('2d')!
  const scale = Math.min(canvas.width / sourceWidth, canvas.height / sourceHeight)
  const offsetX = (canvas.width - sourceWidth * scale) / 2
  const offsetY = (canvas.height - sourceHeight * scale) / 2
  const centerX = sourceWidth * .5
  const centerY = id === 'livia' ? 1275 : 1240
  const halfWidth = sourceWidth * .076, halfHeight = 72
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const p = image.data
  for (let y = Math.floor(offsetY + (centerY - halfHeight) * scale); y < offsetY + (centerY + halfHeight) * scale; y++) {
    for (let x = Math.floor(offsetX + (centerX - halfWidth) * scale); x < offsetX + (centerX + halfWidth) * scale; x++) {
      const dx = Math.abs(((x - offsetX) / scale - centerX) / halfWidth)
      const dy = Math.abs(((y - offsetY) / scale - centerY) / halfHeight)
      // Stay inside the octagonal inset, clear of the metallic border and nearby stats.
      if (dx > 1 || dy > 1 || dx + dy > 1.55) continue
      const i = (y * canvas.width + x) * 4
      const r = p[i], g = p[i + 1], b = p[i + 2]
      const saturation = r > 0 ? (r - b) / r : 0
      if (r <= g || g <= b || saturation < .45) continue
      // Preserve luminance variation and cream numerals; shift orange pigment toward yellow.
      const amount = Math.min(1, (saturation - .45) / .2)
      p[i + 1] = Math.round(g + (b + (r - b) * .84 - g) * amount)
    }
  }
  ctx.putImageData(image, 0, 0)
}

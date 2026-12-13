import { gladiatorCardHealth } from '../../../data/gladiatorCardHealth'

/** Native-art coordinates; the compact portraits have a lower resource row. */
const CENTERS: Record<string, readonly [number, number]> = {
  varro: [234, 1238], decimus: [234, 1238], titus: [234, 1238], cassius: [234, 1238],
  livia: [224, 1273], felix: [218, 1293], brutus: [232, 1238], talon: [232, 1238],
}

/** Update the printed stat inside the original heart; never resize or redraw the card. */
export function applyHealthBadge(canvas: HTMLCanvasElement, id: string, sourceWidth: number, sourceHeight: number) {
  const center = CENTERS[id]
  if (!center) return
  const ctx = canvas.getContext('2d')!
  const scale = Math.min(canvas.width / sourceWidth, canvas.height / sourceHeight)
  const ox = (canvas.width - sourceWidth * scale) / 2, oy = (canvas.height - sourceHeight * scale) / 2
  const [cx, cy] = center
  const left = Math.round(ox + (cx - 46) * scale), right = Math.round(ox + (cx + 46) * scale)
  const top = Math.round(oy + (cy - 55) * scale), bottom = Math.round(oy + (cy + 54) * scale)
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
  // Continue the heart's red shading from either side across the old baked numeral.
  // This small interior patch leaves the gold border, highlights and surrounding art intact.
  for (let y = top; y <= bottom; y++) {
    const a = (y * canvas.width + left) * 4, b = (y * canvas.width + right) * 4
    for (let x = left + 1; x < right; x++) {
      const t = (x - left) / (right - left), i = (y * canvas.width + x) * 4
      const feather = Math.min(1, (x - left) / (4 * scale), (right - x) / (4 * scale), (y - top) / (4 * scale), (bottom - y) / (4 * scale))
      for (let c = 0; c < 3; c++) pixels.data[i+c] += ((1-t)*pixels.data[a+c]+t*pixels.data[b+c]-pixels.data[i+c])*feather
    }
  }
  ctx.putImageData(pixels, 0, 0)
  ctx.save()
  ctx.translate(ox + cx * scale, oy + (cy + 39) * scale)
  ctx.scale(scale, scale)
  ctx.font = 'bold 112px Georgia'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#6b290c'
  ctx.lineWidth = 2.5
  ctx.shadowColor = '#330b04'
  ctx.shadowBlur = 3
  ctx.shadowOffsetY = 3
  const label = String(gladiatorCardHealth(id))
  ctx.strokeText(label, 0, 0, 133)
  ctx.fillStyle = '#ffe1a3'
  ctx.fillText(label, 0, 0, 133)
  ctx.restore()
}

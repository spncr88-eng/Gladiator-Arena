/**
 * Armor dice glyphs — Roman scutum (Shield) and paired shields (Double Shield).
 */

const IVORY = '#e8dcc0'
const GOLD_DARK = '#a8883a'

function paint(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = IVORY
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 1.5
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
}

function fillStroke(ctx: CanvasRenderingContext2D) {
  paint(ctx)
  ctx.fill()
  ctx.stroke()
}

/** Single Roman curved scutum with boss. */
function drawScutum(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  s: number,
) {
  ctx.save()
  ctx.translate(ox, oy)
  ctx.scale(s, s)

  // Shield body (rounded rectangle / oval scutum)
  ctx.beginPath()
  ctx.moveTo(0, -28)
  ctx.bezierCurveTo(16, -28, 20, -16, 20, 0)
  ctx.bezierCurveTo(20, 16, 16, 28, 0, 28)
  ctx.bezierCurveTo(-16, 28, -20, 16, -20, 0)
  ctx.bezierCurveTo(-20, -16, -16, -28, 0, -28)
  ctx.closePath()
  fillStroke(ctx)

  // Rim inset
  ctx.beginPath()
  ctx.moveTo(0, -22)
  ctx.bezierCurveTo(12, -22, 14, -12, 14, 0)
  ctx.bezierCurveTo(14, 12, 12, 22, 0, 22)
  ctx.bezierCurveTo(-12, 22, -14, 12, -14, 0)
  ctx.bezierCurveTo(-14, -12, -12, -22, 0, -22)
  ctx.closePath()
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 1.6
  ctx.globalAlpha = 0.7
  ctx.stroke()
  ctx.globalAlpha = 1

  // Central boss
  ctx.beginPath()
  ctx.arc(0, 0, 6, 0, Math.PI * 2)
  fillStroke(ctx)

  // Vertical spine
  ctx.beginPath()
  ctx.moveTo(0, -18)
  ctx.lineTo(0, 18)
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 1.8
  ctx.globalAlpha = 0.65
  ctx.stroke()
  ctx.globalAlpha = 1

  ctx.restore()
}

export function drawShieldGlyph(
  ctx: CanvasRenderingContext2D,
  scale: number,
): void {
  ctx.save()
  ctx.scale(scale / 78, scale / 78)
  drawScutum(ctx, 0, 0, 1)
  ctx.restore()
}

export function drawDoubleShieldGlyph(
  ctx: CanvasRenderingContext2D,
  scale: number,
): void {
  ctx.save()
  ctx.scale(scale / 78, scale / 78)
  drawScutum(ctx, -14, -2, 0.72)
  drawScutum(ctx, 14, 2, 0.72)
  ctx.restore()
}

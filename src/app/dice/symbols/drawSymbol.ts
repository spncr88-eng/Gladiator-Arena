import type { FaceSymbol } from '../../../data'

const IVORY = '#e8dcc0'
const GOLD = '#d4b56a'
const GOLD_DARK = '#a8883a'

/** Draw antique-gold engraved symbol into a square canvas context. */
export function drawCombatSymbol(
  ctx: CanvasRenderingContext2D,
  symbol: FaceSymbol,
  size: number,
): void {
  const s = size
  ctx.save()
  ctx.translate(s / 2, s / 2)

  if (symbol === 'blank') {
    ctx.restore()
    return
  }

  if (symbol === 'hit') {
    drawGladius(ctx, s * 0.38, 0)
  } else if (symbol === 'doubleHit') {
    drawGladius(ctx, s * 0.28, -s * 0.14)
    drawGladius(ctx, s * 0.28, s * 0.14)
  } else if (symbol === 'critical') {
    drawBurst(ctx, s * 0.42)
    drawGladius(ctx, s * 0.32, 0)
  } else if (symbol === 'precision') {
    drawPrecision(ctx, s * 0.42)
  } else if (symbol === 'poise') {
    drawPoise(ctx, s * 0.4)
  } else if (symbol === 'hitPoise') {
    drawGladius(ctx, s * 0.26, -s * 0.12)
    ctx.save()
    ctx.translate(0, s * 0.2)
    ctx.scale(0.72, 0.72)
    drawPoise(ctx, s * 0.32)
    ctx.restore()
  }

  ctx.restore()
}

function strokeFill(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = IVORY
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 1.5
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.fill()
  ctx.stroke()
}

/** Roman gladius, diagonal up-right. */
function drawGladius(ctx: CanvasRenderingContext2D, scale: number, offsetX: number) {
  ctx.save()
  ctx.translate(offsetX, 0)
  ctx.rotate(-Math.PI / 4)
  ctx.scale(scale / 40, scale / 40)

  // Blade
  ctx.beginPath()
  ctx.moveTo(0, -36)
  ctx.lineTo(5, -8)
  ctx.lineTo(5, 10)
  ctx.lineTo(-5, 10)
  ctx.lineTo(-5, -8)
  ctx.closePath()
  strokeFill(ctx)

  // Crossguard
  ctx.beginPath()
  ctx.rect(-12, 10, 24, 4)
  strokeFill(ctx)

  // Grip
  ctx.beginPath()
  ctx.rect(-3.5, 14, 7, 14)
  strokeFill(ctx)

  // Pommel
  ctx.beginPath()
  ctx.arc(0, 30, 4.5, 0, Math.PI * 2)
  strokeFill(ctx)

  ctx.restore()
}

function drawBurst(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.save()
  ctx.scale(scale / 40, scale / 40)
  ctx.strokeStyle = GOLD
  ctx.fillStyle = 'rgba(212,181,106,0.25)'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const r1 = 18
    const r2 = 28 + (i % 2) * 4
    const x1 = Math.cos(a) * r1
    const y1 = Math.sin(a) * r1
    const x2 = Math.cos(a) * r2
    const y2 = Math.sin(a) * r2
    if (i === 0) ctx.moveTo(x2, y2)
    ctx.lineTo(x1, y1)
    ctx.lineTo(x2, y2)
  }
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

/** Clenched hand + dagger down-left, bracer, impact accents. */
function drawPrecision(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.save()
  ctx.scale(scale / 40, scale / 40)
  ctx.rotate((Math.PI * 5) / 6) // dagger points down-left when composed

  // Dagger blade
  ctx.beginPath()
  ctx.moveTo(0, -34)
  ctx.lineTo(4, -6)
  ctx.lineTo(4, 6)
  ctx.lineTo(-4, 6)
  ctx.lineTo(-4, -6)
  ctx.closePath()
  strokeFill(ctx)

  // Guard
  ctx.beginPath()
  ctx.rect(-9, 6, 18, 3)
  strokeFill(ctx)

  // Fist
  ctx.beginPath()
  ctx.ellipse(0, 16, 9, 8, 0, 0, Math.PI * 2)
  strokeFill(ctx)

  // Bracer
  ctx.beginPath()
  ctx.rect(-8, 22, 16, 10)
  strokeFill(ctx)
  ctx.beginPath()
  ctx.moveTo(-6, 25)
  ctx.lineTo(6, 25)
  ctx.moveTo(-6, 29)
  ctx.lineTo(6, 29)
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.restore()

  // Impact accents (screen space-ish around blade tip)
  ctx.save()
  ctx.fillStyle = GOLD
  const accents = [
    [-scale * 0.28, -scale * 0.22],
    [-scale * 0.38, -scale * 0.08],
    [-scale * 0.18, -scale * 0.32],
  ]
  for (const [x, y] of accents) {
    ctx.beginPath()
    ctx.arc(x, y, scale * 0.035, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/** Sandaled foot + curved directional arrow underneath. */
function drawPoise(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.save()
  ctx.scale(scale / 40, scale / 40)

  // Foot / sandal sole
  ctx.beginPath()
  ctx.moveTo(-16, 2)
  ctx.quadraticCurveTo(-18, -10, -6, -14)
  ctx.quadraticCurveTo(4, -16, 12, -8)
  ctx.quadraticCurveTo(16, -2, 14, 6)
  ctx.quadraticCurveTo(6, 10, -8, 8)
  ctx.closePath()
  strokeFill(ctx)

  // Straps
  ctx.beginPath()
  ctx.moveTo(-10, -2)
  ctx.lineTo(8, -4)
  ctx.moveTo(-8, 4)
  ctx.lineTo(6, 2)
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 1.8
  ctx.stroke()

  // Curved arrow under foot
  ctx.beginPath()
  ctx.arc(0, 18, 14, Math.PI * 0.15, Math.PI * 0.85, false)
  ctx.strokeStyle = IVORY
  ctx.lineWidth = 2.5
  ctx.stroke()
  // Arrow head
  ctx.beginPath()
  ctx.moveTo(10, 24)
  ctx.lineTo(16, 16)
  ctx.lineTo(6, 16)
  ctx.closePath()
  ctx.fillStyle = IVORY
  ctx.fill()

  ctx.restore()
}

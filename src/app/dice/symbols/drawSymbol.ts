import type { FaceSymbol } from '../../../data'

const IVORY = '#e8dcc0'
const GOLD = '#d4b56a'
const GOLD_DARK = '#a8883a'

/**
 * Draw antique-gold engraved symbol into a square canvas.
 * Face UVs are an equilateral triangle centered at (0.5, 0.5) with
 * inradius ≈ 0.22 of the texture — keep all glyph ink inside that disc.
 */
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

  // UV triangle inradius ≈ 0.23·s — keep all ink inside ~0.18·s
  const safe = s * 0.18

  if (symbol === 'hit') {
    drawGladius(ctx, safe * 1.7, 0)
  } else if (symbol === 'doubleHit') {
    // Smaller pair + tighter spacing so both stay inside the triangle
    drawGladius(ctx, safe * 1.15, -safe * 0.42)
    drawGladius(ctx, safe * 1.15, safe * 0.42)
  } else if (symbol === 'critical') {
    drawBurst(ctx, safe * 1.55)
    drawGladius(ctx, safe * 1.2, 0)
  } else if (symbol === 'precision') {
    drawPrecision(ctx, safe * 1.6)
  } else if (symbol === 'poise') {
    drawPoise(ctx, safe * 1.5)
  } else if (symbol === 'hitPoise') {
    ctx.save()
    ctx.translate(0, -safe * 0.32)
    drawGladius(ctx, safe * 1.05, 0)
    ctx.restore()
    ctx.save()
    ctx.translate(0, safe * 0.5)
    ctx.scale(0.75, 0.75)
    drawPoise(ctx, safe * 1.1)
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

/**
 * Roman gladius, diagonal up-right.
 * Local artwork fits roughly in a ±28 unit box before scaling.
 */
function drawGladius(
  ctx: CanvasRenderingContext2D,
  scale: number,
  offsetX: number,
) {
  ctx.save()
  ctx.translate(offsetX, 0)
  ctx.rotate(-Math.PI / 4)
  // Map local ±28 into ±scale so tip/pommel stay inside the face
  ctx.scale(scale / 56, scale / 56)

  // Blade
  ctx.beginPath()
  ctx.moveTo(0, -28)
  ctx.lineTo(4.5, -6)
  ctx.lineTo(4.5, 8)
  ctx.lineTo(-4.5, 8)
  ctx.lineTo(-4.5, -6)
  ctx.closePath()
  strokeFill(ctx)

  // Crossguard
  ctx.beginPath()
  ctx.rect(-10, 8, 20, 3.5)
  strokeFill(ctx)

  // Grip
  ctx.beginPath()
  ctx.rect(-3, 11.5, 6, 11)
  strokeFill(ctx)

  // Pommel
  ctx.beginPath()
  ctx.arc(0, 25, 3.8, 0, Math.PI * 2)
  strokeFill(ctx)

  ctx.restore()
}

function drawBurst(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.save()
  ctx.scale(scale / 56, scale / 56)
  ctx.strokeStyle = GOLD
  ctx.fillStyle = 'rgba(212,181,106,0.25)'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const r1 = 14
    const r2 = 22 + (i % 2) * 3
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
  ctx.scale(scale / 56, scale / 56)
  ctx.rotate((Math.PI * 5) / 6)

  // Dagger blade
  ctx.beginPath()
  ctx.moveTo(0, -26)
  ctx.lineTo(3.5, -5)
  ctx.lineTo(3.5, 5)
  ctx.lineTo(-3.5, 5)
  ctx.lineTo(-3.5, -5)
  ctx.closePath()
  strokeFill(ctx)

  // Guard
  ctx.beginPath()
  ctx.rect(-7.5, 5, 15, 2.5)
  strokeFill(ctx)

  // Fist
  ctx.beginPath()
  ctx.ellipse(0, 13, 7.5, 6.5, 0, 0, Math.PI * 2)
  strokeFill(ctx)

  // Bracer
  ctx.beginPath()
  ctx.rect(-6.5, 18, 13, 8)
  strokeFill(ctx)
  ctx.beginPath()
  ctx.moveTo(-5, 20.5)
  ctx.lineTo(5, 20.5)
  ctx.moveTo(-5, 23.5)
  ctx.lineTo(5, 23.5)
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.restore()

  // Impact accents near blade tip (keep inside safe disc)
  ctx.save()
  ctx.fillStyle = GOLD
  const accents = [
    [-scale * 0.22, -scale * 0.18],
    [-scale * 0.3, -scale * 0.06],
    [-scale * 0.14, -scale * 0.26],
  ]
  for (const [x, y] of accents) {
    ctx.beginPath()
    ctx.arc(x, y, scale * 0.03, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/** Sandaled foot + curved directional arrow underneath. */
function drawPoise(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.save()
  ctx.scale(scale / 56, scale / 56)

  // Foot / sandal sole
  ctx.beginPath()
  ctx.moveTo(-13, 1)
  ctx.quadraticCurveTo(-14.5, -8, -5, -11)
  ctx.quadraticCurveTo(3, -13, 10, -6)
  ctx.quadraticCurveTo(13, -1, 11, 5)
  ctx.quadraticCurveTo(5, 8, -6.5, 6.5)
  ctx.closePath()
  strokeFill(ctx)

  // Straps
  ctx.beginPath()
  ctx.moveTo(-8, -1.5)
  ctx.lineTo(6.5, -3)
  ctx.moveTo(-6.5, 3)
  ctx.lineTo(5, 1.5)
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 1.6
  ctx.stroke()

  // Curved arrow under foot
  ctx.beginPath()
  ctx.arc(0, 14, 11, Math.PI * 0.15, Math.PI * 0.85, false)
  ctx.strokeStyle = IVORY
  ctx.lineWidth = 2.2
  ctx.stroke()
  // Arrow head
  ctx.beginPath()
  ctx.moveTo(8, 19)
  ctx.lineTo(13, 12.5)
  ctx.lineTo(5, 12.5)
  ctx.closePath()
  ctx.fillStyle = IVORY
  ctx.fill()

  ctx.restore()
}

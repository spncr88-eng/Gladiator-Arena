/**
 * Finesse-only glyph drawers (Precision / Poise).
 * Hit / Critical stay locked in drawSymbol.ts for red-dice compatibility.
 *
 * Canvas space after translate(center): +x right, +y down.
 */

const IVORY = '#e8dcc0'
const GOLD_DARK = '#a8883a'

function paintIvory(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = IVORY
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 1.35
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
}

function fillStroke(ctx: CanvasRenderingContext2D) {
  paintIvory(ctx)
  ctx.fill()
  ctx.stroke()
}

/**
 * Precision — clenched fist + Roman dagger pointing down-left,
 * wrist bracers, three triangular strike accents.
 */
export function drawPrecisionGlyph(
  ctx: CanvasRenderingContext2D,
  scale: number,
): void {
  ctx.save()
  // Tip toward down-left; fist/bracer toward up-right
  ctx.rotate((128 * Math.PI) / 180)
  ctx.scale(scale / 78, scale / 78)

  paintIvory(ctx)

  // Blade (tip at local -Y → down-left after rotate)
  ctx.beginPath()
  ctx.moveTo(0, -38)
  ctx.lineTo(7, -10)
  ctx.lineTo(7, 4)
  ctx.lineTo(-7, 4)
  ctx.lineTo(-7, -10)
  ctx.closePath()
  fillStroke(ctx)

  // Fuller
  ctx.beginPath()
  ctx.moveTo(0, -34)
  ctx.lineTo(0, 2)
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 1.7
  ctx.globalAlpha = 0.65
  ctx.stroke()
  ctx.globalAlpha = 1

  // Guard
  ctx.beginPath()
  ctx.rect(-13, 4, 26, 5.5)
  fillStroke(ctx)

  // Grip under the fist
  ctx.beginPath()
  ctx.rect(-4.5, 9, 9, 10)
  fillStroke(ctx)

  // Pommel
  ctx.beginPath()
  ctx.arc(0, 22, 5, 0, Math.PI * 2)
  fillStroke(ctx)

  // === Fist (knuckles on +X side of grip) ===
  ctx.beginPath()
  // Back of hand / knuckles
  ctx.moveTo(5, 8)
  ctx.bezierCurveTo(16, 6, 20, 14, 18, 24)
  ctx.bezierCurveTo(16, 32, 8, 36, -2, 34)
  ctx.bezierCurveTo(-10, 32, -12, 24, -10, 16)
  ctx.bezierCurveTo(-8, 10, -2, 8, 5, 8)
  ctx.closePath()
  fillStroke(ctx)

  // Thumb curling over the top of the grip
  ctx.beginPath()
  ctx.moveTo(-6, 10)
  ctx.bezierCurveTo(-12, 4, -8, -2, 0, -1)
  ctx.bezierCurveTo(6, 0, 8, 6, 4, 10)
  ctx.bezierCurveTo(0, 12, -3, 12, -6, 10)
  ctx.closePath()
  fillStroke(ctx)

  // Finger segment cuts
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 2.1
  ctx.globalAlpha = 0.72
  for (const [y0, y1] of [
    [14, 13],
    [20, 19],
    [26, 25],
  ] as const) {
    ctx.beginPath()
    ctx.moveTo(-6, y0)
    ctx.quadraticCurveTo(4, y0 + 1, 14, y1)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  // Wrist bracer behind the fist (toward pommel / +Y)
  ctx.beginPath()
  ctx.moveTo(-9, 30)
  ctx.bezierCurveTo(-12, 38, -6, 46, 4, 48)
  ctx.bezierCurveTo(14, 50, 20, 44, 18, 36)
  ctx.bezierCurveTo(16, 30, 6, 28, -9, 30)
  ctx.closePath()
  fillStroke(ctx)

  // Bracer bands
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 2.3
  ctx.globalAlpha = 0.85
  ctx.beginPath()
  ctx.moveTo(-7, 36)
  ctx.quadraticCurveTo(4, 39, 15, 37)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-6, 42)
  ctx.quadraticCurveTo(5, 45, 14, 43)
  ctx.stroke()
  ctx.globalAlpha = 1

  ctx.restore()

  // Triangular strike accents near tip (face space, down-left of center)
  ctx.save()
  paintIvory(ctx)
  const sparks: [number, number, number][] = [
    [-scale * 0.34, scale * 0.02, -0.35],
    [-scale * 0.4, scale * 0.16, 0.1],
    [-scale * 0.26, scale * 0.22, 0.55],
  ]
  for (const [x, y, rot] of sparks) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.beginPath()
    ctx.moveTo(0, -scale * 0.06)
    ctx.lineTo(scale * 0.045, scale * 0.045)
    ctx.lineTo(-scale * 0.045, scale * 0.045)
    ctx.closePath()
    fillStroke(ctx)
    ctx.restore()
  }
  ctx.restore()
}

/**
 * Poise — left-facing Roman sandaled foot + thick curved arrow to the right.
 */
export function drawPoiseGlyph(
  ctx: CanvasRenderingContext2D,
  scale: number,
): void {
  ctx.save()
  ctx.scale(scale / 78, scale / 78)
  paintIvory(ctx)

  // Ankle / lower leg
  ctx.beginPath()
  ctx.moveTo(14, -22)
  ctx.bezierCurveTo(20, -28, 16, -36, 6, -38)
  ctx.bezierCurveTo(-4, -40, -10, -34, -8, -26)
  ctx.bezierCurveTo(-6, -20, 4, -18, 14, -22)
  ctx.closePath()
  fillStroke(ctx)

  // Foot silhouette pointing left (toes left, heel right)
  ctx.beginPath()
  ctx.moveTo(-6, -20)
  // Instep down to toes
  ctx.bezierCurveTo(-14, -18, -28, -14, -36, -8)
  ctx.bezierCurveTo(-40, -4, -38, 4, -32, 6)
  // Ball of foot → arch → heel bottom
  ctx.bezierCurveTo(-20, 10, -4, 12, 12, 8)
  ctx.bezierCurveTo(20, 6, 24, 0, 22, -8)
  // Heel back up to ankle
  ctx.bezierCurveTo(20, -14, 8, -18, -6, -20)
  ctx.closePath()
  fillStroke(ctx)

  // Thick sole plate
  ctx.beginPath()
  ctx.moveTo(-34, 4)
  ctx.bezierCurveTo(-36, 10, -28, 16, -14, 18)
  ctx.bezierCurveTo(2, 20, 16, 16, 22, 10)
  ctx.bezierCurveTo(14, 16, 0, 18, -14, 16)
  ctx.bezierCurveTo(-26, 14, -32, 10, -34, 4)
  ctx.closePath()
  fillStroke(ctx)

  // Sandal straps (engraved)
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 2.8
  ctx.lineCap = 'round'
  ctx.globalAlpha = 0.82
  const straps: [number, number, number, number][] = [
    [-30, -6, -8, -4],
    [-28, 0, -4, 2],
    [-24, 6, 2, 6],
    [-4, -16, 10, -6],
    [2, -24, 14, -10],
  ]
  for (const [x0, y0, x1, y1] of straps) {
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  // Broad curved arrow under foot (tail left → head right)
  ctx.beginPath()
  ctx.moveTo(-38, 20)
  ctx.bezierCurveTo(-16, 36, 12, 40, 28, 30)
  ctx.lineTo(32, 26)
  // Arrowhead
  ctx.lineTo(42, 34)
  ctx.lineTo(18, 42)
  ctx.lineTo(24, 34)
  ctx.bezierCurveTo(8, 42, -18, 38, -40, 26)
  ctx.closePath()
  fillStroke(ctx)

  ctx.restore()
}

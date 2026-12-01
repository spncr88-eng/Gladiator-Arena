/**
 * Blue Finesse skill glyphs — Recover / Kick / Sand / Instinct.
 * Precision stays on drawFinesse (existing dagger glyph).
 */

const IVORY = '#e8dcc0'
const GOLD_DARK = '#a8883a'

function paint(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = IVORY
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 1.4
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
}

function fillStroke(ctx: CanvasRenderingContext2D) {
  paint(ctx)
  ctx.fill()
  ctx.stroke()
}

/**
 * Recover — Roman oil lamp with a rising stamina flame / restorative mark.
 */
export function drawRecoverGlyph(
  ctx: CanvasRenderingContext2D,
  scale: number,
): void {
  ctx.save()
  ctx.scale(scale / 78, scale / 78)
  paint(ctx)

  // Lamp body
  ctx.beginPath()
  ctx.moveTo(-22, 8)
  ctx.bezierCurveTo(-24, -2, -14, -14, 0, -14)
  ctx.bezierCurveTo(14, -14, 24, -2, 18, 10)
  ctx.bezierCurveTo(14, 18, -14, 18, -22, 8)
  ctx.closePath()
  fillStroke(ctx)

  // Spout
  ctx.beginPath()
  ctx.moveTo(14, -4)
  ctx.bezierCurveTo(26, -8, 32, 0, 28, 8)
  ctx.bezierCurveTo(24, 4, 18, 2, 14, 2)
  ctx.closePath()
  fillStroke(ctx)

  // Handle
  ctx.beginPath()
  ctx.arc(-18, 0, 10, Math.PI * 0.15, Math.PI * 1.55, true)
  ctx.lineWidth = 3.2
  ctx.strokeStyle = IVORY
  ctx.stroke()
  ctx.lineWidth = 1.4
  ctx.strokeStyle = GOLD_DARK
  ctx.beginPath()
  ctx.arc(-18, 0, 10, Math.PI * 0.15, Math.PI * 1.55, true)
  ctx.stroke()

  // Rising restorative flame / plus spark
  ctx.beginPath()
  ctx.moveTo(0, -16)
  ctx.bezierCurveTo(6, -24, 4, -34, 0, -40)
  ctx.bezierCurveTo(-4, -34, -6, -24, 0, -16)
  ctx.closePath()
  fillStroke(ctx)

  // Small plus engraved in flame
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(0, -34)
  ctx.lineTo(0, -24)
  ctx.moveTo(-4, -29)
  ctx.lineTo(4, -29)
  ctx.stroke()

  ctx.restore()
}

/**
 * Kick — Roman sandaled foot thrusting forward (rightward).
 */
export function drawKickGlyph(
  ctx: CanvasRenderingContext2D,
  scale: number,
): void {
  ctx.save()
  ctx.scale(scale / 78, scale / 78)
  paint(ctx)

  // Lower leg coming from left
  ctx.beginPath()
  ctx.moveTo(-34, -8)
  ctx.bezierCurveTo(-28, -18, -16, -22, -6, -16)
  ctx.bezierCurveTo(-2, -12, -4, -4, -10, 0)
  ctx.bezierCurveTo(-18, 2, -30, 0, -34, -8)
  ctx.closePath()
  fillStroke(ctx)

  // Foot thrusting right
  ctx.beginPath()
  ctx.moveTo(-12, -14)
  ctx.bezierCurveTo(0, -20, 18, -18, 30, -8)
  ctx.bezierCurveTo(36, -2, 34, 8, 24, 12)
  ctx.bezierCurveTo(10, 16, -6, 14, -14, 6)
  ctx.bezierCurveTo(-18, 0, -16, -8, -12, -14)
  ctx.closePath()
  fillStroke(ctx)

  // Sole plate
  ctx.beginPath()
  ctx.moveTo(-10, 6)
  ctx.bezierCurveTo(4, 16, 20, 14, 28, 8)
  ctx.bezierCurveTo(22, 16, 6, 18, -8, 12)
  ctx.closePath()
  fillStroke(ctx)

  // Sandal straps
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 2.4
  ctx.globalAlpha = 0.85
  for (const [x0, y0, x1, y1] of [
    [-4, -10, 10, -6],
    [2, -2, 16, 2],
    [6, 6, 18, 6],
  ] as const) {
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  // Motion ticks ahead of toes
  ctx.strokeStyle = IVORY
  ctx.lineWidth = 2.6
  for (const [x, y] of [
    [34, -10],
    [38, -2],
    [34, 6],
  ] as const) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 8, y)
    ctx.stroke()
  }

  ctx.restore()
}

/**
 * Sand — foot kicking up a spray of sand.
 */
export function drawSandGlyph(
  ctx: CanvasRenderingContext2D,
  scale: number,
): void {
  ctx.save()
  ctx.scale(scale / 78, scale / 78)
  paint(ctx)

  // Foot angled up-right
  ctx.beginPath()
  ctx.moveTo(-28, 10)
  ctx.bezierCurveTo(-20, 0, -4, -8, 12, -6)
  ctx.bezierCurveTo(22, -4, 26, 4, 18, 12)
  ctx.bezierCurveTo(6, 18, -14, 18, -28, 10)
  ctx.closePath()
  fillStroke(ctx)

  // Ankle
  ctx.beginPath()
  ctx.ellipse(-22, 4, 8, 10, -0.4, 0, Math.PI * 2)
  fillStroke(ctx)

  // Sand spray arcs
  ctx.strokeStyle = IVORY
  ctx.fillStyle = IVORY
  ctx.lineWidth = 2
  const grains: [number, number, number][] = [
    [16, -14, 3.2],
    [24, -20, 2.6],
    [30, -12, 2.8],
    [22, -6, 2.2],
    [34, -22, 2.4],
    [28, -28, 2],
    [18, -24, 2.2],
    [36, -8, 2.4],
  ]
  for (const [x, y, r] of grains) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Spray trails
  ctx.globalAlpha = 0.75
  ctx.beginPath()
  ctx.moveTo(10, -4)
  ctx.quadraticCurveTo(22, -18, 32, -26)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(12, 0)
  ctx.quadraticCurveTo(26, -8, 38, -10)
  ctx.stroke()
  ctx.globalAlpha = 1

  ctx.restore()
}

/**
 * Instinct — gladiator helm crest / fighting spirit mark.
 */
export function drawInstinctGlyph(
  ctx: CanvasRenderingContext2D,
  scale: number,
): void {
  ctx.save()
  ctx.scale(scale / 78, scale / 78)
  paint(ctx)

  // Helm bowl
  ctx.beginPath()
  ctx.ellipse(0, 6, 22, 18, 0, Math.PI * 1.05, Math.PI * 1.95, true)
  ctx.quadraticCurveTo(24, 16, 12, 22)
  ctx.lineTo(-12, 22)
  ctx.quadraticCurveTo(-24, 16, -20, 4)
  ctx.closePath()
  fillStroke(ctx)

  // Cheek guards
  ctx.beginPath()
  ctx.moveTo(-18, 8)
  ctx.bezierCurveTo(-22, 14, -18, 26, -10, 28)
  ctx.lineTo(-8, 16)
  ctx.closePath()
  fillStroke(ctx)
  ctx.beginPath()
  ctx.moveTo(18, 8)
  ctx.bezierCurveTo(22, 14, 18, 26, 10, 28)
  ctx.lineTo(8, 16)
  ctx.closePath()
  fillStroke(ctx)

  // Crest plume
  ctx.beginPath()
  ctx.moveTo(-4, -8)
  ctx.bezierCurveTo(-8, -24, -2, -38, 0, -42)
  ctx.bezierCurveTo(2, -38, 8, -24, 4, -8)
  ctx.closePath()
  fillStroke(ctx)
  ctx.beginPath()
  ctx.moveTo(-2, -10)
  ctx.bezierCurveTo(0, -28, 10, -34, 14, -30)
  ctx.bezierCurveTo(8, -22, 4, -12, 0, -8)
  ctx.closePath()
  fillStroke(ctx)

  // Eye slit
  ctx.strokeStyle = GOLD_DARK
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(-12, 4)
  ctx.lineTo(12, 4)
  ctx.stroke()

  ctx.restore()
}

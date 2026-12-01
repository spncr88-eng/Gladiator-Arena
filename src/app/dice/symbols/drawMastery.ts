/**
 * Green Weapon Mastery glyphs — ivory engraved silhouettes matching the
 * emerald reference die (reroll / lock / commit / special / wild).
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

/** Small vertical gladius for composing mastery icons. */
function miniGladius(
  ctx: CanvasRenderingContext2D,
  scale: number,
  ox = 0,
  oy = 0,
) {
  ctx.save()
  ctx.translate(ox, oy)
  ctx.scale(scale / 40, scale / 40)
  ctx.beginPath()
  ctx.moveTo(0, -22)
  ctx.lineTo(3.5, -6)
  ctx.lineTo(3.5, 4)
  ctx.lineTo(-3.5, 4)
  ctx.lineTo(-3.5, -6)
  ctx.closePath()
  fillStroke(ctx)
  ctx.beginPath()
  ctx.rect(-7, 4, 14, 3)
  fillStroke(ctx)
  ctx.beginPath()
  ctx.rect(-2.5, 7, 5, 8)
  fillStroke(ctx)
  ctx.beginPath()
  ctx.arc(0, 17, 3, 0, Math.PI * 2)
  fillStroke(ctx)
  ctx.restore()
}

/** Reroll — circular arrows around a small Roman sword. */
export function drawRerollGlyph(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.save()
  ctx.scale(scale / 78, scale / 78)
  paint(ctx)

  // Twin curved arrows
  ctx.lineWidth = 3.2
  ctx.strokeStyle = IVORY
  // Top arc (arrowhead on right)
  ctx.beginPath()
  ctx.arc(0, 0, 26, Math.PI * 0.95, Math.PI * 1.85, false)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(22, -14)
  ctx.lineTo(30, -6)
  ctx.lineTo(18, -4)
  ctx.closePath()
  ctx.fillStyle = IVORY
  ctx.fill()

  // Bottom arc (arrowhead on left)
  ctx.beginPath()
  ctx.arc(0, 0, 26, Math.PI * -0.05, Math.PI * 0.85, false)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-22, 14)
  ctx.lineTo(-30, 6)
  ctx.lineTo(-18, 4)
  ctx.closePath()
  ctx.fill()

  miniGladius(ctx, 28, 0, 0)
  ctx.restore()
}

/** Lock — padlock inside a heater shield. */
export function drawLockGlyph(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.save()
  ctx.scale(scale / 78, scale / 78)
  paint(ctx)

  // Shield outline
  ctx.beginPath()
  ctx.moveTo(0, -30)
  ctx.lineTo(20, -24)
  ctx.lineTo(22, 2)
  ctx.quadraticCurveTo(18, 22, 0, 30)
  ctx.quadraticCurveTo(-18, 22, -22, 2)
  ctx.lineTo(-20, -24)
  ctx.closePath()
  ctx.lineWidth = 3
  ctx.strokeStyle = IVORY
  ctx.stroke()

  // Padlock body
  ctx.beginPath()
  ctx.rect(-9, -2, 18, 16)
  fillStroke(ctx)

  // Shackle
  ctx.beginPath()
  ctx.arc(0, -2, 8, Math.PI, 0, false)
  ctx.strokeStyle = IVORY
  ctx.lineWidth = 3.2
  ctx.stroke()

  // Keyhole
  ctx.beginPath()
  ctx.arc(0, 4, 2.2, 0, Math.PI * 2)
  ctx.fillStyle = GOLD_DARK
  ctx.fill()
  ctx.beginPath()
  ctx.rect(-1.2, 5, 2.4, 5)
  ctx.fill()

  ctx.restore()
}

/** Commit — Roman sword beside a lightning bolt. */
export function drawCommitGlyph(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.save()
  ctx.scale(scale / 78, scale / 78)
  miniGladius(ctx, 36, -12, 0)

  // Lightning bolt
  paint(ctx)
  ctx.beginPath()
  ctx.moveTo(8, -26)
  ctx.lineTo(18, -4)
  ctx.lineTo(12, -2)
  ctx.lineTo(22, 26)
  ctx.lineTo(6, 2)
  ctx.lineTo(12, 0)
  ctx.closePath()
  fillStroke(ctx)

  ctx.restore()
}

/** Special — vertical sword with laurel wreath. */
export function drawSpecialGlyph(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.save()
  ctx.scale(scale / 78, scale / 78)

  // Laurels
  paint(ctx)
  ctx.lineWidth = 2.6
  ctx.strokeStyle = IVORY
  for (const side of [-1, 1] as const) {
    ctx.beginPath()
    ctx.moveTo(side * 6, 18)
    ctx.quadraticCurveTo(side * 28, 8, side * 24, -18)
    ctx.stroke()
    for (let i = 0; i < 5; i++) {
      const t = i / 4
      const y = 16 - t * 32
      const x = side * (8 + t * 16)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(side * (0.6 - t * 0.35))
      ctx.beginPath()
      ctx.ellipse(0, 0, 5, 2.4, 0, 0, Math.PI * 2)
      ctx.fillStyle = IVORY
      ctx.fill()
      ctx.restore()
    }
  }

  miniGladius(ctx, 40, 0, -2)
  ctx.restore()
}

/** Wild — eight-pointed Roman compass rose (distinct from Critical burst). */
export function drawWildGlyph(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.save()
  ctx.scale(scale / 78, scale / 78)
  paint(ctx)

  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2
    const outer = i % 2 === 0 ? 28 : 16
    const x = Math.cos(a) * outer
    const y = Math.sin(a) * outer
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
    const a2 = a + Math.PI / 8
    const mid = 7
    ctx.lineTo(Math.cos(a2) * mid, Math.sin(a2) * mid)
  }
  ctx.closePath()
  fillStroke(ctx)

  // Center disc
  ctx.beginPath()
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2)
  ctx.fillStyle = GOLD_DARK
  ctx.fill()

  ctx.restore()
}

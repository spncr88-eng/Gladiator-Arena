import type { FaceSymbol } from '../../../data'
import {
  drawDoubleShieldGlyph,
  drawShieldGlyph,
} from './drawArmor'
import { drawPrecisionGlyph } from './drawFinesse'
import {
  drawCommitGlyph,
  drawLockGlyph,
  drawRerollGlyph,
  drawSpecialGlyph,
  drawWildGlyph,
} from './drawMastery'
import {
  drawInstinctGlyph,
  drawKickGlyph,
  drawRecoverGlyph,
  drawSandGlyph,
} from './drawSkill'
import { glyphImages } from './glyphImages'

const IVORY = '#e8dcc0'
const GOLD = '#d4b56a'
const GOLD_DARK = '#a8883a'

/**
 * Draw antique-gold engraved symbol into a square canvas.
 * Face UVs are an equilateral triangle centered at (0.5, 0.5).
 *
 * Hit / Double Hit / Critical use the locked gladius art shared with red dice.
 * Precision prefers reference-traced glyph bitmap when loaded.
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

  const safe = s * 0.18

  if (symbol === 'hit') {
    drawGladius(ctx, safe * 1.7, 0)
  } else if (symbol === 'doubleHit') {
    drawGladius(ctx, safe * 1.15, -safe * 0.42)
    drawGladius(ctx, safe * 1.15, safe * 0.42)
  } else if (symbol === 'critical') {
    drawBurst(ctx, safe * 1.55)
    drawGladius(ctx, safe * 1.2, 0)
  } else if (symbol === 'precision') {
    if (!stampGlyph(ctx, glyphImages.precision, safe * 3.15)) {
      drawPrecisionGlyph(ctx, safe * 2.35)
    }
  } else if (symbol === 'recover') {
    drawRecoverGlyph(ctx, safe * 2.35)
  } else if (symbol === 'kick') {
    drawKickGlyph(ctx, safe * 2.4)
  } else if (symbol === 'sand') {
    drawSandGlyph(ctx, safe * 2.4)
  } else if (symbol === 'instinct') {
    drawInstinctGlyph(ctx, safe * 2.4)
  } else if (symbol === 'reroll') {
    drawRerollGlyph(ctx, safe * 2.4)
  } else if (symbol === 'lock') {
    drawLockGlyph(ctx, safe * 2.35)
  } else if (symbol === 'commit') {
    drawCommitGlyph(ctx, safe * 2.4)
  } else if (symbol === 'special') {
    drawSpecialGlyph(ctx, safe * 2.4)
  } else if (symbol === 'wild') {
    drawWildGlyph(ctx, safe * 2.35)
  } else if (symbol === 'shield') {
    drawShieldGlyph(ctx, safe * 2.35)
  } else if (symbol === 'doubleShield') {
    drawDoubleShieldGlyph(ctx, safe * 2.4)
  }

  ctx.restore()
}

/** Stamp a transparent ivory glyph centered at the current origin. */
function stampGlyph(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  dim: number,
): boolean {
  if (!img || !img.complete || img.naturalWidth === 0) return false
  ctx.drawImage(img, -dim / 2, -dim / 2, dim, dim)
  return true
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
 * LOCKED — shared with red dice; do not restyle.
 */
function drawGladius(
  ctx: CanvasRenderingContext2D,
  scale: number,
  offsetX: number,
) {
  ctx.save()
  ctx.translate(offsetX, 0)
  ctx.rotate(-Math.PI / 4)
  ctx.scale(scale / 56, scale / 56)

  ctx.beginPath()
  ctx.moveTo(0, -28)
  ctx.lineTo(4.5, -6)
  ctx.lineTo(4.5, 8)
  ctx.lineTo(-4.5, 8)
  ctx.lineTo(-4.5, -6)
  ctx.closePath()
  strokeFill(ctx)

  ctx.beginPath()
  ctx.rect(-10, 8, 20, 3.5)
  strokeFill(ctx)

  ctx.beginPath()
  ctx.rect(-3, 11.5, 6, 11)
  strokeFill(ctx)

  ctx.beginPath()
  ctx.arc(0, 25, 3.8, 0, Math.PI * 2)
  strokeFill(ctx)

  ctx.restore()
}

/** LOCKED — shared with red critical. */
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

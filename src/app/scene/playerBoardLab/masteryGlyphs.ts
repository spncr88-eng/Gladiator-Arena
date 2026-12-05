import { drawCombatSymbol } from '../../dice/symbols/drawSymbol'
import { drawRerollMark, drawResourceMark } from './diceGlyphs'

/** Approved Mastery marks, in the same 512px safe area as the other dice. */
export function drawMasteryMark(ctx: CanvasRenderingContext2D, face: string) {
  if (face === 'Sword Reroll' || face === 'Dagger Reroll') {
    ctx.save(); ctx.translate(256, 256); ctx.scale(1.25, 1.25); ctx.translate(-256, -256)
    drawRerollMark(ctx)
    ctx.restore()
    if (face === 'Sword Reroll') {
      ctx.save(); ctx.translate(256, 256); ctx.scale(.65, .65); ctx.translate(-256, -256)
      drawCombatSymbol(ctx, 'hit', 512); ctx.restore()
    } else {
      // A short, broad triangular blade and compact grip distinguish the dagger.
      ctx.save(); ctx.translate(256, 256); ctx.rotate(-Math.PI / 4)
      ctx.fillStyle = '#e8dcc0'; ctx.strokeStyle = '#a8883a'; ctx.lineWidth = 2; ctx.lineJoin = 'round'
      const dagger = new Path2D('M 0 -40 L 13 8 L 5 13 L 5 17 L 18 17 L 18 23 L 5 23 L 5 39 L 8 42 L 8 47 L -8 47 L -8 42 L -5 39 L -5 23 L -18 23 L -18 17 L -5 17 L -5 13 L -13 8 Z')
      ctx.fill(dagger); ctx.stroke(dagger)
      ctx.beginPath(); ctx.moveTo(0, -31); ctx.lineTo(0, 10); ctx.stroke()
      ctx.restore()
    }
    return
  }
  if (face === 'Reroll') { drawRerollMark(ctx); return }
  if (face === 'Accuracy') { drawCombatSymbol(ctx, 'hit', 512); return }
  if (face === 'Focus +1') { drawResourceMark(ctx, 'thought', '+1'); return }
  if (face === 'Upgrade') {
    // Reuse the approved gladius silhouette, crossing two blades at the center.
    ctx.save(); ctx.translate(256, 256); ctx.scale(.82, .82); ctx.translate(-256, -256)
    drawCombatSymbol(ctx, 'hit', 512)
    ctx.translate(256, 256); ctx.rotate(Math.PI / 2); ctx.translate(-256, -256)
    drawCombatSymbol(ctx, 'hit', 512); ctx.restore(); return
  }
  ctx.save(); ctx.translate(256, 256)
  ctx.fillStyle = '#e8dcc0'; ctx.strokeStyle = '#a8883a'
  ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.lineCap = 'round'
  if (face === 'Lock') {
    // Ancient chest-lock plate: riveted bronze silhouette and a heavy curved hasp.
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 14
    ctx.beginPath(); ctx.moveTo(-31, -12); ctx.lineTo(-31, -39)
    ctx.bezierCurveTo(-31, -83, 31, -83, 31, -39); ctx.lineTo(31, -12); ctx.stroke()
    ctx.strokeStyle = '#a8883a'; ctx.lineWidth = 4
    const plate = new Path2D('M -47 -19 L 47 -19 L 54 -7 L 54 52 L 42 64 L -42 64 L -54 52 L -54 -7 Z')
    ctx.fill(plate); ctx.stroke(plate)
    ctx.fillStyle = '#675027'
    for (const x of [-37, 37]) for (const y of [-3, 46]) {
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill()
    }
    ctx.beginPath(); ctx.arc(0, 13, 10, 0, Math.PI * 2); ctx.fill()
    ctx.fill(new Path2D('M -5 18 L 5 18 L 8 39 L -8 39 Z'))
  } else if (face === 'Wild') {
    const crown = new Path2D('M -63 -42 L -31 -16 L 0 -59 L 31 -16 L 63 -42 L 48 37 L -48 37 Z')
    ctx.fill(crown); ctx.stroke(crown)
    ctx.fillRect(-47, 46, 94, 12)
    ctx.fillStyle = '#a8883a'
    for (const x of [-27, 0, 27]) { ctx.beginPath(); ctx.arc(x, 19, 4, 0, Math.PI * 2); ctx.fill() }
  }
  ctx.restore()
}

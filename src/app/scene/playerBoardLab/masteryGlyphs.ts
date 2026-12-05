import { drawCombatSymbol } from '../../dice/symbols/drawSymbol'
import { drawRerollMark, drawResourceMark } from './diceGlyphs'

/** Approved Mastery marks, in the same 512px safe area as the other dice. */
export function drawMasteryMark(ctx: CanvasRenderingContext2D, face: string) {
  if (face.startsWith('Sword Reroll') || face.startsWith('Dagger Reroll')) {
    ctx.save(); ctx.translate(256, 256); ctx.scale(1.25, 1.25); ctx.translate(-256, -256)
    if (face === 'Sword Reroll Gladius Gaps') {
      // Opposing breaks line up with the diagonal sword, leaving both ends clear.
      ctx.translate(256, 256)
      ctx.strokeStyle = '#f3ddb0'; ctx.fillStyle = '#f3ddb0'; ctx.lineWidth = 13; ctx.lineCap = 'round'
      for (const axis of [-3 * Math.PI / 4, Math.PI / 4]) {
        const end = axis + Math.PI - .46
        ctx.beginPath(); ctx.arc(0, 0, 55, axis + .38, end); ctx.stroke()
        ctx.save(); ctx.rotate(end); ctx.translate(55, 0)
        ctx.fill(new Path2D('M 0 9 L -13 -9 L 13 -9 Z')); ctx.restore()
      }
    } else drawRerollMark(ctx)
    ctx.restore()
    if (face === 'Sword Reroll') {
      ctx.save(); ctx.translate(256, 256)
      ctx.rotate(-Math.PI / 4); ctx.scale(.65, .78); ctx.rotate(Math.PI / 4); ctx.translate(-256, -256)
      drawCombatSymbol(ctx, 'hit', 512); ctx.restore()
    } else if (face.startsWith('Sword Reroll')) {
      ctx.save(); ctx.translate(256, 256); ctx.rotate(-Math.PI / 4)
      ctx.fillStyle = '#e8dcc0'; ctx.strokeStyle = '#a8883a'; ctx.lineWidth = 2; ctx.lineJoin = 'round'
      const gladius = face.startsWith('Sword Reroll Gladius')
      if (gladius) ctx.scale(1, face.endsWith('Gaps') ? 1.5 : 1.2)
      const outline = gladius
        ? 'M 0 -59 L 13 -36 Q 9 -16 12 8 L 7 14 L 7 18 L 16 18 Q 20 22 16 26 L 5 26 L 5 44 L 10 47 Q 14 55 0 57 Q -14 55 -10 47 L -5 44 L -5 26 L -16 26 Q -20 22 -16 18 L -7 18 L -7 14 L -12 8 Q -9 -16 -13 -36 Z'
        : 'M 0 -62 L 8 -43 L 6 12 L 22 16 L 22 22 L 5 19 L 4 43 L 9 49 L 0 57 L -9 49 L -4 43 L -5 19 L -22 22 L -22 16 L -6 12 L -8 -43 Z'
      const blade = new Path2D(outline); ctx.fill(blade); ctx.stroke(blade)
      ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(0, 10); ctx.stroke()
      ctx.restore()
    } else {
      // A short, broad triangular blade and compact grip distinguish the dagger.
      ctx.save(); ctx.translate(256, 256); ctx.rotate(-Math.PI / 4)
      ctx.fillStyle = '#e8dcc0'; ctx.strokeStyle = '#a8883a'; ctx.lineWidth = 2; ctx.lineJoin = 'round'
      const outlines: Record<string, string> = {
        'Dagger Reroll': 'M 0 -40 L 13 8 L 5 13 L 5 17 L 18 17 L 18 23 L 5 23 L 5 39 L 8 42 L 8 47 L -8 47 L -8 42 L -5 39 L -5 23 L -18 23 L -18 17 L -5 17 L -5 13 L -13 8 Z',
        'Dagger Reroll Slim': 'M 0 -49 L 6 8 L 4 15 L 16 15 L 16 21 L 4 21 L 4 39 L 7 43 L 0 49 L -7 43 L -4 39 L -4 21 L -16 21 L -16 15 L -4 15 L -6 8 Z',
        'Dagger Reroll Curved': 'M 22 -44 Q 5 -20 18 3 Q 20 12 5 17 L 17 17 L 17 23 L 5 23 L 5 39 L 8 43 L 6 48 L -7 48 L -9 43 L -5 39 L -5 23 L -18 23 L -18 17 L -8 17 Q -29 -9 22 -44 Z',
      }
      const dagger = new Path2D(outlines[face])
      ctx.fill(dagger); ctx.stroke(dagger)
      ctx.beginPath()
      if (face === 'Dagger Reroll Curved') { ctx.moveTo(16, -33); ctx.quadraticCurveTo(-11, -9, 0, 11) }
      else { ctx.moveTo(0, face === 'Dagger Reroll Slim' ? -38 : -31); ctx.lineTo(0, 10) }
      ctx.stroke()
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

import { drawCombatSymbol } from '../../dice/symbols/drawSymbol'
import { drawRerollMark, drawResourceMark } from './diceGlyphs'

/** Approved Mastery marks, in the same 512px safe area as the other dice. */
export function drawMasteryMark(ctx: CanvasRenderingContext2D, face: string) {
  if (face.startsWith('Weapon Reroll')) {
    ctx.save(); ctx.translate(256, 256); ctx.scale(1.25, 1.25); ctx.translate(-256, -256)
    drawSplitRefresh(ctx, /Axe|Hammer/.test(face)); ctx.restore()
    ctx.save(); ctx.translate(256, 256); ctx.rotate(-Math.PI / 4)
    ctx.fillStyle = '#e8dcc0'; ctx.strokeStyle = '#a8883a'; ctx.lineWidth = 2; ctx.lineJoin = 'round'
    if (face === 'Weapon Reroll Dagger Gaps') ctx.scale(1, 1.65)
    if (face === 'Weapon Reroll Axe Double Gaps') ctx.scale(.82, .8)
    const weapon = new Path2D(WEAPON_MASTERY_OUTLINES[face])
    ctx.fill(weapon); ctx.stroke(weapon)
    if (/Hammer|Axe/.test(face)) {
      // Engraved head divisions and wrapped grips remain readable in the close-up.
      ctx.lineWidth = 2
      ctx.beginPath()
      if (face.includes('Forged') || face.includes('Maul')) {
        for (const x of [-25, 25]) { ctx.moveTo(x, -92); ctx.lineTo(x, -65) }
      }
      for (const y of (face.includes('Axe Double') ? [28, 36, 44, 52] : [48, 56, 64, 72])) { ctx.moveTo(-5, y); ctx.lineTo(5, y - 3) }
      ctx.stroke()
    }
    if (face === 'Weapon Reroll Dagger Gaps') {
      ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(0, 10); ctx.stroke()
    }
    ctx.restore(); return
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

/** Refresh arrows shared by the approved weapon mastery family. */
function drawSplitRefresh(ctx: CanvasRenderingContext2D, wideHead: boolean) {
      // Opposing breaks line up with the diagonal sword, leaving both ends clear.
      ctx.translate(256, 256)
      ctx.strokeStyle = '#f3ddb0'; ctx.fillStyle = '#f3ddb0'; ctx.lineWidth = 13; ctx.lineCap = 'round'
      for (const axis of [-3 * Math.PI / 4, Math.PI / 4]) {
        const end = axis + Math.PI - (wideHead ? .85 : .46)
        ctx.beginPath(); ctx.arc(0, 0, 55, axis + (wideHead ? .77 : .38), end); ctx.stroke()
        ctx.save(); ctx.rotate(end); ctx.translate(55, 0)
        ctx.fill(new Path2D('M 0 9 L -13 -9 L 13 -9 Z')); ctx.restore()
      }
}

const WEAPON_MASTERY_OUTLINES: Record<string, string> = {
  'Weapon Reroll Hammer Forged Gaps': 'M -7 -101 L 7 -101 L 7 -96 L 28 -96 L 35 -89 L 35 -69 L 28 -62 L 7 -62 L 6 68 L 9 77 L 5 84 L -5 84 L -9 77 L -6 68 L -7 -62 L -28 -62 L -35 -69 L -35 -89 L -28 -96 L -7 -96 Z',
  'Weapon Reroll Hammer Pick Gaps': 'M -6 -100 L 6 -100 L 6 -93 L 18 -93 L 22 -98 L 35 -94 L 35 -64 L 22 -60 L 18 -66 L 6 -66 L 5 70 L 8 78 L 0 85 L -8 78 L -5 70 L -6 -67 Q -21 -70 -37 -54 Q -36 -80 -17 -89 L -6 -92 Z',
  'Weapon Reroll Hammer Maul Gaps': 'M -6 -100 L 6 -100 L 6 -95 L 27 -95 Q 37 -95 37 -82 L 37 -75 Q 37 -62 27 -62 L 7 -62 L 6 49 L 9 52 L 9 77 Q 0 88 -9 77 L -9 52 L -6 49 L -7 -62 L -27 -62 Q -37 -62 -37 -75 L -37 -82 Q -37 -95 -27 -95 L -6 -95 Z',
  'Weapon Reroll Axe Crescent Gaps': 'M -6 -103 L 6 -103 L 6 -93 Q 23 -91 34 -104 Q 50 -79 34 -54 Q 22 -67 6 -66 L 5 65 L 9 78 Q 1 86 -8 81 L -6 66 L -5 -72 L -19 -72 L -23 -78 L -19 -87 L -6 -87 Z',
  'Weapon Reroll Axe Bearded Gaps': 'M -6 -103 L 6 -103 L 6 -94 Q 20 -91 34 -102 Q 46 -79 35 -47 L 16 -54 L 22 -70 L 6 -72 Q 1 -8 6 54 L 12 77 Q 5 88 -6 83 Q -13 38 -8 -15 L -6 -76 L -19 -76 L -19 -88 L -6 -88 Z',
  'Weapon Reroll Axe Double Gaps': 'M -5 -90 L 5 -90 L 5 -79 Q 21 -73 33 -88 Q 47 -63 33 -38 Q 20 -54 5 -51 L 5 46 L 8 58 L 0 65 L -8 58 L -5 46 L -5 -51 Q -20 -54 -33 -38 Q -47 -63 -33 -88 Q -21 -73 -5 -79 Z',
  'Weapon Reroll Dagger Gaps': 'M 0 -49 L 6 8 L 4 15 L 16 15 L 16 21 L 4 21 L 4 39 L 7 43 L 0 49 L -7 43 L -4 39 L -4 21 L -16 21 L -16 15 L -4 15 L -6 8 Z',
  'Weapon Reroll Greatsword Gaps': 'M 0 -91 L 11 -65 L 9 27 L 27 31 L 27 38 L 5 35 L 5 70 L 10 77 L 0 86 L -10 77 L -5 70 L -5 35 L -27 38 L -27 31 L -9 27 L -11 -65 Z',
  'Weapon Reroll Spear Gaps': 'M 0 -92 L 15 -56 L 5 -41 L 4 81 L -4 81 L -5 -41 L -15 -56 Z',
}

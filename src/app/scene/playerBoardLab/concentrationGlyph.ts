/** Approved Classic bold engraving; shared by every Focus result. */
export function drawMindInterior(ctx: CanvasRenderingContext2D) {
  ctx.save()
  ctx.translate(-14, -32)
  ctx.scale(.91, .94)
  ctx.strokeStyle = '#234372'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 4.6
  ctx.stroke(new Path2D('M -34 8 C -40 0 -36 -13 -30 -18 C -27 -28 -13 -32 -3 -30 C 8 -34 23 -27 27 -20 C 38 -17 41 -5 35 3 C 35 13 20 19 9 15 C -1 21 -18 19 -25 15 C -30 16 -36 13 -34 8 Z'))
  ctx.stroke(new Path2D('M -29 15 C -39 20 -31 29 -23 28 Q -13 27 -14 19 M -12 19 Q -9 27 -4 31 L 2 31 Q -4 25 -3 20'))
  ctx.stroke(new Path2D('M -27 -17 C -20 -22 -13 -19 -15 -12 C -23 -10 -25 -3 -19 1 M -8 -26 C 1 -25 2 -17 -3 -13 C -10 -10 -9 -3 -2 0 M 11 -23 C 20 -21 23 -13 16 -10 C 8 -9 7 -2 13 2 M 29 -10 Q 22 -4 29 4 M -28 7 Q -20 11 -13 6 Q -5 3 0 10 M 5 10 Q 17 14 24 8'))
  ctx.lineWidth = 2.6
  ctx.stroke(new Path2D('M -30 21 Q -24 18 -19 21 M -28 25 Q -23 22 -19 24'))
  ctx.restore()
}

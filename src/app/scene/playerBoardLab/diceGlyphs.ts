/** Bold, engraved tabletop marks sized to the safe area of an octahedron face. */
export function drawDefenseMark(ctx: CanvasRenderingContext2D, double = false) {
  const shield = (x: number, scale: number) => {
    ctx.save(); ctx.translate(x, 256); ctx.scale(scale, scale)
    // A strong, open shield: shaped shoulders, a tapered point and a clean raised rim.
    const body = new Path2D('M -61 -65 L -40 -72 Q 0 -60 40 -72 L 61 -65 L 55 19 Q 49 49 0 82 Q -49 49 -55 19 Z')
    ctx.fillStyle='#e7d8b3';ctx.strokeStyle='#282b2e';ctx.lineWidth=8;ctx.lineJoin='round'
    ctx.fill(body);ctx.stroke(body)
    const inset = new Path2D('M -44 -48 Q 0 -39 44 -48 L 39 16 Q 35 35 0 61 Q -35 35 -39 16 Z')
    ctx.fillStyle='#30363b';ctx.fill(inset)
    ctx.restore()
  }
  if(double) { shield(215,.72); shield(292,.72) } else shield(256,1)
}

export function drawResourceMark(ctx: CanvasRenderingContext2D, kind: 'lungs' | 'thought', amount: string) {
  ctx.save(); ctx.translate(256,233)
  ctx.fillStyle='#f3ddb0'; ctx.strokeStyle='#173360'; ctx.lineWidth=5; ctx.lineJoin='round'
  if(kind==='lungs') {
    // Breath and staying power: paired lungs with a clear central airway.
    const left=new Path2D('M -17 -45 Q -35 -54 -51 -27 Q -71 1 -68 36 Q -65 56 -44 49 L -16 36 Q -8 30 -12 7 Z')
    const right=new Path2D('M 17 -45 Q 35 -54 51 -27 Q 71 1 68 36 Q 65 56 44 49 L 16 36 Q 8 30 12 7 Z')
    ctx.fill(left);ctx.stroke(left);ctx.fill(right);ctx.stroke(right)
    ctx.strokeStyle='#f3ddb0';ctx.lineWidth=13;ctx.lineCap='round'
    ctx.beginPath();ctx.moveTo(0,-66);ctx.lineTo(0,-12);ctx.moveTo(0,-20);ctx.lineTo(-28,4);ctx.moveTo(0,-20);ctx.lineTo(28,4);ctx.stroke()
    ctx.strokeStyle='#234372';ctx.lineWidth=5
    ctx.beginPath();ctx.moveTo(-28,4);ctx.lineTo(-44,23);ctx.moveTo(-28,4);ctx.lineTo(-45,-7);ctx.moveTo(28,4);ctx.lineTo(44,23);ctx.moveTo(28,4);ctx.lineTo(45,-7);ctx.stroke()
  } else {
    // Head in profile with a rounded, folded brain inside.
    const head=new Path2D('M -40 57 L -39 30 Q -70 7 -62 -30 Q -53 -68 -15 -69 Q 24 -72 37 -40 L 42 -19 L 59 2 Q 63 9 49 12 L 39 12 L 38 29 Q 37 43 12 42 L 12 57 Z')
    ctx.fill(head);ctx.stroke(head)
    ctx.strokeStyle='#234372';ctx.lineWidth=5;ctx.lineCap='round'
    const brain=new Path2D('M -18 -51 C -25 -62 -40 -56 -40 -46 C -53 -46 -54 -30 -45 -25 C -52 -12 -37 -5 -29 -12 C -23 -3 -15 -9 -16 -18 L -16 -43 Q -15 -49 -18 -51 M -8 -51 C -1 -60 12 -54 11 -44 C 25 -42 24 -28 16 -24 C 23 -11 9 -5 2 -12 C -5 -3 -12 -9 -11 -18 L -11 -43 Q -12 -49 -8 -51')
    ctx.stroke(brain)
    ctx.lineWidth=4
    ctx.stroke(new Path2D('M -39 -43 Q -27 -42 -30 -31 M -44 -25 Q -31 -29 -27 -20 M 10 -42 Q -1 -40 2 -30 M 15 -24 Q 3 -28 -1 -19'))


  }
  ctx.restore()
  ctx.fillStyle='#f3ddb0';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 44px Georgia'
  ctx.fillText(amount,256,321)
}

export function drawRerollMark(ctx: CanvasRenderingContext2D) {
  ctx.save();ctx.translate(256,256);ctx.strokeStyle='#f3ddb0';ctx.fillStyle='#f3ddb0';ctx.lineWidth=13;ctx.lineCap='round'
  ctx.beginPath();ctx.arc(0,0,55,Math.PI+.14,Math.PI*2-.35);ctx.stroke()
  ctx.fill(new Path2D('M 57 -5 L 31 -25 L 65 -34 Z'))
  ctx.beginPath();ctx.arc(0,0,55,.14,Math.PI-.35);ctx.stroke()
  ctx.fill(new Path2D('M -57 5 L -31 25 L -65 34 Z'))
  ctx.restore()
}

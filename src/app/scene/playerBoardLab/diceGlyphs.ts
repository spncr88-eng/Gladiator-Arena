import { drawMindInterior } from './concentrationStudy'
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

export function drawResourceMark(ctx: CanvasRenderingContext2D, kind: 'heart' | 'lungs' | 'thought', amount: string, thoughtVariant: string = 'engraved-classic-bold') {
  ctx.save(); ctx.translate(256,233)
  ctx.fillStyle='#f3ddb0'; ctx.strokeStyle='#173360'; ctx.lineWidth=5; ctx.lineJoin='round'
  if(kind==='heart') {
    ctx.fill(new Path2D('M 0 57 C -25 34 -69 5 -63 -27 C -57 -58 -19 -61 0 -31 C 19 -61 57 -58 63 -27 C 69 5 25 34 0 57 Z'))
    ctx.strokeStyle='#234372';ctx.lineWidth=7;ctx.lineCap='round'
    ctx.stroke(new Path2D('M -46 0 L -25 0 L -12 -20 L 3 27 L 15 -8 L 25 0 L 46 0'))
  } else if(kind==='lungs') {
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
    if(thoughtVariant) drawMindInterior(ctx,thoughtVariant)
    else {
    // Side-view cerebral silhouette with broad, readable grooves.
    const brain=new Path2D('M -43 -16 C -53 -20 -53 -32 -47 -37 C -51 -47 -42 -56 -33 -54 C -27 -64 -13 -62 -8 -57 C 3 -62 15 -55 16 -47 C 28 -43 26 -30 20 -26 C 24 -15 15 -7 5 -10 L -12 -6 C -24 0 -40 -4 -43 -16 Z')
    ctx.fillStyle='#234372';ctx.fill(brain)
    ctx.strokeStyle='#f3ddb0';ctx.lineWidth=4.5
    ctx.stroke(new Path2D('M -34 -47 C -25 -48 -21 -40 -27 -34 C -33 -28 -28 -20 -21 -20 M -9 -51 C -17 -42 -7 -39 0 -42 C 9 -45 14 -37 8 -31 M -42 -26 C -36 -29 -32 -22 -35 -15 M -7 -29 C -15 -24 -12 -15 -3 -16 L 10 -18'))
    }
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

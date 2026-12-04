/** Bold, engraved tabletop marks sized to the safe area of an octahedron face. */
export function drawDefenseMark(ctx: CanvasRenderingContext2D, double = false) {
  const shield = (x: number, scale: number) => {
    ctx.save(); ctx.translate(x, 256); ctx.scale(scale, scale)
    const body = new Path2D('M -58 -68 Q 0 -85 58 -68 L 53 26 Q 44 56 0 78 Q -44 56 -53 26 Z')
    ctx.fillStyle = '#f4e7bd'; ctx.strokeStyle = '#493522'; ctx.lineWidth = 9; ctx.lineJoin = 'round'
    ctx.fill(body); ctx.stroke(body)
    ctx.strokeStyle = '#aa7d3d'; ctx.lineWidth = 5
    ctx.stroke(new Path2D('M -42 -54 Q 0 -64 42 -54 L 38 23 Q 30 43 0 61 Q -30 43 -38 23 Z'))
    ctx.strokeStyle = '#72502b'; ctx.lineWidth = 6
    ctx.beginPath(); ctx.moveTo(0,-53); ctx.lineTo(0,54); ctx.stroke()
    // Symmetric Roman thunderbolts around the raised central boss.
    ctx.fillStyle='#926832'
    ctx.fill(new Path2D('M -29 -40 L -12 -17 L -25 -19 L -15 11 L -39 -15 L -26 -12 Z'))
    ctx.fill(new Path2D('M 29 -40 L 12 -17 L 25 -19 L 15 11 L 39 -15 L 26 -12 Z'))
    for(const x of [-31,31]) {ctx.beginPath();ctx.arc(x,-48,3,0,Math.PI*2);ctx.fill()}
    ctx.beginPath(); ctx.arc(0,0,14,0,Math.PI*2); ctx.fillStyle='#b68a48'; ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.arc(-4,-4,5,0,Math.PI*2); ctx.fillStyle='#fff2cf'; ctx.fill()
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
    const brain=new Path2D('M -42 -19 C -51 -29 -46 -41 -38 -42 C -39 -54 -24 -60 -17 -53 C -9 -62 4 -54 6 -46 C 19 -46 24 -32 16 -24 C 22 -14 10 -4 1 -9 C -8 0 -19 -5 -23 -10 C -35 -3 -46 -9 -42 -19 Z')
    ctx.stroke(brain)
    ctx.stroke(new Path2D('M -17 -51 Q -25 -38 -17 -31 Q -8 -24 -16 -11 M -38 -41 Q -25 -43 -29 -31 M -42 -22 Q -32 -28 -26 -20 M 5 -44 Q -5 -42 -1 -33 M 15 -26 Q 2 -31 -3 -20'))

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

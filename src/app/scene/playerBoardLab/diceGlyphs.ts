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
    ctx.beginPath(); ctx.moveTo(0,-53); ctx.lineTo(0,54); ctx.moveTo(-37,0); ctx.lineTo(37,0); ctx.stroke()
    ctx.beginPath(); ctx.arc(0,0,14,0,Math.PI*2); ctx.fillStyle='#b68a48'; ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.arc(-4,-4,5,0,Math.PI*2); ctx.fillStyle='#fff2cf'; ctx.fill()
    ctx.restore()
  }
  if(double) { shield(215,.72); shield(292,.72) } else shield(256,1)
}

export function drawResourceMark(ctx: CanvasRenderingContext2D, kind: 'muscle' | 'thought', amount: string) {
  ctx.save(); ctx.translate(256,233)
  ctx.fillStyle='#f3ddb0'; ctx.strokeStyle='#173360'; ctx.lineWidth=5; ctx.lineJoin='round'
  if(kind==='muscle') {
    // Clenched fist, upright forearm, rounded elbow and raised biceps.
    const arm=new Path2D('M -81 24 Q -72 -19 -44 -23 Q -17 -29 -3 -6 L 20 5 L 39 -38 L 22 -49 L 25 -68 Q 29 -78 38 -74 L 48 -70 L 56 -74 L 74 -62 Q 82 -56 77 -44 L 69 -31 L 66 25 Q 64 48 36 54 L -18 56 Q -53 53 -81 40 Z')
    ctx.fill(arm);ctx.stroke(arm)
    ctx.beginPath();ctx.moveTo(-53,12);ctx.bezierCurveTo(-38,-4,-18,3,-11,20);ctx.moveTo(22,5);ctx.quadraticCurveTo(35,18,42,13);ctx.moveTo(35,-56);ctx.lineTo(50,-47);ctx.moveTo(48,-64);ctx.lineTo(61,-54);ctx.stroke()
  } else {
    // Head in profile with an open, three-node thought motif.
    const head=new Path2D('M -40 57 L -39 30 Q -70 7 -62 -30 Q -53 -68 -15 -69 Q 24 -72 37 -40 L 42 -19 L 59 2 Q 63 9 49 12 L 39 12 L 38 29 Q 37 43 12 42 L 12 57 Z')
    ctx.fill(head);ctx.stroke(head)
    ctx.strokeStyle='#234372';ctx.lineWidth=7;ctx.lineCap='round'
    ctx.beginPath();ctx.moveTo(-34,-27);ctx.lineTo(-8,-42);ctx.lineTo(10,-18);ctx.lineTo(-17,0);ctx.lineTo(-34,-27);ctx.stroke()
    for(const [x,y] of [[-34,-27],[-8,-42],[10,-18],[-17,0]]) {ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fillStyle='#234372';ctx.fill()}
  }
  ctx.restore()
  ctx.fillStyle='#f3ddb0';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 44px Georgia'
  ctx.fillText(amount,256,321)
}

/** Sculpted metal studies, isolated from the approved board's defense glyph. */
export const SHIELD_IDEAS = [
  {name:'Legion thunder',description:'A curved Roman scutum with raised lightning wings and a central iron boss.'},
  {name:'Spartan bronze',description:'A dished hoplite shield with a broad hammered rim and a sculpted lambda.'},
  {name:'Lion guard',description:'A scalloped arena shield with a bold lion-mask relief.'},
  {name:'Imperial eagle',description:'An oval shield with a raised, spread-wing eagle and riveted bronze edging.'},
  {name:'Solar aegis',description:'A round shield with a fluted sunburst surrounding a polished central dome.'},
  {name:'Iron bulwark',description:'An angular iron shield with heavy reinforcing ribs and a bronze diamond boss.'},
] as const

export function drawShieldIdea(ctx:CanvasRenderingContext2D,name:string) {
  ctx.save();ctx.translate(256,256);ctx.lineJoin='round';ctx.lineCap='round'
  const metal=(dark=false)=>{
    const g=ctx.createLinearGradient(-65,-80,65,85)
    for(const [p,c] of (dark?[[0,'#bfc8cb'],[.22,'#707c84'],[.46,'#38424a'],[.65,'#8c979c'],[1,'#252c32']]:[[0,'#fff0b3'],[.2,'#d7ac60'],[.45,'#89602e'],[.62,'#e6be72'],[1,'#674421']]) as [number,string][])g.addColorStop(p,c)
    return g
  }
  const relief=(path:Path2D,dark=false)=>{
    ctx.save();ctx.shadowColor='#090a0be0';ctx.shadowBlur=3;ctx.shadowOffsetY=3
    ctx.fillStyle=metal(dark);ctx.fill(path);ctx.shadowColor='transparent';ctx.strokeStyle=dark?'#b9c3c5':'#f2d396';ctx.lineWidth=1.4;ctx.stroke(path);ctx.restore()
  }
  const path=(s:string)=>new Path2D(s)
  const circle=(x:number,y:number,r:number)=>{const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);return p}
  const rivet=(x:number,y:number)=>relief(circle(x,y,3))
  const body=(p:Path2D,dark=false)=>{
    ctx.save();ctx.shadowColor='#000b';ctx.shadowBlur=6;ctx.shadowOffsetY=4;ctx.fillStyle=metal(dark);ctx.fill(p);ctx.restore()
    ctx.lineWidth=3;ctx.strokeStyle='#171a1b';ctx.stroke(p)
    ctx.save();ctx.scale(.84,.84);ctx.fillStyle=dark?'#252d34':'#362d22';ctx.fill(p);ctx.lineWidth=2;ctx.strokeStyle=dark?'#89969d':'#ebcb8b';ctx.stroke(p);ctx.restore()
    ctx.save();ctx.clip(p)
    // Fine deterministic hammer marks give the rim a worked-metal surface.
    for(let i=0;i<180;i++){ctx.fillStyle=i%2?'#fff5cf18':'#00000018';ctx.fillRect((i*37)%160-80,(i*71)%180-90,1.5,1.5)}ctx.restore()
  }
  if(name==='Legion thunder') {
    body(path('M -55 -73 Q 0 -87 55 -73 L 55 65 Q 0 82 -55 65 Z'))
    for(const side of [-1,1]){ctx.save();ctx.scale(side,1)
      relief(path('M 9 -11 L 39 -49 L 29 -16 L 44 -24 L 25 8 L 39 1 L 14 36 L 19 10 L 6 17 L 15 -12 Z'))
      ctx.restore()}
    relief(path('M -7 -64 L 7 -64 L 7 61 L -7 61 Z'))
    relief(circle(0,-1,18),true);relief(circle(-3,-5,9))
    for(const x of [-48,48])for(const y of [-65,57])rivet(x,y)
  } else if(name==='Spartan bronze') {
    body(circle(0,0,76))
    ctx.save();ctx.lineWidth=4;ctx.strokeStyle='#ad7c3e';ctx.stroke(circle(0,0,67));ctx.restore()
    relief(path('M -40 36 L -9 -40 L 9 -40 L 40 36 L 21 36 L 0 -17 L -21 36 Z'))
    for(let i=0;i<12;i++){const a=i*Math.PI/6;rivet(Math.cos(a)*69,Math.sin(a)*69)}
  } else if(name==='Lion guard') {
    body(path('M -61 -67 Q -30 -57 0 -80 Q 30 -57 61 -67 L 54 18 Q 40 60 0 82 Q -40 60 -54 18 Z'))
    const mane=new Path2D();for(let i=0;i<24;i++){const a=i*Math.PI/12-Math.PI/2,r=i%2?38:48;const x=Math.cos(a)*r,y=Math.sin(a)*r+2;if(i)mane.lineTo(x,y);else mane.moveTo(x,y)}mane.closePath();relief(mane)
    relief(path('M -29 -23 Q -38 -43 -19 -34 Q 0 -44 19 -34 Q 38 -43 29 -23 L 25 7 Q 24 29 0 39 Q -24 29 -25 7 Z'))
    ctx.fillStyle='#362719';ctx.fill(path('M -25 -15 L -7 -9 L -16 -3 Z M 25 -15 L 7 -9 L 16 -3 Z M -9 8 L 9 8 L 0 19 Z'))
    ctx.strokeStyle='#4c321e';ctx.lineWidth=3;ctx.stroke(path('M 0 19 L 0 25 M -13 23 Q 0 32 13 23'))
    rivet(-48,-53);rivet(48,-53);rivet(0,65)
  } else if(name==='Imperial eagle') {
    const oval=new Path2D();oval.ellipse(0,0,62,81,0,0,Math.PI*2);body(oval)
    for(const side of [-1,1]){ctx.save();ctx.scale(side,1);relief(path('M 3 -6 L 44 -37 L 42 -14 L 32 -19 L 37 -2 L 25 -8 L 28 8 L 15 1 L 15 20 L 4 9 Z'));ctx.restore()}
    relief(path('M -9 -23 Q -7 -37 5 -34 L 18 -26 L 7 -23 L 10 10 L 22 38 L 5 30 L 0 43 L -5 30 L -22 38 L -10 10 Z'))
    ctx.fillStyle='#221c16';ctx.fill(circle(3,-29,2))
    for(let i=0;i<10;i++){const a=i*Math.PI/5;rivet(Math.cos(a)*55,Math.sin(a)*73)}
  } else if(name==='Solar aegis') {
    body(circle(0,0,76))
    for(let i=0;i<12;i++){ctx.save();ctx.rotate(i*Math.PI/6);relief(path('M -5 -29 L 0 -61 L 9 -43 L 5 -29 Z'));ctx.restore()}
    const dome=ctx.createRadialGradient(-10,-12,2,0,0,28);dome.addColorStop(0,'#fff6cb');dome.addColorStop(.33,'#ebca83');dome.addColorStop(.75,'#9a6d35');dome.addColorStop(1,'#3a291b')
    ctx.fillStyle=dome;ctx.fill(circle(0,0,28));ctx.strokeStyle='#eac889';ctx.lineWidth=3;ctx.stroke(circle(0,0,29))
    for(let i=0;i<8;i++){const a=i*Math.PI/4;rivet(Math.cos(a)*69,Math.sin(a)*69)}
  } else if(name==='Iron bulwark') {
    body(path('M -39 -75 L 39 -75 L 63 -49 L 49 35 L 0 80 L -49 35 L -63 -49 Z'),true)
    relief(path('M -47 -45 L -39 -51 L 39 36 L 31 44 Z'),true)
    relief(path('M 47 -45 L 39 -51 L -39 36 L -31 44 Z'),true)
    relief(path('M -6 -60 L 6 -60 L 6 58 L 0 65 L -6 58 Z'))
    relief(path('M 0 -24 L 24 0 L 0 26 L -24 0 Z'))
    relief(path('M 0 -12 L 12 0 L 0 13 L -12 0 Z'),true)
    for(const x of [-43,43]){rivet(x,-47);rivet(x,25)}
  }
  ctx.restore()
}

export function shieldThumbnail(name:string) {
  const c=document.createElement('canvas');c.width=c.height=256
  const ctx=c.getContext('2d')!;ctx.scale(1.28,1.28);ctx.translate(-156,-156);drawShieldIdea(ctx,name)
  return c.toDataURL()
}

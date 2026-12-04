import { drawResourceMark } from './diceGlyphs'

export const ENDURANCE_IDEAS = [
  {name:'Breath',description:'Lungs: stamina and catching your breath.'},
  {name:'Heartbeat',description:'A steady heartbeat: vitality and recovery.'},
  {name:'Hourglass',description:'Lasting longer and outlasting an opponent.'},
  {name:'Footsteps',description:'Keeping going, one step after another.'},
  {name:'Oak leaf',description:'Resilience and staying power.'},
  {name:'Torch',description:'A flame that keeps burning.'},
  {name:'Laurel',description:'Perseverance, with a strong Roman identity.'},
  {name:'Tortoise',description:'Steady endurance and persistence.'},
] as const

export function drawEnduranceIdea(ctx: CanvasRenderingContext2D, name:string) {
  if(name==='Breath') {drawResourceMark(ctx,'lungs','');return}
  ctx.save();ctx.translate(256,256);ctx.fillStyle='#f3ddb0';ctx.strokeStyle='#f3ddb0';ctx.lineWidth=9;ctx.lineCap='round';ctx.lineJoin='round'
  if(name==='Heartbeat') {
    ctx.fill(new Path2D('M 0 61 C -28 36 -76 6 -69 -29 C -63 -62 -21 -66 0 -34 C 21 -66 63 -62 69 -29 C 76 6 28 36 0 61 Z'))
    ctx.strokeStyle='#234372';ctx.lineWidth=7;ctx.stroke(new Path2D('M -51 1 L -27 1 L -13 -21 L 3 29 L 17 -8 L 27 1 L 51 1'))
  } else if(name==='Hourglass') {
    ctx.stroke(new Path2D('M -47 -65 L 47 -65 M -47 65 L 47 65 M -36 -63 C -39 -27 -15 -17 -5 0 C -15 17 -39 27 -36 63 M 36 -63 C 39 -27 15 -17 5 0 C 15 17 39 27 36 63'))
    ctx.fill(new Path2D('M -25 -35 L 25 -35 L 0 -7 Z M -27 49 L 0 17 L 27 49 Z'))
  } else if(name==='Footsteps') {
    for(const [x,y] of [[-30,-25],[31,22]]) {ctx.save();ctx.translate(x,y);ctx.rotate(.25);ctx.beginPath();ctx.ellipse(0,-15,17,32,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(0,29,14,12,0,0,Math.PI*2);ctx.fill();ctx.restore()}
  } else if(name==='Oak leaf') {
    ctx.fill(new Path2D('M 0 -75 C 18 -72 20 -52 13 -44 C 46 -63 57 -38 36 -23 C 71 -30 70 2 40 10 C 65 27 39 48 15 39 L 0 63 L -15 39 C -39 48 -65 27 -40 10 C -70 2 -71 -30 -36 -23 C -57 -38 -46 -63 -13 -44 C -20 -52 -18 -72 0 -75 Z'))
    ctx.strokeStyle='#234372';ctx.lineWidth=6;ctx.stroke(new Path2D('M 0 -51 L 0 47 M 0 -15 L -24 -31 M 0 4 L 27 -13 M 0 24 L -26 11'))
    ctx.strokeStyle='#f3ddb0';ctx.stroke(new Path2D('M 0 58 L 0 77'))
  } else if(name==='Torch') {
    ctx.fill(new Path2D('M -25 10 L 25 10 L 11 72 L -11 72 Z M -30 0 C -64 -35 -6 -44 -8 -81 C 27 -67 30 -41 21 -27 C 41 -35 43 -46 41 -52 C 73 -13 35 6 0 3 Z'))
    ctx.strokeStyle='#234372';ctx.lineWidth=5;ctx.stroke(new Path2D('M -13 26 L 13 26 M -10 44 L 10 44'))
  } else if(name==='Laurel') {
    for(const direction of [-1,1]) {ctx.save();ctx.scale(direction,1);ctx.stroke(new Path2D('M 3 65 Q 70 22 40 -60'));for(let i=0;i<5;i++){ctx.save();const a=-.8+i*.34;ctx.translate(49+Math.sin(a)*14,43-i*23);ctx.rotate(-.65+i*.15);ctx.beginPath();ctx.ellipse(0,0,10,21,0,0,Math.PI*2);ctx.fill();ctx.restore()}ctx.restore()}
  } else if(name==='Tortoise') {
    ctx.beginPath();ctx.ellipse(-6,0,51,39,0,0,Math.PI*2);ctx.fill()
    ctx.beginPath();ctx.ellipse(61,-4,18,13,-.2,0,Math.PI*2);ctx.fill()
    ctx.stroke(new Path2D('M -36 29 L -44 49 M 23 29 L 31 49 M -36 -29 L -44 -46 M 23 -29 L 31 -46 M -58 0 L -74 7'))
    ctx.strokeStyle='#234372';ctx.lineWidth=5;ctx.stroke(new Path2D('M -6 -24 L 17 -12 L 17 12 L -6 24 L -29 12 L -29 -12 Z M -6 -24 L -6 -37 M 17 -12 L 39 -21 M 17 12 L 39 21 M -6 24 L -6 37 M -29 12 L -49 21 M -29 -12 L -49 -21'))
  }
  ctx.restore()
}

export function enduranceThumbnail(name:string) {
  const c=document.createElement('canvas');c.width=c.height=192
  const ctx=c.getContext('2d')!;ctx.translate(-160,-160);drawEnduranceIdea(ctx,name)
  return c.toDataURL()
}

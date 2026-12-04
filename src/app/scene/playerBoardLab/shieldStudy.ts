import { drawDefenseMark } from './diceGlyphs'

export const SHIELD_IDEAS = [
  {name:'Open shield',description:'The current clean outline, kept as a reference.'},
  {name:'Central boss',description:'One raised central boss inside the tapered shield.'},
  {name:'Laurel crest',description:'A restrained laurel wreath inside the tapered shield.'},
  {name:'Sunburst',description:'A bold eight-point sun inside the tapered shield.'},
  {name:'Spartan round',description:'A round shield with a large lambda and a thick rim.'},
  {name:'Round boss',description:'A round hoplite-inspired shield with a domed boss.'},
  {name:'Round laurel',description:'A circular shield with a laurel emblem.'},
  {name:'Thunderbolt',description:'One clean thunderbolt inside the tapered shield.'},
] as const

export function drawShieldIdea(ctx:CanvasRenderingContext2D,name:string) {
  const round=name.startsWith('Round')||name==='Spartan round'
  if(!round) drawDefenseMark(ctx)
  ctx.save();ctx.translate(256,256);ctx.lineJoin='round';ctx.lineCap='round'
  if(round) {
    ctx.beginPath();ctx.arc(0,0,74,0,Math.PI*2);ctx.fillStyle='#e7d8b3';ctx.fill();ctx.strokeStyle='#282b2e';ctx.lineWidth=7;ctx.stroke()
    ctx.beginPath();ctx.arc(0,0,59,0,Math.PI*2);ctx.fillStyle='#30363b';ctx.fill()
  }
  ctx.fillStyle='#e7d8b3';ctx.strokeStyle='#e7d8b3';ctx.lineWidth=7
  if(name==='Central boss'||name==='Round boss') {
    const r=round?26:19
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill()
    ctx.strokeStyle='#7b705d';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,r-7,-.3,Math.PI*.7);ctx.stroke()
    ctx.fillStyle='#fff1ca';ctx.beginPath();ctx.arc(-6,-7,5,0,Math.PI*2);ctx.fill()
  } else if(name==='Laurel crest'||name==='Round laurel') {
    for(const side of [-1,1]) {
      ctx.save();ctx.scale(side*(round?1.1:.8),round?1.1:.8)
      ctx.beginPath();ctx.moveTo(0,35);ctx.quadraticCurveTo(41,7,21,-32);ctx.stroke()
      for(let i=0;i<4;i++){ctx.save();ctx.translate(25+Math.sin(i*.8)*5,23-i*15);ctx.rotate(-.4+i*.25);ctx.beginPath();ctx.ellipse(0,0,6,12,0,0,Math.PI*2);ctx.fill();ctx.restore()}
      ctx.restore()
    }
  } else if(name==='Sunburst') {
    ctx.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8-Math.PI/2,r=i%2?14:32;if(i)ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);else ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.closePath();ctx.fill()
  } else if(name==='Spartan round') {
    ctx.lineWidth=13;ctx.lineCap='square';ctx.beginPath();ctx.moveTo(-28,29);ctx.lineTo(0,-34);ctx.lineTo(28,29);ctx.stroke()
  } else if(name==='Thunderbolt') {
    ctx.fill(new Path2D('M 6 -37 L -25 5 L -5 5 L -12 40 L 28 -9 L 7 -9 L 23 -37 Z'))
  }
  ctx.restore()
}

export function shieldThumbnail(name:string) {
  const c=document.createElement('canvas');c.width=c.height=192
  const ctx=c.getContext('2d')!;ctx.translate(-160,-160);drawShieldIdea(ctx,name)
  return c.toDataURL()
}

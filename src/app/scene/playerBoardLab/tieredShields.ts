export const TIERED_SHIELDS = [
 {name:'Pit buckler',tier:'bronze',form:0,description:'Cheap planks, a battered bronze boss, and an uneven patched rim.'},
 {name:'Recruit scutum',tier:'bronze',form:1,description:'A rough leather-faced scutum with crude straps and exposed rivets.'},
 {name:'Salvaged guard',tier:'bronze',form:2,description:'A dented bronze plate with a repair patch and deep battle scars.'},
 {name:'Veteran buckler',tier:'iron',form:0,description:'Forged iron bands, a raised boss, and solid riveted construction.'},
 {name:'Legion wall',tier:'iron',form:1,description:'A dark iron scutum with reinforced corners and a bright central spine.'},
 {name:'Praetorian guard',tier:'iron',form:2,description:'A shaped iron shield with layered plates and a strong spearhead crest.'},
 {name:'Victor’s aegis',tier:'platinum',form:0,description:'A polished platinum dish with a fluted boss and a restrained gold laurel.'},
 {name:'Imperial scutum',tier:'platinum',form:1,description:'Precision platinum edging, a sculpted winged crest, and gold inlay.'},
 {name:'Champion’s crest',tier:'platinum',form:2,description:'A sculpted platinum shield with a radiant central jewel-like metal boss.'},
] as const
export function drawTieredShield(ctx:CanvasRenderingContext2D,name:string){
 const idea=TIERED_SHIELDS.find(x=>x.name===name);if(!idea)return
 const bronze=idea.tier==='bronze',platinum=idea.tier==='platinum',form=idea.form
 ctx.save();ctx.translate(256,256);ctx.lineJoin='round';ctx.lineCap='round'
 const p=(s:string)=>new Path2D(s),circle=(x:number,y:number,r:number)=>{const a=new Path2D();a.arc(x,y,r,0,Math.PI*2);return a}
 const grad=(colors:string[])=>{const g=ctx.createLinearGradient(-65,-80,65,80);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
 const metal=grad(bronze?['#bc8b4c','#79532e','#a87a3e','#493625']:platinum?['#f7ffff','#abb9c1','#eef7fa','#697e8c']:['#9daab3','#46535d','#8c9ca6','#27323c'])
 const gold=grad(['#fff0ba','#b18a43','#e4c57a','#7a592c'])
 const relief=(shape:Path2D,accent=false)=>{ctx.save();ctx.shadowColor='#000b';ctx.shadowBlur=2;ctx.shadowOffsetY=3;ctx.fillStyle=accent?gold:metal;ctx.fill(shape);ctx.shadowColor='transparent';ctx.strokeStyle=accent?'#e2c486':bronze?'#a6814a':'#bac7ce';ctx.lineWidth=1.3;ctx.stroke(shape);ctx.restore()}
 const rim=form===0?circle(0,0,76):form===1?p('M -56 -73 Q 0 -84 56 -73 L 56 66 Q 0 82 -56 66 Z'):p('M -61 -62 L -25 -67 L 0 -81 L 25 -67 L 61 -62 L 50 23 Q 34 61 0 82 Q -34 61 -50 23 Z')
 relief(rim)
 ctx.save();ctx.scale(.84,.84);ctx.fillStyle=bronze?(form===0?'#725235':form===1?'#634031':'#725738'):platinum?'#273d4b':'#293640';ctx.fill(rim);ctx.strokeStyle=bronze?'#443120':platinum?'#edf6f5':'#8a99a2';ctx.lineWidth=2;ctx.stroke(rim);ctx.restore()
 ctx.save();ctx.clip(rim)
 if(bronze){
  // Rough material, deliberate wear, and repairs distinguish entry-level equipment.
  if(form===0){for(let x=-46;x<=46;x+=23){ctx.strokeStyle='#30261c';ctx.lineWidth=3;ctx.stroke(p('M '+x+' -66 L '+(x+3)+' 67'));ctx.strokeStyle='#af805047';ctx.lineWidth=1;ctx.stroke(p('M '+(x+7)+' -65 L '+(x+8)+' 65'))}}
  for(let i=0;i<140;i++){ctx.fillStyle=i%2?'#f0c08218':'#17110b25';ctx.fillRect((i*37)%146-73,(i*71)%160-80,2,3)}
  if(form===1){relief(p('M -46 -38 L 46 -38 L 46 -28 L -46 -28 Z'));relief(p('M -46 31 L 46 31 L 46 41 L -46 41 Z'))}
  if(form===2){relief(p('M -44 21 L -15 17 L -11 43 L -39 49 Z'));ctx.fillStyle='#484b37';ctx.fill(p('M 40 -54 L 50 -48 L 43 -27 L 35 -39 Z'))}
  relief(circle(0,0,form===2?17:22));ctx.strokeStyle='#34281b';ctx.lineWidth=2;ctx.stroke(p('M -49 -25 L -26 -11 M 18 27 L 35 46 M 22 -43 L 34 -30'))
  ctx.fillStyle='#241d17';ctx.fill(p('M -68 -34 L -57 -29 L -67 -23 Z M 49 57 L 45 47 L 57 52 Z'))
 }else if(!platinum){
  if(form===0){relief(p('M -62 -7 L 62 -7 L 62 7 L -62 7 Z'));relief(p('M -7 -62 L 7 -62 L 7 62 L -7 62 Z'));relief(circle(0,0,27));relief(circle(-2,-3,17))}
  if(form===1){for(const side of [-1,1]){ctx.save();ctx.scale(side,1);relief(p('M 17 -59 L 44 -58 L 44 -31 L 35 -31 L 35 -49 L 17 -49 Z'));relief(p('M 17 57 L 44 57 L 44 30 L 35 30 L 35 48 L 17 48 Z'));ctx.restore()}relief(p('M -8 -62 L 8 -62 L 8 60 L -8 60 Z'));relief(p('M 0 -24 L 24 0 L 0 24 L -24 0 Z'))}
  if(form===2){for(const side of [-1,1]){ctx.save();ctx.scale(side,1);relief(p('M 12 -40 L 41 -26 L 36 -12 L 12 -24 Z'));relief(p('M 12 -8 L 35 5 L 28 19 L 12 10 Z'));ctx.restore()}relief(p('M 0 -52 L 15 -17 L 6 -22 L 6 44 L 0 54 L -6 44 L -6 -22 L -15 -17 Z'))}
  ctx.strokeStyle='#bdc9cd50';ctx.lineWidth=1;ctx.stroke(p('M -34 30 L -21 38 M 26 -40 L 34 -32'))
 }else{
  if(form===0){for(let i=0;i<12;i++){ctx.save();ctx.rotate(i*Math.PI/6);relief(p('M -4 -24 L 0 -43 L 6 -25 Z'));ctx.restore()}relief(circle(0,0,23))
   for(const side of [-1,1]){ctx.save();ctx.scale(side,1);for(let i=0;i<5;i++){const a=-.8+i*.37;ctx.save();ctx.translate(Math.cos(a)*49,Math.sin(a)*49);ctx.rotate(a+.65);const leaf=new Path2D();leaf.ellipse(0,0,5,11,0,0,Math.PI*2);relief(leaf,true);ctx.restore()}ctx.restore()}}
  if(form===1){for(const side of [-1,1]){ctx.save();ctx.scale(side,1);relief(p('M 5 -7 L 42 -42 L 40 -22 L 29 -19 L 36 -9 L 23 -7 L 27 4 L 13 6 L 8 22 Z'));ctx.restore()}relief(p('M 0 -46 L 12 -24 L 6 16 L 18 42 L 0 31 L -18 42 L -6 16 L -12 -24 Z'),true)}
  if(form===2){for(let i=0;i<8;i++){ctx.save();ctx.rotate(i*Math.PI/4);relief(p('M -4 -21 L 0 -46 L 4 -21 Z'),true);ctx.restore()}relief(p('M 0 -27 L 26 0 L 0 29 L -26 0 Z'));ctx.fillStyle='#efffff';ctx.fill(p('M 0 -23 L 0 0 L -22 0 Z'));ctx.fillStyle='#6f889a';ctx.fill(p('M 0 0 L 22 0 L 0 25 Z'))}
  ctx.save();ctx.scale(.93,.93);ctx.strokeStyle='#d5b66f';ctx.lineWidth=2;ctx.stroke(rim);ctx.restore()
 }
 ctx.restore()
 const rivet=(x:number,y:number)=>relief(circle(x,y,bronze?3.3:2.7),platinum)
 if(form===0){for(let i=0;i<(bronze?6:8);i++){const a=i*Math.PI*2/(bronze?6:8);rivet(Math.cos(a)*69,Math.sin(a)*69)}}else{for(const side of [-1,1]){rivet(side*48,-57);rivet(side*(form===2?23:48),51)}}
 ctx.restore()
}
export function tieredShieldThumbnail(name:string){const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d')!;ctx.scale(1.28,1.28);ctx.translate(-156,-156);drawTieredShield(ctx,name);return c.toDataURL()}

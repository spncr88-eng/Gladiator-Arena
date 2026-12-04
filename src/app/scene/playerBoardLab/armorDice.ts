import * as THREE from 'three'
import { carvedWood } from './carvedWood'
export const ARMOR_TIERS=['wood','bronze','iron','steel'] as const
export const isArmorDie=(id:string)=>ARMOR_TIERS.some(t=>t===id)
/** Material and inset emblem artwork; no match-engine rules. */
export function armorSurface(id:string,face:string,seed=19){
 if(id==='wood')return carvedWood(face,seed)
 const wood=id==='wood',elite=id==='steel'
 const c=document.createElement('canvas');c.width=c.height=512
 const h=document.createElement('canvas');h.width=h.height=512
 const ctx=c.getContext('2d')!,b=h.getContext('2d')!
 const pixels=ctx.createImageData(512,512),height=b.createImageData(512,512)
 let n=seed;const rand=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296}
 const base=wood?[162,91,40]:id==='bronze'?[154,89,34]:id==='iron'?[81,88,94]:[146,159,170]
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const i=(y*512+x)*4,noise=rand()-.5
  const warp=(wood?y*.92-x*.32:x)+9*Math.sin(y*.009+x*.006)+3*Math.sin(y*.026)+18*Math.exp(-(((y-190)/85)**2))*Math.sin((x-320)*.016)
  const grain=wood?Math.sin(warp*.32+Math.sin(warp*.057)*2)*.075+Math.sin(warp*.83)*.025+Math.sin(warp*.029+y*.002)*.10:Math.sin(x*.17+y*.23)*.015
  const shade=1+grain+noise*(elite?.06:wood?.07:.27)
  for(let k=0;k<3;k++)pixels.data[i+k]=base[k]*shade
  pixels.data[i+3]=255;const v=128+grain*90+noise*(elite?9:wood?20:58)
  height.data[i]=height.data[i+1]=height.data[i+2]=v;height.data[i+3]=255
 }
 ctx.putImageData(pixels,0,0);b.putImageData(height,0,0)
 if(wood){for(let i=0;i<95;i++){const x=rand()*512,y=rand()*512;ctx.strokeStyle=i%3?'#30221417':'#efdbb41c';ctx.lineWidth=.4+rand()*.7;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+rand()*3,y+12,x-2,y+28,x+1,y+35+rand()*30);ctx.stroke()}}
 else if(!elite){for(let i=0;i<65;i++){const x=rand()*512,y=rand()*512,r=rand()*2+1;ctx.fillStyle='#14191c40';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();b.fillStyle='#666';b.beginPath();b.arc(x,y,r,0,Math.PI*2);b.fill()}}
 // Narrow forged edging follows the actual triangular face, not a UI tile.
 const rim=new Path2D('M 256 33 L 62 368 L 450 368 Z')
 ctx.strokeStyle=wood?'#46250f':elite?'#c2a062':id==='bronze'?'#c8944f':'#a2aab0';ctx.lineWidth=elite?4:2;if(!wood)ctx.stroke(rim)
 b.strokeStyle='#aaa';b.lineWidth=4;if(!wood)b.stroke(rim)
 if(elite){for(const [x,y] of [[256,54],[78,359],[434,359]]){ctx.fillStyle='#bd9450';ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();b.fillStyle='#ccc';b.beginPath();b.arc(x,y,5,0,Math.PI*2);b.fill()}}
 const shield=new Path2D(wood?'M 0 -79 Q 25 -50 64 -52 L 60 -4 Q 49 48 0 85 Q -49 48 -60 -4 L -64 -52 Q -25 -50 0 -79 Z':'M -64 -62 Q 0 -42 64 -62 L 57 -3 Q 47 48 0 85 Q -47 48 -57 -3 Z')
 const draw=(x:number,scale:number)=>{
  ctx.save();b.save();ctx.translate(x,246);b.translate(x,246);ctx.scale(scale,scale);b.scale(scale,scale)
  ctx.lineJoin=b.lineJoin='round'
  // Dark engraved channel, raised rim and material-matched dished center.
  ctx.strokeStyle='#14100d';ctx.lineWidth=wood?19:15;ctx.stroke(shield)
  const g=ctx.createLinearGradient(-60,-60,60,80)
  const colors=wood?['#d99753','#542507','#d49349']:elite?['#fff0b5','#b17a2d','#f4d38a']:id==='bronze'?['#f5ca7c','#88501d','#d79d46']:['#e1e6e7','#59656c','#aeb9bf']
  colors.forEach((v,i)=>g.addColorStop(i/2,v));ctx.strokeStyle=g;ctx.lineWidth=wood?3:8;ctx.stroke(shield)
  ctx.save();ctx.clip(shield)
  const dish=ctx.createLinearGradient(-55,0,60,25);dish.addColorStop(0,'#00000038');dish.addColorStop(.45,'#ffffff24');dish.addColorStop(.55,'#ffffff0a');dish.addColorStop(1,'#00000045');ctx.fillStyle=dish;ctx.fillRect(-70,-70,140,160)
  if(!wood){ctx.strokeStyle='#ffffff40';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-48);ctx.lineTo(0,75);ctx.stroke()}
  ctx.restore();b.fillStyle='#666';b.fill(shield);b.strokeStyle='#353535';b.lineWidth=14;b.stroke(shield);b.strokeStyle='#d5d5d5';b.lineWidth=6;b.stroke(shield)
  ctx.restore();b.restore()
 }
 if(face==='Block')draw(256,1.13)
 if(face==='Double block'){draw(213,.68);draw(299,.68)}
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8
 const bump=new THREE.CanvasTexture(h);bump.anisotropy=8
 return {map,bump}
}

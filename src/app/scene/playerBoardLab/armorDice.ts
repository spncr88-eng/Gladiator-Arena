import * as THREE from 'three'
import { carvedWood } from './carvedWood'
export const ARMOR_TIERS=['wood','bronze','iron','steel'] as const
export const isArmorDie=(id:string)=>ARMOR_TIERS.some(t=>t===id)
/** Reference-inspired metal surfaces; geometry and face distributions are unchanged. */
const cache=new Map<string,{map:THREE.CanvasTexture;bump:THREE.CanvasTexture}>()
export function armorSurface(id:string,face:string,seed=19){
 const key=id+':'+face+':'+seed
 let result=cache.get(key)
 if(!result){result=buildSurface(id,face,seed);cache.set(key,result)}
 return {map:result.map.clone(),bump:result.bump.clone()}
}
function buildSurface(id:string,face:string,seed=19){
 if(id==='wood')return carvedWood(face,seed)
 const steel=id==='steel',iron=id==='iron'
 const c=document.createElement('canvas');c.width=c.height=512
 const h=document.createElement('canvas');h.width=h.height=512
 const ctx=c.getContext('2d')!,b=h.getContext('2d')!
 const pixels=ctx.createImageData(512,512),height=b.createImageData(512,512)
 let n=seed;const rand=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296}
 const lattice=Float32Array.from({length:32768},()=>rand()); const hash=(x:number,y:number)=>lattice[(y%1024)*32+(x%32)]
 const noise=(x:number,y:number)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v}
 const base=steel?[168,177,190]:iron?[67,68,69]:[137,75,34]
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const i=(y*512+x)*4,fine=rand()-.5
  const weather=noise(x*.035,y*.035)-.5,brush=noise(x*.025,y*1.7)-.5
  const grain=steel?brush*.10+fine*.025:weather*.4+fine*.13
  for(let k=0;k<3;k++)pixels.data[i+k]=base[k]*(1+grain)
  pixels.data[i+3]=255
  const v=128+(steel?brush*9:weather*34)+fine*(steel?3:16)
  height.data[i]=height.data[i+1]=height.data[i+2]=v;height.data[i+3]=255
 }
 ctx.putImageData(pixels,0,0);b.putImageData(height,0,0)
 // Small irregular forging pits, with worn lips rather than large dotted patterns.
 if(!steel)for(let i=0;i<(iron?420:160);i++){
  const x=rand()*512,y=rand()*512,r=.3+rand()*1.5
  ctx.fillStyle=iron?'#0c0d0e50':'#351b0b38';ctx.beginPath();ctx.ellipse(x,y,r,r*.65,rand(),0,Math.PI*2);ctx.fill()
  b.fillStyle='#5e5e5e';b.beginPath();b.arc(x,y,r,0,Math.PI*2);b.fill()
 }
 for(let i=0;i<(steel?22:48);i++){
  const x=rand()*512,y=rand()*512,l=8+rand()*52
  ctx.strokeStyle=steel?'#e8edf129':iron?'#c5bbae35':'#e8b17030';ctx.lineWidth=.4+rand()*.4
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+l,y-l*.4);ctx.stroke()
 }
 const shield=new Path2D('M 0 -79 Q 25 -50 64 -52 L 60 -4 Q 49 48 0 85 Q -49 48 -60 -4 L -64 -52 Q -25 -50 0 -79 Z')
 const draw=(x:number,scale:number)=>{
  ctx.save();b.save();ctx.translate(x,246);b.translate(x,246);ctx.scale(scale,scale);b.scale(scale,scale);ctx.lineJoin=b.lineJoin='round'
  // Contact shadow behind the raised border, leaving the original metal in its center.
  ctx.save();ctx.translate(1.5,3);ctx.filter='blur(2px)';ctx.strokeStyle='#100c08b0';ctx.lineWidth=20;ctx.stroke(shield);ctx.restore()
  const g=ctx.createLinearGradient(-40,-85,40,90)
  const colors=iron?['#e2d8c8','#8e867b','#c5beb0','#5f5b56','#d4cabb']:['#fff1b1','#d89b35','#f7ce75','#8e4d0d','#ebba54']
  colors.forEach((v,i)=>g.addColorStop(i/4,v));ctx.strokeStyle=g;ctx.lineWidth=15;ctx.stroke(shield)
  ctx.save();ctx.translate(-1,-1);ctx.strokeStyle=iron?'#e6e0d580':'#fff1b8a0';ctx.lineWidth=1.2;ctx.stroke(shield);ctx.restore()
  // A rounded height profile produces a raised rim under the live scene lighting.
  for(let width=19;width>=5;width-=2){b.strokeStyle=`rgb(${Math.round(134+(19-width)*7)},${Math.round(134+(19-width)*7)},${Math.round(134+(19-width)*7)})`;b.lineWidth=width;b.stroke(shield)}
  ctx.restore();b.restore()
 }
 if(face==='Block')draw(256,1.13)
 if(face==='Double block'){draw(213,.68);draw(299,.68)}
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=16
 const bump=new THREE.CanvasTexture(h);bump.anisotropy=16
 return {map,bump}
}

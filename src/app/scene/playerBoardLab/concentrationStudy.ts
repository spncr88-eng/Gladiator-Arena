export const CONCENTRATION_IDEAS = [
 {id:'clear-brain',name:'Clear brain',description:'A simplified side-view brain with three broad folds.'},
 {id:'paired-brain',name:'Paired lobes',description:'Two balanced brain lobes with clean negative-space folds.'},
 {id:'eye',name:'Mind’s eye',description:'An open eye for awareness and deliberate attention.'},
 {id:'target',name:'Centered mind',description:'A single point inside a ring: attention held on one thing.'},
 {id:'spark',name:'Insight',description:'A four-point spark representing clarity and insight.'},
 {id:'flame',name:'Inner flame',description:'A steady flame representing sustained mental focus.'},
] as const
/** Draw only the head interior. The approved profile remains identical. */
export function drawMindInterior(ctx:CanvasRenderingContext2D,id:string){
 ctx.save();ctx.translate(-13,-32);ctx.fillStyle='#234372';ctx.strokeStyle='#234372';ctx.lineWidth=5;ctx.lineCap='round';ctx.lineJoin='round'
 const p=(s:string)=>new Path2D(s),circle=(x:number,y:number,r:number)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)}
 if(id==='clear-brain'){
  ctx.fill(p('M -28 8 C -37 2 -34 -12 -27 -16 C -27 -27 -13 -31 -6 -25 C 4 -30 15 -24 17 -17 C 29 -14 31 -2 23 4 C 24 15 12 21 4 17 C -7 25 -24 21 -28 8 Z'))
  ctx.strokeStyle='#f3ddb0';ctx.lineWidth=4
  ctx.stroke(p('M -16 -17 Q -6 -20 -7 -10 Q -18 -8 -12 2 M 5 -17 Q 16 -13 8 -5 Q -1 -4 2 6 M -19 11 Q -9 7 -3 14 M 12 10 L 19 8'))
 }else if(id==='paired-brain'){
  for(const side of [-1,1]){ctx.save();ctx.scale(side,1);ctx.fill(p('M 3 -23 C 13 -31 25 -22 23 -13 C 33 -7 31 8 23 12 C 24 23 12 29 3 22 Z'));ctx.strokeStyle='#f3ddb0';ctx.lineWidth=4;ctx.stroke(p('M 13 -17 Q 10 -6 20 -4 M 10 8 Q 21 5 20 16'));ctx.restore()}
 }else if(id==='eye'){
  ctx.stroke(p('M -30 0 Q 0 -29 30 0 Q 0 29 -30 0 Z'));circle(0,0,9);ctx.fill()
 }else if(id==='target'){
  circle(0,0,23);ctx.stroke();circle(0,0,7);ctx.fill()
 }else if(id==='spark'){
  ctx.fill(p('M 0 -29 L 8 -8 L 28 0 L 8 8 L 0 29 L -8 8 L -28 0 L -8 -8 Z'))
 }else if(id==='flame'){
  ctx.fill(p('M 0 -30 C 6 -15 27 -9 22 10 C 18 31 -19 29 -24 10 C -29 -5 -13 -11 -12 -23 C -7 -13 -9 -7 -5 -4 C 3 -12 6 -20 0 -30 Z'))
  ctx.fillStyle='#f3ddb0';ctx.fill(p('M 0 -4 C 3 3 12 7 9 15 C 5 25 -8 23 -10 15 C -12 7 -3 4 0 -4 Z'))
 }
 ctx.restore()
}

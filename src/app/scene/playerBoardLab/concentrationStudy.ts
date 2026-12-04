export const CONCENTRATION_IDEAS = [
 {id:'engraved-classic',name:'Classic · original',description:'Your chosen Classic profile, completely unchanged for comparison.'},
 {id:'engraved-classic-clear',name:'Classic · stronger',description:'The same profile and folds with slightly thicker, darker lines.'},
 {id:'engraved-classic-bold',name:'Classic · bold',description:'The same profile and folds with a more pronounced engraving.'},
 {id:'engraved-classic-spaced',name:'Classic · open detail',description:'The same outer profile, with stronger lines and more space between the interior folds.'},
] as const
export const EARLIER_CONCENTRATION_IDEAS = [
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
 if(id.startsWith('engraved-')){
  ctx.translate(-1,0)
  const classic=id.startsWith('engraved-classic')
  const refined=classic&&id!=='engraved-classic'
  if(classic)ctx.scale(.91,.94)
  if(refined)ctx.strokeStyle='#11294e'
  const outline=id==='engraved-flow'||classic
   ?p('M -34 8 C -40 0 -36 -13 -30 -18 C -27 -28 -13 -32 -3 -30 C 8 -34 23 -27 27 -20 C 38 -17 41 -5 35 3 C 35 13 20 19 9 15 C -1 21 -18 19 -25 15 C -30 16 -36 13 -34 8 Z')
   :p('M -33 7 C -40 4 -40 -6 -35 -12 C -37 -20 -29 -27 -22 -27 C -18 -33 -8 -35 0 -31 C 8 -34 18 -29 21 -24 C 30 -24 36 -17 35 -10 C 42 -3 38 8 32 11 C 28 17 17 18 10 15 L -1 17 C -11 22 -25 19 -29 14 C -35 15 -38 11 -33 7 Z')
  ctx.lineWidth=id==='engraved-classic-bold'?4.6:refined?3.8:id==='engraved-bold'?4.4:id==='engraved-fine'?2.2:3
  ctx.stroke(outline)
  ctx.stroke(p('M -29 15 C -39 20 -31 29 -23 28 Q -13 27 -14 19 M -12 19 Q -9 27 -4 31 L 2 31 Q -4 25 -3 20'))
  if(id==='engraved-classic-spaced'){
   ctx.stroke(p('M -25 -16 C -18 -23 -10 -18 -13 -11 C -20 -8 -22 -2 -17 2 M -3 -23 C 5 -20 5 -13 0 -9 Q -6 -4 0 1 M 15 -20 Q 28 -14 19 -7 Q 12 -3 20 3 M -25 9 Q -17 13 -9 7 M 1 9 Q 12 15 26 7'))
  }else if(id==='engraved-open'||id==='engraved-bold'){
   ctx.stroke(p('M -24 -16 Q -12 -25 -9 -15 Q -7 -9 -15 -5 M 7 -22 Q 23 -22 20 -11 Q 17 -5 10 -5 M -25 6 Q -13 12 -5 4 Q 0 -1 4 6 Q 10 14 24 7'))
  }else if(id==='engraved-flow'){
   ctx.stroke(p('M -27 -12 C -22 -24 -5 -23 -7 -13 C -8 -6 -21 -4 -19 4 M 3 -23 C 9 -18 3 -10 9 -7 C 16 -5 27 -13 29 -3 M -10 9 C 0 14 2 1 9 2 C 18 1 21 10 28 5'))
  }else{
   ctx.stroke(p('M -27 -17 C -20 -22 -13 -19 -15 -12 C -23 -10 -25 -3 -19 1 M -8 -26 C 1 -25 2 -17 -3 -13 C -10 -10 -9 -3 -2 0 M 11 -23 C 20 -21 23 -13 16 -10 C 8 -9 7 -2 13 2 M 29 -10 Q 22 -4 29 4 M -28 7 Q -20 11 -13 6 Q -5 3 0 10 M 5 10 Q 17 14 24 8'))
   if(id==='engraved-fine')ctx.stroke(p('M -31 -6 L -27 -3 M -16 -23 L -15 -17 M 4 -15 Q 9 -17 9 -10 M -14 -2 L -10 2 M 20 -2 L 21 3'))
  }
  ctx.lineWidth=refined?2.6:id==='engraved-bold'?2.6:1.8;ctx.stroke(p('M -30 21 Q -24 18 -19 21 M -28 25 Q -23 22 -19 24'))
 }else if(['anatomical','engraved','soft-lobes','fine-folds'].includes(id)){
  ctx.translate(-1,0)
  const outline=p('M -33 7 C -40 4 -40 -6 -35 -12 C -37 -20 -29 -27 -22 -27 C -18 -33 -8 -35 0 -31 C 8 -34 18 -29 21 -24 C 30 -24 36 -17 35 -10 C 42 -3 38 8 32 11 C 28 17 17 18 10 15 L -1 17 C -11 22 -25 19 -29 14 C -35 15 -38 11 -33 7 Z')
  const stem=p('M -13 15 Q -10 25 -5 31 L 3 31 Q -5 22 -3 14 Z')
  const cerebellum=p('M -29 13 C -39 17 -34 29 -24 29 C -16 29 -11 24 -14 18 Q -20 12 -29 13 Z')
  ctx.lineWidth=id==='engraved'?3:1.5;ctx.fillStyle='#234372';ctx.fill(stem);ctx.fill(cerebellum)
  if(id==='engraved'){ctx.stroke(outline);ctx.strokeStyle='#234372'}else{ctx.fill(outline);ctx.strokeStyle='#f3ddb0'}
  ctx.lineWidth=id==='fine-folds'?2.5:id==='soft-lobes'?4:3.2
  if(id==='soft-lobes'){
   ctx.stroke(p('M -24 -16 C -16 -23 -6 -18 -10 -10 C -16 -5 -11 4 -4 3 M 5 -21 C 16 -24 25 -16 19 -9 C 13 -4 20 3 28 1 M -26 4 Q -20 12 -10 9 M 1 -5 Q 5 7 16 8'))
  }else{
   ctx.stroke(p('M -27 -17 C -20 -22 -13 -19 -15 -12 C -23 -10 -25 -3 -19 1 M -8 -26 C 1 -25 2 -17 -3 -13 C -10 -10 -9 -3 -2 0 M 11 -23 C 20 -21 23 -13 16 -10 C 8 -9 7 -2 13 2 M 29 -10 Q 22 -4 29 4 M -28 7 Q -20 11 -13 6 Q -5 3 0 10 M 5 10 Q 17 14 24 8'))
   if(id==='fine-folds')ctx.stroke(p('M -32 -7 Q -26 -9 -26 -2 M -16 -23 L -15 -17 M 4 -15 Q 9 -17 9 -10 M -14 -2 L -10 2 M 20 -2 L 21 3'))
  }
  ctx.strokeStyle='#f3ddb0';ctx.lineWidth=2;ctx.stroke(p('M -30 20 Q -23 16 -18 20 M -29 25 Q -23 22 -18 24'))
 }else if(id==='clear-brain'){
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

// Preserve the molded rim's cross-section while narrowing a Reaction pocket.
// Only the flat spans between these bands absorb the change in width.
export const REACTION_RIM_INNER = .485
export const REACTION_RIM_OUTER = .665
export const REACTION_ROW_Z = 3.0845
export const REACTION_Z_INNER = .63
export const REACTION_Z_OUTER = .73
export const REACTION_BOTTOM = .125
export const REACTION_TOP = .75
export const REACTION_TOP_END = .95

export function reactionRimBands(regions) {
  return regions.filter(r => r.group === 'reaction').flatMap(r => [
    { id: r.id, side: 'left', start: r.x - REACTION_RIM_OUTER, end: r.x - REACTION_RIM_INNER },
    { id: r.id, side: 'right', start: r.x + REACTION_RIM_INNER, end: r.x + REACTION_RIM_OUTER },
  ])
}

/** Board-space shift and derivative for the inward-only rim translation. */
export function reactionRimShift(bands, edges, x, y, z, unitsPerMm) {
  const start = bands[0].start - .2, end = bands.at(-1).end + .2
  if(x <= start || x >= end || y <= 0 || y >= REACTION_TOP_END) return {shift:0,gradient:[0,0,0]}
  let previousX=start,previousShift=0,shift=0,dx=0,found=false
  for(const band of bands) {
    const amount=Math.min(edges[band.id]?.[band.side]??0,0)*unitsPerMm*(band.side==='left'?-1:1)
    if(x < band.start) { dx=(amount-previousShift)/(band.start-previousX);shift=previousShift+(x-previousX)*dx;found=true;break }
    if(x <= band.end) { shift=amount;found=true;break }
    previousX=band.end;previousShift=amount
  }
  if(!found){dx=-previousShift/(end-previousX);shift=previousShift+(x-previousX)*dx}
  const distance=Math.abs(z-REACTION_ROW_Z)
  if(distance>=REACTION_Z_OUTER)return {shift:0,gradient:[0,0,0]}
  let mz=1,dz=0
  if(distance>REACTION_Z_INNER){
    const t=(REACTION_Z_OUTER-distance)/(REACTION_Z_OUTER-REACTION_Z_INNER)
    mz=t*t*(3-2*t);dz=-Math.sign(z-REACTION_ROW_Z)*6*t*(1-t)/(REACTION_Z_OUTER-REACTION_Z_INNER)
  }
  let my=1,dy=0
  if(y<REACTION_BOTTOM){my=y/REACTION_BOTTOM;dy=1/REACTION_BOTTOM}
  else if(y>REACTION_TOP){my=(REACTION_TOP_END-y)/(REACTION_TOP_END-REACTION_TOP);dy=-1/(REACTION_TOP_END-REACTION_TOP)}
  return {shift:shift*my*mz,gradient:[dx*my*mz,shift*dy*mz,shift*my*dz]}
}

/** Same mapping in the material/depth shaders; original UVs travel with each rim. */
export function reactionRimShader(bands) {
  const bandValues=bands.map(b=>`vec2(${b.start.toFixed(8)},${b.end.toFixed(8)})`).join(',')
  return `
uniform mat4 cardLocalToBoard;
uniform mat3 cardGradientToLocal;
vec4 reactionRimShift(vec3 p) {
  const vec2 bands[8]=vec2[8](${bandValues});
  float start=bands[0].x-.2, end=bands[7].y+.2;
  if(p.x<=start||p.x>=end||p.y<=0.||p.y>=${REACTION_TOP_END})return vec4(0.);
  float previousX=start,previousShift=0.,shift=0.,dx=0.;
  bool found=false;
  for(int i=0;i<8;i++){
    float amount=i%2==0?-min(cardLeftEdges[5+i/2],0.):min(cardRightEdges[5+i/2],0.);
    if(p.x<bands[i].x){dx=(amount-previousShift)/(bands[i].x-previousX);shift=previousShift+(p.x-previousX)*dx;found=true;break;}
    if(p.x<=bands[i].y){shift=amount;found=true;break;}
    previousX=bands[i].y;previousShift=amount;
  }
  if(!found){dx=-previousShift/(end-previousX);shift=previousShift+(p.x-previousX)*dx;}
  float distance=abs(p.z-${REACTION_ROW_Z});
  if(distance>=${REACTION_Z_OUTER})return vec4(0.);
  float mz=1.,dz=0.;
  if(distance>${REACTION_Z_INNER}){
    float t=(${REACTION_Z_OUTER}-distance)/(${REACTION_Z_OUTER}-${REACTION_Z_INNER});
    mz=t*t*(3.-2.*t);dz=-sign(p.z-${REACTION_ROW_Z})*6.*t*(1.-t)/(${REACTION_Z_OUTER}-${REACTION_Z_INNER});
  }
  float my=1.,dy=0.;
  if(p.y<${REACTION_BOTTOM}){my=p.y/${REACTION_BOTTOM};dy=1./${REACTION_BOTTOM};}
  else if(p.y>${REACTION_TOP}){my=(${REACTION_TOP_END}-p.y)/(${REACTION_TOP_END}-${REACTION_TOP});dy=-1./(${REACTION_TOP_END}-${REACTION_TOP});}
  return vec4(shift*my*mz,dx*my*mz,shift*dy*mz,shift*my*dz);
}
`
}

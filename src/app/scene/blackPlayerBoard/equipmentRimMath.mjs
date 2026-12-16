import { edgeInfluence } from './cardFloorMath.mjs'

// These two cavities share an asymmetric molded profile. Preserve the small
// bevel and worn lip, matching the old displacement at each wall's midpoint.
export function equipmentRimProfiles(regions) {
  return regions.filter(r => r.id === 'helmet' || r.id === 'greaves').map(r => ({
    ...r, leftInner: -.665, leftOuter: -.81, rightInner: .75, rightOuter: .9,
    leftGain: edgeInfluence(r, -1, r.x - .71, r.rim, r.z).weight,
    rightGain: edgeInfluence(r, 1, r.x + .795, r.rim, r.z).weight,
  }))
}

export function equipmentRimShift(r, edges, x, y, z, unitsPerMm) {
  const px=x-r.x, distance=Math.abs(z-r.z), zi=r.halfDepth*.98, zo=r.halfDepth*1.1
  const start=r.leftOuter-.17, end=r.rightOuter+.17, top=r.rim+.05, stop=r.rim+.25
  if(px<=start||px>=end||y<=0||y>=stop||distance>=zo)return {shift:0,gradient:[0,0,0]}
  const left=-Math.min(edges?.left??0,0)*unitsPerMm*r.leftGain
  const right=Math.min(edges?.right??0,0)*unitsPerMm*r.rightGain
  let shift,dx=0
  if(px<r.leftOuter){dx=left/.17;shift=(px-start)*dx}
  else if(px<=r.leftInner)shift=left
  else if(px<r.rightInner){dx=(right-left)/(r.rightInner-r.leftInner);shift=left+(px-r.leftInner)*dx}
  else if(px<=r.rightOuter)shift=right
  else{dx=-right/.17;shift=right+(px-r.rightOuter)*dx}
  let mz=1,dz=0,my=1,dy=0
  if(distance>zi){const t=(zo-distance)/(zo-zi);mz=t*t*(3-2*t);dz=-Math.sign(z-r.z)*6*t*(1-t)/(zo-zi)}
  if(y<r.bottom){my=y/r.bottom;dy=1/r.bottom}
  else if(y>top){my=(stop-y)/.2;dy=-5}
  return {shift:shift*my*mz,gradient:[dx*my*mz,shift*dy*mz,shift*my*dz]}
}

export function equipmentRimShader(profiles) {
  const f=n=>`(${n.toFixed(8)})`
  return profiles.map(r=>`
vec4 equipmentRim${r.controlIndex}(vec3 p){
  float x=p.x-${f(r.x)}, distance=abs(p.z-${f(r.z)});
  const float start=${f(r.leftOuter-.17)}, end=${f(r.rightOuter+.17)};
  const float zi=${f(r.halfDepth*.98)}, zo=${f(r.halfDepth*1.1)};
  if(x<=start||x>=end||p.y<=0.||p.y>=${f(r.rim+.25)}||distance>=zo)return vec4(0.);
  float left=-min(cardLeftEdges[${r.controlIndex}],0.)*${f(r.leftGain)};
  float right=min(cardRightEdges[${r.controlIndex}],0.)*${f(r.rightGain)};
  float shift=0.,dx=0.;
  if(x<${f(r.leftOuter)}){dx=left/.17;shift=(x-start)*dx;}
  else if(x<=${f(r.leftInner)})shift=left;
  else if(x<${f(r.rightInner)}){dx=(right-left)/${f(r.rightInner-r.leftInner)};shift=left+(x-${f(r.leftInner)})*dx;}
  else if(x<=${f(r.rightOuter)})shift=right;
  else{dx=-right/.17;shift=right+(x-${f(r.rightOuter)})*dx;}
  float mz=1.,dz=0.,my=1.,dy=0.;
  if(distance>zi){float t=(zo-distance)/(zo-zi);mz=t*t*(3.-2.*t);dz=-sign(p.z-${f(r.z)})*6.*t*(1.-t)/(zo-zi);}
  if(p.y<${f(r.bottom)}){my=p.y/${f(r.bottom)};dy=1./${f(r.bottom)};}
  else if(p.y>${f(r.rim+.05)}){my=(${f(r.rim+.25)}-p.y)/.2;dy=-5.;}
  return vec4(shift*my*mz,dx*my*mz,shift*dy*mz,shift*my*dz);
}`).join('\n')+`
vec4 equipmentRimShift(vec3 p){return ${profiles.map(r=>`equipmentRim${r.controlIndex}(p)`).join('+')};}
`
}

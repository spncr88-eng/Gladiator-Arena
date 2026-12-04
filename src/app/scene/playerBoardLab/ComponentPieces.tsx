import { Suspense, useEffect, useMemo, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { createBeveledOctahedron } from '../../dice/geometry/beveledOctahedron'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { drawCombatSymbol } from '../../dice/symbols/drawSymbol'
import type { FaceSymbol } from '../../../data'
import { BY_ID, type ComponentSpec } from './componentCatalog'
import { TIERED_SHIELDS, drawTieredShield, tieredShieldThumbnail } from './tieredShields'
import { HeroEnvironment } from './HeroBoard'
import { drawDefenseMark, drawResourceMark, drawRerollMark } from './diceGlyphs'

const SYMBOLS: Record<string,FaceSymbol> = { Blank:'blank', Hit:'hit', 'Double hit':'doubleHit',Crit:'critical',Block:'shield','Double block':'doubleShield',Reroll:'reroll',Precision:'precision',Lock:'lock',Commit:'commit',Wild:'wild',Kick:'kick' }
function componentFace(spec: ComponentSpec, face: string) {
  const c = document.createElement('canvas'); c.width = c.height = 512
  const ctx = c.getContext('2d')!
  ctx.fillStyle = spec.color!; ctx.fillRect(0,0,512,512)
  // Deterministic fine pigment, visible close up without looking like marble.
  for (let i=0;i<1600;i++) { ctx.fillStyle = i%2?'#ffffff06':'#00000005'; ctx.fillRect((i*137)%512,(i*277)%512,2,2) }
  if (TIERED_SHIELDS.some(idea=>idea.name===face)) {
    drawTieredShield(ctx,face)
  } else if (spec.id === 'white' && face === 'Hit') {
    // Use exactly the same attack artwork as red/black, with dark ink for ivory resin.
    const ink=document.createElement('canvas');ink.width=ink.height=512
    const mark=ink.getContext('2d')!;drawCombatSymbol(mark,'hit',512)
    mark.globalCompositeOperation='source-in';mark.fillStyle='#302a24';mark.fillRect(0,0,512,512)
    ctx.drawImage(ink,0,0)
  } else if(face==='Reroll') {
    drawRerollMark(ctx)
  } else if(face==='Block'||face==='Double block') {
    drawDefenseMark(ctx,face==='Double block')
  } else if(face.startsWith('Stamina')||face.startsWith('Focus')) {
    drawResourceMark(ctx,face.startsWith('Stamina')?'heart':'thought',face.slice(face.indexOf('+')))
  } else if (['Shove','Elbow','Trip'].includes(face)) {
    ctx.save();ctx.translate(256,256);ctx.fillStyle='#f3ddb0';ctx.strokeStyle='#f3ddb0';ctx.lineWidth=15;ctx.lineCap='round';ctx.lineJoin='round'
    if(face==='Shove') {
      ctx.beginPath();ctx.moveTo(-34,40);ctx.lineTo(-49,0);ctx.lineTo(-36,-8);ctx.lineTo(-20,12);ctx.lineTo(-25,-48);ctx.quadraticCurveTo(-17,-60,-10,-48);ctx.lineTo(-5,-8);ctx.lineTo(-3,-62);ctx.quadraticCurveTo(5,-70,12,-60);ctx.lineTo(14,-8);ctx.lineTo(23,-53);ctx.quadraticCurveTo(32,-61,37,-49);ctx.lineTo(33,5);ctx.lineTo(43,-26);ctx.quadraticCurveTo(54,-34,57,-22);ctx.lineTo(45,38);ctx.quadraticCurveTo(0,75,-34,40);ctx.fill()
    } else if(face==='Elbow') {
      ctx.beginPath();ctx.moveTo(-55,35);ctx.lineTo(0,35);ctx.quadraticCurveTo(43,35,43,4);ctx.lineTo(43,-52);ctx.lineTo(13,-52);ctx.lineTo(13,3);ctx.lineTo(-55,3);ctx.closePath();ctx.fill()
    } else {
      ctx.rotate(.45);ctx.beginPath();ctx.moveTo(-10,-55);ctx.lineTo(20,-55);ctx.lineTo(20,28);ctx.lineTo(46,36);ctx.lineTo(46,51);ctx.lineTo(-28,51);ctx.lineTo(-28,25);ctx.lineTo(-10,20);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(-50,12);ctx.lineTo(-68,35);ctx.moveTo(-47,43);ctx.lineTo(-58,59);ctx.stroke()
    }
    ctx.restore()
  } else if (SYMBOLS[face]) drawCombatSymbol(ctx,SYMBOLS[face],512)
  else {
    const symbol = face.startsWith('Stamina')?'recover':face.startsWith('Focus')?'special':face.startsWith('Red')?'doubleHit':face.startsWith('Move')?'kick':null
    if (symbol) { ctx.save();ctx.translate(82,56);ctx.scale(.68,.68);drawCombatSymbol(ctx,symbol,512);ctx.restore() }
    ctx.fillStyle='#f3ddb0';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 43px Georgia'
    ctx.fillText(symbol ? face.slice(face.indexOf('+')) : face,256,symbol?305:256,165)
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;map.anisotropy=8
  return map
}

function metalGrain(iron:boolean) {
  const c=document.createElement('canvas');c.width=c.height=512
  const ctx=c.getContext('2d')!,p=ctx.createImageData(512,512)
  let seed=1839;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  for(let y=0;y<512;y++) {const brush=rand()*24;for(let x=0;x<512;x++) {
    const v=iron?155+rand()*78:192+brush+rand()*14,i=(y*512+x)*4
    p.data[i]=p.data[i+1]=p.data[i+2]=v;p.data[i+3]=255
  }}
  ctx.putImageData(p,0,0)
  const map=new THREE.CanvasTexture(c);map.anisotropy=8;return map
}

/** Reference-set dice only. Does not replace the match engine's distributions. */
export function ComponentDie({ id, diameter=1.8, x=0, z=0, floor=0, index=0, studyFace, studyDesign }: {id:string;diameter?:number;x?:number;z?:number;floor?:number;index?:number;studyFace?:number;studyDesign?:string}) {
  const spec = BY_ID[id], d6=spec.faces!.length===6, scale=diameter/.84
  const shape = useMemo(() => d6 ? {geometry:new RoundedBoxGeometry(.58,.58,.58,3,.035),faceNormals:[]} : createBeveledOctahedron(.42,.032),[d6])
  const pose = useMemo(() => {
    const q = d6 ? new THREE.Quaternion() : new THREE.Quaternion().setFromUnitVectors(shape.faceNormals[studyFace ?? (index+3)%8],studyFace === undefined ? new THREE.Vector3(0,1,0) : new THREE.Vector3(2.5,3.15,4.7).normalize())
    if(studyFace !== undefined && !d6) {
      const group=shape.geometry.groups.find(g=>g.materialIndex===studyFace)!,positions=shape.geometry.getAttribute('position'),uv=shape.geometry.getAttribute('uv')
      const center=new THREE.Vector3(),top=new THREE.Vector3();let highest=-Infinity
      for(let i=group.start;i<group.start+3;i++){const point=new THREE.Vector3().fromBufferAttribute(positions,i);center.add(point);if(uv.getY(i)>highest){highest=uv.getY(i);top.copy(point)}}
      const up=top.sub(center.multiplyScalar(1/3)).applyQuaternion(q).normalize(),normal=new THREE.Vector3(2.5,3.15,4.7).normalize()
      const targetUp=new THREE.Vector3(0,1,0).addScaledVector(normal,-normal.y).normalize()
      const angle=Math.atan2(normal.dot(new THREE.Vector3().crossVectors(up,targetUp)),up.dot(targetUp))
      q.premultiply(new THREE.Quaternion().setFromAxisAngle(normal,angle))
    }
    if(studyFace === undefined) q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),.25+(index%3)*.21))
    const p=shape.geometry.getAttribute('position'),v=new THREE.Vector3();let min=Infinity
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyQuaternion(q);min=Math.min(min,v.y)}
    return {q,y:floor-min*scale+.002}
  },[shape,d6,index,floor,scale,studyFace])
  const study=studyFace !== undefined && ['bronze','iron','platinum'].includes(id)
  const mats=useMemo(()=>{
    const metal=['bronze','iron','platinum'].includes(id),platinum=id==='platinum',iron=id==='iron'
    const grain=metal?metalGrain(iron):null
    const roughness=platinum?.23:iron?.48:.34
    const finish={roughness:metal?roughness:.43,metalness:metal?1:0,envMapIntensity:metal?(platinum?2.4:1.8):.3,
      ...(grain?{bumpMap:grain,bumpScale:iron?.009:.0025,roughnessMap:grain}:{}),anisotropy:platinum?.35:0}
    const faceNames=study?spec.faces!.map((f,i)=>i===0||f==='Block'||f==='Double block'?studyDesign??'Pit buckler':f):spec.faces!
    const faces=faceNames.map(f=>new THREE.MeshPhysicalMaterial({map:componentFace(spec,f),...finish}))
    return d6?faces:[...faces,new THREE.MeshPhysicalMaterial({color:spec.color,...finish,roughness:metal?roughness*.72:.42})]
  },[spec,id,d6,study,studyDesign])
  useEffect(()=>()=>{const textures=new Set<THREE.Texture>();mats.forEach(m=>{for(const t of [m.map,m.bumpMap,m.roughnessMap])if(t)textures.add(t);m.dispose()});textures.forEach(t=>t.dispose())},[mats])
  useEffect(()=>()=>shape.geometry.dispose(),[shape])
  return <mesh name={`${id}_${d6?'D6':'D8'}`} geometry={shape.geometry} material={mats} quaternion={pose.q} scale={scale} position={[x,pose.y,z]} castShadow receiveShadow />
}

function PhysicalCard({url}: {url:string}) {
  const map=useTexture(url),image=map.image as HTMLImageElement,aspect=image.width/image.height,w=2.2,h=w/aspect
  return <group rotation={[-Math.PI/2,0,0]} position={[0,.02,0]}>
    <RoundedBox args={[w+.025,h+.025,.035]} radius={.025} smoothness={3} castShadow><meshStandardMaterial color="#c4a06d" roughness={.85}/></RoundedBox>
    <mesh position={[0,0,.019]}><planeGeometry args={[w,h]}/><meshStandardMaterial map={map} roughness={.88}/></mesh>
  </group>
}
function PhysicalToken({spec,url}:{spec:ComponentSpec;url:string}) {
  const map=useTexture(url)
  const face=useMemo(()=>{
    const shape=new THREE.Shape(),r=1.12
    for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4,x=Math.cos(a)*r,y=Math.sin(a)*r;if(i)shape.lineTo(x,y);else shape.moveTo(x,y)}shape.closePath()
    const g=new THREE.ShapeGeometry(shape),p=g.getAttribute('position'),uv=g.getAttribute('uv')
    for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/2.24+.5,p.getY(i)/2.24+.5)
    return g
  },[])
  useEffect(()=>()=>face.dispose(),[face])
  return <group><mesh position={[0,.1,0]} rotation={[0,Math.PI/8,0]} castShadow><cylinderGeometry args={[1.13,1.16,.2,8]}/><meshStandardMaterial color={spec.color} metalness={.3} roughness={.5}/></mesh>
    <mesh position={[0,.177,0]} rotation={[0,Math.PI/8,0]} castShadow><cylinderGeometry args={[1.13,1.15,.046,8]}/><meshStandardMaterial color="#a68048" metalness={.75} roughness={.4}/></mesh>
    <mesh geometry={face} position={[0,.202,0]} rotation={[-Math.PI/2,0,0]}><meshStandardMaterial map={map} roughness={.68}/></mesh></group>
}
function StudyCamera({face}:{face:number}) {
  const {camera,invalidate}=useThree()
  useEffect(()=>{camera.position.set(2.5,3.8,4.7);camera.lookAt(0,.65,0);invalidate()},[camera,invalidate,face])
  return null
}
export function PiecePreview({spec,url}:{spec:ComponentSpec;url?:string}) {
  const studyFace=0
  const thumbs=useMemo(()=>TIERED_SHIELDS.map(idea=>tieredShieldThumbnail(idea.name)),[])
  const [selectedShield,setSelectedShield]=useState<string|null>(null)
  const selected=TIERED_SHIELDS.find(x=>x.name===selectedShield)??TIERED_SHIELDS.find(x=>x.tier===spec.id)??TIERED_SHIELDS[0]
  const defense=['bronze','iron','platinum'].includes(spec.id)
  return <>{defense&&<p className="shield-preview-label">Preview: {selected.name} · {selected.tier}</p>}<div className="piece-preview" aria-label={`${spec.title} interactive 3D preview`}><Canvas shadows camera={{position:[2.5,3.8,4.7],fov:35}} dpr={[1,1.5]}>
    {defense&&<StudyCamera key={selected.name} face={studyFace}/>}<color attach="background" args={['#201c17']}/><ambientLight intensity={.65}/><directionalLight position={[-3,7,5]} intensity={3} castShadow shadow-mapSize={[1024,1024]}/>
    <Suspense fallback={null}><HeroEnvironment/>
      {spec.category==='Dice'?<ComponentDie id={defense?selected.tier:spec.id} diameter={2.3} studyFace={defense?studyFace:undefined} studyDesign={defense?selected.name:undefined}/>:spec.category==='Resources'?<RoundedBox args={[.8,.8,.8]} position={[0,.402,0]} radius={.025} smoothness={3} castShadow receiveShadow><meshPhysicalMaterial color={spec.color} roughness={.78} metalness={0} specularIntensity={.18}/></RoundedBox>:spec.category==='Tokens'&&url?<PhysicalToken spec={spec} url={url}/>:url?<PhysicalCard url={url}/>:null}
    </Suspense>
    <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[200,200]}/><meshStandardMaterial color="#28231d" roughness={1}/></mesh>
    <OrbitControls target={[0,spec.category==='Dice'?.65:.2,0]} minDistance={3.5} maxDistance={12} maxPolarAngle={Math.PI/2-.04} enablePan={false}/>
  </Canvas><span>Drag to turn · Scroll to zoom</span></div>
    {defense&&<section className="endurance-study" aria-label="Defense shield options"><h3>Nine shields · three quality tiers</h3><p>Bronze: battered basics. Iron: reinforced military gear. Platinum: finely crafted prestige armor.</p>{(['bronze','iron','platinum'] as const).map(tier=><div key={tier}><h4 className="shield-tier-title">{tier}</h4><div className="endurance-options">{TIERED_SHIELDS.map((idea,i)=>idea.tier===tier&&<button key={idea.name} aria-pressed={selected.name===idea.name} onClick={()=>setSelectedShield(idea.name)}><img src={thumbs[i]} alt=""/><span>{i+1}. {idea.name}</span></button>)}</div></div>)}<p className="endurance-caption">{selected.name} · {selected.tier}: {selected.description}</p><p className="hint">Preview options only. The board keeps the current shield until you choose a replacement.</p></section>}</>
}


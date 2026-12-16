import { CardVisual } from '../cardRendering/cardRendering'
import { ApprovedDie } from '../../dice/approved/ApprovedDie'
import { approvedDieId } from '../../dice/approved/approvedDice'
import { drawMasteryMark } from './masteryGlyphs'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { createBeveledOctahedron } from '../../dice/geometry/beveledOctahedron'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { drawCombatSymbol } from '../../dice/symbols/drawSymbol'
import type { FaceSymbol } from '../../../data'
import { BY_ID, type ComponentSpec } from './componentCatalog'
import { isArmorDie } from './armorDice'
import { APPROVED_ARMOR_FINISHES, ARMOR_FINISH_STUDIES, SAVED_WOOD_DICE, STEEL_FINISH_METALNESS, TAN_WOOD_VARIANTS, tanWoodSurface } from './tanWoodDice'
import { HeroEnvironment } from './HeroBoard'
import { drawDefenseMark, drawResourceMark, drawRerollMark } from './diceGlyphs'

const SYMBOLS: Record<string,FaceSymbol> = { Blank:'blank', Hit:'hit', 'Double hit':'doubleHit',Crit:'critical',Block:'shield','Double block':'doubleShield',Reroll:'reroll',Precision:'precision',Lock:'lock',Commit:'commit',Wild:'wild',Kick:'kick' }
export function componentFace(spec: ComponentSpec, face: string) {
  const c = document.createElement('canvas'); c.width = c.height = 512
  const ctx = c.getContext('2d')!
  ctx.fillStyle = spec.color!; ctx.fillRect(0,0,512,512)
  // Deterministic fine pigment, visible close up without looking like marble.
  for (let i=0;i<1600;i++) { ctx.fillStyle = i%2?'#ffffff06':'#00000005'; ctx.fillRect((i*137)%512,(i*277)%512,2,2) }
  if (spec.id === 'green' || spec.id.startsWith('mastery-')) {
    const previewMarks: Record<string, string> = {
      'mastery-blunt': 'Weapon Reroll Hammer Forged Gaps',
      'mastery-axe': 'Weapon Reroll Axe Double Gaps',
      'mastery-spear': 'Weapon Reroll Spear Gaps',
      'mastery-sword': 'Weapon Reroll Greatsword Gaps',
      'mastery-dagger': 'Weapon Reroll Dagger Gaps',
    }
    drawMasteryMark(ctx, face === 'Reroll' ? previewMarks[spec.id] ?? face : face)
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

type ComponentDieProps = {id:string;diameter?:number;x?:number;z?:number;floor?:number;index?:number;studyFace?:number;woodVariant?:number;rollable?:boolean}
export function ComponentDie(props: ComponentDieProps) {
  const id = approvedDieId(props.id)
  return id && props.woodVariant === undefined
    ? <ApprovedDie {...props} id={id} faces={BY_ID[id].faces!} />
    : <ProceduralComponentDie {...props} />
}

/** Retained for other dice and explicitly selected historical finish studies. */
function ProceduralComponentDie({ id, diameter=1.8, x=0, z=0, floor=0, index=0, studyFace, woodVariant, rollable=true }: ComponentDieProps) {
  const armorIcon = useTexture('/models/props/player-board-lab/hero/components/' + (id === 'wood' ? 'armor-shield-matched.png' : 'armor-bronze-shield-matched.png'))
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
  const mats=useMemo(()=>{
    const armor=isArmorDie(id), variant=woodVariant??APPROVED_ARMOR_FINISHES[id]??SAVED_WOOD_DICE.charcoal
    const metal=false,steel=false,iron=false
    const grain=metal?metalGrain(iron):null
    const roughness=steel?.23:iron?.48:.34
    const finish={roughness:metal?roughness:.43,metalness:metal?1:0,envMapIntensity:metal?(steel?2.4:1.8):.3,
      ...(grain?{bumpMap:grain,bumpScale:iron?.009:.0025,roughnessMap:grain}:{}),anisotropy:steel?.35:0}
    const faceNames=spec.faces!
    const faces=faceNames.map((f,i)=>{
      if(armor) {const {map,bump}=tanWoodSurface(armorIcon.image as HTMLImageElement,f,variant,19+i*17,id);return new THREE.MeshPhysicalMaterial({map,bumpMap:bump,bumpScale:.012,roughness:TAN_WOOD_VARIANTS[variant].roughness,metalness:id === 'steel' ? STEEL_FINISH_METALNESS[variant] ?? 0 : 0,envMapIntensity:id === 'steel' && variant >= 28 ? 1.1 : .45})}
      return new THREE.MeshPhysicalMaterial({map:componentFace(spec,f),...finish})
    })
    return d6?faces:[...faces,new THREE.MeshPhysicalMaterial({color:armor?TAN_WOOD_VARIANTS[variant].color:spec.color,...finish,...(id === 'steel' && variant >= 28 ? {metalness:STEEL_FINISH_METALNESS[variant],envMapIntensity:1.1} : {}),roughness:armor?TAN_WOOD_VARIANTS[variant].roughness:.42})]
  },[spec,id,d6,woodVariant,armorIcon])
  useEffect(()=>()=>{const textures=new Set<THREE.Texture>();mats.forEach(m=>{for(const t of [m.map,m.bumpMap,m.roughnessMap])if(t)textures.add(t);m.dispose()});textures.forEach(t=>t.dispose())},[mats])
  useEffect(()=>()=>shape.geometry.dispose(),[shape])
  return <mesh userData={rollable?{rollSymbols:spec.faces,rollNormals:d6?[new THREE.Vector3(1,0,0),new THREE.Vector3(-1,0,0),new THREE.Vector3(0,1,0),new THREE.Vector3(0,-1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(0,0,-1)]:shape.faceNormals}:{inventoryDie:true}} name={`${id}_${d6?'D6':'D8'}`} geometry={shape.geometry} material={mats} quaternion={pose.q} scale={scale} position={[x,pose.y,z]} castShadow receiveShadow />
}

function PhysicalCard({url,backUrl,flipped=false}: {url:string;backUrl?:string;flipped?:boolean}) {
  const map=useTexture(url),image=map.image as HTMLImageElement,aspect=image.width/image.height,w=2.2,h=w/aspect
  const back=useTexture(backUrl || '/models/props/player-board-lab/hero/card-back-crest.png')
  return <group rotation={[-Math.PI/2,0,0]} position={[0,.002,0]}><group rotation={[0,flipped?Math.PI:0,0]}>
    <CardVisual width={w} height={h} thickness={.001} front={map} back={back} />
  </group></group>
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
export function PiecePreview({spec,url,backUrl}:{spec:ComponentSpec;url?:string;backUrl?:string}) {
  const [flipped,setFlipped]=useState(false)
  const [woodVariant,setWoodVariant]=useState<number>(ARMOR_FINISH_STUDIES[spec.id]?.[0]??SAVED_WOOD_DICE.charcoal)
  const [masteryFace,setMasteryFace]=useState(0)
  const mastery=spec.id==='green'||spec.id.startsWith('mastery-')
  const concentration=spec.id==='concentration'
  const defense=isArmorDie(spec.id)
  const studyFace=mastery?masteryFace:concentration?0:spec.faces?.findIndex(f=>f==='Block')??0
  return <>{mastery&&<div className="preview-modes" role="group" aria-label="Mastery die faces">{[...new Set(spec.faces)].map(face=><button key={face} aria-pressed={spec.faces![masteryFace]===face} onClick={()=>setMasteryFace(spec.faces!.indexOf(face))}>{face}</button>)}</div>}{new URLSearchParams(window.location.search).has('experiments')&&ARMOR_FINISH_STUDIES[spec.id]&&<div className="preview-modes" role="group" aria-label="Armor die finish variants">{ARMOR_FINISH_STUDIES[spec.id].map(i=><button key={i} aria-pressed={woodVariant===i} onClick={()=>setWoodVariant(i)}>{TAN_WOOD_VARIANTS[i].name}{i===SAVED_WOOD_DICE.darkWalnut?' · Saved':null}</button>)}</div>}{backUrl&&<div className="preview-modes"><button type="button" aria-pressed={flipped} onClick={()=>setFlipped(value=>!value)}>{flipped?'Flip to front':'Flip to back'}</button><span aria-live="polite">{flipped?'Back':'Front'} facing up</span></div>}<div className="piece-preview" aria-label={`${spec.title} interactive 3D preview`}><Canvas shadows camera={{position:[2.5,3.8,4.7],fov:35}} dpr={[1,1.5]}>
    {(defense||concentration||mastery)&&<StudyCamera key={spec.id} face={studyFace}/>}<color attach="background" args={['#201c17']}/><ambientLight intensity={.65}/><directionalLight position={[-3,7,5]} intensity={3} castShadow shadow-mapSize={[1024,1024]}/>
    <Suspense fallback={null}><HeroEnvironment/>
      {spec.category==='Dice'?<ComponentDie id={spec.id} woodVariant={new URLSearchParams(window.location.search).has('experiments')&&ARMOR_FINISH_STUDIES[spec.id]?woodVariant:undefined} diameter={2.3} studyFace={defense||concentration||mastery?studyFace:undefined}/>:spec.category==='Resources'?<RoundedBox args={[.8,.8,.8]} position={[0,.402,0]} radius={.025} smoothness={3} castShadow receiveShadow><meshPhysicalMaterial color={spec.color} roughness={.78} metalness={0} specularIntensity={.18}/></RoundedBox>:spec.category==='Tokens'&&url?<PhysicalToken spec={spec} url={url}/>:url?<PhysicalCard url={url} backUrl={backUrl} flipped={flipped}/>:null}
    </Suspense>
    <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[200,200]}/><meshStandardMaterial color="#28231d" roughness={1}/></mesh>
    <OrbitControls target={[0,spec.category==='Dice'?.65:.2,0]} minDistance={3.5} maxDistance={12} maxPolarAngle={Math.PI/2-.04} enablePan={false}/>
  </Canvas><span>Drag to turn · Scroll to zoom</span></div>
    {defense&&<section className="endurance-study"><h3>Wood → Bronze → Iron → Steel</h3><p>Approved sculpted dice: Black Walnut v1.1, bronze shield, Roman iron shield, and gunmetal steel with gold eagle shields.</p></section>}</>
}

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ComponentDie } from './playerBoardLab/ComponentPieces'
import { BY_ID, DICE } from './playerBoardLab/componentCatalog'
import { useDiceBox } from './DiceBoxContext'
import { boxLayout } from './boardDiceInventory'
import { TabletopPiece } from './TabletopPieces'
import { TRAY_D8_TIP_WORLD } from './diceDimensions'
import { TABLE } from './TableSurface'
import { advanceDieToss, type DieToss } from './tabletopSelection'
import { playTossSound, playClackSound, prepareTabletopAudio } from '../dice/diceSound'
import { stepBoxDiceCollisions, type BoxDiceBody } from './boxDiceCollisions'
import { startBoxDieToss } from './boxDieToss'
import { diceBoxRestPosition, dropBoxDie, BOX_SCALE as SCALE } from './diceBoxPlacement'
const START:[number,number,number]=[7.8,TABLE.topY+.12*SCALE+.008,8]
function BoxDie({id,x,z,nonce,onResult,halfW,halfD,bodies,onReady}:{id:string;x:number;z:number;nonce:number;onResult:()=>void;halfW:number;halfD:number;bodies:Set<BoxDiceBody>;onReady:(ready:boolean)=>void}) {
 const scene=useThree(s=>s.scene),carrier=useRef<THREE.Object3D|null>(null)
 const root=useRef<THREE.Group>(null),last=useRef(nonce),toss=useRef<DieToss|null>(null)
 const body=useRef<BoxDiceBody|null>(null)
 const finish=()=>{body.current?.velocity.set(0,0);if(toss.current){toss.current.origin.copy(toss.current.mover.position);advanceDieToss(toss.current,toss.current.duration);toss.current=null;onResult()}}
 const rollDie=()=>{if(!root.current)return;root.current.parent!.parent!.userData.networkRemote=false;finish();let mesh:THREE.Mesh|undefined;root.current.traverse(o=>{if(o instanceof THREE.Mesh&&o.userData.rollNormals)mesh=o});if(mesh){toss.current=startBoxDieToss(mesh,root.current.parent!.parent!,carrier.current!,halfW,halfD);if(toss.current&&body.current&&body.current.piece.parent===carrier.current){body.current.velocity.set(toss.current.travel.x*3.3,toss.current.travel.z*3.3);toss.current.travel.set(0,0,0)}}}
 useEffect(()=>{const piece=root.current!.parent!.parent!;carrier.current=piece.parent;let mesh:THREE.Mesh|undefined;root.current!.traverse(o=>{if(o instanceof THREE.Mesh&&o.userData.rollNormals)mesh=o});if(mesh){body.current={piece,mesh,velocity:new THREE.Vector2()};bodies.add(body.current);onReady(true)}return()=>{if(body.current){bodies.delete(body.current);onReady(false)}if(piece.parent!==carrier.current)piece.removeFromParent()}},[])
 const drop=useCallback((world:THREE.Vector3)=>{
  root.current!.parent!.parent!.userData.networkRemote=false
  return dropBoxDie(scene,carrier.current!,root.current!.parent!.parent!,world,halfW,halfD)
 },[scene,halfW,halfD])
 useFrame((_,dt)=>{
  if(last.current!==nonce&&root.current){last.current=nonce;rollDie()}
  if(toss.current&&body.current?.piece.parent===carrier.current)toss.current.origin.copy(toss.current.mover.position)
  if(toss.current&&advanceDieToss(toss.current,dt)){onResult();toss.current=null;playClackSound(.4)}
 },-1)
 return <TabletopPiece position={[x,.015,z]} onDrop={drop} onRoll={rollDie}><group ref={root} onPointerDown={finish}><ComponentDie id={id} diameter={TRAY_D8_TIP_WORLD/SCALE}/></group></TabletopPiece>
}

export function MovableDiceBox() {
 const bodies=useMemo(()=>new Set<BoxDiceBody>(),[]),tray=useRef<THREE.Group>(null)
 const box=useDiceBox()!
 const dice=useMemo(()=>Object.entries(box.pool.rows).flatMap(([row,ids])=>ids.map((id,i)=>({id,key:row+':'+i}))),[box.pool.rows])
 const layout=boxLayout(dice.length),w=layout.halfW*2,d=layout.halfD*2
 useFrame((_,dt)=>{if(tray.current)stepBoxDiceCollisions([...bodies].filter(body=>!body.piece.userData.networkRemote),tray.current,layout.halfW,layout.halfD,dt)})
 const [nonce,setNonce]=useState(0),[rolling,setRolling]=useState(false),[readyCount,setReadyCount]=useState(0)
 const onReady=useCallback((ready:boolean)=>setReadyCount(count=>count+(ready?1:-1)),[])
 const done=useRef(new Set<string>()),expected=useRef(0)
 const [extra,setExtra]=useState('black')
 const roll=useCallback(()=>{if(!dice.length||rolling||readyCount!==dice.length)return;prepareTabletopAudio();playTossSound();done.current.clear();expected.current=dice.length;setRolling(true);setNonce(n=>n+1)},[dice.length,rolling,readyCount])
 const scene=useThree(s=>s.scene)
 const drop=useCallback((p:THREE.Vector3)=>diceBoxRestPosition(scene,p,layout.halfW,layout.halfD),[scene,layout.halfW,layout.halfD])

 const signature=JSON.stringify(box.pool)
 const [previous,setPrevious]=useState(signature)
 if(previous!==signature){setPrevious(signature);setRolling(false)}
 return <TabletopPiece position={START} onDrop={drop} onRoll={roll} dragHandleOnly>
  <group ref={tray} name="Movable_roll_box" scale={SCALE}>
   <GrabHandle x={layout.halfW-.12} z={layout.halfD+.28}/>
   <mesh position={[0,-.06,0]} receiveShadow><boxGeometry args={[w,.12,d]}/><meshStandardMaterial color="#3a3228" roughness={.9}/></mesh>
   <mesh rotation={[-Math.PI/2,0,0]} position={[0,.01,0]} receiveShadow><planeGeometry args={[w-.35,d-.35]}/><meshStandardMaterial color="#2c4a38" roughness={1}/></mesh>
   {[[0,.425,-d/2+.11,w,.85,.22],[0,.425,d/2-.11,w,.85,.22],[-w/2+.11,.425,0,.22,.85,d],[w/2-.11,.425,0,.22,.85,d]].map((v,i)=><mesh key={i} position={[v[0],v[1],v[2]]} castShadow><boxGeometry args={[v[3],v[4],v[5]]}/><meshStandardMaterial color="#5a4a38" roughness={.75}/></mesh>)}
   {dice.map((die,i)=><Suspense key={signature+die.key} fallback={null}><BoxDie onReady={onReady} id={die.id} x={(i%layout.columns-(layout.columns-1)/2)*.92} z={(Math.floor(i/layout.columns)-(layout.rows-1)/2)*.92} nonce={nonce} halfW={layout.halfW} halfD={layout.halfD} bodies={bodies} onResult={()=>{done.current.add(die.key);if(done.current.size>=expected.current)setRolling(false)}}/></Suspense>)}
   <mesh position={[0,.75,layout.halfD+.26]} castShadow><boxGeometry args={[w,.2,.76]}/><meshStandardMaterial color="#5a4a38" roughness={.75}/></mesh>
   <RimButton label={readyCount!==dice.length?'LOADING…':rolling?'ROLLING…':'ROLL '+dice.length} x={-.85} z={layout.halfD+.25} width={1.45} color="#315b39" disabled={rolling||!dice.length||readyCount!==dice.length} onClick={roll}/>
   <RimButton label="CLEAR" x={.85} z={layout.halfD+.25} width={1.05} onClick={box.clear}/>
   <mesh position={[0,.75,-layout.halfD-.56]} castShadow><boxGeometry args={[w,.2,1.36]}/><meshStandardMaterial color="#5a4a38" roughness={.75}/></mesh>
   <RimButton label="+ RED" x={-1.36} z={-layout.halfD-.88} width={1.22} color="#a52c26" onClick={()=>box.add('red')}/>
   <RimButton label="+ BLACK" x={0} z={-layout.halfD-.88} width={1.22} color="#191919" onClick={()=>box.add('black')}/>
   <RimButton label="+ WHITE" x={1.36} z={-layout.halfD-.88} width={1.22} color="#e9e2d1" ink="#25211b" onClick={()=>box.add('white')}/>
   <RimButton label="‹" x={-1.76} z={-layout.halfD-.25} width={.4} onClick={()=>setExtra(DICE[(DICE.findIndex(d=>d.id===extra)+DICE.length-1)%DICE.length].id)}/>
   <RimButton label={BY_ID[extra].title} x={-.4} z={-layout.halfD-.25} width={2.1} onClick={()=>setExtra(DICE[(DICE.findIndex(d=>d.id===extra)+1)%DICE.length].id)}/>
   <RimButton label="ADD DIE" x={1.32} z={-layout.halfD-.25} width={1.25} onClick={()=>box.add(extra)}/>

  </group>
 </TabletopPiece>
}

function RimButton({label,x,z,width,onClick,disabled=false,color='#695435',ink='#f9e8bc'}:{label:string;x:number;z:number;width:number;onClick:()=>void;disabled?:boolean;color?:string;ink?:string}) {
 const [hover,setHover]=useState(false),[pressed,setPressed]=useState(false)
 const texture=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d')!;ctx.fillStyle=ink;ctx.font='bold 48px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,64,480);const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t},[label,ink])
 useEffect(()=>()=>texture.dispose(),[texture])
 return <group name={'Roll_box_button_'+label} position={[x,pressed?.87:.9,z]} onPointerDown={e=>{e.stopPropagation();if(!disabled)setPressed(true)}} onPointerUp={e=>{e.stopPropagation();setPressed(false)}} onPointerOver={e=>{e.stopPropagation();setHover(true)}} onPointerOut={()=>{setHover(false);setPressed(false)}} onClick={e=>{e.stopPropagation();if(!disabled)onClick()}}>
  <mesh castShadow><boxGeometry args={[width,.12,.5]}/><meshStandardMaterial color={disabled?'#48443b':hover?'#977841':color} roughness={.45} metalness={.25}/></mesh>
  <mesh position={[0,.061,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[width*.92,.32]}/><meshBasicMaterial map={texture} transparent depthWrite={false} opacity={disabled?.4:1}/></mesh>
 </group>
}

function GrabHandle({x,z}:{x:number;z:number}) {
 const texture=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d')!;ctx.strokeStyle='#f8e4b0';ctx.fillStyle='#f8e4b0';ctx.lineWidth=13;ctx.lineJoin='round';ctx.lineCap='round';
 // Open grab-hand silhouette, drawn directly so it does not depend on emoji fonts.
 ctx.beginPath();ctx.moveTo(72,206);ctx.lineTo(36,143);ctx.quadraticCurveTo(28,122,46,121);ctx.lineTo(74,149);ctx.lineTo(67,66);ctx.quadraticCurveTo(68,45,83,50);ctx.lineTo(95,113);ctx.lineTo(96,40);ctx.quadraticCurveTo(108,23,119,42);ctx.lineTo(124,110);ctx.lineTo(133,48);ctx.quadraticCurveTo(145,33,155,51);ctx.lineTo(153,116);ctx.lineTo(170,73);ctx.quadraticCurveTo(185,63,191,82);ctx.lineTo(179,167);ctx.lineTo(160,206);ctx.closePath();ctx.stroke();
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t},[])
 useEffect(()=>()=>texture.dispose(),[texture])
 return <group name="Box_grab_hand" userData={{dragHandle:true}} position={[x,.94,z]}>
 <mesh castShadow><boxGeometry args={[.68,.16,.68]}/><meshStandardMaterial color="#936c2c" metalness={.5} roughness={.4}/></mesh>
 <mesh position={[0,.081,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.58,.58]}/><meshBasicMaterial map={texture} transparent depthWrite={false}/></mesh>
 </group>
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { ComponentDie } from './playerBoardLab/ComponentPieces'
import { BY_ID, DICE } from './playerBoardLab/componentCatalog'
import { useDiceBox } from './DiceBoxContext'
import { boxLayout } from './boardDiceInventory'
import { TabletopPiece } from './TabletopPieces'
import { TABLE } from './TableSurface'
import { startDieToss, advanceDieToss, type DieToss } from './tabletopSelection'
import { playTossSound, playClackSound, prepareTabletopAudio } from '../dice/diceSound'
import { diceBoxRestPosition, BOX_SCALE as SCALE } from './diceBoxPlacement'
const START:[number,number,number]=[7.8,TABLE.topY+.12*SCALE+.008,8]
function BoxDie({id,x,z,nonce,onResult}:{id:string;x:number;z:number;nonce:number;onResult:(result:string)=>void}) {
 const root=useRef<THREE.Group>(null),last=useRef(nonce),toss=useRef<DieToss|null>(null)
 useFrame((_,dt)=>{
  if(last.current!==nonce&&root.current){
   let mesh:THREE.Mesh|undefined;root.current.traverse(o=>{if(o instanceof THREE.Mesh&&o.userData.rollNormals)mesh=o})
   if(mesh){last.current=nonce;toss.current=startDieToss(mesh);if(toss.current){toss.current.travel.set(0,0,0);toss.current.height=.55}}
  }
  if(toss.current&&advanceDieToss(toss.current,dt)){
   const mesh=toss.current.mesh,normals=mesh.userData.rollNormals as THREE.Vector3[]
   const face=normals.map(n=>n.clone().applyQuaternion(mesh.quaternion).y).reduce((best,y,i,all)=>y>all[best]?i:best,0)
   onResult(BY_ID[id].faces![face]);toss.current=null;playClackSound(.4)
  }
 })
 return <group ref={root} position={[x,.015,z]}><ComponentDie id={id} diameter={.84}/></group>
}
export function MovableDiceBox() {
 const box=useDiceBox()!
 const dice=useMemo(()=>Object.entries(box.pool.rows).flatMap(([row,ids])=>ids.map((id,i)=>({id,key:row+':'+i}))),[box.pool.rows])
 const layout=boxLayout(dice.length),w=layout.halfW*2,d=layout.halfD*2
 const [nonce,setNonce]=useState(0),[results,setResults]=useState<Record<string,string>>({}),[rolling,setRolling]=useState(false)
 const done=useRef(new Set<string>()),expected=useRef(0)
 const [extra,setExtra]=useState('black')
 const roll=useCallback(()=>{if(!dice.length||rolling)return;prepareTabletopAudio();playTossSound();done.current.clear();expected.current=dice.length;setResults({});setRolling(true);setNonce(n=>n+1)},[dice.length,rolling])
 const scene=useThree(s=>s.scene)
 const drop=useCallback((p:THREE.Vector3)=>diceBoxRestPosition(scene,p,layout.halfW,layout.halfD),[scene,layout.halfW,layout.halfD])
 const [showResults,setShowResults]=useState(false)

 const signature=JSON.stringify(box.pool)
 const [previous,setPrevious]=useState(signature)
 if(previous!==signature){setPrevious(signature);setRolling(false);setResults({})}
 return <TabletopPiece position={START} onDrop={drop} onRoll={roll}>
  <group name="Movable_roll_box" scale={SCALE}>
   <mesh position={[0,-.06,0]} receiveShadow><boxGeometry args={[w,.12,d]}/><meshStandardMaterial color="#3a3228" roughness={.9}/></mesh>
   <mesh rotation={[-Math.PI/2,0,0]} position={[0,.01,0]} receiveShadow><planeGeometry args={[w-.35,d-.35]}/><meshStandardMaterial color="#2c4a38" roughness={1}/></mesh>
   {[[0,.425,-d/2+.11,w,.85,.22],[0,.425,d/2-.11,w,.85,.22],[-w/2+.11,.425,0,.22,.85,d],[w/2-.11,.425,0,.22,.85,d]].map((v,i)=><mesh key={i} position={[v[0],v[1],v[2]]} castShadow><boxGeometry args={[v[3],v[4],v[5]]}/><meshStandardMaterial color="#5a4a38" roughness={.75}/></mesh>)}
   {dice.map((die,i)=><BoxDie key={signature+die.key} id={die.id} x={(i%layout.columns-(layout.columns-1)/2)*.92} z={(Math.floor(i/layout.columns)-(layout.rows-1)/2)*.92} nonce={nonce} onResult={face=>{setResults(old=>({...old,[die.key]:face}));done.current.add(die.key);if(done.current.size>=expected.current)setRolling(false)}}/>)}
   <mesh position={[0,.75,layout.halfD+.26]} castShadow><boxGeometry args={[w,.2,.76]}/><meshStandardMaterial color="#5a4a38" roughness={.75}/></mesh>
   <RimButton label={rolling?'ROLLING…':'ROLL '+dice.length} x={-1.38} z={layout.halfD+.25} width={1.18} color="#315b39" disabled={rolling||!dice.length} onClick={roll}/>
   <RimButton label="CLEAR" x={0} z={layout.halfD+.25} width={1.05} onClick={box.clear}/>
   <RimButton label="RESULTS" x={1.36} z={layout.halfD+.25} width={1.2} onClick={()=>setShowResults(v=>!v)}/>
   <mesh position={[0,.75,-layout.halfD-.26]} castShadow><boxGeometry args={[w,.2,.76]}/><meshStandardMaterial color="#5a4a38" roughness={.75}/></mesh>
   <RimButton label="‹" x={-1.76} z={-layout.halfD-.25} width={.4} onClick={()=>setExtra(DICE[(DICE.findIndex(d=>d.id===extra)+DICE.length-1)%DICE.length].id)}/>
   <RimButton label={BY_ID[extra].title} x={-.4} z={-layout.halfD-.25} width={2.1} onClick={()=>setExtra(DICE[(DICE.findIndex(d=>d.id===extra)+1)%DICE.length].id)}/>
   <RimButton label="ADD DIE" x={1.32} z={-layout.halfD-.25} width={1.25} disabled={dice.length>=50} onClick={()=>box.load(box.pool.player??'A','extra',[...(box.pool.rows.extra??[]),extra])}/>
   {showResults&&<Html center position={[0,1.1,0]} distanceFactor={10} zIndexRange={[40,0]}><div className="table-dice-panel" style={{width:210,pointerEvents:'none'}}><strong>Roll results</strong>{Object.keys(results).length?dice.map(die=><div key={die.key}>{BY_ID[die.id].title}: {results[die.key]??'…'}</div>):<div>Roll the dice to see results.</div>}</div></Html>}

  </group>
 </TabletopPiece>
}

function RimButton({label,x,z,width,onClick,disabled=false,color='#695435'}:{label:string;x:number;z:number;width:number;onClick:()=>void;disabled?:boolean;color?:string}) {
 const [hover,setHover]=useState(false),[pressed,setPressed]=useState(false)
 const texture=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#f9e8bc';ctx.font='bold 48px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,64,480);const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t},[label])
 useEffect(()=>()=>texture.dispose(),[texture])
 return <group name={'Roll_box_button_'+label} position={[x,pressed?.87:.9,z]} onPointerDown={e=>{e.stopPropagation();if(!disabled)setPressed(true)}} onPointerUp={e=>{e.stopPropagation();setPressed(false)}} onPointerOver={e=>{e.stopPropagation();setHover(true)}} onPointerOut={()=>{setHover(false);setPressed(false)}} onClick={e=>{e.stopPropagation();if(!disabled)onClick()}}>
  <mesh castShadow><boxGeometry args={[width,.12,.5]}/><meshStandardMaterial color={disabled?'#48443b':hover?'#977841':color} roughness={.45} metalness={.25}/></mesh>
  <mesh position={[0,.061,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[width*.92,.32]}/><meshBasicMaterial map={texture} transparent depthWrite={false} opacity={disabled?.4:1}/></mesh>
 </group>
}

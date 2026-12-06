import { useCallback, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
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
import { PLAYER_COLORS } from './tabletopEquipment'
const SCALE=.92
const START:[number,number,number]=[7.8,TABLE.topY+.04,8]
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
 const drop=useCallback((p:THREE.Vector3)=>new THREE.Vector3(THREE.MathUtils.clamp(p.x,-13+layout.halfW*SCALE+.1,13-layout.halfW*SCALE-.1),TABLE.topY+.04,THREE.MathUtils.clamp(p.z,-13+layout.halfD*SCALE+.1,13-layout.halfD*SCALE-.1)),[layout.halfW,layout.halfD])
 const signature=JSON.stringify(box.pool)
 const [previous,setPrevious]=useState(signature)
 if(previous!==signature){setPrevious(signature);setRolling(false);setResults({})}
 return <TabletopPiece position={START} onDrop={drop} onRoll={roll}>
  <group name="Movable_roll_box" scale={SCALE}>
   <mesh position={[0,-.06,0]} receiveShadow><boxGeometry args={[w,.12,d]}/><meshStandardMaterial color="#3a3228" roughness={.9}/></mesh>
   <mesh rotation={[-Math.PI/2,0,0]} position={[0,.01,0]} receiveShadow><planeGeometry args={[w-.35,d-.35]}/><meshStandardMaterial color="#2c4a38" roughness={1}/></mesh>
   {[[0,.425,-d/2+.11,w,.85,.22],[0,.425,d/2-.11,w,.85,.22],[-w/2+.11,.425,0,.22,.85,d],[w/2-.11,.425,0,.22,.85,d]].map((v,i)=><mesh key={i} position={[v[0],v[1],v[2]]} castShadow><boxGeometry args={[v[3],v[4],v[5]]}/><meshStandardMaterial color="#5a4a38" roughness={.75}/></mesh>)}
   {dice.map((die,i)=><BoxDie key={signature+die.key} id={die.id} x={(i%layout.columns-(layout.columns-1)/2)*.92} z={(Math.floor(i/layout.columns)-(layout.rows-1)/2)*.92} nonce={nonce} onResult={face=>{setResults(old=>({...old,[die.key]:face}));done.current.add(die.key);if(done.current.size>=expected.current)setRolling(false)}}/>)}
   <Html center position={[0,.92,-layout.halfD-.22]} distanceFactor={10} zIndexRange={[40,0]}>
    <div className="table-dice-panel" style={{width:210}} onPointerDown={e=>e.stopPropagation()}>
     <div className="table-dice-title">Dice box · {dice.length} dice</div>
     <div role="status">{box.pool.player?PLAYER_COLORS[box.pool.player]+' · '+Object.keys(box.pool.rows).join(' + '):'Click a player-board row to load dice.'}</div>
     <small>Drag the wooden rim to move the box and its dice.</small>
     <button className="table-dice-roll" disabled={rolling||!dice.length} onClick={roll}>{rolling?'Rolling…':'Roll '+dice.length}</button>
     <button onClick={box.clear}>Clear box</button>
     <details><summary>Add individual dice</summary><select aria-label="Extra die type" value={extra} onChange={e=>setExtra(e.target.value)}>{DICE.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select><button disabled={dice.length>=50} onClick={()=>box.load(box.pool.player??'A','extra',[...(box.pool.rows.extra??[]),extra])}>Add die</button></details>
     {Object.keys(results).length>0&&<details><summary>Results</summary>{dice.map(die=><div key={die.key}>{BY_ID[die.id].title}: {results[die.key]??'…'}</div>)}</details>}
    </div>
   </Html>
  </group>
 </TabletopPiece>
}

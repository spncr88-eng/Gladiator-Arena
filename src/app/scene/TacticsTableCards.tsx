import {useSharedState} from '../multiplayer/client'
import { useEffect, useMemo, useState } from 'react'
import { Html, useTexture } from '@react-three/drei'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { COMPONENT_ROOT } from './playerBoardLab/componentCatalog'
import { TACTICS } from './playerBoardLab/tacticsCards'
import { PLAYER_COLORS, type Player } from './tabletopEquipment'
import { TABLE } from './TableSurface'
import { collectTactic, emptyTacticsHands, returnTactics, tacticsCardPosition } from './tacticsHand'
import { prepareCardSound, playCardActionSound } from '../dice/cardSound'
import { CARD_BACK_URL } from './playerBoardLab/cardBacks'
import { TabletopPiece } from './TabletopPieces'
import { CarriedTactic } from './CarriedTactic'
import './tactics-hand.css'

export function TacticsTableCards({localPlayer,placements=CHARACTER_MAT_PLACEMENTS,stacked=false}: {localPlayer: Player;placements?:Partial<Record<Player,{x:number;z:number;yaw:number}>>;stacked?:boolean}) {
  const back = useTexture(CARD_BACK_URL)
  const [played,setPlayed] = useSharedState<Record<Player,string|null>>('tactics-played',()=>({A:null,B:null,C:null,D:null}))
  const [locations,setLocations]=useSharedState<Partial<Record<Player,[number,number,number]>>>('tactics-locations',()=>({}))
  const [carrying,setCarrying]=useState<{player:Player;start:[number,number]}|null>(null)
  const source = useTexture(COMPONENT_ROOT + 'tactics.png')
  const cards = useMemo(() => TACTICS.map(spec => {
    const [x,y,w,h] = spec.rect!
    const canvas = document.createElement('canvas'); canvas.width=w; canvas.height=h
    canvas.getContext('2d')!.drawImage(source.image as HTMLImageElement,x,y,w,h,0,0,w,h)
    const map = new CanvasTexture(canvas); map.colorSpace=SRGBColorSpace; map.anisotropy=8
    return {spec,map,url:canvas.toDataURL(),aspect:w/h}
  }), [source])
  useEffect(() => () => cards.forEach(c => c.map.dispose()), [cards])
  const [hands,setHands] = useSharedState('tactics-hands',emptyTacticsHands)
  const [open,setOpen] = useState(true)
  const [hover,setHover] = useState<string|null>(null)
  const [alt,setAlt] = useState(false)
  useEffect(() => {setHover(null)}, [localPlayer])
  useEffect(() => {
    const down=(e:KeyboardEvent)=>{if(e.key==='Alt'){e.preventDefault();setAlt(true)}}
    const up=(e:KeyboardEvent)=>{if(e.key==='Alt'||!e.altKey)setAlt(false)}
    const clear=()=>{setAlt(false);setHover(null)}
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear)
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear)}
  }, [])
  const collect=(owner:Player,id:string)=>{
    if(owner!==localPlayer)return
    prepareCardSound();playCardActionSound('equip')
    setHands(h=>collectTactic(h,owner,localPlayer,id));setOpen(true)
  }
  const hand=hands[localPlayer].filter(id=>id!==played[localPlayer])
  const focused=cards.find(c=>c.spec.id===hover)
  return <>
    {Object.entries(placements).map(([owner,p])=><group key={owner} name={`Tactics_${owner}`} position={[p.x,TABLE.topY+.009,p.z]} rotation={[0,p.yaw,0]}>
      {cards.map((c,i)=>{
        if(hands[owner as Player].includes(c.spec.id)||played[owner as Player]===c.spec.id)return null
        const [x,z]=stacked?[1.45+i*.009,-1.25+i*.009]:tacticsCardPosition(i, owner as Player)
        return <mesh key={c.spec.id} name={`${owner}_${c.spec.id}`} position={[x,stacked?i*.004+.019:0,z]} rotation={[-Math.PI/2,0,0]}
          onPointerDown={e=>{if(e.button===0){e.stopPropagation();e.nativeEvent.stopPropagation()}}}
          onClick={e=>{if(e.button===0&&e.delta<4){e.stopPropagation();collect(owner as Player,c.spec.id)}}}>
          <planeGeometry args={[stacked?.504:.82,(stacked?.504:.82)/c.aspect]}/><meshStandardMaterial map={c.map} roughness={.9}/>
        </mesh>
      })}
      {played[owner as Player]&&carrying?.player!==owner&&<TabletopPiece
        key={played[owner as Player]!}
        position={locations[owner as Player]??[stacked?2.2:tacticsCardPosition(7,owner as Player)[0],.025,stacked?-.25:tacticsCardPosition(7,owner as Player)[1]]}
        flippable flipWidth={stacked?.504:.82}
        card={{key:owner+':played-tactic',component:played[owner as Player]!,player:owner as Player,slot:'played-tactic'}}
        preview={{front:back,back:cards.find(c=>c.spec.id===played[owner as Player])!.map,title:'Initiative card'}}>
        <group name={`PlacedTactic_${owner}`} rotation={[0,0,Math.PI]}>
          <mesh position={[0,-.001,0]} rotation={[Math.PI/2,0,Math.PI]}>
            <planeGeometry args={[stacked?.504:.82,(stacked?.504:.82)*1.45]}/><meshStandardMaterial map={back} transparent alphaTest={.1} roughness={.8}/>
          </mesh>
          <mesh position={[0,.001,0]} rotation={[-Math.PI/2,0,0]} receiveShadow>
            <planeGeometry args={[stacked?.504:.82,(stacked?.504:.82)*1.45]}/><meshStandardMaterial map={cards.find(c=>c.spec.id===played[owner as Player])!.map} transparent alphaTest={.1} roughness={.8}/>
          </mesh>
        </group>
      </TabletopPiece>}
    </group>)}
    {carrying&&placements[carrying.player]&&<CarriedTactic map={back} width={stacked?.504:.82} yaw={placements[carrying.player]!.yaw} start={carrying.start}
      onPlace={point=>{const player=carrying.player,p=placements[player]!,dx=point.x-p.x,dz=point.z-p.z;setLocations(old=>({...old,[player]:[Math.cos(p.yaw)*dx-Math.sin(p.yaw)*dz,point.y-TABLE.topY-.009,Math.sin(p.yaw)*dx+Math.cos(p.yaw)*dz]}));setCarrying(null);prepareCardSound();playCardActionSound('drop')}}
      onCancel={()=>{setPlayed(p=>({...p,[carrying.player]:null}));setCarrying(null)}}/>}
    <Html portal={{current:document.body}} calculatePosition={()=>[0,0]} wrapperClass="tactics-overlay-root" style={{pointerEvents:'none',width:'100vw',height:'100vh'}} zIndexRange={[20,20]}><>
      <section className="tactics-hand" aria-label="Your initiative hand">
        {carrying&&<div className="tactics-hand-hint" role="status">Left-click the table to place your face-down card · Esc to cancel</div>}
        <div className="tactics-hand-heading"><strong>{PLAYER_COLORS[localPlayer].toUpperCase()} · INITIATIVE · {hand.length} CARDS</strong>{hand.length>0&&<button onClick={()=>{prepareCardSound();playCardActionSound('drop');setHands(h=>returnTactics(h,localPlayer));setHover(null)}}>Set cards down</button>}<button onClick={()=>setOpen(v=>!v)}>{open?'Hide hand':'Show hand'}</button></div>
        {open&&<><div className="tactics-hand-hint">Click any of your Tactics cards to collect all · Click a hand card to play face down · Hover placed card + F to flip · Alt to read</div>
          <div className="tactics-hand-row">{hand.map(id=>{
            const c=cards.find(c=>c.spec.id===id)!
            return <button key={id} className="tactics-hand-card" aria-label={c.spec.title} onClick={e=>{setPlayed(p=>({...p,[localPlayer]:id}));setHands(h=>returnTactics(h,localPlayer));setCarrying({player:localPlayer,start:[e.clientX,e.clientY]});setOpen(false);setHover(null);prepareCardSound();playCardActionSound('equip')}} onPointerEnter={()=>setHover(id)} onPointerLeave={()=>setHover(null)} onFocus={()=>setHover(id)} onBlur={()=>setHover(null)}><img src={c.url} alt={c.spec.title} draggable={false}/></button>
          })}</div></>}
      </section>
      {open&&alt&&focused&&<div className="tactics-hand-peek" role="img" aria-label={`${focused.spec.title} close-up`}><img src={focused.url} alt={focused.spec.title}/></div>}
    </></Html>
  </>
}

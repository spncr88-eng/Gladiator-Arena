import {DiceBoxProvider} from '../scene/DiceBoxContext'
import {MovableDiceBox} from '../scene/MovableDiceBox'
import {useRoom,sendDraft} from '../multiplayer/client'
import {PhaseTestMenu} from '../ui/PhaseTestMenu'
import {HideMenuButton} from '../ui/menuChrome'
import {useMenuChrome} from '../ui/menuChromeContext'
import {GladiatorModel} from '../scene/GladiatorMesh'
import {GLADIATOR_MODELS,type MiniatureId} from '../scene/gladiatorModels'
import {TacticsTableCards} from '../scene/TacticsTableCards'
import './opening-game.css'
import {draftLoadout} from '../scene/draftLoadout'
import {HERO,createHeroLayout,reactionSlots} from '../scene/playerBoardLab/heroLayout'
import {HERO_ASSET} from '../scene/playerBoardLab/heroAssets'
import type {Player} from '../scene/tabletopEquipment'
import type {PieceSlot} from '../scene/tabletopSlots'
import {CARD_BACK_URL} from '../scene/playerBoardLab/cardBacks'
import {createDraft,draftReducer,type DraftState} from './draftState'
import {ScreenHand} from './ScreenHand'
import { Suspense, useMemo, useState, useEffect, useReducer } from 'react'
import {Canvas,useThree} from '@react-three/fiber'
import {OrbitControls,Text,useTexture} from '@react-three/drei'
import * as THREE from 'three'
import {CATALOG,BY_ID,COMPONENT_ROOT,SHEETS,type ComponentSpec} from '../scene/playerBoardLab/componentCatalog'
import {HeroBoard,Card as NormalCard,sharedCards} from '../scene/playerBoardLab/HeroBoard'
import {defaults,createLayout} from '../scene/playerBoardLab/layout'
import {TabletopPieces,TabletopPiece,useEquipmentCards} from '../scene/TabletopPieces'
import {HexBoard} from '../scene/HexBoard'
import {ArenaPerimeter} from '../scene/ArenaPerimeter'
const gladiatorSlot=createLayout('hero',defaults('hero')).cards.find(slot=>slot.id==='gladiator')!
const openingReactions=reactionSlots(createHeroLayout(defaults('hero')).reactions)
const draftTacticsPlacements={D:{x:0,z:13,yaw:0},A:{x:-13,z:0,yaw:-Math.PI/2}}
const noop=()=>{}
const colors=['green','red','yellow','blue'] as const
const positions:[[number,number],number][]=[[[0,13],0],[[-13,0],-Math.PI/2],[[0,-13],Math.PI],[[13,0],Math.PI/2]]
function shuffle<T,>(input:T[]){const a=[...input];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const deck=CATALOG.filter(c=>['Weapons','Training','Conditioning','Gold'].includes(c.category)||['leather-cap','cuirass','greaves','shield'].includes(c.id)).flatMap(c=>[c,c])
function openingPacks(){
 const remaining=shuffle(deck),hands:ComponentSpec[][]=[[],[]],two=new Set(['axe','greatsword','war-hammer','spear','trident'])
 const take=(hand:ComponentSpec[],category?:string,oneHand=false)=>{const candidates=remaining.map((c,i)=>({c,i})).filter(({c})=>(!category||c.category===category)&&(!oneHand||!two.has(c.id))&&!(c.category==='Weapons'&&two.has(c.id)&&hand.some(d=>d.category==='Weapons'&&two.has(d.id))));const pick=candidates[Math.floor(Math.random()*candidates.length)];hand.push(remaining.splice(pick.i,1)[0])}
 // Reserve one one-handed weapon for every player before drawing the other slots.
 hands.forEach(h=>take(h,'Weapons',true))
 for(const category of ['Training','Conditioning','Armor','Weapons'])hands.forEach(h=>take(h,category))
 for(let j=0;j<3;j++)hands.forEach(h=>take(h))
 return hands.flat()
}
function Label({text,x=0,z=0,size=.19}:{text:string;x?:number;z?:number;size?:number}){return <Text position={[x,.04,z]} rotation={[-Math.PI/2,0,0]} fontSize={size} color="#f3d9a3" anchorX="center">{text}</Text>}
function Card({spec,x,z,w=HERO.equipmentMm.width*HERO.unitsPerMm*.42,y=.008,depth,player='D',cardKey,cardSlot='loose'}:{spec:ComponentSpec;x:number;z:number;w?:number;y?:number;depth?:number;player?:Player;cardKey:string;cardSlot?:string}){
 const back=useTexture(CARD_BACK_URL)
 const sources=useTexture([HERO_ASSET+'ornate-empty-deck.png',...SHEETS.map(name=>COMPONENT_ROOT+name+'.png')])
 const assets=sharedCards(sources,back.image as HTMLImageElement)
 const direct=useTexture(spec.imageUrl??COMPONENT_ROOT+spec.sheet+'.png')
 const fallback=useMemo(()=>{const canvas=document.createElement('canvas'),img=direct.image as HTMLImageElement;canvas.width=img.width;canvas.height=img.height;canvas.getContext('2d')!.drawImage(img,0,0);const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return {map,backMap:back,title:spec.title,url:spec.imageUrl??'',sample:false,aspect:img.width/img.height}},[direct,back,spec])
 useEffect(()=>()=>fallback.map.dispose(),[fallback])
 const slot={id:'weapon' as const,label:spec.title,x:x/.42,z:z/.42,width:w/.42,depth:(depth??w*HERO.equipmentMm.height/HERO.equipmentMm.width)/.42}
 return <group position={[0,y-HERO.cardFloorY*.42,0]} scale={.42}><NormalCard slot={slot} asset={assets[spec.id]??fallback} onInspect={noop} inspectionId={'component:'+spec.id} player={player} cardSlot={cardSlot} cardKey={cardKey}/></group>
}
const draftSlot=(player:Player,id:string):PieceSlot|undefined=>{
 const i=player==='D'?0:player==='A'?1:-1;if(i<0)return
 const layout=createHeroLayout(defaults('hero'))
 const passiveIds=CATALOG.filter(c=>['Training','Conditioning','Gold'].includes(c.category)).flatMap(c=>[c.id+':0',c.id+':1'])
 const passiveIndex=passiveIds.indexOf(id)
 const slot=layout.cards.find(c=>c.id===id)??(id.startsWith('reaction-')?reactionSlots(layout.reactions)[Number(id.split('-')[1])]:undefined)??(passiveIndex>=0?{x:8.5,z:2}:id==='tactic'?{x:6.5,z:6}:undefined)
 if(!slot)return
 const [[bx,bz],yaw]=positions[i],x=-2+slot.x*.42,z=-.5+slot.z*.42,c=Math.cos(yaw),s=Math.sin(yaw)
 return {id,player,x:bx+c*x+s*z,z:bz-s*x+c*z,y:passiveIndex>=0?.008+passiveIndex*.003:.01+HERO.cardFloorY*.42,yaw,radius:.36}
}
function View({seat}:{seat:number}){const {camera,controls}=useThree();useEffect(()=>{const orbit=controls as any;if(!orbit)return;if(seat===4){const distance=Math.max(7.2,10/(2*Math.tan(Math.PI/8)*(camera as THREE.PerspectiveCamera).aspect));camera.position.set(0,distance,15.8+distance*.18);orbit.target.set(0,0,15.8)}else if(seat<0){camera.position.set(0,38,27);orbit.target.set(0,0,0)}else{const [[x,z],yaw]=positions[seat];camera.position.set(x+Math.sin(yaw)*8,11,z+Math.cos(yaw)*8);orbit.target.set(x,0,z+1)}orbit.update()},[seat,camera,controls]);return null}
function DraftBoard({draft,index}:{draft:DraftState<ComponentSpec>;index:number}){
 const player=index===0?'D':'A',cards=useEquipmentCards(),finished=draft.finalized.every(Boolean)
 const gladiator=cards.find(c=>c.player===player&&c.slot==='gladiator')?.component??draft.gladiators[index]?.id??'varro'
 const loadout=draftLoadout(cards,player,BY_ID[gladiator]?.baseStamina??4,gladiator)
 const settings={...defaults('hero'),populated:finished,gladiator,theme:colors[index],focusAvailable:0}
 return <><group position={[-2,.01,-.5]} scale={.42}><HeroBoard player={player} settings={settings} loadout={finished?loadout:undefined} onInspect={noop} onCards={noop} resourceCubes={finished}/></group>{finished&&<Label text={'Health '+loadout.health+' · Stamina '+loadout.stamina.current+'/'+loadout.stamina.max+' · Gold '+loadout.gold+' · Block '+loadout.blockCost} x={-2} z={-2.7} size={.17}/>}</>
}
function Scene({draft,seat,player=0}:{draft:DraftState<ComponentSpec>;seat:number;player?:number}){return <><ambientLight intensity={1.3}/><directionalLight position={[8,20,8]} intensity={2} castShadow shadow-mapSize={[2048,2048]}/><color attach="background" args={['#211b15']}/><mesh position={[0,-.31,0]} receiveShadow><boxGeometry args={[38,.6,38]}/><meshStandardMaterial color="#65462d" roughness={.9}/></mesh><Suspense fallback={null}><HexBoard legalHexes={[]} onHexClick={noop}/><ArenaPerimeter/><TabletopPieces enabled localPlayer={player===0?'D':'A'} resolveSlot={draftSlot} tableHalf={18.5}>{positions.slice(0,2).map(([[x,z],yaw],i)=><group key={i} position={[x,0,z]} rotation={[0,yaw,0]}>
 <DraftBoard draft={draft} index={i}/>
 {draft.finalized.every(Boolean)&&<>
 <Suspense fallback={null}><TabletopPiece position={[-2,.008,1.75]}><GladiatorModel url={GLADIATOR_MODELS[draft.gladiators[i]!.id as MiniatureId]} opacity={1}/></TabletopPiece></Suspense>
 {draft.choices[i].map(c=><Card key={c.id} spec={c} player={i===0?'D':'A'} cardKey={i+':gladiator'} cardSlot='gladiator' x={-2+gladiatorSlot.x*.42} z={-.5+gladiatorSlot.z*.42} w={gladiatorSlot.width*.42} depth={gladiatorSlot.depth*.42} y={.01+.25*.42}/>)}
 {draft.kept[i].map((c,j)=><Card key={j} spec={c} player={i===0?'D':'A'} cardKey={i+':draft:'+j} x={-2+(j-1.5)*.60} z={2.7}/>)}
 {['dodge-1','block'].map((id,j)=>{const slot=openingReactions[j];return <Card key={id} cardKey={i+':reaction:'+j} cardSlot={'reaction-'+j} player={i===0?'D':'A'} spec={BY_ID[id]} x={-2+slot.x*.42} z={-.5+slot.z*.42} y={.01+HERO.cardFloorY*.42} w={slot.width*.42} depth={slot.depth*.42}/>})}
 </>}
 </group>)}{draft.finalized.every(Boolean)&&<MovableDiceBox/>}{draft.finalized.every(Boolean)&&<TacticsTableCards localPlayer={player===0?'D':'A'} placements={draftTacticsPlacements} stacked/>}</TabletopPieces></Suspense><OrbitControls makeDefault mouseButtons={{LEFT:undefined,MIDDLE:THREE.MOUSE.PAN,RIGHT:THREE.MOUSE.ROTATE}} maxPolarAngle={Math.PI/2.1}/><View seat={seat}/></>}
export default function DraftGame(){
 const room=useRoom(),player=room.active?room.seat:0
 const [seat,setSeat]=useState(player),[showHand,setShowHand]=useState(true)
 const {collapsed}=useMenuChrome()
 const [offlineDraft,offlineDispatch]=useReducer(draftReducer<ComponentSpec>,undefined,()=>{
  const glads=shuffle(CATALOG.filter(c=>c.category==='Gladiators')),cards=openingPacks()
  return createDraft([glads.slice(0,2),glads.slice(2,4)],[cards.slice(0,8),cards.slice(8,16)])
 })
 const draft=(room.active?room.draft:offlineDraft) as DraftState<ComponentSpec>|undefined
 const dispatch=(action:Parameters<typeof offlineDispatch>[0])=>{if(room.active)sendDraft(action);else offlineDispatch(action)}
 useEffect(()=>{if(room.active&&room.connected&&room.seat===0&&!room.draft)sendDraft({initial:offlineDraft})},[room.active,room.connected,room.seat,room.draft,offlineDraft])
 useEffect(()=>{
  if(room.active||!draft||draft.gladiators[1])return
  const timer=setTimeout(()=>dispatch({type:'gladiator',player:1,index:Math.floor(Math.random()*2)}),650)
  return()=>clearTimeout(timer)
 },[draft?.gladiators[1],room.active])
 useEffect(()=>{
  if(room.active||!draft||!draft.gladiators.every(Boolean)||draft.ready[1]||draft.complete)return
  const timer=setTimeout(()=>dispatch({type:'pick',player:1,index:Math.floor(Math.random()*draft.packs[1].length),round:draft.round}),900)
  return()=>clearTimeout(timer)
 },[draft?.gladiators,draft?.ready[1],draft?.round,draft?.complete,room.active])
 useEffect(()=>{
  if(room.active||!draft||!draft.ready.every(Boolean)||draft.complete)return
  const timer=setTimeout(()=>dispatch({type:'pass',round:draft.round}),650)
  return()=>clearTimeout(timer)
 },[draft?.ready,draft?.round,draft?.complete,room.active])
 useEffect(()=>{
  if(room.active||!draft||!draft.complete||draft.finalized[1])return
  const timer=setTimeout(()=>dispatch({type:'discard',player:1,index:draft.discardChoices[1].length?1:0}),350)
  return()=>clearTimeout(timer)
 },[draft?.complete,draft?.finalized[1],draft?.discardChoices[1],room.active])
 if(!draft)return <p>Waiting for the host to deal…</p>
 return <div className={collapsed?'opening-game opening-game--chrome-collapsed':'opening-game'}><header id="match-menu" hidden={collapsed} className={collapsed?'menu-chrome-collapsed':undefined}><strong>Opening draft · {room.active?'Two players online':'You + AI'}</strong><p>{draft.finalized.every(Boolean)?'Draft complete · Four cards kept each, face up in front of your board.':draft.complete?'Discard 2 of your six drafted cards · Keep 4.':'Pick '+draft.round+' of 6 · Pass left · Opponent: '+(!draft.gladiators[1-player]?'choosing gladiator':draft.ready[1-player]?'card selected':'choosing a card')}</p><PhaseTestMenu active="draft"/><button onClick={()=>setShowHand(v=>!v)}>{showHand?'Hide hand':'Show hand'}</button><button onClick={()=>setSeat(-1)}>Whole table</button><button onClick={()=>setSeat(player)}>Your board</button>{!room.active&&<button onClick={()=>window.location.reload()}>New draft</button>}<a href="/player-board-lab.html?layout=hero">Card library</a><HideMenuButton/></header><Canvas shadows camera={{position:[0,11,21],fov:45,far:120}}><DiceBoxProvider><Scene draft={draft} seat={seat} player={player}/></DiceBoxProvider></Canvas>{showHand&&!draft.finalized[player]&&<ScreenHand seat={player} draft={draft} onDiscard={index=>dispatch({type:'discard',player,index})} onChoose={index=>dispatch({type:'gladiator',player,index})} onPick={index=>dispatch({type:'pick',player,index,round:draft.round})} onClose={()=>setShowHand(false)}/>}</div>
}


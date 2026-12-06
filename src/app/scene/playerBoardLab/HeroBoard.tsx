import { characterSheet, STAMINA_YELLOW } from './characterSheet'
import { engravingTexture } from './heroAssets'
import { equipmentDice, type Player } from '../tabletopEquipment'
import { TabletopPiece, useEquipmentCards } from '../TabletopPieces'
import { attachCardBacks, CARD_BACK_URL } from './cardBacks'
import { useEffect, useMemo } from 'react'
import { RoundedBox, useTexture } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { type CardId, type Settings, type Slot } from './layout'
import { HERO, createHeroLayout, cubePositions, diePositions, reactionSlots, shownCount } from './heroLayout'
import { HERO_ASSET, createComponentAssets, type HeroCardAsset } from './heroAssets'
import { deckGeometry, pocketRects } from './heroGeometry'
import { OrnatePocket, OrnateWell, OrnateReactionsLabel, OrnateCrest, ornateCrop } from './ornateBoardArt'
import { ornateMaterial } from './ornateMaterial'
import type { CardPreview } from './LabScene'
import { CATALOG, COMPONENT_ROOT, SHEETS } from './componentCatalog'
import { AttackToken } from './AttackToken'
import { ComponentDie } from './ComponentPieces'

// One texture set shared by the four arena boards and library in this page.
// The image-loader cache owns its lifetime; avoid rebuilding during Suspense retries.
const cardSets = new WeakMap<HTMLImageElement, Record<string, HeroCardAsset>>()
function sharedCards(sources: THREE.Texture[], back: HTMLImageElement) {
  let cards = cardSets.get(back)
  if (!cards) {
    cards = attachCardBacks(createComponentAssets(Object.fromEntries(SHEETS.map((name, i) => [name, sources[i + 1].image as HTMLImageElement]))), back)
    cardSets.set(back, cards)
  }
  return cards
}
const POOLS: Record<string, string[]> = {
  attack: ['black', 'black', 'black', 'white', 'white', 'red', 'white', 'black', 'red', 'white'],
  power: ['red'], mastery: ['green'], gladiator: ['endurance'], defense: ['wood', 'bronze', 'iron', 'steel'],
}

export function HeroEnvironment() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const room = new RoomEnvironment(), pmrem = new THREE.PMREMGenerator(gl)
    const environment = pmrem.fromScene(room, 0.04)
    const previous = scene.environment, previousIntensity = scene.environmentIntensity
    // oxlint-disable-next-line react/immutability -- Three owns this mutable render state.
    scene.environment = environment.texture; scene.environmentIntensity = 0.45
    room.dispose(); pmrem.dispose()
    return () => { scene.environment = previous; scene.environmentIntensity = previousIntensity; environment.dispose() }
  }, [gl, scene])
  return null
}

function Card({ slot, asset, onInspect, inspectionId = slot.id, player, cardSlot = slot.id }: {
  slot: Slot; asset: HeroCardAsset; onInspect: (id: CardPreview['id']) => void; inspectionId?: CardPreview['id']; player?:Player; cardSlot?:string
}) {
  const width = slot.width, depth = slot.depth
  const h = Math.min(depth, width / asset.aspect), w = h * asset.aspect
  return <TabletopPiece position={[slot.x, HERO.cardFloorY, slot.z]} flippable flipWidth={w} card={player?{key:`${player}:${cardSlot}`,component:String(inspectionId).replace("component:",""),player,slot:cardSlot}:undefined} onInspect={() => onInspect(inspectionId)}>
    {asset.backMap && <mesh position={[0, -0.001, 0]} rotation={[Math.PI / 2, 0, Math.PI]}><planeGeometry args={[w, h]} /><meshStandardMaterial map={asset.backMap} transparent alphaTest={0.1} roughness={0.8} /></mesh>}
    <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w, h]} /><meshStandardMaterial map={asset.map} transparent alphaTest={0.1} roughness={0.80} metalness={0} />
    </mesh>
  </TabletopPiece>
}

function StaminaMaximum({ x, z }: { x: number; z: number }) {
  const outline = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-.21, -.19); shape.lineTo(.21, -.19); shape.lineTo(.21, .19); shape.lineTo(-.21, .19); shape.closePath()
    const hole = new THREE.Path()
    hole.moveTo(-.18, -.16); hole.lineTo(-.18, .16); hole.lineTo(.18, .16); hole.lineTo(.18, -.16); hole.closePath()
    shape.holes.push(hole)
    return new THREE.ShapeGeometry(shape)
  }, [])
  const label = useMemo(() => engravingTexture('MAX'), [])
  useEffect(() => () => { outline.dispose(); label.dispose() }, [outline, label])
  return <group name="Current_stamina_maximum" position={[x, HERO.trayFloorY + .006, z]}>
    <mesh geometry={outline} rotation={[-Math.PI / 2, 0, 0]}><meshStandardMaterial color={STAMINA_YELLOW} emissive={STAMINA_YELLOW} emissiveIntensity={.35} roughness={.5}/></mesh>
    <mesh position={[0, .002, .13]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[.25, .09]}/><meshBasicMaterial map={label} transparent depthWrite={false}/></mesh>
  </group>
}

function Cube({ x, z, kind }: { x: number; z: number; kind: 'stamina' | 'focus' }) {
  return <RoundedBox args={[HERO.cubeEdge, HERO.cubeEdge, HERO.cubeEdge]} radius={0.006} smoothness={2}
    position={[x, HERO.trayFloorY + HERO.cubeEdge / 2 + 0.001, z]} castShadow receiveShadow>
    <meshPhysicalMaterial color={kind === 'stamina' ? STAMINA_YELLOW : '#694285'} roughness={0.78} metalness={0}
      clearcoat={0} ior={1.45} specularIntensity={0.18} envMapIntensity={0.12} />
  </RoundedBox>
}

export function HeroBoard({ settings: s, onInspect, onCards, surface = 'ripples', resourceCubes = true, player }: {
  player?:Player;
  resourceCubes?: boolean; settings: Settings; onInspect: (id: CardPreview['id']) => void; onCards: (cards: CardPreview[]) => void; surface?: 'parchment' | 'sand' | 'dunes' | 'ripples' | 'ridges'
}) {
  const sheet = characterSheet(s)
  const strength = s.training.includes('training-strength')
  const focusTraining = s.training.includes('training-focus')
  const equipped=useEquipmentCards()
  const suppliedDice=player?equipmentDice(equipped,player):[]
  const back = useTexture(CARD_BACK_URL)
  const sand = useTexture(HERO_ASSET + (surface === 'parchment' || surface === 'sand' ? 'ornate-sand-deck.png' : 'ornate-sand-' + surface + '.png'))
  const approved = useTexture(HERO_ASSET + 'ornate-approved.png').image as HTMLImageElement
  const sources = useTexture([HERO_ASSET + 'ornate-empty-deck.png', ...SHEETS.map(name => COMPONENT_ROOT + name + '.png'),
    '/models/arena/tile-edges/sandstone-edge-normal.png', '/models/arena/tile-edges/sandstone-edge-color.png'])
  const deck = sources[0], stoneEdge = sources[SHEETS.length + 2]
  const { width, depth } = s
  const layout = useMemo(() => createHeroLayout({ width, depth }), [width, depth])
  const geometry = useMemo(() => deckGeometry(width, depth, pocketRects(layout)), [width, depth, layout])
  const cards = sharedCards(sources, back.image as HTMLImageElement)
  const reactionIds = s.reactionSet === 'advanced' ? ['heavy-block','brace','counterblow','dodge-2'] : ['dodge-1','dodge-2','block','brace']
  const shownIds: Record<CardId,string> = {helmet:'helmet',cuirass:'cuirass',greaves:'greaves',shield:s.offhand,weapon:s.weapon,gladiator:s.gladiator,reaction:reactionIds[0]}
  const shown = Object.fromEntries(Object.entries(shownIds).map(([slot,id])=>[slot,cards[id]])) as Record<CardId,HeroCardAsset>
  useEffect(() => {
    const ids: Record<string,string> = {helmet:'helmet',cuirass:'cuirass',greaves:'greaves',shield:s.offhand,weapon:s.weapon,gladiator:s.gladiator,reaction:s.reactionSet==='advanced'?'heavy-block':'dodge-1'}
    onCards([
      ...Object.entries(ids).map(([id,componentId])=>({id,componentId,title:cards[componentId].title,url:cards[componentId].url,backUrl:cards[componentId].backUrl,sample:false})),
      ...CATALOG.map(c=>({id:'component:'+c.id,componentId:c.id,title:c.title,url:cards[c.id]?.url??'',backUrl:cards[c.id]?.backUrl,sample:false})),
    ])
  }, [cards,s.offhand,s.weapon,s.gladiator,s.reactionSet,onCards])

  const materials = useMemo(() => {
    const color = ornateCrop((surface !== 'parchment' ? sand : deck).image as HTMLImageElement, [30, 60, 1494, 924])
    const edge = stoneEdge.clone(); edge.colorSpace = THREE.SRGBColorSpace; edge.wrapS = edge.wrapT = THREE.RepeatWrapping; edge.anisotropy = 16; edge.needsUpdate = true
    const dieWell = ornateCrop(approved, [985, 180, 48, 48], s.theme)
    const cubeWell = ornateCrop(approved, [113, 656, 55, 47], s.theme)
    return {
      top: ornateMaterial({ map: color }, surface !== 'parchment' ? 0.62 : 1.32),
      side: new THREE.MeshStandardMaterial({ color: '#806040', map: edge, roughness: 0.95, envMapIntensity: 0.08 }),
      dieWell, cubeWell,
      maps: [color, edge, dieWell, cubeWell],
    }
  }, [deck, sand, surface, stoneEdge, approved, s.theme])
  useEffect(() => () => { materials.top.dispose(); materials.side.dispose(); materials.maps.forEach(m => m.dispose()) }, [materials])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <group name="Approved_Ornate_Player_Board">
    <RoundedBox args={[s.width, 0.20, s.depth]} radius={0.075} smoothness={4} position={[0, 0.10, 0]} material={materials.side} castShadow receiveShadow />
    <mesh name="Limestone_with_actual_recesses" geometry={geometry} material={[materials.top, materials.side]}
      rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.215, 0]} castShadow receiveShadow />
    <OrnateCrest source={deck.image as HTMLImageElement} width={width} depth={depth} />
    {layout.cards.map(slot => <group key={slot.id}>
      <OrnatePocket source={approved} id={slot.id} theme={s.theme} rect={{ ...slot, width: slot.width + HERO.cardClearance, depth: slot.depth + HERO.cardClearance }} floorY={HERO.cardFloorY - 0.002} />
      {s.populated && <Card player={player} slot={slot} asset={shown[slot.id]} inspectionId={'component:' + shownIds[slot.id]} onInspect={onInspect} />}
    </group>)}
    {layout.tracks.map(track => <group key={track.id}>
      <OrnatePocket source={approved} id={track.id === 'gladiator' ? 'gladiator-dice' : track.id} theme={s.theme} rect={track} wells />
      {track.kind === 'dice' && diePositions(track).map((p, i) => <OrnateWell key={`well-${i}`} {...p} map={materials.dieWell} width={0.39} depth={0.48} />)}
      {track.kind === 'dice'
        ? s.populated && (player && ['attack','power','defense'].includes(track.id)
          ? [...suppliedDice.filter(d=>d.track===track.id), ...(track.id==='power'&&strength?[{key:'training-strength',color:'conditioning-strength',track:'power'}]:[])].slice(0,10)
          : diePositions(track).slice(0,shownCount(track,s.progression)+((track.id==='gladiator'&&focusTraining)||(track.id==='power'&&strength)?1:0)).map((_,i)=>({key:track.id+':'+i,color:track.id==='power'&&strength&&i===Math.min(9,shownCount(track,s.progression))?'conditioning-strength':track.id==='gladiator'?(focusTraining&&i===Math.min(9,shownCount(track,s.progression))?'concentration':s.blueDie):POOLS[track.id][i%POOLS[track.id].length]}))
        ).map((die,i)=>{const p=diePositions(track)[i];return <TabletopPiece key={die.key} dieTrack={track.id} position={[p.x,HERO.trayFloorY,p.z]}>{['attack','power'].includes(track.id) && ['white','black','red','conditioning-strength'].includes(die.color) ? <AttackToken id={die.color}/> : <ComponentDie index={i} diameter={HERO.diceDiameter} id={die.color}/>}</TabletopPiece>})
        : cubePositions(track).map((p, i) => <group key={i}>
          <OrnateWell {...p} map={materials.cubeWell} width={0.43} depth={0.39} />
          {track.kind === 'stamina' && i === sheet.stamina.max - 1 && <StaminaMaximum {...p} />}
          {resourceCubes && s.populated && i < (track.kind === 'stamina' ? sheet.stamina.current : s.focusAvailable) && <Cube {...p} kind={track.kind === 'stamina' ? 'stamina' : 'focus'} />}
        </group>)}
    </group>)}
    <OrnateReactionsLabel source={approved} rect={layout.reactions} />
    {reactionSlots(layout.reactions).map((slot, i) => <group key={i}>
      <OrnatePocket source={approved} id="reaction" theme={s.theme} rect={{ ...slot, width: slot.width + HERO.cardClearance, depth: slot.depth + HERO.cardClearance }} floorY={HERO.cardFloorY - 0.002} />
      {s.populated && (i < 2 || s.progression === 'full') && <Card player={player} cardSlot={`reaction-${i}`} slot={slot} asset={cards[reactionIds[i]]}
        inspectionId={'component:'+reactionIds[i]} onInspect={onInspect} />}
    </group>)}
  </group>
}

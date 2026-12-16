import { CardVisual } from '../cardRendering/cardRendering'
import { BoardVitals } from '../digitalVitals/BoardVitals'
import type { Resources } from '../digitalVitals/resource'
import { useDiceBox } from '../DiceBoxContext'
import { boardTrackDice } from '../boardDiceInventory'
import { characterSheet, STAMINA_YELLOW } from './characterSheet'
import { engravingTexture } from './heroAssets'
import { equipmentDice, type Player } from '../tabletopEquipment'
import { TabletopPiece, useEquipmentCards } from '../TabletopPieces'
import { attachCardBacks, CARD_BACK_URL } from './cardBacks'
import { startTransition, useEffect, useMemo, useState } from 'react'
import { RoundedBox } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { type CardId, type Settings, type Slot } from './layout'
import { HERO, createHeroLayout, cubePositions, diePositions, reactionSlots } from './heroLayout'
import { HERO_ASSET, createComponentAssets, ensureCardDataUrl, type HeroCardAsset } from './heroAssets'
import { deckGeometry, pocketRects } from './heroGeometry'
import { OrnatePocket, OrnateWell, OrnateReactionsLabel, OrnateCrest, ornateCrop } from './ornateBoardArt'
import { ornateMaterial } from './ornateMaterial'
import type { CardPreview } from './LabScene'
import { CATALOG, COMPONENT_ROOT, SHEETS } from './componentCatalog'
import { BoardToken } from './BoardToken'

// One texture set shared by the four arena boards and library in this page.
// The image-loader cache owns its lifetime; avoid rebuilding during Suspense retries.
const cardSets = new WeakMap<HTMLImageElement, Record<string, HeroCardAsset>>()

/** Opening-draft / library path: full catalog with inspect data URLs. */
export function sharedCards(sources: THREE.Texture[], back: HTMLImageElement) {
  let cards = cardSets.get(back)
  if (!cards) {
    const sheets = Object.fromEntries(SHEETS.map((name, i) => [name, sources[i + 1]!.image as HTMLImageElement]))
    cards = attachCardBacks(createComponentAssets(sheets, { dataUrls: true }), back, { dataUrls: true, fast: false })
    cardSets.set(back, cards)
  }
  return cards
}

const boardCardCache = new WeakMap<HTMLImageElement, Record<string, HeroCardAsset>>()
/** Only one board runs the full-catalog fill + inspect URL encoding. */
let catalogFill: Promise<void> | null = null

type CardSelection = Pick<Settings, 'gladiator' | 'offhand' | 'weapon' | 'reactionSet'>
function reactionIdsFor(settings: CardSelection) {
  return settings.reactionSet === 'advanced'
    ? ['heavy-block', 'brace', 'counterblow', 'dodge-2']
    : ['dodge-1', 'dodge-2', 'block', 'brace']
}

/** Cards that sit on a populated hero board (not the full library). */
export function boardCardIds(settings: CardSelection): string[] {
  return [
    'helmet', 'cuirass', 'greaves', settings.offhand, settings.weapon, settings.gladiator,
    ...reactionIdsFor(settings),
  ].filter(Boolean)
}

function yieldFrame() {
  return new Promise<void>(resolve => {
    requestAnimationFrame(() => resolve())
  })
}

function previewFromCards(
  cards: Record<string, HeroCardAsset>,
  settings: CardSelection,
  { encodeUrls = false, includeCatalog = false }: { encodeUrls?: boolean; includeCatalog?: boolean } = {},
): CardPreview[] {
  const ids: Record<string, string> = {
    helmet: 'helmet', cuirass: 'cuirass', greaves: 'greaves',
    shield: settings.offhand, weapon: settings.weapon, gladiator: settings.gladiator,
    reaction: settings.reactionSet === 'advanced' ? 'heavy-block' : 'dodge-1',
  }
  const slotPreviews = Object.entries(ids).filter(([, componentId]) => componentId).map(([id, componentId]) => {
    const card = cards[componentId]
    return {
      id, componentId, title: card?.title ?? componentId,
      url: card ? (encodeUrls ? ensureCardDataUrl(card) : card.url) : '',
      backUrl: card?.backUrl, sample: false,
    }
  })
  if (!includeCatalog) return slotPreviews
  return [
    ...slotPreviews,
    ...CATALOG.map(c => {
      const card = cards[c.id]
      return {
        id: 'component:' + c.id, componentId: c.id, title: c.title,
        url: card ? (encodeUrls ? ensureCardDataUrl(card) : card.url) : '',
        backUrl: card?.backUrl, sample: false,
      }
    }),
  ]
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

export function Card({ slot, asset, onInspect, inspectionId = slot.id, player, cardSlot = slot.id, cardKey }: {
  slot: Slot & { y?: number }; asset: HeroCardAsset; onInspect: (id: CardPreview['id']) => void; inspectionId?: CardPreview['id']; player?:Player; cardSlot?:string; cardKey?:string
}) {
  const width = slot.width, depth = slot.depth
  const h = Math.min(depth, width / asset.aspect), w = h * asset.aspect
  return <TabletopPiece preview={{front:asset.map,back:asset.backMap,title:asset.title}} position={[slot.x, slot.y ?? HERO.cardFloorY, slot.z]} flippable flipWidth={w} card={player?{key:cardKey??`${player}:${cardSlot}`,component:String(inspectionId).replace("component:",""),player,slot:cardSlot}:undefined} onInspect={() => onInspect(inspectionId)}>
    <group position={[0, .001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <CardVisual width={w} height={h} thickness={.002} front={asset.map} back={asset.backMap} />
    </group>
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

/** Image decode helpers — never Suspense; limestone boards must not remount. */
const imageCache = new Map<string, Promise<HTMLImageElement>>()
function loadImage(url: string) {
  let pending = imageCache.get(url)
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error(`Failed to load ${url}`))
      img.src = url
    })
    imageCache.set(url, pending)
  }
  return pending
}

function textureFromImage(image: HTMLImageElement) {
  const map = new THREE.Texture(image)
  map.colorSpace = THREE.SRGBColorSpace
  map.needsUpdate = true
  return map
}

let sheetImagesPromise: Promise<Record<string, HTMLImageElement>> | null = null
function loadSheetImages() {
  if (!sheetImagesPromise) {
    sheetImagesPromise = Promise.all(SHEETS.map(name => loadImage(COMPONENT_ROOT + name + '.png')))
      .then(images => Object.fromEntries(SHEETS.map((name, i) => [name, images[i]!])))
  }
  return sheetImagesPromise
}

type ShellTextures = {
  back: THREE.Texture
  sand: THREE.Texture
  approved: HTMLImageElement
  deck: THREE.Texture
  stoneEdge: THREE.Texture
}

type ShellMaterials = {
  top: THREE.Material
  side: THREE.MeshStandardMaterial
  dieWell: THREE.Texture
  cubeWell: THREE.Texture
}

const shellCache = new Map<string, Promise<ShellTextures>>()
const shellMaterialsCache = new Map<string, ShellMaterials>()
const shellGeometryCache = new Map<string, THREE.BufferGeometry>()
function loadShellTextures(surface: string) {
  const sandUrl = HERO_ASSET + (surface === 'parchment' || surface === 'sand' ? 'ornate-sand-deck.png' : 'ornate-sand-' + surface + '.png')
  let pending = shellCache.get(sandUrl)
  if (!pending) {
    pending = Promise.all([
      loadImage(CARD_BACK_URL),
      loadImage(sandUrl),
      loadImage(HERO_ASSET + 'ornate-approved.png'),
      loadImage(HERO_ASSET + 'ornate-empty-deck.png'),
      loadImage('/models/arena/tile-edges/sandstone-edge-color.png'),
    ]).then(([back, sand, approved, deck, stoneEdge]) => ({
      back: textureFromImage(back),
      sand: textureFromImage(sand),
      approved,
      deck: textureFromImage(deck),
      stoneEdge: textureFromImage(stoneEdge),
    }))
    shellCache.set(sandUrl, pending)
  }
  return pending
}

/**
 * Loads sheet PNGs without Suspense, then builds only on-board cards.
 * The parent limestone shell stays mounted the whole time — no appear/disappear flash.
 */
export function HeroBoardCards({
  settings: s,
  back,
  player,
  loadout,
  onInspect,
  onCards,
  layout,
  reactionPositions,
}: {
  settings: Settings
  back: THREE.Texture
  player?: Player
  loadout?: { stamina: { max: number; current: number }; dice: import('../boardDiceInventory').BoardDie[] }
  onInspect: (id: CardPreview['id']) => void
  onCards: (cards: CardPreview[]) => void
  layout: ReturnType<typeof createHeroLayout>
  reactionPositions?: (Slot & { y?: number })[]
}) {
  const [cards, setCards] = useState<Record<string, HeroCardAsset> | null>(null)
  const { gladiator, offhand, weapon, reactionSet } = s
  // Publishing previews updates App. Depend only on card choices so that
  // copied match/settings objects cannot restart this effect indefinitely.
  const selection = useMemo(() => ({ gladiator, offhand, weapon, reactionSet }), [gladiator, offhand, weapon, reactionSet])
  const neededIds = useMemo(
    () => new Set(boardCardIds(selection)),
    [selection],
  )

  useEffect(() => {
    let cancelled = false
    const backImage = back.image as HTMLImageElement

    const run = async () => {
      const sheets = await loadSheetImages()
      if (cancelled) return

      let cache = boardCardCache.get(backImage)
      if (!cache) {
        cache = {}
        boardCardCache.set(backImage, cache)
      }

      // Phase 1: only cards visible on this mat — no toDataURL, fast backs.
      const missing = [...neededIds].filter(id => !cache![id])
      if (missing.length) {
        const built = createComponentAssets(sheets, { onlyIds: new Set(missing), dataUrls: false })
        attachCardBacks(built, backImage, { dataUrls: false, fast: true })
        Object.assign(cache, built)
        await yieldFrame()
        if (cancelled) return
      }

      const boardCards = Object.fromEntries([...neededIds].map(id => [id, cache![id]!]).filter(([, c]) => c))
      startTransition(() => { if (!cancelled) setCards(boardCards) })
      onCards(previewFromCards(boardCards, selection, { encodeUrls: false, includeCatalog: false }))

      // Phase 2: one shared catalog fill — 1 card / frame so it does not collide
      // with walls stream or board GPU upload.
      if (!catalogFill) {
        catalogFill = (async () => {
          await yieldFrame(); await yieldFrame()
          const remaining = CATALOG.filter(c => c.sheet && c.rect && sheets[c.sheet!] && !cache![c.id]).map(c => c.id)
          for (const id of remaining) {
            await yieldFrame()
            const built = createComponentAssets(sheets, { onlyIds: new Set([id]), dataUrls: false })
            attachCardBacks(built, backImage, { dataUrls: false, fast: true })
            Object.assign(cache!, built)
          }
          for (const id of Object.keys(cache!)) {
            await yieldFrame()
            ensureCardDataUrl(cache![id]!)
          }
        })()
      }
      await catalogFill
      if (cancelled) return
      onCards(previewFromCards(cache!, selection, { encodeUrls: true, includeCatalog: true }))
    }

    void run()
    return () => { cancelled = true }
  }, [back, neededIds, selection, onCards])

  if (!cards) return null

  const reactionIds = reactionIdsFor(s)
  const shownIds: Record<CardId, string> = {
    helmet: 'helmet', cuirass: 'cuirass', greaves: 'greaves',
    shield: s.offhand, weapon: s.weapon, gladiator: s.gladiator, reaction: reactionIds[0]!,
  }
  return <>
    {layout.cards.map(slot => {
      const asset = cards[shownIds[slot.id]]
      if (!s.populated || loadout || !asset) return null
      return <Card key={slot.id} player={player} slot={slot} asset={asset} inspectionId={'component:' + shownIds[slot.id]} onInspect={onInspect} />
    })}
    {(reactionPositions ?? reactionSlots(layout.reactions)).map((slot, i) => {
      const asset = cards[reactionIds[i]!]
      if (!s.populated || loadout || !(i < 2 || s.progression === 'full') || !asset) return null
      return <Card key={`reaction-${i}`} player={player} cardSlot={`reaction-${i}`} slot={slot} asset={asset}
        inspectionId={'component:' + reactionIds[i]} onInspect={onInspect} />
    })}
  </>
}

export function HeroBoard({ settings: s, onInspect, onCards, surface = 'ripples', resourceCubes = true, player, loadout, resources }: {
  resources?: Resources;
  loadout?: {stamina:{max:number;current:number};dice:import('../boardDiceInventory').BoardDie[]};
  player?:Player;
  resourceCubes?: boolean; settings: Settings; onInspect: (id: CardPreview['id']) => void; onCards: (cards: CardPreview[]) => void; surface?: 'parchment' | 'sand' | 'dunes' | 'ripples' | 'ridges'
}) {
  const [shell, setShell] = useState<ShellTextures | null>(null)
  useEffect(() => {
    let cancelled = false
    void loadShellTextures(surface).then(next => { if (!cancelled) setShell(next) })
    return () => { cancelled = true }
  }, [surface])
  // Stay mounted as an empty group until shell images arrive — no Suspense blanking.
  if (!shell) return <group name="Approved_Ornate_Player_Board" />
  return <HeroBoardShell settings={s} onInspect={onInspect} onCards={onCards} surface={surface} resourceCubes={resourceCubes} player={player} loadout={loadout} shell={shell} resources={resources} />
}

function HeroBoardShell({ settings: s, onInspect, onCards, surface, resourceCubes, player, loadout, shell, resources }: {
  resources?: Resources;
  loadout?: {stamina:{max:number;current:number};dice:import('../boardDiceInventory').BoardDie[]};
  player?:Player;
  resourceCubes: boolean; settings: Settings; onInspect: (id: CardPreview['id']) => void; onCards: (cards: CardPreview[]) => void; surface: 'parchment' | 'sand' | 'dunes' | 'ripples' | 'ridges'
  shell: ShellTextures
}) {
  const sheet = characterSheet(s)
  const stamina = loadout?.stamina ?? sheet.stamina
  const diceBox = useDiceBox()
  const equipped = useEquipmentCards()
  const suppliedDice = player ? equipmentDice(equipped, player) : []
  const { back, sand, approved, deck, stoneEdge } = shell
  const { width, depth } = s
  const layout = useMemo(() => createHeroLayout({ width, depth }), [width, depth])
  const geometry = useMemo(() => {
    const key = `${width}x${depth}`
    let cached = shellGeometryCache.get(key)
    if (!cached) {
      cached = deckGeometry(width, depth, pocketRects(layout))
      shellGeometryCache.set(key, cached)
    }
    return cached
  }, [width, depth, layout])
  // Tokens after shell paint so shield-image decode cannot contend with limestone GPU upload.
  const [tokensReady, setTokensReady] = useState(false)
  useEffect(() => {
    let id = 0
    const outer = requestAnimationFrame(() => { id = requestAnimationFrame(() => setTokensReady(true)) })
    return () => { cancelAnimationFrame(outer); cancelAnimationFrame(id) }
  }, [])

  // Shared across the four mats + Strict Mode remounts — disposing on unmount
  // was blanking already-visible limestone when React double-mounted in DEV.
  const materials = useMemo(() => {
    const key = `${surface}:${s.theme}`
    let cached = shellMaterialsCache.get(key)
    if (!cached) {
      const color = ornateCrop((surface !== 'parchment' ? sand : deck).image as HTMLImageElement, [30, 60, 1494, 924])
      const edge = stoneEdge.clone(); edge.colorSpace = THREE.SRGBColorSpace; edge.wrapS = edge.wrapT = THREE.RepeatWrapping; edge.anisotropy = 16; edge.needsUpdate = true
      const dieWell = ornateCrop(approved, [985, 180, 48, 48], s.theme)
      const cubeWell = ornateCrop(approved, [113, 656, 55, 47], s.theme)
      cached = {
        top: ornateMaterial({ map: color }, surface !== 'parchment' ? 0.62 : 1.32),
        side: new THREE.MeshStandardMaterial({ color: '#806040', map: edge, roughness: 0.95, envMapIntensity: 0.08 }),
        dieWell, cubeWell,
      }
      shellMaterialsCache.set(key, cached)
    }
    return cached
  }, [deck, sand, surface, stoneEdge, approved, s.theme])

  return <group name="Approved_Ornate_Player_Board">
    <RoundedBox args={[s.width, 0.20, s.depth]} radius={0.075} smoothness={4} position={[0, 0.10, 0]} material={materials.side} castShadow receiveShadow />
    <mesh name="Limestone_with_actual_recesses" geometry={geometry} material={[materials.top, materials.side]}
      rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.215, 0]} castShadow receiveShadow />
    <OrnateCrest source={deck.image as HTMLImageElement} width={width} depth={depth} />
    {layout.cards.map(slot => <group key={slot.id}>
      <OrnatePocket source={approved} id={slot.id} theme={s.theme} rect={{ ...slot, width: slot.width + HERO.cardClearance, depth: slot.depth + HERO.cardClearance }} floorY={HERO.cardFloorY - 0.002} />
    </group>)}
    {resources && <BoardVitals resources={resources}/>}
    {layout.tracks.filter(track => !resources || track.kind === 'dice').map(track => <group key={track.id}>
      <OrnatePocket source={approved} id={track.id === 'gladiator' ? 'gladiator-dice' : track.id} theme={s.theme} rect={track} wells />
      {player && diceBox && track.kind==='dice' && <mesh name={'Load_'+player+'_'+track.id+'_dice'} position={[track.x,HERO.topY+.022,track.z-.48]} rotation={[-Math.PI/2,0,0]}
        onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();diceBox.load(player,track.id,(loadout?loadout.dice.filter(d=>d.track===track.id).slice(0,10):boardTrackDice(track,s,suppliedDice,player)).map(d=>d.color))}}
        onPointerOver={e=>{e.stopPropagation();document.body.style.cursor='pointer'}} onPointerOut={()=>{document.body.style.cursor=''}}>
        <planeGeometry args={[track.width,.34]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/>
      </mesh>}
      {track.kind === 'dice' && diePositions(track).map((p, i) => <OrnateWell key={`well-${i}`} {...p} map={materials.dieWell} width={0.39} depth={0.48} />)}
      {track.kind === 'dice'
        ? tokensReady && (loadout?loadout.dice.filter(d=>d.track===track.id).slice(0,10):boardTrackDice(track,s,suppliedDice,player)).map((die,i)=>{const p=diePositions(track)[i];return <TabletopPiece key={die.key} dieTrack={track.id} position={[p.x,HERO.trayFloorY,p.z]}><BoardToken id={die.color} weapon={s.weapon}/></TabletopPiece>})
        : cubePositions(track).map((p, i) => <group key={i}>
          <OrnateWell {...p} map={materials.cubeWell} width={0.43} depth={0.39} />
          {track.kind === 'stamina' && i === stamina.max - 1 && <StaminaMaximum {...p} />}
          {resourceCubes && s.populated && i < (track.kind === 'stamina' ? stamina.current : s.focusAvailable) && <Cube {...p} kind={track.kind === 'stamina' ? 'stamina' : 'focus'} />}
        </group>)}
    </group>)}
    <OrnateReactionsLabel source={approved} rect={layout.reactions} />
    {reactionSlots(layout.reactions).map((slot, i) => <group key={i}>
      <OrnatePocket source={approved} id="reaction" theme={s.theme} rect={{ ...slot, width: slot.width + HERO.cardClearance, depth: slot.depth + HERO.cardClearance }} floorY={HERO.cardFloorY - 0.002} />
    </group>)}
    <HeroBoardCards settings={s} back={back} player={player} loadout={loadout} onInspect={onInspect} onCards={onCards} layout={layout} />
  </group>
}

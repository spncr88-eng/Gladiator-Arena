import { useEffect, useMemo, useState } from 'react'
import { RoundedBox, useTexture } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { facesForColor, isArmorDieColor, type DieColor } from '../../../data'
import { createBeveledOctahedron } from '../../dice/geometry/beveledOctahedron'
import { faceTexture, edgeMaterial } from '../../dice/materials/faceTexture'
import { ensureFinesseGlyphs, whenFinesseGlyphsReady } from '../../dice/symbols/glyphImages'
import { type CardId, type Rect, type Settings, type Slot } from './layout'
import { HERO, createHeroLayout, cubePositions, diePositions, reactionSlots, shownCount } from './heroLayout'
import { HERO_ASSET, createHeroCards, daggerFaceTexture, engravingTexture, fabricTexture, type HeroCardAsset } from './heroAssets'
import { chamferPath, deckGeometry, pocketRects, rimGeometry } from './heroGeometry'
import type { CardPreview } from './LabScene'

const FABRIC = { red: '#9a2431', blue: '#245885', green: '#285e42', yellow: '#cda53b' }
type PreviewDieColor = DieColor | 'white'
const POOLS: Record<string, PreviewDieColor[]> = {
  attack: ['black', 'black', 'black', 'white', 'white', 'red', 'white', 'black', 'red', 'white'],
  power: ['red'], mastery: ['green'], gladiator: ['blue'], defense: ['bronze', 'silver', 'gold'],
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

function Label({ text, x, z, width = 1.7 }: { text: string; x: number; z: number; width?: number }) {
  const map = useMemo(() => engravingTexture(text), [text])
  useEffect(() => () => map.dispose(), [map])
  const aspect = map.image.width / map.image.height, w = Math.min(width, 0.35 * aspect)
  return <mesh name={`Engraved_${text}`} position={[x, HERO.topY + 0.003, z]} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[w, w / aspect]} />
    <meshStandardMaterial map={map} transparent roughness={0.93} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
  </mesh>
}

function Pocket({ rect, cloth, bronze, floorY = HERO.trayFloorY }: {
  rect: Rect; cloth: THREE.MeshStandardMaterial; bronze: THREE.MeshStandardMaterial; floorY?: number
}) {
  const { width, depth, x, z } = rect
  const rim = useMemo(() => rimGeometry(width, depth), [width, depth])
  const felt = useMemo(() => {
    const geometry = new THREE.ShapeGeometry(chamferPath(width - 0.012, depth - 0.012, 0.065))
    const p = geometry.getAttribute('position'), uv = geometry.getAttribute('uv')
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 2.2, p.getY(i) * 2.2)
    return geometry
  }, [width, depth])
  useEffect(() => () => { rim.dispose(); felt.dispose() }, [rim, felt])
  return <group>
    <mesh geometry={rim} material={bronze} position={[x, 0.286, z]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow />
    <mesh geometry={felt} material={cloth} position={[x, floorY, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
  </group>
}

function Card({ slot, asset, onInspect, inspectionId = slot.id }: {
  slot: Slot; asset: HeroCardAsset; onInspect: (id: CardPreview['id']) => void; inspectionId?: CardPreview['id']
}) {
  const width = slot.width - 0.018, depth = slot.depth - 0.018
  const h = Math.min(depth, width / asset.aspect), w = h * asset.aspect
  return <group name={`Card_${slot.label || asset.title}`} onClick={event => { event.stopPropagation(); if (event.delta < 4) onInspect(inspectionId) }}
    onPointerOver={event => { event.stopPropagation(); document.body.style.cursor = 'zoom-in' }}
    onPointerOut={() => { document.body.style.cursor = '' }}>
    <RoundedBox args={[slot.width, 0.018, slot.depth]} radius={0.008} smoothness={2}
      position={[slot.x, HERO.cardFloorY + 0.011, slot.z]} castShadow receiveShadow>
      <meshStandardMaterial color="#c8a777" roughness={0.86} />
    </RoundedBox>
    <mesh position={[slot.x, HERO.cardFloorY + 0.021, slot.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w, h]} /><meshStandardMaterial map={asset.map} roughness={0.80} metalness={0} />
    </mesh>
  </group>
}

function Die({ color, x, z, index, glyphReady }: { color: PreviewDieColor; x: number; z: number; index: number; glyphReady: boolean }) {
  const { geometry, faceNormals } = useMemo(() => createBeveledOctahedron(0.42, 0.032), [])
  const scale = HERO.diceDiameter / 0.84
  const orientation = useMemo(() => {
    const rotation = new THREE.Quaternion().setFromUnitVectors(faceNormals[(index + 3) % 8], new THREE.Vector3(0, 1, 0))
    rotation.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (index % 3 - 1) * 0.32))
    const positions = geometry.getAttribute('position'), vertex = new THREE.Vector3()
    let minY = Infinity
    for (let i = 0; i < positions.count; i++) { vertex.fromBufferAttribute(positions, i).applyQuaternion(rotation); minY = Math.min(minY, vertex.y) }
    return { rotation, y: HERO.trayFloorY - minY * scale + 0.002 }
  }, [faceNormals, geometry, index, scale])
  const face = useMemo(() => color === 'white' ? daggerFaceTexture() : null, [color])
  const materials = useMemo(() => {
    void glyphReady
    if (color === 'white') return [...Array.from({ length: 8 }, () => new THREE.MeshStandardMaterial({ map: face!, roughness: 0.38, metalness: 0.02 })),
      new THREE.MeshStandardMaterial({ color: '#e6ddc7', roughness: 0.39 })]
    const metallic = isArmorDieColor(color)
    return [...facesForColor(color, 'E', 'doubleHeavy').map(f => new THREE.MeshStandardMaterial({
      map: faceTexture(color, f.symbol), roughness: metallic ? 0.3 : 0.35, metalness: metallic ? 0.75 : 0.08,
      envMapIntensity: metallic ? 0.75 : 0.35,
    })), edgeMaterial(color).clone()]
  }, [color, face, glyphReady])
  useEffect(() => () => materials.forEach(m => m.dispose()), [materials])
  useEffect(() => () => { geometry.dispose(); face?.dispose() }, [geometry, face])
  return <mesh name={`${color}_D8_${index}`} geometry={geometry} material={materials} quaternion={orientation.rotation}
    position={[x, orientation.y, z]} scale={scale} castShadow receiveShadow />
}

function Cube({ x, z, kind }: { x: number; z: number; kind: 'stamina' | 'focus' }) {
  return <RoundedBox args={[HERO.cubeEdge, HERO.cubeEdge, HERO.cubeEdge]} radius={0.022} smoothness={5}
    position={[x, HERO.trayFloorY + HERO.cubeEdge / 2 + 0.001, z]} castShadow receiveShadow>
    <meshPhysicalMaterial color={kind === 'stamina' ? '#e5a500' : '#59219d'} roughness={0.28} metalness={0} clearcoat={0.65} clearcoatRoughness={0.22} ior={1.46} specularIntensity={0.45} envMapIntensity={0.3} />
  </RoundedBox>
}

export function HeroBoard({ settings: s, onInspect, onCards }: {
  settings: Settings; onInspect: (id: CardPreview['id']) => void; onCards: (cards: CardPreview[]) => void
}) {
  const sources = useTexture([HERO_ASSET + 'limestone-deck.png', HERO_ASSET + 'approved-concept.png',
    ...['01', '02', '03', '04'].map(n => HERO_ASSET + `cards/weapons-${n}.png`),
    '/models/arena/tile-edges/sandstone-edge-normal.png', '/models/arena/tile-edges/sandstone-edge-color.png'])
  const [deck, concept, weapons1, weapons2, weapons3, weapons4, stoneNormal, stoneEdge] = sources
  const { width, depth } = s
  const layout = useMemo(() => createHeroLayout({ width, depth }), [width, depth])
  const geometry = useMemo(() => deckGeometry(width, depth, pocketRects(layout)), [width, depth, layout])
  const cards = useMemo(() => createHeroCards(concept.image as HTMLImageElement,
    [weapons1, weapons2, weapons3, weapons4].map(t => t.image as HTMLImageElement)), [concept, weapons1, weapons2, weapons3, weapons4])
  const shown = useMemo<Record<CardId, HeroCardAsset>>(() => ({ helmet: cards.helmet, cuirass: cards.cuirass, greaves: cards.greaves,
    shield: cards[s.offhand], weapon: cards[s.weapon], gladiator: cards.gladiator, reaction: cards.parry }), [cards, s.offhand, s.weapon])
  const [glyphReady, setGlyphReady] = useState(false)
  useEffect(() => { void ensureFinesseGlyphs().then(() => setGlyphReady(true)); return whenFinesseGlyphsReady(() => setGlyphReady(true)) }, [])
  useEffect(() => {
    onCards([...(Object.entries(shown) as [CardId, HeroCardAsset][]).map(([id, asset]) => ({ id, title: asset.title,
      url: asset.url, sample: asset.sample })), { id: 'rally', title: cards.rally.title, url: cards.rally.url, sample: true }])
  }, [cards, shown, onCards])
  useEffect(() => () => Object.values(cards).forEach(card => card.map.dispose()), [cards])
  const materials = useMemo(() => {
    const color = deck.clone(); color.colorSpace = THREE.SRGBColorSpace; color.anisotropy = 16; color.needsUpdate = true
    const normal = stoneNormal.clone(); normal.colorSpace = THREE.NoColorSpace; normal.wrapS = normal.wrapT = THREE.RepeatWrapping
    normal.repeat.set(9, 6); normal.anisotropy = 16; normal.needsUpdate = true
    const edge = stoneEdge.clone(); edge.colorSpace = THREE.SRGBColorSpace; edge.wrapS = edge.wrapT = THREE.RepeatWrapping; edge.anisotropy = 16; edge.needsUpdate = true
    const fabric = fabricTexture()
    return {
      top: new THREE.MeshStandardMaterial({ map: color, normalMap: normal, normalScale: new THREE.Vector2(0.07, 0.07), roughness: 0.9, envMapIntensity: 0.15 }),
      side: new THREE.MeshStandardMaterial({ color: '#d7b88d', map: edge, roughness: 0.9, envMapIntensity: 0.15 }),
      bronze: new THREE.MeshStandardMaterial({ color: '#96703c', roughness: 0.34, metalness: 0.83, envMapIntensity: 0.85 }),
      cloth: new THREE.MeshStandardMaterial({ color: FABRIC[s.theme], map: fabric, bumpMap: fabric, bumpScale: 0.006, roughness: 0.96, metalness: 0, envMapIntensity: 0.1 }),
      maps: [color, normal, edge, fabric],
    }
  }, [deck, stoneNormal, stoneEdge, s.theme])
  useEffect(() => () => { materials.top.dispose(); materials.side.dispose(); materials.bronze.dispose(); materials.cloth.dispose(); materials.maps.forEach(m => m.dispose()) }, [materials])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <group name="Approved_Hero_Player_Board">
    <RoundedBox args={[s.width, 0.20, s.depth]} radius={0.075} smoothness={4} position={[0, 0.10, 0]} material={materials.side} castShadow receiveShadow />
    <mesh name="Limestone_with_actual_recesses" geometry={geometry} material={[materials.top, materials.side]}
      rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.215, 0]} castShadow receiveShadow />
    {layout.cards.map(slot => <group key={slot.id}>
      <Pocket rect={{ ...slot, width: slot.width + HERO.cardClearance, depth: slot.depth + HERO.cardClearance }} cloth={materials.cloth} bronze={materials.bronze} floorY={HERO.cardFloorY - 0.001} />
      <Label text={slot.label} x={slot.x} z={slot.z - slot.depth / 2 - 0.27} width={slot.id === 'gladiator' ? 2.1 : 1.38} />
      {s.populated && <Card slot={slot} asset={shown[slot.id]} onInspect={onInspect} />}
    </group>)}
    {layout.tracks.map(track => <group key={track.id}>
      <Pocket rect={track} cloth={materials.cloth} bronze={materials.bronze} />
      <Label text={track.label} x={track.x} z={track.z - track.depth / 2 - 0.28} width={2.15} />
      {track.kind === 'dice'
        ? s.populated && diePositions(track).slice(0, shownCount(track, s.progression)).map((p, i) => <Die key={i} {...p} index={i}
          color={POOLS[track.id][i % POOLS[track.id].length]} glyphReady={glyphReady} />)
        : cubePositions(track).map((p, i) => <group key={i}>
          <mesh position={[p.x, HERO.trayFloorY + 0.002, p.z]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.143, 0.155, 4, 1, Math.PI / 4]} /><meshStandardMaterial color={s.theme === 'yellow' ? '#5d381c' : '#a47b43'} roughness={0.75} metalness={0.1} />
          </mesh>
          {s.populated && i < shownCount(track, s.progression) && <Cube {...p} kind={track.kind === 'stamina' ? 'stamina' : 'focus'} />}
        </group>)}
    </group>)}
    <Label text="REACTIONS" x={layout.reactions.x} z={layout.reactions.z - 0.80} width={2.3} />
    {reactionSlots(layout.reactions).map((slot, i) => <group key={i}>
      <Pocket rect={{ ...slot, width: slot.width + HERO.cardClearance, depth: slot.depth + HERO.cardClearance }} cloth={materials.cloth} bronze={materials.bronze} floorY={HERO.cardFloorY - 0.001} />
      {s.populated && (i < 2 || s.progression === 'full') && <Card slot={slot} asset={i % 2 ? cards.rally : cards.parry}
        inspectionId={i % 2 ? 'rally' : 'reaction'} onInspect={onInspect} />}
    </group>)}
  </group>
}


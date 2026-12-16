import { CardVisual } from '../cardRendering/cardRendering'
import { CARD_BACK_URL } from './cardBacks'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, useTexture } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { TableSurface } from '../TableSurface'
import type { DieColor } from '../../../data'
import { ArtPatch, Plaque, SampleCube, SampleDie, StoneBlock, StoneSurface, SURFACE } from './LabPieces'
import { createLayout, type CardId, type LayoutId, type Rect, type Settings, type Slot } from './layout'
import { CARD_NAMES, LAB_ASSET, MASTER, sampleCard } from './textures'
import { HeroBoard, HeroEnvironment } from './HeroBoard'
import { HeroFinish, HeroTable } from './HeroFinish'
import { weaponCard } from './heroAssets'
import { BY_ID, COMPONENT_ROOT } from './componentCatalog'

export type CardPreview = { id: string; title: string; url: string; sample: boolean; componentId?: string; backUrl?: string }
type Props = { layout: LayoutId; settings: Settings; onInspect: (id: CardPreview['id']) => void; onCards: (cards: CardPreview[]) => void; onCamera: (camera: Partial<Settings>) => void; surface?: 'parchment' | 'sand' | 'dunes' | 'ripples' | 'ridges'; comparison?: boolean }

function CameraRig({ settings: s, onCamera, comparison }: Pick<Props, 'settings' | 'onCamera' | 'comparison'>) {
  const { camera, invalidate, size } = useThree()
  const orbit = useRef<OrbitControlsImpl>(null)
  useEffect(() => {
    if (comparison) {
      const distance = Math.max(s.depth * 1.22, s.width / (size.width / size.height) * 1.12) / (2 * Math.tan(Math.PI / 9))
      camera.position.set(0, distance, 0.01); orbit.current?.target.set(0, 0, 0)
      orbit.current?.update(); invalidate(); return
    }
    const az = THREE.MathUtils.degToRad(s.azimuth), el = THREE.MathUtils.degToRad(s.elevation)
    camera.position.set(s.targetX + Math.sin(az) * Math.cos(el) * s.distance,
      Math.sin(el) * s.distance, s.targetZ + Math.cos(az) * Math.cos(el) * s.distance)
    orbit.current?.target.set(s.targetX, 0, s.targetZ)
    orbit.current?.update(); invalidate()
  }, [camera, invalidate, s.azimuth, s.elevation, s.distance, s.targetX, s.targetZ, comparison, s.width, s.depth, size.width, size.height])
  return <OrbitControls ref={orbit} makeDefault enablePan screenSpacePanning={false} enableDamping={false}
    minPolarAngle={Math.PI / 180} maxPolarAngle={Math.PI * 65 / 180} minDistance={7} maxDistance={30}
    mouseButtons={{ LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN }}
    onEnd={() => {
      const controls = orbit.current
      if (!controls) return
      const offset = camera.position.clone().sub(controls.target)
      onCamera({ azimuth: THREE.MathUtils.radToDeg(Math.atan2(offset.x, offset.z)), elevation: THREE.MathUtils.radToDeg(Math.asin(offset.y / offset.length())),
        distance: offset.length(), targetX: controls.target.x, targetZ: controls.target.z })
    }} />
}

function CardTile({ slot, map, populated, theme, onInspect }: { slot: Slot; map: THREE.Texture; populated: boolean; theme: Settings['theme']; onInspect: Props['onInspect'] }) {
  const back = useTexture(CARD_BACK_URL)
  const { x, z, width, depth, id, label } = slot
  const source = map.image as HTMLImageElement | HTMLCanvasElement
  const fit = Math.min((width - 0.035) / source.width, (depth - 0.035) / source.height)
  return <group>
    <StoneBlock x={x} z={z} width={width + 0.18} depth={depth + 0.2} height={0.075} color="#d6af6f" />
    <StoneBlock x={x} z={z} width={width + 0.055} depth={depth + 0.06} height={0.035} y={SURFACE + 0.035} color="#412c1a" />
    <ArtPatch rect={[116, 283, 248, 451]} x={x} z={z} width={width + 0.16} depth={depth + 0.18} y={SURFACE + 0.055} />
    {label && <Plaque text={label} x={x} z={z - depth / 2 - 0.16} width={width + 0.18} depth={0.24} theme={theme} />}
    {populated && <group onClick={event => { event.stopPropagation(); if (event.delta < 4) onInspect(id) }}
      onPointerOver={event => { event.stopPropagation(); document.body.style.cursor = 'zoom-in' }}
      onPointerOut={() => { document.body.style.cursor = '' }}>
      <mesh position={[x, SURFACE + 0.057, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <CardVisual width={source.width * fit} height={source.height * fit} thickness={.001} front={map} back={back} />
      </mesh>
    </group>}
  </group>
}

function Slab({ rect, theme }: { rect: Rect; theme: Settings['theme'] }) {
  return <group>
    <StoneBlock {...rect} height={0.11} y={0.035} color="#9a754a" />
    <StoneSurface {...rect} />
    {/* Reuse the actual carved Roman frieze and columns, separate from layout. */}
    <ArtPatch rect={[301, 79, 840, 97]} width={rect.width - 0.7} depth={0.58} x={rect.x} z={rect.z - rect.depth / 2 + 0.43} />
    {[-1, 1].map(side => <ArtPatch key={side} rect={[49, 206, 62, 736]} width={0.24} depth={rect.depth - 0.95}
      x={rect.x + side * (rect.width / 2 - 0.14)} z={rect.z + 0.18} />)}
    <ArtPatch rect={[147, 68, 148, 139]} width={0.58} depth={0.56} x={rect.x - rect.width / 2 + 0.48} z={rect.z - rect.depth / 2 + 0.41} theme={theme} y={SURFACE + 0.015} />
    <ArtPatch rect={[48, 956, 1345, 54]} width={rect.width - 0.2} depth={0.23} x={rect.x} z={rect.z + rect.depth / 2 - 0.12} />
  </group>
}

function Contents({ layout: id, settings: s, onInspect, onCards }: Omit<Props, 'onCamera'>) {
  const sources = useTexture([MASTER, LAB_ASSET + 'gladiator-concept.png', COMPONENT_ROOT + BY_ID[s.weapon].sheet + '.png'])
  const [master, portrait, weapons] = sources
  const maps = useMemo(() => {
    const cards = {} as Record<CardId, THREE.Texture>
    for (const id of ['helmet', 'shield', 'cuirass', 'greaves', 'gladiator', 'reaction'] as CardId[]) {
      cards[id] = sampleCard(id, master.image as HTMLImageElement, portrait.image as HTMLImageElement)
    }
    cards.weapon = weaponCard(weapons.image as HTMLImageElement, BY_ID[s.weapon]).map
    return cards
  }, [master, portrait, weapons, s.weapon])
  useEffect(() => {
    onCards(Object.entries(maps).map(([key, map]) => ({ id: key as CardId,
      title: key === 'weapon' ? s.weapon === 'gladius' ? 'Gladius' : 'Battle Axe' : CARD_NAMES[key as CardId],
      url: map.image instanceof HTMLCanvasElement ? map.image.toDataURL() : (map.image as HTMLImageElement).src, sample: key !== 'weapon' })))
    return () => Object.entries(maps).forEach(([id,map]) => { if (id !== 'weapon') map.dispose() })
  }, [maps, onCards, s.weapon])
  const layout = createLayout(id, s)
  const diceColors: Record<string, DieColor[]> = { attack: ['black', 'black', 'red'], power: ['red', 'red', 'red'], mastery: ['green', 'green', 'green'], gladiator: ['blue', 'blue', 'blue'], defense: ['bronze', 'silver', 'gold'] }
  return <group name={`PlayerBoardLab_${id}`}>
    {layout.slabs.map((slab, index) => <Slab key={index} rect={slab} theme={s.theme} />)}
    {layout.cards.map(slot => <CardTile key={slot.id} slot={slot} map={maps[slot.id]} populated={s.populated} theme={s.theme} onInspect={onInspect} />)}
    {layout.tracks.map(track => {
      const step = (track.width - 0.3) / track.count
      return <group key={track.id}>
        <StoneBlock {...track} height={0.08} />
        <Plaque text={track.label} x={track.x} z={track.z - 0.22} width={track.width - 0.12} depth={0.24} theme={s.theme} />
        {Array.from({ length: track.count }, (_, index) => {
          const x = track.x + (index - (track.count - 1) / 2) * step, z = track.z + 0.11
          const size = Math.min(step - 0.045, 0.32)
          return <group key={index}>
            <StoneBlock x={x} z={z} width={size + 0.035} depth={0.36} height={0.015} y={SURFACE + 0.055} color="#d1a367" />
            <StoneBlock x={x} z={z} width={size} depth={0.3} height={0.015} y={SURFACE + 0.06} color="#8c6736" />
            {s.populated && (track.kind === 'dice'
              ? index < 3 && <SampleDie color={diceColors[track.id][index]} x={x} z={z} index={index + 3} />
              : <SampleCube x={x} z={z} kind={track.kind} />)}
          </group>
        })}
      </group>
    })}
    <StoneBlock {...layout.reactions} height={0.08} />
    <Plaque text="REACTIONS" x={layout.reactions.x} z={layout.reactions.z - 0.54} width={layout.reactions.width - 0.12} depth={0.24} theme={s.theme} />
    {Array.from({ length: 4 }, (_, index) => {
      const r = layout.reactions, width = Math.min(0.58, (r.width - 0.25) / 4 - 0.07)
      const slot: Slot = { id: 'reaction', label: '', x: r.x + (index - 1.5) * (r.width - 0.3) / 4, z: r.z + 0.08, width, depth: 0.87 }
      return <CardTile key={index} slot={slot} map={maps.reaction} populated={s.populated && index < 2} theme={s.theme} onInspect={onInspect} />
    })}
  </group>
}

export function LabScene(props: Props) {
  const hero = props.layout === 'hero'
  return <Canvas shadows="percentage" dpr={[1, 2]} camera={{ position: [0, 18, 10], fov: 40, near: 0.1, far: 100 }}
    gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: hero ? 0.92 : 0.98 }}>
    <color attach="background" args={['#2a241c']} />
    {/* Hero materials use a restrained tabletop light rig; earlier studies retain theirs. */}
    <ambientLight intensity={hero ? 0.22 : 0.8} color="#f4f0e8" />
    <directionalLight castShadow position={hero ? [-6, 12, -5] : [10, 18, 7]} intensity={1.7} color={hero ? '#fff2dc' : '#ffd9a3'}
      shadow-mapSize={[3072, 3072]} shadow-bias={-0.00008} shadow-normalBias={hero ? 0.008 : 0.025}>
      <orthographicCamera attach="shadow-camera" args={hero ? [-12, 12, 12, -12, 0.5, 40] : [-18, 18, 18, -18, 0.5, 50]} />
    </directionalLight>
    <hemisphereLight args={['#edf1f7', '#7a6a56', hero ? 0.2 : 0.5]} />
    <directionalLight position={hero ? [7, 9, 5] : [-7, 9, -5]} intensity={hero ? 0.18 : 0.35} color="#e4eaf2" />
    {hero ? <HeroTable /> : <TableSurface />}
    <Suspense fallback={null}>{hero ? <><HeroEnvironment /><HeroBoard {...props} /><HeroFinish /></> : <Contents {...props} />}</Suspense>
    <CameraRig settings={props.settings} onCamera={props.onCamera} comparison={props.comparison} />
  </Canvas>
}

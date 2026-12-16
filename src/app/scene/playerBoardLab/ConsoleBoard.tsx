import { CardVisual } from '../cardRendering/cardRendering'
import { CARD_BACK_URL } from './cardBacks'
import { useEffect, useMemo } from 'react'
import { RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { createBeveledOctahedron } from '../../dice/geometry/beveledOctahedron'
import { STANDARD_D8_TIP_LAB } from '../diceDimensions'
import { HERO } from './heroLayout'
import { halfD8Well } from './halfD8Well'
import { consolePlateGeometry, PLATE_TOP } from './consolePlate'
import type { BoardCard, ConsoleLayout, Frame } from './consoleLayouts'

const FINISH = {
  iron: { plate: '#414a56', base: '#151920', pocket: '#10141a', well: '#8ea0b4', rim: '#46c8ff', rimIntensity: 1.35, ink: '#e7eef6', frame: '#7d8794', accent: '#d7b56a' },
  bronze: { plate: '#7b5a36', base: '#2a1c12', pocket: '#1a110c', well: '#c4a078', rim: '#e8c98a', rimIntensity: 0.35, ink: '#f6e7c8', frame: '#e0c184', accent: '#f0d7a4' },
  open: { plate: '#534e46', base: '#221e19', pocket: '#d9cbb4', well: '#b5a48c', rim: '#ead9b4', rimIntensity: 0.28, ink: '#f7f1e6', frame: '#9a9082', accent: '#e7d3a4' },
  split: { plate: '#3c4552', base: '#161a20', pocket: '#12100d', well: '#8ea0b4', rim: '#e6c27a', rimIntensity: 0.45, ink: '#f3ecdf', frame: '#c6a56a', accent: '#f0d39a' },
} as const

const DIE = createBeveledOctahedron(0.42, 0.032)
const DIE_SCALE = STANDARD_D8_TIP_LAB / 0.84

function texture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not draw a board label')
  draw(ctx, width, height)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  return map
}

function paintCard(title: string, kind: BoardCard['kind']) {
  const aspect = kind === 'reaction' ? 1244 / 984 : kind === 'gladiator' ? 88 / 63 : 1470 / 1070
  return texture(620, Math.round(620 * aspect), (ctx, w, h) => {
    ctx.fillStyle = '#221910'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#e4c78a'
    ctx.lineWidth = 18
    ctx.strokeRect(16, 16, w - 32, h - 32)
    ctx.strokeStyle = '#8c6a3a'
    ctx.lineWidth = 4
    ctx.strokeRect(42, 42, w - 84, h - 84)
    ctx.fillStyle = '#e4c78a'
    ctx.beginPath()
    ctx.moveTo(w / 2, h * 0.36)
    ctx.lineTo(w / 2 + 28, h * 0.36 + 48)
    ctx.lineTo(w / 2, h * 0.36 + 34)
    ctx.lineTo(w / 2 - 28, h * 0.36 + 48)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#f4ead8'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    let size = kind === 'gladiator' ? 64 : 54
    ctx.font = `600 ${size}px Georgia`
    while (ctx.measureText(title).width > w - 120 && size > 28) {
      size -= 2
      ctx.font = `600 ${size}px Georgia`
    }
    ctx.fillText(title, w / 2, h * 0.62)
    ctx.fillStyle = '#b89a62'
    ctx.font = '500 28px Georgia'
    ctx.fillText('SAMPLE', w / 2, h * 0.74)
  })
}

function FrameBars({ rect, color }: { rect: Frame; color: string }) {
  const t = 0.03
  const y = PLATE_TOP + 0.008
  const bars = [
    [rect.width, t, rect.x, rect.z - rect.depth / 2 + t / 2],
    [rect.width, t, rect.x, rect.z + rect.depth / 2 - t / 2],
    [t, rect.depth - t * 2, rect.x - rect.width / 2 + t / 2, rect.z],
    [t, rect.depth - t * 2, rect.x + rect.width / 2 - t / 2, rect.z],
  ] as const
  return <>{bars.map(([w, d, x, z], index) => <mesh key={index} position={[x, y, z]} receiveShadow>
    <boxGeometry args={[w, 0.012, d]} /><meshStandardMaterial color={color} metalness={0.72} roughness={0.32} />
  </mesh>)}</>
}

function RimLight({ slab, color, intensity }: { slab: Frame; color: string; intensity: number }) {
  const inset = 0.11
  const w = slab.width - inset * 2
  const d = slab.depth - inset * 2
  const t = 0.016
  const y = PLATE_TOP + 0.006
  const bars = [
    [w, t, slab.x, slab.z - slab.depth / 2 + inset],
    [w, t, slab.x, slab.z + slab.depth / 2 - inset],
    [t, d, slab.x - slab.width / 2 + inset, slab.z],
    [t, d, slab.x + slab.width / 2 - inset, slab.z],
  ] as const
  return <>{bars.map(([bw, bd, x, z], index) => <mesh key={index} position={[x, y, z]}>
    <boxGeometry args={[bw, 0.01, bd]} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity} toneMapped={false} />
  </mesh>)}</>
}

export function ConsoleBoard({ layout }: { layout: ConsoleLayout }) {
  const back = useTexture(CARD_BACK_URL)
  const well = halfD8Well()
  const finish = FINISH[layout.finish]
  const plates = useMemo(() => layout.slabs.map(slab => consolePlateGeometry(layout, slab)), [layout])
  const art = useMemo(() => {
    const cards = new Map<string, THREE.CanvasTexture>()
    for (const card of [...layout.cards, ...layout.reactions]) cards.set(card.id, paintCard(card.label, card.kind))
    const banner = texture(1280, 280, (ctx, w, h) => {
      ctx.fillStyle = '#121418'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = finish.accent
      ctx.lineWidth = 10
      ctx.strokeRect(24, 24, w - 48, h - 48)
      ctx.fillStyle = '#f4ecdf'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '600 78px Georgia'
      ctx.fillText('GLADIATOR ARENA', w / 2, h * 0.4)
      ctx.fillStyle = finish.accent
      ctx.font = '500 40px Georgia'
      const names = { iron: 'IRON CONSOLE', bronze: 'BRONZE PLATE', open: 'OPEN HANDS', split: 'TWIN TABLETS' } as const
      ctx.fillText(names[layout.id], w / 2, h * 0.72)
    })
    const labels = new Map<string, THREE.CanvasTexture>()
    const plaque = (text: string, ink: string, back: string) => texture(512, 128, (ctx, w, h) => {
      ctx.fillStyle = back
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = ink
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      let size = 58
      ctx.font = `600 ${size}px Georgia`
      while (ctx.measureText(text).width > w - 36 && size > 22) { size -= 2; ctx.font = `600 ${size}px Georgia` }
      ctx.fillText(text, w / 2, h / 2)
    })
    for (const card of layout.cards) if (card.kind === 'equipment') labels.set(card.id, plaque(card.label, finish.ink, '#1a1e24'))
    for (const track of layout.tracks) labels.set(track.id, plaque(track.label, track.ink, track.color))
    labels.set('reactions', plaque('REACTIONS', finish.ink, '#1a1e24'))
    labels.set('stamina', plaque('STAMINA', '#1a1408', '#e2b227'))
    labels.set('focus', plaque('FOCUS', '#f7f2ff', '#5c2f8a'))
    labels.set('health', texture(640, 160, (ctx, w, h) => {
      ctx.fillStyle = '#1a1010'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#c4372e'
      ctx.fillRect(16, 28, w - 32, h - 56)
      ctx.fillStyle = '#fff6f2'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.font = '600 64px Georgia'
      ctx.fillText('HEALTH', 36, h / 2)
      ctx.textAlign = 'right'
      ctx.fillText('6 / 6', w - 36, h / 2)
    }))
    return { cards, banner, labels }
  }, [finish, layout])
  useEffect(() => () => {
    plates.forEach(geometry => geometry.dispose())
    art.banner.dispose()
    art.cards.forEach(map => map.dispose())
    art.labels.forEach(map => map.dispose())
  }, [art, plates])
  const dieMaterials = useMemo(() => layout.tracks.map(track => {
    const face = new THREE.MeshStandardMaterial({ color: track.color, roughness: 0.32, metalness: track.id === 'defense' ? 0.15 : 0.28 })
    const edge = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.45, metalness: 0.55 })
    return [...Array(8)].map(() => face).concat(edge)
  }), [layout.tracks])
  useEffect(() => () => { for (const set of dieMaterials) for (const material of new Set(set)) material.dispose() }, [dieMaterials])
  const pocket = 0.03
  const plugH = well.depth - pocket
  const reactionTop = Math.min(...layout.reactions.map(card => card.z - card.depth / 2))
  return <group name={`Console_${layout.id}`}>
    {layout.slabs.map((slab, index) => {
      const splitBronze = layout.finish === 'split' && index === 0
      const plate = splitBronze ? '#6e4e30' : finish.plate
      const base = splitBronze ? '#2a1c12' : finish.base
      const rim = splitBronze ? '#e8c98a' : finish.rim
      return <group key={index}>
        <RoundedBox args={[slab.width + 0.16, 0.18, slab.depth + 0.16]} radius={0.045} smoothness={3} position={[slab.x, PLATE_TOP - well.depth - 0.09, slab.z]} castShadow receiveShadow>
          <meshStandardMaterial color={base} metalness={0.62} roughness={0.46} />
        </RoundedBox>
        <mesh geometry={plates[index]} rotation={[-Math.PI / 2, 0, 0]} position={[0, PLATE_TOP - well.depth, 0]} receiveShadow>
          <meshStandardMaterial color={plate} metalness={layout.finish === 'open' ? 0.42 : 0.78} roughness={layout.finish === 'open' ? 0.48 : 0.34} />
        </mesh>
        <RimLight slab={slab} color={rim} intensity={splitBronze ? 0.3 : finish.rimIntensity} />
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], rivet) => <mesh key={rivet} position={[slab.x + sx * (slab.width / 2 - 0.22), PLATE_TOP + 0.01, slab.z + sz * (slab.depth / 2 - 0.22)]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.02, 16]} />
          <meshStandardMaterial color={finish.accent} metalness={0.8} roughness={0.28} />
        </mesh>)}
      </group>
    })}
    <RoundedBox args={[layout.banner.width, 0.045, layout.banner.depth]} radius={0.02} smoothness={2} position={[layout.banner.x, PLATE_TOP + 0.02, layout.banner.z]} castShadow receiveShadow>
      <meshStandardMaterial color="#14181e" metalness={0.7} roughness={0.4} />
    </RoundedBox>
    <mesh position={[layout.banner.x, PLATE_TOP + 0.044, layout.banner.z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[layout.banner.width - 0.08, layout.banner.depth - 0.06]} />
      <meshStandardMaterial map={art.banner} roughness={0.6} metalness={0.15} />
    </mesh>
    {layout.frames.map((frame, index) => <FrameBars key={index} rect={frame} color={finish.frame} />)}
    {[...layout.cards, ...layout.reactions].map(card => <group key={card.id}>
      <mesh position={[card.x, PLATE_TOP - well.depth + plugH / 2, card.z]} receiveShadow>
        <boxGeometry args={[card.width + HERO.cardClearance - 0.01, plugH, card.depth + HERO.cardClearance - 0.01]} />
        <meshStandardMaterial color={finish.pocket} roughness={0.9} metalness={0.02} />
      </mesh>
      <mesh position={[card.x, PLATE_TOP - pocket + 0.008, card.z]} castShadow>
        <boxGeometry args={[card.width, 0.014, card.depth]} />
        <meshStandardMaterial color="#1a140e" roughness={0.8} />
      </mesh>
      <mesh position={[card.x, PLATE_TOP - pocket + 0.016, card.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <CardVisual width={card.width - .012} height={card.depth - .012} thickness={.0151} front={art.cards.get(card.id)} back={back} body={false} />
      </mesh>
      {card.kind === 'equipment' && <mesh position={[card.x, PLATE_TOP + 0.01, card.z - (card.depth + HERO.cardClearance) / 2 - 0.12]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[card.width, 0.18]} />
        <meshStandardMaterial map={art.labels.get(card.id)} roughness={0.7} metalness={0.1} />
      </mesh>}
    </group>)}
    {layout.vitals.map(vital => <group key={vital.id}>
      <mesh position={[vital.x, PLATE_TOP - well.depth + (well.depth - 0.02) / 2, vital.z]} receiveShadow>
        <boxGeometry args={[vital.width - 0.012, well.depth - 0.02, vital.depth - 0.012]} />
        <meshStandardMaterial color={vital.id === 'health' ? '#2a1212' : finish.pocket} roughness={0.88} />
      </mesh>
      {vital.id === 'health' ? <mesh position={[vital.x, PLATE_TOP - 0.008, vital.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[vital.width - 0.06, vital.depth - 0.08]} />
        <meshStandardMaterial map={art.labels.get('health')} roughness={0.7} />
      </mesh> : <>
        <mesh position={[vital.x - vital.width / 2 + 0.42, PLATE_TOP + 0.01, vital.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.78, vital.depth - 0.1]} />
          <meshStandardMaterial map={art.labels.get(vital.id)} roughness={0.7} />
        </mesh>
        {Array.from({ length: vital.count }, (_, index) => {
          const pitch = (vital.width - 0.95) / vital.count
          const x = vital.x - vital.width / 2 + 0.9 + index * pitch
          const filled = index < vital.filled
          return <mesh key={index} position={[x, PLATE_TOP - 0.004, vital.z]} castShadow>
            <boxGeometry args={[Math.min(0.12, pitch - 0.025), 0.03, 0.16]} />
            <meshStandardMaterial color={filled ? vital.color : '#2a2622'} roughness={0.45} metalness={0.08} />
          </mesh>
        })}
      </>}
    </group>)}
    {layout.tracks.map((track, trackIndex) => <group key={track.id}>
      <mesh position={[track.labelBox.x, PLATE_TOP + 0.01, track.labelBox.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[track.labelBox.width, track.labelBox.depth]} />
        <meshStandardMaterial map={art.labels.get(track.id)} roughness={0.62} metalness={0.12} />
      </mesh>
      {track.wells.map((slot, index) => <group key={index}>
        <mesh geometry={well.geometry} position={[slot.x, PLATE_TOP, slot.z]}>
          <meshStandardMaterial color={finish.well} metalness={0.08} roughness={0.72} side={THREE.DoubleSide} />
        </mesh>
        {index < 2 && <mesh geometry={DIE.geometry} material={dieMaterials[trackIndex]} quaternion={well.pose} scale={DIE_SCALE} position={[slot.x, PLATE_TOP, slot.z]} castShadow receiveShadow />}
      </group>)}
    </group>)}
    <mesh position={[layout.reactions.reduce((sum, card) => sum + card.x, 0) / layout.reactions.length, PLATE_TOP + 0.01, reactionTop - 0.16]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1.5, 0.22]} />
      <meshStandardMaterial map={art.labels.get('reactions')} roughness={0.7} metalness={0.1} />
    </mesh>
  </group>
}

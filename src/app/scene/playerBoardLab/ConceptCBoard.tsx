import { CardVisual } from '../cardRendering/cardRendering'
import { useTexture } from '@react-three/drei'
import { CARD_BACK_URL } from './cardBacks'
import { Suspense, useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { createBeveledOctahedron } from '../../dice/geometry/beveledOctahedron'
import { facesForColor, type DieColor } from '../../../data'
import { edgeMaterial, faceTexture } from '../../dice/materials/faceTexture'
import { STANDARD_D8_TIP_LAB } from '../diceDimensions'
import { chamferedRectPerimeter } from '../../dice/floatingTray/createFloatingTrayGeometry'
import { chamferPath } from './heroGeometry'
import { HERO } from './heroLayout'
import { COMPONENT_ROOT } from './componentCatalog'
import { createComponentAssets, type HeroCardAsset } from './heroAssets'
import { bodyMaterial, brushedGunmetalMaterial, CRAFT, recessMaterial, rimMaterial, softRimMaterial } from './craftMaterials'
import {
  CraftVitalsDisplay,
  PREVIEW_VITALS,
  type VitalResource,
} from './CraftVitalsDisplay'
import {
  CONCEPT_C_WELL,
  createConceptCLayout,
  type ConceptCLayout,
  type ConceptCBank,
  type ConceptCCompartment,
} from './conceptCLayout'
import { dieScale } from './halfD8Well'

const WELL = CONCEPT_C_WELL
/**
 * Socket pyramids are ~WELL.depth tall. The panel top must clear that depth
 * above the base or empty mouths collapse to pinholes through the slab.
 */
const BASE_H = 0.14
const PANEL_TOP = BASE_H + WELL.depth + 0.06
const FIELD_Y = PANEL_TOP - 0.11
/** Card faces sit just under the compartment lip so they read in the recess. */
const CARD_FLOOR = PANEL_TOP - 0.03

const PANEL_IDS = ['varro', 'helmet', 'shield', 'cuirass', 'gladius', 'greaves', 'dodge-1', 'dodge-2', 'block', 'brace'] as const
const CARD_FOR_SLOT: Record<string, string> = {
  gladiator: 'varro', helmet: 'helmet', shield: 'shield', cuirass: 'cuirass',
  weapon: 'gladius', greaves: 'greaves', 'dodge-1': 'dodge-1', 'dodge-2': 'dodge-2',
  block: 'block', brace: 'brace',
}
/** Only the sheets needed for the assembled preview — avoids failing the whole board on an unused atlas. */
const NEEDED_SHEETS = [
  'gladiator-varro-rounded',
  'armor-helmet-matched', 'armor-shield-matched', 'armor-cuirass-matched', 'armor-greaves-matched',
  'weapon-gladius-matched',
  'reaction-dodge-1-portrait', 'reaction-dodge-2-portrait', 'reaction-block-portrait', 'reaction-brace-portrait',
] as const

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Failed to load ${url}`))
    img.src = url
  })
}

let sheetPromise: Promise<Record<string, HTMLImageElement>> | null = null
function loadSheets() {
  sheetPromise ??= Promise.all(NEEDED_SHEETS.map(name => loadImage(`${COMPONENT_ROOT}${name}.png`)))
    .then(images => Object.fromEntries(NEEDED_SHEETS.map((name, i) => [name, images[i]!])))
  return sheetPromise
}

function plaque(text: string, ink = '#f4f7fb', back = '#1a1e24') {
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 384
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = back
  ctx.fillRect(0, 0, 1536, 384)
  ctx.strokeStyle = '#3a424c'
  ctx.lineWidth = 6
  ctx.strokeRect(10, 10, 1516, 364)
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let size = 148
  ctx.font = `800 ${size}px "Segoe UI", system-ui, sans-serif`
  while (ctx.measureText(text).width > 1400 && size > 48) {
    size -= 2
    ctx.font = `800 ${size}px "Segoe UI", system-ui, sans-serif`
  }
  ctx.fillText(text, 768, 192)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 16
  map.generateMipmaps = true
  return map
}

/** Subtle Roman laurel sprig for the banner — drawn, not a separate mesh. */
function drawLaurel(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number, mirror: boolean) {
  ctx.save()
  ctx.translate(cx, cy)
  if (mirror) ctx.scale(-1, 1)
  ctx.strokeStyle = '#c4a574'
  ctx.fillStyle = '#d8b888'
  ctx.lineWidth = Math.max(2, scale * 0.08)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, scale * 0.55)
  ctx.quadraticCurveTo(scale * 0.15, 0, scale * 0.05, -scale * 0.6)
  ctx.stroke()
  for (let i = 0; i < 6; i++) {
    const t = 0.12 + i * 0.14
    const x = scale * (0.02 + t * 0.08)
    const y = scale * (0.45 - t * 1.05)
    ctx.beginPath()
    ctx.ellipse(x + scale * 0.22, y, scale * 0.16, scale * 0.07, -0.7 - i * 0.05, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

function bannerMap(width: number, depth: number) {
  const pxW = Math.max(3072, Math.round(width * 420))
  const pxH = Math.max(512, Math.round(depth * 420))
  const canvas = document.createElement('canvas')
  canvas.width = pxW
  canvas.height = pxH
  const ctx = canvas.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 0, pxH)
  g.addColorStop(0, '#12151a')
  g.addColorStop(1, '#0a0c10')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, pxW, pxH)
  ctx.strokeStyle = '#4a5564'
  ctx.lineWidth = Math.max(5, pxH * 0.028)
  const inset = ctx.lineWidth * 2.4
  ctx.strokeRect(inset, inset, pxW - inset * 2, pxH - inset * 2)

  const titleSize = Math.round(pxH * 0.44)
  ctx.fillStyle = '#f7f4ec'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.letterSpacing = `${Math.round(titleSize * 0.08)}px`
  ctx.font = `600 ${titleSize}px Georgia, "Times New Roman", serif`
  ctx.fillText('GLADIATOR ARENA', pxW / 2, pxH * 0.52)
  ctx.letterSpacing = '0px'

  const laurelScale = pxH * 0.4
  const titleWidth = ctx.measureText('GLADIATOR ARENA').width
  drawLaurel(ctx, pxW / 2 - titleWidth * 0.52 - laurelScale * 0.4, pxH * 0.52, laurelScale, false)
  drawLaurel(ctx, pxW / 2 + titleWidth * 0.52 + laurelScale * 0.4, pxH * 0.52, laurelScale, true)

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 16
  map.generateMipmaps = true
  return map
}

function extrudeShape(shape: THREE.Shape, depth: number, bevel: number) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0.001,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 3,
  })
  geo.rotateX(-Math.PI / 2)
  geo.computeVertexNormals()
  return geo
}

function frameShape(rect: { x: number; z: number; width: number; depth: number }, wall: number, cut = 0.08) {
  const outer = chamferPath(rect.width, rect.depth, cut, rect.x, -rect.z)
  const holeW = Math.max(0.2, rect.width - wall * 2)
  const holeD = Math.max(0.2, rect.depth - wall * 2)
  outer.holes.push(new THREE.Path(
    chamferPath(holeW, holeD, Math.max(0.04, cut - 0.03), rect.x, -rect.z).getPoints().reverse(),
  ))
  return outer
}

function diamondHole(cx: number, cz: number, grow = 1.08) {
  const pts = WELL.opening.map(p => new THREE.Vector2(cx + p.x * grow, -(cz + p.y * grow)))
  let area = 0
  for (let i = 0; i < pts.length; i++) {
    const n = pts[(i + 1) % pts.length]
    area += pts[i].x * n.y - n.x * pts[i].y
  }
  if (area > 0) pts.reverse()
  return new THREE.Path(pts)
}

/** Bank floor with open diamond mouths — no bevel, so cavities stay full-size. */
function bankFloorGeometry(bank: ConceptCBank) {
  const shape = chamferPath(bank.frame.width - 0.08, bank.frame.depth - 0.08, 0.06, bank.frame.x, -bank.frame.z)
  // Grow holes past the mouth so the floor never clips pyramid facets.
  for (const well of bank.track.wells) shape.holes.push(diamondHole(well.x, well.z, 1.22))
  return extrudeShape(shape, 0.035, 0)
}

/** Compact socket lip — thin ring only, sized to fit the bank pitch (not the craft sample plate). */
function socketLipGeometry() {
  const outer = WELL.mouthHalfDiag * 1.12
  const shape = new THREE.Shape([
    new THREE.Vector2(outer, 0),
    new THREE.Vector2(0, outer),
    new THREE.Vector2(-outer, 0),
    new THREE.Vector2(0, -outer),
  ])
  // Opening matches cavity mouth so facets stay visible through the lip.
  shape.holes.push(diamondHole(0, 0, 1.0))
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1,
  })
  geo.rotateX(-Math.PI / 2)
  geo.computeVertexNormals()
  return geo
}

function rimTube(rect: { x: number; z: number; width: number; depth: number }, y: number, radius: number, inset: number) {
  const halfW = rect.width / 2 - inset
  const halfD = rect.depth / 2 - inset
  const pts = chamferedRectPerimeter(halfW, halfD, 0.16, y).map(p =>
    p.clone().add(new THREE.Vector3(rect.x, 0, rect.z)))
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.04), 96, radius, 8, true)
}

let cardCache: Record<string, HeroCardAsset> | null = null
let cardsPending: Promise<Record<string, HeroCardAsset>> | null = null
function ensureCards() {
  if (cardCache) return Promise.resolve(cardCache)
  cardsPending ??= loadSheets()
    .then(sheets => {
      cardCache = createComponentAssets(sheets, { onlyIds: new Set(PANEL_IDS) })
      return cardCache
    })
    .catch(err => {
      cardsPending = null
      console.error('[ConceptCBoard] card load failed', err)
      throw err
    })
  return cardsPending
}
ensureCards()

function useConceptCards() {
  const [cards, setCards] = useState<Record<string, HeroCardAsset> | null>(cardCache)
  useEffect(() => {
    let cancelled = false
    void ensureCards().then(built => { if (!cancelled) setCards(built) })
    return () => { cancelled = true }
  }, [])
  return cards
}

function dieMaterials(color: DieColor) {
  const faces = facesForColor(color).map(f =>
    new THREE.MeshStandardMaterial({ map: faceTexture(color, f.symbol), roughness: 0.32, metalness: 0.16 }))
  return [...faces, edgeMaterial(color)]
}

function StructuralPanel({
  rect, height, wall, material, y = FIELD_Y,
}: {
  rect: { x: number; z: number; width: number; depth: number }
  height: number
  wall: number
  material: THREE.Material
  y?: number
}) {
  // Frame only — compartment floors/lips provide the recess surfaces (avoids burying cards).
  const frame = useMemo(() => {
    const geo = extrudeShape(frameShape(rect, wall, 0.11), height, 0.022)
    geo.translate(0, y, 0)
    return geo
  }, [rect, height, wall, y])
  useEffect(() => () => { frame.dispose() }, [frame])
  return <mesh geometry={frame} material={material} castShadow receiveShadow />
}

function CardCompartment({
  bay, asset, label, mats,
}: {
    bay: ConceptCCompartment
  asset?: HeroCardAsset
  label?: THREE.Texture
  mats: { gunmetal: THREE.Material; frame: THREE.Material; lip: THREE.Material; recess: THREE.Material }
}) {
  const back = useTexture(CARD_BACK_URL)
  const card = bay.card
  const parts = useMemo(() => {
    const pocketW = card.width + HERO.cardClearance
    const pocketD = card.depth + HERO.cardClearance
    const lip = extrudeShape(frameShape({
      x: card.x, z: card.z, width: pocketW + 0.16, depth: pocketD + 0.16,
    }, 0.075, 0.05), 0.06, 0.016)
    lip.translate(0, PANEL_TOP - 0.025, 0)
    // Thin recess floor only — a solid plug would bury the card face.
    const floor = extrudeShape(
      chamferPath(pocketW, pocketD, 0.04, card.x, -card.z),
      0.028, 0.005,
    )
    floor.translate(0, FIELD_Y + 0.04, 0)
    return { lip, floor }
  }, [card])
  useEffect(() => () => { parts.lip.dispose(); parts.floor.dispose() }, [parts])

  const faceW = card.kind === 'reaction'
    ? Math.min(card.width - 0.02, (card.depth - 0.02) * (asset?.aspect ?? 1))
    : card.width - 0.02
  const faceH = card.kind === 'reaction'
    ? Math.min(card.depth - 0.02, (card.width - 0.02) / (asset?.aspect ?? 1))
    : card.depth - 0.02

  return <group>
    <mesh geometry={parts.floor} material={mats.recess} receiveShadow />
    <mesh geometry={parts.lip} material={mats.frame} castShadow receiveShadow />
    <mesh position={[card.x, CARD_FLOOR + 0.006, card.z]} castShadow>
      <boxGeometry args={[card.width, 0.014, card.depth]} />
      <meshStandardMaterial color="#1a140e" roughness={0.82} />
    </mesh>
    {asset && <mesh position={[card.x, CARD_FLOOR + 0.016, card.z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
      <CardVisual width={faceW} height={faceH} thickness={.0171} front={asset.map} back={asset.backMap ?? back} body={false} />
    </mesh>}
    {label && <mesh position={[bay.labelPad.x, PANEL_TOP + 0.014, bay.labelPad.z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[bay.labelPad.width, bay.labelPad.depth]} />
      <meshStandardMaterial map={label} roughness={0.5} metalness={0.08} depthWrite={false} />
    </mesh>}
  </group>
}

function DiceBank({
  bank, die, dieMat, occupiedCount, mats, cavityMats, cavityEdges, socketLip, scale,
}: {
  bank: ConceptCBank
  die: ReturnType<typeof createBeveledOctahedron>
  dieMat?: THREE.Material[]
  occupiedCount: number
  mats: {
    gunmetal: THREE.Material
    frame: THREE.Material
    lip: THREE.Material
    socketRim: THREE.Material
    recess: THREE.Material
    edge: THREE.Material
    pad: THREE.Material
  }
  /** Four slightly varied face materials so the inverted pyramid facets read. */
  cavityMats: THREE.Material[]
  cavityEdges: THREE.EdgesGeometry
  socketLip: THREE.BufferGeometry
  scale: number
}) {
  const parts = useMemo(() => {
    const frame = extrudeShape(frameShape(bank.frame, 0.12, 0.09), 0.1, 0.02)
    frame.translate(0, FIELD_Y, 0)
    const floor = bankFloorGeometry(bank)
    floor.translate(0, FIELD_Y + 0.02, 0)
    // Thin raised plaque bed — label plane sits clearly above it.
    const labelBed = extrudeShape(
      chamferPath(bank.labelPad.width + 0.06, bank.labelPad.depth + 0.04, 0.035, bank.labelPad.x, -bank.labelPad.z),
      0.02, 0.006,
    )
    labelBed.translate(0, PANEL_TOP - 0.012, 0)
    return { frame, floor, labelBed }
  }, [bank])
  const label = useMemo(
    () => plaque(bank.track.label, '#f4f7fb', '#14181e'),
    [bank.track.label],
  )
  useEffect(() => () => {
    parts.frame.dispose(); parts.floor.dispose(); parts.labelBed.dispose(); label.dispose()
  }, [parts, label])

  return <group name={`DiceBank_${bank.track.id}`}>
    <mesh geometry={parts.frame} material={mats.frame} castShadow receiveShadow />
    <mesh geometry={parts.floor} material={mats.recess} receiveShadow />
    <mesh geometry={parts.labelBed} material={mats.socketRim} castShadow receiveShadow />
    <mesh position={[bank.labelPad.x, PANEL_TOP + 0.02, bank.labelPad.z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
      <planeGeometry args={[bank.labelPad.width, bank.labelPad.depth]} />
      <meshBasicMaterial map={label} toneMapped={false} depthWrite={false} />
    </mesh>
    {bank.track.wells.map((slot, i) => <group key={i} position={[slot.x, PANEL_TOP, slot.z]}>
      {/* Dark gunmetal rim — subtle bevel, not bright chrome. */}
      <mesh geometry={socketLip} material={mats.socketRim} castShadow receiveShadow />
      {/* Inverted square pyramid — four triangular faces converge at recessed apex. */}
      <mesh geometry={WELL.geometry} material={cavityMats} receiveShadow />
      <lineSegments geometry={cavityEdges} material={mats.edge} />
      <mesh position={[0, -WELL.depth + 0.008, 0]} material={mats.pad} receiveShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.014, 10]} />
      </mesh>
      {i < occupiedCount && dieMat && (
        <mesh geometry={die.geometry} material={dieMat} quaternion={WELL.pose} scale={scale} castShadow receiveShadow />
      )}
    </group>)}
  </group>
}

const SHARED_LAYOUT = createConceptCLayout()

/** Assembled Concept C board with layered structural panels and open pyramid sockets. Preview only. */
export function ConceptCBoard({
  layout = SHARED_LAYOUT,
  cards: cardsProp,
  vitals = PREVIEW_VITALS,
}: {
  layout?: ConceptCLayout
  cards?: Record<string, HeroCardAsset> | null
  vitals?: VitalResource[]
}) {
  const loaded = useConceptCards()
  const cards = cardsProp ?? loaded
  const scale = dieScale(STANDARD_D8_TIP_LAB)
  const die = useMemo(() => createBeveledOctahedron(0.42, 0.032), [])

  const shell = useMemo(() => {
    const base = extrudeShape(
      chamferPath(layout.slab.width + 0.22, layout.slab.depth + 0.22, 0.28, layout.slab.x, -layout.slab.z),
      BASE_H, 0.022,
    )
    const mid = extrudeShape(
      chamferPath(layout.slab.width + 0.08, layout.slab.depth + 0.08, 0.24, layout.slab.x, -layout.slab.z),
      Math.max(0.04, FIELD_Y - BASE_H), 0.018,
    )
    mid.translate(0, BASE_H, 0)
    // Field deck — large zone cutouts only (not per-socket pinholes).
    const field = chamferPath(layout.slab.width, layout.slab.depth, 0.22, layout.slab.x, -layout.slab.z)
    for (const zone of [layout.identityFrame, layout.equipmentFrame, layout.diceColumnFrame]) {
      field.holes.push(new THREE.Path(
        chamferPath(zone.width - 0.04, zone.depth - 0.04, 0.1, zone.x, -zone.z).getPoints().reverse(),
      ))
    }
    const fieldDeck = extrudeShape(field, 0.05, 0.012)
    fieldDeck.translate(0, FIELD_Y - 0.02, 0)
    const upperRim = rimTube(layout.slab, PANEL_TOP + 0.01, 0.02, 0.12)
    const lowerRim = rimTube({ ...layout.slab, width: layout.slab.width + 0.16, depth: layout.slab.depth + 0.16 }, 0.045, 0.016, -0.02)
    return { base, mid, fieldDeck, upperRim, lowerRim }
  }, [layout])

  const mats = useMemo(() => ({
    body: bodyMaterial(),
    gunmetal: bodyMaterial(CRAFT.gunmetal),
    frame: brushedGunmetalMaterial(CRAFT.frame),
    panel: brushedGunmetalMaterial('#454d58'),
    lip: bodyMaterial(CRAFT.lip),
    socketRim: new THREE.MeshStandardMaterial({
      color: '#2c323a', roughness: 0.58, metalness: 0.32,
    }),
    recess: recessMaterial(CRAFT.recess),
    edge: new THREE.LineBasicMaterial({ color: '#e8eef4' }),
    rim: rimMaterial(0.34),
    soft: softRimMaterial(0.24),
    pad: bodyMaterial('#101318'),
    accent: rimMaterial(0.55),
  }), [])

  // Per-face cavity shading — MeshBasic so facets stay readable without depending on fill lights.
  const cavityMats = useMemo(() => ([
    '#8a96a4', '#6e7a88', '#9aa6b4', '#5a6572',
  ] as const).map(color => new THREE.MeshBasicMaterial({
    color, side: THREE.DoubleSide, toneMapped: false,
  })), [])

  const cavityEdges = useMemo(() => new THREE.EdgesGeometry(WELL.geometry, 15), [])
  const socketLip = useMemo(() => socketLipGeometry(), [])
  const banner = useMemo(() => bannerMap(layout.banner.width, layout.banner.depth), [layout.banner])
  const labels = useMemo(() => {
    const map = new Map<string, THREE.CanvasTexture>()
    for (const bay of layout.compartments) map.set(bay.card.id, plaque(bay.card.label))
    map.set('reactions', plaque('REACTIONS'))
    return map
  }, [layout])

  const diceMats = useMemo(() => {
    const byColor = new Map<DieColor, THREE.Material[]>()
    for (const track of layout.tracks) {
      if (!byColor.has(track.die)) byColor.set(track.die, dieMaterials(track.die))
    }
    return byColor
  }, [layout.tracks])

  const panelShell = useMemo(() => {
    const frame = extrudeShape(frameShape(layout.panelFrame, 0.1, 0.08), 0.095, 0.018)
    frame.translate(0, FIELD_Y, 0)
    // Thin recess floor only — leave the display plane open above it.
    const well = extrudeShape(
      chamferPath(layout.panel.width, layout.panel.depth, 0.06, layout.panel.x, -layout.panel.z),
      0.03, 0.006,
    )
    well.translate(0, FIELD_Y + 0.03, 0)
    return { frame, well }
  }, [layout])

  const reactionShell = useMemo(() => {
    const frame = extrudeShape(frameShape(layout.reactionBay, 0.1, 0.08), 0.095, 0.018)
    frame.translate(0, FIELD_Y, 0)
    const floor = extrudeShape(
      chamferPath(layout.reactionBay.width - 0.16, layout.reactionBay.depth - 0.16, 0.06, layout.reactionBay.x, -layout.reactionBay.z),
      0.03, 0.006,
    )
    floor.translate(0, FIELD_Y + 0.02, 0)
    return { frame, floor }
  }, [layout])

  useEffect(() => () => {
    Object.values(shell).forEach(g => g.dispose())
    Object.values(mats).forEach(m => {
      if ('map' in m && m.map) (m.map as THREE.Texture).dispose()
      m.dispose()
    })
    cavityMats.forEach(m => m.dispose())
    cavityEdges.dispose()
    socketLip.dispose()
    banner.dispose()
    labels.forEach(m => m.dispose())
    die.geometry.dispose()
    panelShell.frame.dispose(); panelShell.well.dispose()
    reactionShell.frame.dispose(); reactionShell.floor.dispose()
    for (const set of diceMats.values()) for (const m of new Set(set)) m.dispose()
  }, [shell, mats, cavityMats, cavityEdges, socketLip, banner, labels, die, panelShell, reactionShell, diceMats])

  const occupied = (trackIndex: number) => (trackIndex === 0 ? 4 : trackIndex === 4 ? 3 : 2)

  return <group name="ConceptC_Board">
    <mesh geometry={shell.base} material={mats.body} castShadow receiveShadow />
    <mesh geometry={shell.mid} material={mats.gunmetal} castShadow receiveShadow />
    <mesh geometry={shell.fieldDeck} material={mats.gunmetal} castShadow receiveShadow />
    <mesh geometry={shell.upperRim} material={mats.rim} />
    <mesh geometry={shell.upperRim} material={mats.soft} scale={[1.01, 1, 1.01]} />
    <mesh geometry={shell.lowerRim} material={mats.rim} />
    <mesh geometry={shell.lowerRim} material={mats.soft} scale={[1.015, 1, 1.015]} />

    {/* Layered structural zone panels — brushed gunmetal raised frames */}
    <StructuralPanel rect={layout.identityFrame} height={0.09} wall={0.13} material={mats.panel} />
    <StructuralPanel rect={layout.equipmentFrame} height={0.09} wall={0.13} material={mats.panel} />
    <StructuralPanel rect={layout.diceColumnFrame} height={0.08} wall={0.12} material={mats.frame} />

    {/* Short recessed blue accents — concept C inspired, not full outlines */}
    {(() => {
      const midY = FIELD_Y + 0.04
      const betweenEQ = (layout.identityFrame.x + layout.identityFrame.width / 2 + layout.equipmentFrame.x - layout.equipmentFrame.width / 2) / 2
      const betweenDice = (layout.equipmentFrame.x + layout.equipmentFrame.width / 2 + layout.diceColumnFrame.x - layout.diceColumnFrame.width / 2) / 2
      const strips: [number, number, number, number, number][] = [
        [betweenEQ, midY, layout.equipmentFrame.z - 0.15, 0.018, 1.1],
        [betweenDice, midY, layout.diceColumnFrame.z - 0.35, 0.018, 1.35],
        [layout.diceColumnFrame.x - layout.diceColumnFrame.width * 0.18, midY, layout.diceColumnFrame.z - layout.diceColumnFrame.depth / 2 + 0.22, 0.9, 0.016],
      ]
      return strips.map(([x, y, z, w, d], i) => (
        <mesh key={`accent-${i}`} position={[x, y, z]} material={mats.accent}>
          <boxGeometry args={[w, 0.012, d]} />
        </mesh>
      ))
    })()}

    {/* Banner — Roman capitals + laurels */}
    <mesh position={[layout.banner.x, PANEL_TOP + 0.01, layout.banner.z]} castShadow receiveShadow>
      <boxGeometry args={[layout.banner.width, 0.048, layout.banner.depth]} />
      <meshStandardMaterial color="#12151a" roughness={0.48} metalness={0.4} />
    </mesh>
    <mesh position={[layout.banner.x, PANEL_TOP + 0.036, layout.banner.z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[layout.banner.width - 0.1, layout.banner.depth - 0.08]} />
      <meshStandardMaterial map={banner} roughness={0.45} metalness={0.05} />
    </mesh>

    {/* Gladiator + equipment compartments */}
    {layout.compartments.map(bay => (
      <CardCompartment
        key={bay.card.id}
        bay={bay}
        asset={cards?.[CARD_FOR_SLOT[bay.card.id]]}
        label={labels.get(bay.card.id)}
        mats={mats}
      />
    ))}

    {/* Digital vitals — 3D energy chambers embedded in identity column */}
    <mesh geometry={panelShell.frame} material={mats.frame} castShadow receiveShadow />
    <mesh geometry={panelShell.well} material={mats.recess} receiveShadow />
    <CraftVitalsDisplay
      resources={vitals}
      width={layout.panel.width - 0.1}
      height={layout.panel.depth - 0.1}
      faceY={PANEL_TOP}
      position={[layout.panel.x, 0, layout.panel.z]}
    />

    {/* Warm bank fill only — kept off the vitals display to avoid blue/white hotspots there */}
    <directionalLight
      color="#fff1d6"
      intensity={0.55}
      position={[layout.diceColumnFrame.x + 2.2, PANEL_TOP + 3.2, layout.diceColumnFrame.z + 1.4]}
    />
    <pointLight
      color="#ffe8c8"
      intensity={1.15}
      distance={5.5}
      decay={2}
      position={[layout.diceColumnFrame.x, PANEL_TOP + 1.15, layout.diceColumnFrame.z]}
    />

    {/* Five individually framed dice banks */}
    {layout.banks.map((bank, i) => (
      <DiceBank
        key={bank.track.id}
        bank={bank}
        die={die}
        dieMat={diceMats.get(bank.track.die)}
        occupiedCount={occupied(i)}
        mats={mats}
        cavityMats={cavityMats}
        cavityEdges={cavityEdges}
        socketLip={socketLip}
        scale={scale}
      />
    ))}

    {/* Dedicated reaction bay */}
    <mesh geometry={reactionShell.frame} material={mats.frame} castShadow receiveShadow />
    <mesh geometry={reactionShell.floor} material={mats.recess} receiveShadow />
    <mesh
      position={[layout.reactionBay.x, PANEL_TOP + 0.014, layout.reactionBay.z - layout.reactionBay.depth / 2 + 0.12]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry args={[1.7, 0.18]} />
      <meshStandardMaterial map={labels.get('reactions')} roughness={0.5} metalness={0.08} />
    </mesh>
    {layout.reactions.map(card => {
      const asset = cards?.[CARD_FOR_SLOT[card.id]]
      const bay: ConceptCCompartment = {
        card,
        frame: { x: card.x, z: card.z, width: card.width + 0.12, depth: card.depth + 0.12 },
        labelPad: { x: card.x, z: card.z, width: 0.01, depth: 0.01 },
      }
      return <CardCompartment key={card.id} bay={bay} asset={asset} mats={mats} />
    })}
  </group>
}

export function ConceptCBoardPreview({ vitals }: { vitals?: VitalResource[] } = {}) {
  return <Suspense fallback={null}><ConceptCBoard vitals={vitals} /></Suspense>
}

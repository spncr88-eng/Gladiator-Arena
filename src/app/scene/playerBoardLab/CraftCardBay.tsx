import { CardVisual } from '../cardRendering/cardRendering'
import { CARD_BACK_URL } from './cardBacks'
import { Suspense, useEffect, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { chamferedRectShape } from '../../dice/floatingTray/createFloatingTrayGeometry'
import { HERO } from './heroLayout'
import { createComponentAssets } from './heroAssets'
import { COMPONENT_ROOT } from './componentCatalog'
import { bodyMaterial, CRAFT, recessMaterial, rimMaterial, softRimMaterial } from './craftMaterials'

function extrude(shape: THREE.Shape, depth: number, bevel: number) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0.001, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 2, curveSegments: 1,
  })
  geo.rotateX(-Math.PI / 2)
  geo.computeVertexNormals()
  return geo
}

function CardBayMesh({ map, aspect }: { map: THREE.Texture; aspect: number }) {
  const back = useTexture(CARD_BACK_URL)
  const cardW = HERO.equipmentMm.width * HERO.unitsPerMm
  const cardH = HERO.equipmentMm.height * HERO.unitsPerMm
  const clear = HERO.cardClearance
  const pocketW = cardW + clear
  const pocketH = cardH + clear
  const shellW = pocketW + 0.55
  const shellH = pocketH + 0.7

  const parts = useMemo(() => {
    const body = extrude(chamferedRectShape(shellW / 2, shellH / 2, 0.14), 0.18, 0.022)
    const frameShape = chamferedRectShape(shellW / 2 - 0.04, shellH / 2 - 0.04, 0.12)
    frameShape.holes.push(chamferedRectShape(pocketW / 2, pocketH / 2, 0.04))
    const frame = extrude(frameShape, 0.08, 0.016)
    frame.translate(0, 0.18, 0)
    const well = extrude(chamferedRectShape(pocketW / 2, pocketH / 2, 0.04), 0.05, 0.006)
    well.translate(0, 0.14, 0)
    const lipShape = chamferedRectShape(pocketW / 2 + 0.08, pocketH / 2 + 0.08, 0.05)
    lipShape.holes.push(chamferedRectShape(pocketW / 2, pocketH / 2, 0.04))
    const lip = extrude(lipShape, 0.035, 0.008)
    lip.translate(0, 0.25, 0)
    return { body, frame, well, lip }
  }, [pocketW, pocketH, shellW, shellH])

  const mats = useMemo(() => ({
    body: bodyMaterial(),
    frame: bodyMaterial(CRAFT.gunmetal),
    well: recessMaterial('#151820'),
    lip: bodyMaterial(CRAFT.lip),
    rim: rimMaterial(0.7),
    soft: softRimMaterial(0.5),
  }), [])

  useEffect(() => () => {
    Object.values(parts).forEach(g => g.dispose())
    Object.values(mats).forEach(m => m.dispose())
  }, [parts, mats])

  const faceH = Math.min(cardH - 0.02, (cardW - 0.02) / aspect)
  const faceW = faceH * aspect
  const cardFloor = 0.195

  const label = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 640; canvas.height = 120
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#0c0e12'
    ctx.fillRect(0, 0, 640, 120)
    ctx.fillStyle = '#d7dde6'
    ctx.font = '600 42px "Segoe UI", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('MAIN HAND · EQUIPMENT', 320, 60)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])
  useEffect(() => () => label.dispose(), [label])

  return <group name="CraftCardBay">
    <mesh geometry={parts.body} material={mats.body} castShadow receiveShadow />
    <mesh geometry={parts.frame} material={mats.frame} castShadow receiveShadow />
    <mesh geometry={parts.well} material={mats.well} receiveShadow />
    <mesh geometry={parts.lip} material={mats.lip} castShadow receiveShadow />
    <mesh position={[0, cardFloor, 0]} castShadow>
      <boxGeometry args={[cardW, 0.012, cardH]} />
      <meshStandardMaterial color="#1a140e" roughness={0.8} />
    </mesh>
    <mesh position={[0, cardFloor + 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <CardVisual width={faceW} height={faceH} thickness={.0141} front={map} back={back} body={false} />
    </mesh>
    <mesh position={[0, 0.3, -shellH / 2 + 0.16]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[shellW - 0.35, 0.22]} />
      <meshStandardMaterial map={label} roughness={0.55} metalness={0.05} />
    </mesh>
    <mesh position={[0, 0.265, shellH / 2 - 0.08]} material={mats.rim}>
      <boxGeometry args={[shellW - 0.35, 0.012, 0.012]} />
    </mesh>
    <mesh position={[0, 0.265, shellH / 2 - 0.08]} material={mats.soft} scale={[1.08, 1, 1]}>
      <boxGeometry args={[shellW - 0.35, 0.012, 0.012]} />
    </mesh>
  </group>
}

function LoadedCardBay() {
  const sheet = useTexture(`${COMPONENT_ROOT}weapon-gladius-matched.png`)
  const asset = useMemo(() => {
    const img = sheet.image as HTMLImageElement
    const cards = createComponentAssets({ 'weapon-gladius-matched': img }, { onlyIds: new Set(['gladius']) })
    return cards.gladius
  }, [sheet])
  useEffect(() => () => asset?.map.dispose(), [asset])
  if (!asset) return null
  return <CardBayMesh map={asset.map} aspect={asset.aspect} />
}

/** One equipment recess with a real game card for fit review. */
export function CraftCardBay() {
  return <Suspense fallback={null}><LoadedCardBay /></Suspense>
}

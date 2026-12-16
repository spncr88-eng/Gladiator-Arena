import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { chamferedRectShape, chamferedRectPerimeter } from '../../dice/floatingTray/createFloatingTrayGeometry'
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

function rimTube(halfW: number, halfD: number, chamfer: number, y: number, radius: number) {
  const pts = chamferedRectPerimeter(halfW, halfD, chamfer, y)
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.05)
  return new THREE.TubeGeometry(curve, 96, radius, 8, true)
}

/** Layered matte housing sample — tray craft language, concept C proportions. */
export function CraftHousing({ width = 5.2, depth = 3.4, height = 0.42 }: {
  width?: number; depth?: number; height?: number
}) {
  const parts = useMemo(() => {
    const halfW = width / 2, halfD = depth / 2
    const chamfer = Math.min(0.32, halfW * 0.2, halfD * 0.2)
    const base = extrude(chamferedRectShape(halfW + 0.08, halfD + 0.08, chamfer + 0.04), 0.12, 0.02)
    const mid = extrude(chamferedRectShape(halfW, halfD, chamfer), height * 0.55, 0.03)
    mid.translate(0, 0.12, 0)

    const deckShape = chamferedRectShape(halfW - 0.04, halfD - 0.04, Math.max(0.08, chamfer - 0.06))
    deckShape.holes.push(chamferedRectShape(halfW * 0.55, halfD * 0.42, 0.1))
    const deck = extrude(deckShape, height * 0.38, 0.028)
    deck.translate(0, 0.12 + height * 0.55, 0)

    const bayFloor = extrude(chamferedRectShape(halfW * 0.55, halfD * 0.42, 0.1), 0.04, 0.01)
    bayFloor.translate(0, 0.12 + height * 0.55 - 0.02, 0)

    const frameShape = chamferedRectShape(halfW * 0.62, halfD * 0.5, 0.12)
    frameShape.holes.push(chamferedRectShape(halfW * 0.55, halfD * 0.42, 0.1))
    const raised = extrude(frameShape, 0.055, 0.012)
    raised.translate(0, 0.12 + height * 0.55 + height * 0.38 - 0.01, 0)

    const topY = 0.12 + height * 0.55 + height * 0.38
    const upperRim = rimTube(halfW - 0.1, halfD - 0.1, Math.max(0.08, chamfer - 0.08), topY + 0.01, 0.028)
    const lowerRim = rimTube(halfW + 0.02, halfD + 0.02, chamfer + 0.02, 0.05, 0.024)
    return { base, mid, deck, bayFloor, raised, upperRim, lowerRim, topY }
  }, [width, depth, height])

  const mats = useMemo(() => ({
    body: bodyMaterial(),
    gunmetal: bodyMaterial(CRAFT.gunmetal),
    recess: recessMaterial(),
    lip: bodyMaterial(CRAFT.lip),
    rim: rimMaterial(),
    soft: softRimMaterial(),
  }), [])

  useEffect(() => () => {
    for (const value of Object.values(parts)) {
      if (value instanceof THREE.BufferGeometry) value.dispose()
    }
    Object.values(mats).forEach(m => m.dispose())
  }, [parts, mats])

  return <group name="CraftHousing">
    <mesh geometry={parts.base} material={mats.body} castShadow receiveShadow />
    <mesh geometry={parts.mid} material={mats.gunmetal} castShadow receiveShadow />
    <mesh geometry={parts.deck} material={mats.lip} castShadow receiveShadow />
    <mesh geometry={parts.bayFloor} material={mats.recess} receiveShadow />
    <mesh geometry={parts.raised} material={mats.gunmetal} castShadow receiveShadow />
    <mesh geometry={parts.upperRim} material={mats.rim} />
    <mesh geometry={parts.upperRim} material={mats.soft} scale={[1.03, 1.03, 1.03]} />
    <mesh geometry={parts.lowerRim} material={mats.rim} />
    <mesh geometry={parts.lowerRim} material={mats.soft} scale={[1.04, 1.04, 1.04]} />
  </group>
}

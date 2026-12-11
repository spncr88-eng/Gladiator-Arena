/**
 * Gaming table the arena and dice station rest on.
 * Presentation-only — dimensions stay fixed for placement and hit-testing.
 * The top is one flat plane with a matte face, so the edge does not sheen into a bow.
 */

import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { getTableFinishId, subscribeTableFinish } from './tableFinishChoice'
import { loadTableMaps } from './tableFinishMaps'
import { tableFinishById } from './tableFinishes'
import { createTableSlabGeometry, createWoodBoxGeometry } from './tableSlab'

export const TABLE = {
  /** World Y of the tabletop upper face. Arena floor sits just above this. */
  topY: -0.02,
  width: 26,
  depth: 26,
  thickness: 0.55,
  color: '#6b4e32',
  edgeColor: '#4a3422',
} as const

const LEG_INSET = 0.42

export function TableSurface() {
  const { gl } = useThree()
  const finishId = useSyncExternalStore(subscribeTableFinish, getTableFinishId)
  const finish = tableFinishById(finishId)
  const slab = useMemo(() => createTableSlabGeometry(TABLE), [])
  const fitted = useMemo(() => {
    slab.computeBoundingBox()
    const bottom = slab.boundingBox?.min.y ?? TABLE.topY - TABLE.thickness
    const apronH = 0.2
    const apronY = bottom - apronH / 2
    const legH = 0.86
    const legY = apronY - apronH / 2 - legH / 2
    const footH = 0.07
    const footY = legY - legH / 2 - footH / 2
    const span = TABLE.width * LEG_INSET
    const corners = [
      [-span, -span],
      [span, -span],
      [-span, span],
      [span, span],
    ] as const
    return {
      bottom,
      apron: createWoodBoxGeometry(TABLE.width * 0.94, apronH, TABLE.depth * 0.94, [0, apronY, 0]),
      legs: corners.map(([x, z]) => createWoodBoxGeometry(0.42, legH, 0.42, [x, legY, z])),
      feet: corners.map(([x, z]) => createWoodBoxGeometry(0.62, footH, 0.62, [x, footY, z])),
    }
  }, [slab])

  const wood = useMemo(() => new THREE.MeshLambertMaterial({
    color: '#3a2418',
  }), [])
  const bronze = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#4a3c2c',
    roughness: 0.72,
    metalness: 0.22,
  }), [])

  useEffect(() => {
    let cancelled = false
    const anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
    void loadTableMaps(finish, anisotropy).then((maps) => {
      if (cancelled) return
      // Color only. A normal or roughness map shades the flat plane so the rim
      // brightens from every side and the top reads as bowed.
      wood.map = maps.diff
      wood.normalMap = null
      wood.color.set('#ffffff')
      wood.needsUpdate = true
    }).catch(() => {
      if (!cancelled) wood.color.set(finish.fallback)
    })
    return () => {
      cancelled = true
    }
  }, [finish, gl, wood])

  useEffect(() => () => {
    slab.dispose()
    fitted.apron.dispose()
    for (const leg of fitted.legs) leg.dispose()
    for (const foot of fitted.feet) foot.dispose()
    wood.dispose()
    bronze.dispose()
  }, [slab, fitted, wood, bronze])

  const band = 0.018
  const bronzeY = fitted.bottom + 0.02
  const edge = TABLE.width / 2 - band / 2

  return (
    <group name="TableSurface">
      <mesh geometry={slab} material={wood} receiveShadow castShadow />
      <mesh geometry={fitted.apron} material={wood} receiveShadow castShadow />
      {fitted.legs.map((geometry, i) => (
        <mesh key={`leg-${i}`} geometry={geometry} material={wood} castShadow receiveShadow />
      ))}
      {fitted.feet.map((geometry, i) => (
        <mesh key={`foot-${i}`} geometry={geometry} material={wood} castShadow receiveShadow />
      ))}
      {(
        [
          [0, edge, TABLE.width, band],
          [0, -edge, TABLE.width, band],
          [edge, 0, band, TABLE.depth - 0.04],
          [-edge, 0, band, TABLE.depth - 0.04],
        ] as const
      ).map(([x, z, w, d], i) => (
        <mesh key={`bronze-${i}`} position={[x, bronzeY, z]} material={bronze} castShadow>
          <boxGeometry args={[w, 0.02, d]} />
        </mesh>
      ))}
    </group>
  )
}

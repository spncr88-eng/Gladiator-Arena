import * as THREE from 'three'

export type TableSlabSize = {
  width: number
  depth: number
  thickness: number
  topY: number
}

/**
 * A sharp box. The playing face is one plane at `topY` with normals
 * straight up, so the edge cannot catch a highlight and read as a bow.
 */
export function createTableSlabGeometry(table: TableSlabSize): THREE.BufferGeometry {
  const geometry = new THREE.BoxGeometry(table.width, table.thickness, table.depth)
  geometry.translate(0, table.topY - table.thickness / 2, 0)
  assignWoodUvs(geometry)
  return geometry
}

/** Box already placed in world space, with grain at the wood's real scale. */
export function createWoodBoxGeometry(
  width: number,
  height: number,
  depth: number,
  center: readonly [number, number, number],
): THREE.BufferGeometry {
  const geometry = new THREE.BoxGeometry(width, height, depth)
  geometry.translate(center[0], center[1], center[2])
  assignWoodUvs(geometry)
  return geometry
}

function assignWoodUvs(geometry: THREE.BufferGeometry): void {
  const position = geometry.attributes.position
  const normal = geometry.attributes.normal
  const uv = geometry.attributes.uv
  if (!position || !normal || !uv) return
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const nx = normal.getX(i)
    const ny = normal.getY(i)
    const nz = normal.getZ(i)
    // UVs are world meters. Each finish sets how many meters one photograph covers.
    if (ny > 0.85) uv.setXY(i, x, z)
    else if (Math.abs(nx) > Math.abs(nz)) uv.setXY(i, z, y)
    else uv.setXY(i, x, y)
  }
  uv.needsUpdate = true
}

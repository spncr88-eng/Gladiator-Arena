export const FLOOR_GROUPS = ['equipment', 'gladiator', 'reaction']
export const FLOOR_LIMITS_MM = { min: -6, max: 10, step: .25 }
export const EQUIPMENT_IDS = ['helmet', 'offhand', 'cuirass', 'mainhand', 'greaves']
export const REACTION_IDS = ['dodge-1', 'dodge-2', 'block', 'brace']
export const EDGE_LIMITS_MM = { min: -12, max: 3, step: .1 }
export const REACTION_EDGE_LIMITS_MM = { min: -12, max: 1.5, step: .1 }
// Measured pocket rail half-width/depth in the original Tripo mesh.
const RAILS = {
  helmet: [.047, .058], offhand: [.041, .058], cuirass: [.047, .058],
  mainhand: [.043, .058], greaves: [.047, .058], gladiator: [.068, .085],
  'dodge-1': [.036, .030], 'dodge-2': [.036, .030], block: [.036, .030], brace: [.036, .030],
}
export function createFloorRegions(groups, scale) {
  return FLOOR_GROUPS.flatMap((group, groupIndex) => groups[group].map(seat => ({
    id: seat.id, group, groupIndex,
    controlIndex: group === 'equipment' ? EQUIPMENT_IDS.indexOf(seat.id) : group === 'gladiator' ? 5 : 6,
    edgeControlIndex: group === 'reaction' ? 5 + REACTION_IDS.indexOf(seat.id) : EQUIPMENT_IDS.indexOf(seat.id),
    // Reaction seat centers describe the card, not the asymmetric molded cavity.
    // Ray probes put its floor at x[-.42,+.64], z[-.51,+.43] from the card center.
    x: seat.position[0] + (group === 'reaction' ? .11 : 0),
    z: seat.position[2] - (group === 'reaction' ? .035 : 0),
    halfWidth: group === 'reaction' ? .61 : RAILS[seat.id][0] * scale,
    halfDepth: group === 'reaction' ? .60 : RAILS[seat.id][1] * scale,
    floor: seat.floorY, rim: seat.rimY,
    bottom: seat.floorY - .23,
  })))
}
function edgeMask(value, halfSize, innerRatio = .84, outerRatio = 1.04) {
  const inner = halfSize * innerRatio, outer = halfSize * outerRatio, distance = Math.abs(value)
  if (distance <= inner) return [1, 0]
  if (distance >= outer) return [0, 0]
  const t = (outer - distance) / (outer - inner)
  return [t * t * (3 - 2 * t), -Math.sign(value) * 6 * t * (1 - t) / (outer - inner)]
}
/** Displace the existing floor and blend into the walls; the lip and underside stay fixed. */
export function floorInfluence(region, x, y, z) {
  const rimStop = region.rim - .025
  if (y <= region.bottom || y >= rimStop
    || Math.abs(x - region.x) >= region.halfWidth * 1.04
    || Math.abs(z - region.z) >= region.halfDepth * 1.04) return null
  const inner = region.group === 'reaction' ? .96 : .84
  const [mx, dx] = edgeMask(x - region.x, region.halfWidth, inner)
  const [mz, dz] = edgeMask(z - region.z, region.halfDepth, inner)
  const lower = region.floor - .02, upper = region.floor + .005
  let vertical = 1, derivative = 0
  if (y < lower) {
    vertical = (y - region.bottom) / (lower - region.bottom)
    derivative = 1 / (lower - region.bottom)
  } else if (y > upper) {
    vertical = (rimStop - y) / (rimStop - upper)
    derivative = -1 / (rimStop - upper)
  }
  return { weight: mx * mz * vertical, gradient: [dx * mz * vertical, mx * mz * derivative, mx * dz * vertical] }
}

/** Move one pocket wall, blending the attached floor and outer rail with it. */
export function edgeInfluence(region, side, x, y, z) {
  if (region.group === 'gladiator' || y <= 0 || y >= region.rim + .25) return null
  const reaction = region.group === 'reaction'
  const distance = side * (x - region.x), peak = region.halfWidth * (reaction ? .95 : .85), outer = region.halfWidth * (reaction ? 1.1 : 1.04)
  if (distance <= 0 || distance >= outer) return null
  let wx, dx
  if (distance <= peak) { wx = distance / peak; dx = side / peak }
  else {
    const t = (outer - distance) / (outer - peak)
    wx = t * t * (3 - 2 * t); dx = -side * 6 * t * (1 - t) / (outer - peak)
  }
  const [wz, dz] = edgeMask(z - region.z, region.halfDepth, .98, 1.1)
  let wy = 1, dy = 0
  // Finish the width transition below the moving floor's transition, so the
  // combined floor/width controls cannot fold the lower wall over itself.
  if (y < region.bottom) { wy = y / region.bottom; dy = 1 / region.bottom }
  else if (y > region.rim + .05) { wy = (region.rim + .25 - y) / .2; dy = -5 }
  return { weight: wx * wy * wz, gradient: [dx * wy * wz, wx * dy * wz, wx * wy * dz] }
}

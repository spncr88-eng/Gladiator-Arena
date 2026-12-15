import { Quaternion, Vector3, type Group } from 'three'
import type { FloatingTrayInterior } from '../dice/floatingTray/floatingTrayTypes'

export const SLAM_DICE_DELAY_SECONDS = .125

/** Sample once per preview, leaving a gap between resting dice and room at the walls. */
export function slamDiceScatter(count: number, interior: FloatingTrayInterior, random: () => number, forward = new Vector3()) {
  // Bias the finish downrange, leaving room to roll from the near side.
  const bias = count <= 8 ? .27 : 0
  const offsetX = forward.x * bias, offsetZ = forward.z * bias
  const halfX = interior.halfW - .42 - Math.abs(offsetX), halfZ = interior.halfD - .42 - Math.abs(offsetZ)
  const spots: { x: number; z: number; yaw: number }[] = []
  for (let attempt = 0; spots.length < count && attempt < count * 50; attempt++) {
    const x = offsetX + (2 * random() - 1) * halfX, z = offsetZ + (2 * random() - 1) * halfZ
    const gap = count <= 8 ? .52 : .44
    if (spots.some(p => Math.hypot(p.x - x, p.z - z) < gap)) continue
    spots.push({ x, z, yaw: (2 * random() - 1) * Math.PI })
  }
  if (spots.length === count) return spots

  // A crowded throw may run out of gaps. Shuffle a staggered layout instead of stacking dice.
  const cols = Math.min(count, Math.ceil(Math.sqrt(count * halfX / halfZ)))
  const rows = Math.ceil(count / cols)
  const cell = (i: number, n: number) => n === 1 ? 0 : 2 * i / (n - 1) - 1
  const cells = Array.from({ length: cols * rows }, (_, i) => ({
    x: offsetX + halfX * cell(i % cols, cols) + (random() - .5) * .04,
    z: offsetZ + halfZ * cell(Math.floor(i / cols), rows) + (random() - .5) * .04,
    yaw: (2 * random() - 1) * Math.PI,
  }))
  return Array.from({ length: count }, () => cells.splice(Math.floor(random() * cells.length), 1)[0])
}

// Integral of the forward speed during the two skips and the final roll.
// Each contact removes some momentum, and rolling friction brings the die to rest.
function travelTime(age: number) {
  const skip = Math.min(age, .18)
  const hop = Math.max(0, Math.min(age - .18, .09))
  const roll = Math.max(0, Math.min(age - .27, .21))
  return skip * (1 - .1 * skip / .18)
    + hop * (.58 - .08 * hop / .09)
    + roll * .34 * (1 - .5 * roll / .21)
}
const rollTime = travelTime(.48)
const retainedTime = .8 * rollTime

/** Fit the incoming arc and roll together, keeping 80% of horizontal speed at first contact. */
export function planDiceLoadingToss(from: Vector3, to: Vector3, direction: Vector3, interior: FloatingTrayInterior,
  support: Vector3[], speed: number, defaultFlight: number) {
  const distance = Math.hypot(to.x - from.x, to.z - from.z)
  const radius = support.reduce((r, p) => Math.max(r, p.length()), 0)
  const clearance = (half: number, at: number, delta: number) =>
    delta === 0 ? Infinity : (half - radius - .03 + Math.sign(delta) * at) / Math.abs(delta)
  const room = Math.min(clearance(interior.halfW, to.x, direction.x), clearance(interior.halfD, to.z, direction.z))
  const height = Math.min(3.5, 1.45 + .11 * distance)
  const rim = Math.min(.25, (interior.wallInnerH + radius + Math.max(0, interior.floorY - from.y)) / (3.5 * height))

  // Pick the fastest approach that clears the rim. Solve once, independent of frame rate.
  const minFlight = speed > 0 ? .85 : defaultFlight
  const runout = (fraction: number) => {
    const time = retainedTime * fraction
    return Math.min(speed > 0 ? speed * time : Infinity, distance * time / (minFlight + time))
  }
  let low = 0, high = 1
  for (let i = 0; i < 12; i++) {
    const fraction = (low + high) / 2
    const run = runout(fraction)
    const behind = (distance - run) * rim * (rim + fraction * (1 - rim))
    if (run + behind <= room) low = fraction
    else high = fraction
  }
  const run = runout(low)
  const landing = to.clone().addScaledVector(direction, -run)
  const flight = speed > 0 ? Math.max(minFlight, (distance - run) / speed) : defaultFlight
  return { landing, flight, carry: 1 - low, height, rollAngle: run / Math.max(.08, radius * .84) }
}

type TossDie = {
  copy: Group; from: Vector3; to: Vector3; axis: Vector3
  support: Vector3[]; restRotation: Quaternion
}

/** A presentation toss ends on the existing scatter spot and face. */
export function createDiceLoadingToss(die: TossDie, plan: ReturnType<typeof planDiceLoadingToss>, floorY: number) {
  const { copy, from, to, axis, support, restRotation } = die
  const { landing, flight, carry, height, rollAngle } = plan
  const point = new Vector3(), identity = new Quaternion()
  const floorAt = (rotation: Quaternion) => {
    let bottom = Infinity
    for (const vertex of support) bottom = Math.min(bottom, point.copy(vertex).applyQuaternion(rotation).y)
    return floorY - bottom
  }
  const tiltAxis = new Vector3(-axis.z, 0, axis.x)
  const impact = new Quaternion().setFromAxisAngle(axis, -rollAngle).multiply(restRotation)
  const hit = landing.clone().setY(floorAt(impact))
  const turns = Math.max(1, Math.round(flight * (1.35 + .24 * restRotation.y)))

  return (elapsed: number, roll: number) => {
    const age = elapsed - flight
    if (age < 0) {
      const t = Math.max(0, elapsed / flight)
      copy.position.lerpVectors(from, hit, t + carry * t * (1 - t))
      copy.position.y = from.y + (hit.y - from.y) * t + 4 * height * t * (1 - t)
      copy.quaternion.slerpQuaternions(identity, impact, t * t * (3 - 2 * t))
      copy.rotateOnWorldAxis(axis, turns * 2 * Math.PI * t)
      return
    }

    // Two diminishing hops. Re-evaluate the support point as the die rolls over an edge.
    const hop = age < .18 ? age / .18 : Math.min(1, (age - .18) / .09)
    const bounce = 4 * hop * (1 - hop) * (age < .18 ? .135 : .03)
    const remaining = 1 - travelTime(age) / rollTime
    copy.quaternion.setFromAxisAngle(axis, -rollAngle * remaining).multiply(restRotation)
    // Tip across a second edge on the rebound, then rock flat onto the chosen face.
    const tilt = Math.sin(roll * 3 * Math.PI) * (1 - roll) * .24
    copy.rotateOnWorldAxis(tiltAxis, restRotation.y < 0 ? -tilt : tilt)
    copy.position.lerpVectors(to, hit, remaining)
    copy.position.y = floorAt(copy.quaternion) + bounce
  }
}

import { Box3, Group, Matrix3, Matrix4, Mesh, Object3D, Quaternion, Vector3 } from 'three'
import type { FloatingTrayInterior } from '../dice/floatingTray/floatingTrayTypes'
import { attackDiceScatter } from './attackDiceScatter'
import { createAttackTrayRoll } from './attackTrayRoll'
import { createDiceLoadingToss, planDiceLoadingToss, slamDiceScatter, SLAM_DICE_DELAY_SECONDS } from './diceLoadingToss'
import type { TraySlam } from './traySlam'
import type { TrayFlightPose } from './attackTrayFlight'

const FLIGHT_SECONDS = 1.25
const TRAVEL_START = .18
const TRAVEL_SPAN = .62
const ROLL_SECONDS = 0.48
const SETTLE_SECONDS = 0.12
const MAX_STAGGER_SECONDS = 0.36
const LANDING_ROLL_DISTANCE = 0.1
const LANDING_ROCK = 0.5
const RETURN_SECONDS = 1.05
const DOWN = new Vector3(0, -1, 0)
type ReturningDie = {
  from: Vector3; to: Vector3; rotation: Quaternion; targetRotation: Quaternion;
  scale: Vector3; targetScale: Vector3; landed: boolean;
}
export type AttackDiceSound = (kind: 'roll' | 'stop' | 'slot' | 'slotsDone', slotIndex?: number) => void
const noRaycast = () => {}
const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

/** Borrow matching board dice first. Fixed abilities may supply missing dice by pool slot. */
export function attackDiceSources(scene: Object3D, team: string, pool?: readonly { color: string; count: number }[],
  defense = false, abilityDice?: readonly Object3D[]): Object3D[] {
  const sources: Object3D[] = []
  scene.traverse(object => {
    const die = object.userData.attackTrayDie
    if (die?.team === team && (defense ? die.track === 'defense' : ['attack', 'power'].includes(die.track) && ['black', 'white', 'red'].includes(die.color)) && object.visible) sources.push(object)
  })
  if (!pool) return sources
  const colors = pool.flatMap(entry => Array<string>(entry.count).fill(entry.color))
  return colors.flatMap((color, slot) => {
    const physical = color === 'silver' ? 'iron' : color === 'gold' ? 'steel' : color
    const index = sources.findIndex(source => {
      const id = source.userData.attackTrayDie.color
      return id === physical || id === color
    })
    if (index >= 0) return sources.splice(index, 1)
    const extra = abilityDice?.[slot]
    return extra?.userData.attackTrayDie.color === color ? [extra] : []
  })
}

/** The normal trip lifts in place, floats across the rim, then lowers into place. */
export function attackDieLoadingPoint(from: Vector3, to: Vector3, progress: number, out = new Vector3()) {
  const t = Math.max(0, Math.min(1, progress))
  const travel = smooth((t - TRAVEL_START) / TRAVEL_SPAN)
  const crest = Math.max(from.y, to.y) + 0.85
  out.lerpVectors(from, to, travel)
  out.y = t < 0.48
    ? from.y + (crest - from.y) * smooth(t / 0.48)
    : crest + (to.y - crest) * smooth((t - 0.48) / 0.52)
  return out
}

function createFloatingLoad(copy: Group, from: Vector3, to: Vector3, incoming: Vector3, axis: Vector3,
  restRotation: Quaternion, support: Vector3[], floorY: number) {
  const landing = to.clone().addScaledVector(incoming, -LANDING_ROLL_DISTANCE)
  const arrival = new Quaternion().setFromAxisAngle(axis, -LANDING_ROCK).multiply(restRotation)
  const identity = new Quaternion(), point = new Vector3()
  return (elapsed: number, roll: number) => {
    const progress = elapsed / FLIGHT_SECONDS
    if (progress < 1) {
      attackDieLoadingPoint(from, landing, progress, copy.position)
      copy.quaternion.slerpQuaternions(identity, arrival, smooth((progress - .12) / .88))
    } else {
      const rollEase = 1 - (1 - roll) ** 2
      copy.quaternion.setFromAxisAngle(axis, -LANDING_ROCK * (1 - rollEase)).multiply(restRotation)
      copy.position.lerpVectors(landing, to, rollEase)
    }
    if (progress <= .7) return
    let bottom = Infinity
    for (const vertex of support) bottom = Math.min(bottom, point.copy(vertex).applyQuaternion(copy.quaternion).y)
    const floor = floorY - bottom
    if (progress < 1) copy.position.y += (floor - landing.y) * smooth((progress - .7) / .3)
    else copy.position.y = floor
  }
}

/**
 * Borrow the board's exact rendered dice without reparenting React-owned objects.
 * Transient copies share their approved geometry/materials. The originals are
 * hidden only for this trip and restored on return, cancellation or unmount.
 */
export class AttackDiceLoading {
  readonly group = new Group()
  private dice: {
    source: Object3D; copy: Group; flight: number; load: (elapsed: number, roll: number) => void
    support: Vector3[]; normals: Vector3[]; symbols: string[]; delay: number; visible: boolean;
    raycasts: [Object3D, Object3D['raycast']][];
  }[] = []
  private started: number
  private floorY: number
  private firstContact = Infinity
  private rollSoundStarted = false
  private soundFinished = false
  private finished = false
  private returnStarted: number | null = null
  private returningDice: ReturningDie[] = []
  private slotSoundsPlaying = false
  private sound: AttackDiceSound
  private interior: FloatingTrayInterior
  private toss: ReturnType<typeof createAttackTrayRoll> | null = null
  private hasRolled = false

  get copies(): Group[] { return this.dice.map(die => die.copy) }
  get colors(): string[] { return this.dice.map(die => die.source.userData.attackTrayDie.color) }
  get rolling(): boolean { return this.toss !== null }

  roll(now: number, random = Math.random, results?: readonly import('../../rules/diceRoll').RolledFace[]): boolean {
    if (!this.finished || this.returnStarted !== null || this.hasRolled || !this.dice.length) return false
    const remaining = results ? [...results] : undefined
    const ordered = remaining ? this.dice.map(die => {
      const color = ({ iron: 'silver', steel: 'gold' } as Record<string,string>)[die.source.userData.attackTrayDie.color] ?? die.source.userData.attackTrayDie.color
      const index = remaining.findIndex(result => result.color === color)
      return index < 0 ? undefined : remaining.splice(index, 1)[0]
    }) : undefined
    if (ordered?.some(result => !result) || remaining?.length) return false
    const accepted = this.rollSelected(now, this.dice.map((_, i) => i), random, ordered as typeof results)
    if (accepted) this.hasRolled = true
    return accepted
  }

  /** Targeted reactions reuse the same physical die and replace its face unconditionally. */
  rollSelected(now: number, indices: readonly number[], random = Math.random, results?: readonly import('../../rules/diceRoll').RolledFace[]): boolean {
    if (!this.finished || this.rolling || this.returnStarted !== null) return false
    const selected = indices.map(i => this.dice[i])
    if (!selected.length || new Set(indices).size !== indices.length || selected.some(d => !d)) return false
    const aliases: Record<string, string> = { Blank: 'blank', Hit: 'hit', 'Double hit': 'doubleHit', Crit: 'critical', Block: 'shield', 'Double block': 'doubleShield' }
    if (results?.some((result, i) => result.color !== (({ iron: 'silver', steel: 'gold' } as Record<string,string>)[selected[i]?.source.userData.attackTrayDie.color] ?? selected[i]?.source.userData.attackTrayDie.color))) return false
    const faces = results ? selected.map((die, i) => die.symbols.findIndex(symbol => (aliases[symbol] ?? symbol) === results[i]?.symbol)) : undefined
    if (faces?.some(face => face < 0) || (results && results.length !== selected.length)) return false
    this.toss = createAttackTrayRoll(selected, this.interior, now, random, faces)
    this.sound('roll')
    return true
  }

  constructor(sources: Object3D[], body: Group, interior: FloatingTrayInterior, now: number,
    sound: AttackDiceSound = () => {}, random = Math.random, dropHeight = 0, home?: TrayFlightPose) {
    this.started = now
    this.sound = sound
    this.interior = interior
    this.floorY = interior.floorY + 0.008
    this.group.name = 'AttackTrayLoadedDice'
    // Measure the sockets in the landed frame, independent of the falling shell.
    this.group.position.y = -dropHeight
    body.add(this.group)
    body.updateWorldMatrix(true, true)
    const inverse = new Matrix4().copy(this.group.matrixWorld).invert()
    const slam = home !== undefined || dropHeight > 0
    const homeScatter = attackDiceScatter(sources.map(source => source.userData.attackTrayDie.color), interior, random)
    const forward = new Vector3()
    if (slam && sources.length) sources[0].getWorldPosition(forward).applyMatrix4(inverse).setY(0).negate().normalize()
    const scatter = slam ? slamDiceScatter(sources.length, interior, random, forward) : homeScatter
    sources.forEach((source, index) => {
      source.updateWorldMatrix(true, true)
      const model = source.clone(true)
      model.userData = {}
      new Matrix4().multiplyMatrices(inverse, source.matrixWorld).decompose(model.position, model.quaternion, model.scale)
      // Measure in tray coordinates, including the fitted socket offsets/scales.
      const bounds = new Box3().setFromObject(model)
      const center = bounds.getCenter(new Vector3())
      // Tumble around the die itself, not its offset socket origin.
      const copy = new Group()
      model.position.sub(center)
      copy.add(model)
      copy.updateMatrixWorld(true)
      const support: Vector3[] = []
      const normals: Vector3[] = []
      const symbols: string[] = []
      let bottomFace: Vector3 | null = null
      const collectHull = (object: Object3D) => {
        if (object instanceof Mesh && object.userData.rollNormals?.length) {
          const normalMatrix = new Matrix3().getNormalMatrix(object.matrixWorld)
          symbols.push(...(object.userData.rollSymbols ?? []))
          for (const normal of object.userData.rollNormals as Vector3[]) {
            const face = new Vector3().copy(normal).applyMatrix3(normalMatrix).normalize()
            normals.push(face)
            if (!bottomFace || face.y < bottomFace.y) bottomFace = face
          }
          const positions = object.geometry.getAttribute('position')
          for (let i = 0; i < positions.count; i++) {
            support.push(new Vector3().fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld))
          }
          return // The approved convex hull already encloses the sculpt.
        }
        object.children.forEach(collectHull)
      }
      collectHull(copy)
      // The socket pose often balances the D8 on a point. Tip its nearest face
      // onto the tray instead; the original fitted board pose stays untouched.
      const restRotation = bottomFace ? new Quaternion().setFromUnitVectors(bottomFace, DOWN) : new Quaternion()
      if (!support.length) {
        for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) {
          for (const z of [bounds.min.z, bounds.max.z]) support.push(new Vector3(x, y, z).sub(center))
        }
      }
      const from = center.clone()
      copy.position.copy(from)
      this.group.add(copy)
      const spot = scatter[index]
      restRotation.premultiply(new Quaternion().setFromAxisAngle(Object3D.DEFAULT_UP, spot.yaw))
      const to = new Vector3(
        spot.x,
        this.floorY - Math.min(...support.map(point => point.clone().applyQuaternion(restRotation).y)),
        spot.z,
      )
      const incoming = to.clone().sub(from).setY(0).normalize()
      const axis = new Vector3(incoming.z, 0, -incoming.x)
      if (axis.lengthSq() === 0) axis.set(1, 0, 0)
      let speed = 0
      if (home) {
        // Keep the slam preview calibrated to the original board-to-tray crossing speed.
        const socket = from.clone().applyMatrix4(this.group.matrixWorld)
        const homeSpot = new Vector3(homeScatter[index].x, 0, homeScatter[index].z).applyAxisAngle(Object3D.DEFAULT_UP, home.yaw)
        const normal = Math.hypot(home.x + homeSpot.x - socket.x, home.z + homeSpot.z - socket.z) - LANDING_ROLL_DISTANCE
        speed = 1.5 * normal / (FLIGHT_SECONDS * TRAVEL_SPAN)
      }
      const plan = slam ? planDiceLoadingToss(from, to, incoming, interior, support, speed, FLIGHT_SECONDS) : null
      const flight = plan?.flight ?? FLIGHT_SECONDS
      const load = plan
        ? createDiceLoadingToss({ copy, from, to, axis, support, restRotation }, plan, this.floorY)
        : createFloatingLoad(copy, from, to, incoming, axis, restRotation, support, this.floorY)
      const raycasts: [Object3D, Object3D['raycast']][] = []
      source.traverse(object => { raycasts.push([object, object.raycast]); object.raycast = noRaycast })
      copy.traverse(object => { object.raycast = noRaycast })
      const stagger = sources.length > 1 ? index * Math.min(0.085, MAX_STAGGER_SECONDS / (sources.length - 1)) : 0
      const delay = stagger + (slam ? SLAM_DICE_DELAY_SECONDS : 0)
      this.firstContact = Math.min(this.firstContact, delay + flight)
      this.dice.push({ source, copy, flight, load, support, normals, symbols,
        delay, visible: source.visible, raycasts })
      source.visible = false
    })
  }

  get loadingMs() {
    return Math.ceil(1000 * this.dice.reduce((last, die) =>
      Math.max(last, die.delay + die.flight + ROLL_SECONDS + SETTLE_SECONDS), 0))
  }

  /** Cancel the falling shell's height so the usual flight targets its resting position. */
  advanceSlam(slam: TraySlam, index: number) {
    this.group.position.y = -slam.heights[index]
    this.advanceLoading(slam.dropAge(index) / 1000)
  }

  /** Take off on the last first-contact; rolling continues in tray coordinates. */
  readyToDepart(now: number): boolean {
    return this.dice.every(die => now - this.started >= die.delay + die.flight)
  }

  /** Keep advancing during takeoff until all residual rolls and audio finish. */
  advance(now: number): boolean {
    if (this.toss) {
      if (!this.toss.advance(now)) return false
      this.toss = null
      this.sound('stop')
    }
    return this.advanceLoading(now - this.started)
  }

  private advanceLoading(elapsedTrip: number) {
    if (this.finished) return true
    let settled = true
    if (!this.rollSoundStarted && elapsedTrip >= this.firstContact) {
      this.rollSoundStarted = true
      // One recording contains the whole rolling rattle. Do not layer it per die,
      // or play a late sound after a suspended tab has already finished the roll.
      if (elapsedTrip < this.firstContact + .12) this.sound('roll')
    }
    for (const die of this.dice) {
      const elapsed = elapsedTrip - die.delay
      const roll = Math.max(0, Math.min(1, (elapsed - die.flight) / ROLL_SECONDS))
      if (elapsed < die.flight + ROLL_SECONDS + SETTLE_SECONDS) settled = false
      die.load(elapsed, roll)
    }
    if (settled && this.rollSoundStarted && !this.soundFinished) {
      this.soundFinished = true
      this.sound('stop')
    }
    this.finished = settled
    return settled
  }

  /** Called only once the tray is parked at home (or an early attack is canceled there). */
  beginReturn(now: number) {
    if (this.returnStarted !== null) return
    if (this.toss) { this.toss = null; this.sound('stop') }
    this.finished = true
    if (this.rollSoundStarted && !this.soundFinished) {
      this.soundFinished = true
      this.sound('stop')
    }
    this.returnStarted = now
    this.group.updateWorldMatrix(true, true)
    const inverse = this.group.matrixWorld.clone().invert()
    this.returningDice = this.dice.map(die => {
      die.source.updateWorldMatrix(true, true)
      const model = die.copy.children[0]
      model.updateMatrix()
      // Match the live source pose, including each socket's fitted offsets and
      // its rotated/scaled board parent. No snap when the original reappears.
      const target = new Matrix4().multiplyMatrices(inverse, die.source.matrixWorld)
        .multiply(model.matrix.clone().invert())
      const to = new Vector3(), targetRotation = new Quaternion(), targetScale = new Vector3()
      target.decompose(to, targetRotation, targetScale)
      return { from: die.copy.position.clone(), to, rotation: die.copy.quaternion.clone(), targetRotation,
        scale: die.copy.scale.clone(), targetScale, landed: false }
    })
  }

  /** Tray stays parked until the final die has reseated; restore each one on arrival. */
  advanceReturn(now: number): boolean {
    if (this.returnStarted === null) return false
    let complete = true
    this.returningDice.forEach((trip, index) => {
      if (trip.landed) return
      const die = this.dice[index]
      const progress = Math.max(0, Math.min(1, (now - this.returnStarted! - die.delay) / RETURN_SECONDS))
      attackDieLoadingPoint(trip.from, trip.to, progress, die.copy.position)
      die.copy.quaternion.slerpQuaternions(trip.rotation, trip.targetRotation, smooth(progress))
      die.copy.scale.lerpVectors(trip.scale, trip.targetScale, smooth(progress))
      if (progress < 1) {
        complete = false
      } else {
        trip.landed = true
        die.copy.visible = false
        die.source.visible = die.visible
        for (const [object, raycast] of die.raycasts) object.raycast = raycast
        // Play on contact, once per socket. Do not replay missed landings after
        // a background tab resumes several seconds later.
        if (now - this.returnStarted! - die.delay - RETURN_SECONDS < .12) {
          this.slotSoundsPlaying = true
          this.sound('slot', index)
        }
      }
    })
    if (complete && this.slotSoundsPlaying) {
      this.slotSoundsPlaying = false
      this.sound('slotsDone')
    }
    return complete
  }

  dispose() {
    if (this.toss) { this.toss = null; this.sound('stop') }
    this.finished = true
    if (this.slotSoundsPlaying) {
      this.slotSoundsPlaying = false
      this.sound('slotsDone')
    }
    if (this.rollSoundStarted && !this.soundFinished) {
      this.soundFinished = true
      this.sound('stop')
    }
    for (const die of this.dice) {
      die.source.visible = die.visible
      for (const [object, raycast] of die.raycasts) object.raycast = raycast
    }
    this.dice = []
    this.returningDice = []
    this.group.removeFromParent()
    this.group.clear()
    // Geometry and materials belong to the board, so never dispose them here.
  }
}

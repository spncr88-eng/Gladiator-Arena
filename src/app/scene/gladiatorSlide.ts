import { ARENA_CONFIG, type HexCoord } from '../../data'
import { hexEquals, movePath, validatedMoveTrail, type GameState } from '../../rules'
import { hexToWorld } from './hexMath'
import { yawToward } from './gladiatorFacing'
import { yawAlong, yawDelta } from './smoothYaw'
import { MOVEMENT_ANIMATION } from './movementAnimationTuning'
import { movementPathGeometry, mixPathPoint, type PathPoint, type MovementPathGeometry, type MovementPathStyle } from './movementPathGeometry'

export type SlidePlayback = { elapsed: number; passedAt: (number | undefined)[]; done: boolean }
export type GladiatorSlide = {
  token: number
  path: readonly HexCoord[]
  playback?: SlidePlayback
  onComplete?: () => void
}
export type SlidePose = { x: number; z: number; yaw: number }
type Journey = MovementPathGeometry & { duration: number; elapsed: number }
const spacing = Math.sqrt(3) * ARENA_CONFIG.hexSize

function journey(path: readonly HexCoord[], style: MovementPathStyle): Journey {
  const geometry = movementPathGeometry(path, style, MOVEMENT_ANIMATION.cornerRadiusHexes, MOVEMENT_ANIMATION.sweepingCornerRadiusHexes)
  const speed = MOVEMENT_ANIMATION.speedHexesPerSecond
    * (path.length === 2 ? MOVEMENT_ANIMATION.singleHexSpeedMultiplier : 1)
  return { ...geometry, elapsed: 0,
    duration: geometry.length / (spacing * speed) + MOVEMENT_ANIMATION.easeSeconds }
}

function sampleAt(route: Journey, distance: number): PathPoint {
  const index = route.samples.findIndex(sample => sample.distance >= distance)
  if (index <= 0) return index === 0 ? route.samples[0]! : route.samples[route.samples.length - 1]!
  const from = route.samples[index - 1]!, to = route.samples[index]!
  return mixPathPoint(from, to, (distance - from.distance) / Math.max(1e-9, to.distance - from.distance))
}

function distanceAt(route: Journey): number {
  const ramp = Math.min(MOVEMENT_ANIMATION.easeSeconds, route.duration / 3)
  const speed = route.length / (route.duration - ramp)
  const ease = (t: number) => ramp > 0 ? speed * (t / 2 - ramp * Math.sin(Math.PI * t / ramp) / (2 * Math.PI)) : speed * t
  const time = route.elapsed
  if (time < ramp) return ease(time)
  if (time > route.duration - ramp) return route.length - ease(route.duration - time)
  return speed * (time - ramp / 2)
}

/** Only accepted activation moves animate. Setup, rejected moves and forced displacement do not. */
export function committedSlidePath(previous: GameState, next: GameState, id: string, preferred?: readonly HexCoord[]): HexCoord[] | null {
  if (previous.phase !== 'activation' || previous.activeGladiatorId !== id
    || previous.pendingAttack || next.nextLogId <= previous.nextLogId
    || !['activation', 'betweenRound'].includes(next.phase)) return null
  const from = previous.gladiators.find(g => g.id === id)
  const to = next.gladiators.find(g => g.id === id)
  if (!from || !to || to.defeated || hexEquals(from.position, to.position)) return null
  const legal = movePath(previous, id, to.position)
  if (!legal || legal.length < 2) return null
  const path = preferred && hexEquals(preferred[0] ?? to.position, from.position)
    && hexEquals(preferred[preferred.length - 1] ?? from.position, to.position)
    ? validatedMoveTrail(previous, id, preferred) ?? legal : legal
  return path?.map(hex => ({ ...hex })) ?? null
}

/** Arc-length motion with a single acceleration/deceleration envelope per accepted route. */
export class GladiatorSlideMotion {
  pose: SlidePose
  elapsed = 0
  waypointCount = 1
  passedAt: (number | undefined)[] = [0]
  private journeys: Journey[] = []
  private markerOffset = 0
  private endHex: HexCoord
  private frontYaw: number
  private travelYaw: number
  private pathStyle: MovementPathStyle

  constructor(path: readonly HexCoord[], yaw: number, frontYaw: number, pathStyle = MOVEMENT_ANIMATION.pathStyle) {
    this.frontYaw = frontYaw
    this.travelYaw = yaw
    this.pathStyle = pathStyle
    const [x, , z] = hexToWorld(path[0]!, ARENA_CONFIG.hexSize)
    this.pose = { x, z, yaw }
    this.endHex = { ...path[0]! }
    this.append(path)
  }

  get done(): boolean { return this.journeys.length === 0 }
  get journeyIndex(): number { return this.markerOffset }
  get journeyHexCount(): number { return (this.journeys[0]?.markers.length ?? 1) - 1 }
  get duration(): number { return this.journeys.reduce((sum, route) => sum + route.duration, 0) }

  append(path: readonly HexCoord[]): boolean {
    if (path.length < 2 || !hexEquals(this.endHex, path[0]!)) return false
    this.journeys.push(journey(path, this.pathStyle))
    this.waypointCount += path.length - 1
    this.endHex = { ...path[path.length - 1]! }
    return true
  }

  advance(delta: number, destinationYaw?: number): SlidePose {
    let remaining = Math.max(0, delta)
    while (this.journeys.length) {
      const route = this.journeys[0]!
      const step = Math.min(remaining, route.duration - route.elapsed)
      route.elapsed += step
      this.elapsed += step
      remaining -= step
      const distance = distanceAt(route)
      const point = sampleAt(route, distance)
      const ahead = sampleAt(route, Math.min(route.length, distance + spacing * MOVEMENT_ANIMATION.turnLookAheadHexes))
      const behind = sampleAt(route, Math.max(0, distance - spacing * 0.01))
      const heading = Math.hypot(ahead.x - point.x, ahead.z - point.z) > 1e-8
        ? yawToward(point.x, point.z, ahead.x, ahead.z) : yawToward(behind.x, behind.z, point.x, point.z)
      const turn = yawDelta(this.travelYaw, heading + this.frontYaw) * (1 - Math.exp(-MOVEMENT_ANIMATION.rotationResponse * step))
      const limit = MOVEMENT_ANIMATION.rotationRadiansPerSecond * step
      this.travelYaw += Math.max(-limit, Math.min(limit, turn))
      const end = route.samples[route.samples.length - 1]!
      const beforeEnd = route.samples[route.samples.length - 2]!
      const endHeading = yawToward(beforeEnd.x, beforeEnd.z, end.x, end.z) + this.frontYaw
      // The current committed facing belongs to the last queued destination.
      // Finish its turn while still translating, with zero blend velocity at arrival.
      const finalYaw = this.journeys.length === 1 ? destinationYaw ?? endHeading : endHeading
      const settleSeconds = Math.min(route.duration, Math.max(MOVEMENT_ANIMATION.arrivalFacingSeconds,
        Math.abs(yawDelta(endHeading, finalYaw)) * 1.5 / MOVEMENT_ANIMATION.rotationRadiansPerSecond))
      const settleProgress = (route.elapsed - (route.duration - settleSeconds)) / settleSeconds
      this.pose = { ...point, yaw: yawAlong(this.travelYaw, finalYaw, settleProgress) }
      route.markers.forEach((marker, index) => {
        // Light on entry to the hex, rather than waiting until its center is passed.
        const lightAt = Math.max(0, marker - spacing * MOVEMENT_ANIMATION.highlightLeadHexes)
        if (distance + 1e-8 >= lightAt && this.passedAt[this.markerOffset + index] === undefined) {
          this.passedAt[this.markerOffset + index] = this.elapsed
        }
      })
      if (route.elapsed < route.duration) break
      this.travelYaw = this.pose.yaw
      this.journeys.shift()
      this.markerOffset += route.markers.length - 1
      if (remaining <= 0) break
    }
    return this.pose
  }
}

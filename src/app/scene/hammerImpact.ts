import { MathUtils, Vector3, type Group } from 'three'
import { ARENA_CONFIG } from '../../data'
import type { GladiatorState } from '../../rules'
import { hexToWorld } from './hexMath'

export const HAMMER_DEFAULTS = {
  windupDegrees: 10, strikeDegrees: 14, recoilDegrees: 18, lunge: 0.16,
  windupMs: 180, strikeMs: 85, recoilMs: 65, wobbleDegrees: 4, recoveryMs: 720,
}
export type HammerTuning = typeof HAMMER_DEFAULTS

function center(fighter: GladiatorState) {
  if (fighter.tabletopPosition) return fighter.tabletopPosition
  const [x, , z] = hexToWorld(fighter.position, ARENA_CONFIG.hexSize)
  return { x, z }
}

function defenderAngle(age: number, tuning: HammerTuning) {
  if (age <= 0) return 0
  const { recoilMs, recoilDegrees, recoveryMs, wobbleDegrees } = tuning
  if (age < recoilMs) return recoilDegrees * (1 - (1 - age / recoilMs) ** 3)
  const time = (age - recoilMs) / recoveryMs
  // Accelerate into the first rim contact, then lose energy at each shorter bounce.
  if (time < .36) return recoilDegrees * (1 - (time / .36) ** 2)
  if (time < .6) return -wobbleDegrees * Math.sin(Math.PI * (time - .36) / .24)
  if (time < .78) return wobbleDegrees * .45 * Math.sin(Math.PI * (time - .6) / .18)
  if (time < .91) return -wobbleDegrees * .19 * Math.sin(Math.PI * (time - .78) / .13)
  return wobbleDegrees * .07 * Math.sin(Math.PI * (time - .91) / .09)
}

export class HammerImpact {
  private tuning = { ...HAMMER_DEFAULTS }
  private readonly onContact: (attacker: GladiatorState) => void
  private active: {
    attacker: GladiatorState; axes: Map<string, Vector3>; tuning: HammerTuning
    elapsed: number; lastFrame: number | null
  } | null = null

  constructor(onContact: (attacker: GladiatorState) => void) { this.onContact = onContact }

  configure(settings: HammerTuning) { this.tuning = { ...settings } }

  start(attacker: GladiatorState, defender: GladiatorState, additionalDefenders: readonly GladiatorState[] = []) {
    const from = center(attacker)
    const axes = new Map([defender, ...additionalDefenders].map(target => {
      const to = center(target)
      return [target.id, new Vector3(to.z - from.z, 0, from.x - to.x).normalize()] as const
    }))
    axes.set(attacker.id, axes.get(defender.id)!)
    this.active = { attacker, axes, tuning: { ...this.tuning },
      elapsed: 0, lastFrame: null }
  }

  cancel() { this.active = null }

  /** Both pieces sample the same Fiber frame. Never skip the strike or the peak recoil. */
  pose(node: Group, id: string, radius: number, frameSeconds: number) {
    const motion = this.active
    const axis = motion?.axes.get(id)
    if (!motion || !axis) {
      if (node.position.y !== 0 || node.position.x !== 0 || node.position.z !== 0) {
        node.position.set(0, 0, 0)
        node.quaternion.identity()
      }
      return
    }
    const tuning = motion.tuning
    const contact = tuning.windupMs + tuning.strikeMs
    const peak = contact + tuning.recoilMs
    if (motion.lastFrame !== frameSeconds) {
      const delta = motion.lastFrame === null ? 0 : Math.min(50, (frameSeconds - motion.lastFrame) * 1000)
      motion.lastFrame = frameSeconds
      const before = motion.elapsed
      const limit = before < tuning.windupMs ? tuning.windupMs : before < contact ? contact : peak
      // Land on the key poses even at low frame rates.
      motion.elapsed = before < peak ? Math.min(limit, before + delta) : before + delta
      if (before < contact && motion.elapsed === contact) this.onContact(motion.attacker)
      if (motion.elapsed >= peak + tuning.recoveryMs) {
        this.active = null
        node.position.set(0, 0, 0)
        node.quaternion.identity()
        return
      }
    }
    const age = motion.elapsed - contact
    let degrees = 0, travel = 0
    if (id === motion.attacker.id) {
      const pull = MathUtils.smoothstep(motion.elapsed, 0, tuning.windupMs)
      const drive = MathUtils.clamp(1 + age / tuning.strikeMs, 0, 1) ** 2
      const hold = 1 - MathUtils.smoothstep(age, 0, tuning.recoveryMs * .58)
      degrees = MathUtils.lerp(-tuning.windupDegrees * pull, tuning.strikeDegrees, drive) * hold
      travel = Math.min(tuning.lunge, ARENA_CONFIG.hexSize * Math.sqrt(3) / 2 - radius) * drive * hold
    } else {
      degrees = defenderAngle(age, tuning)
    }
    if (degrees === 0 && travel === 0) {
      node.position.set(0, 0, 0)
      node.quaternion.identity()
      return
    }
    // Translate by pivot - rotated pivot. The low edge stays on the board,
    // switching sides on each crossing without altering the outer position or yaw.
    const angle = MathUtils.degToRad(degrees)
    const shift = travel + Math.sign(angle) * radius * (1 - Math.cos(angle))
    node.quaternion.setFromAxisAngle(axis, angle)
    node.position.set(-axis.z * shift, radius * Math.abs(Math.sin(angle)), axis.x * shift)
  }
}

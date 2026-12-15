import { Object3D, Quaternion, Vector3 } from 'three'
import type { FloatingTrayInterior } from '../dice/floatingTray/floatingTrayTypes'

export type AttackTrayRollState = {
  phase: 'loading' | 'ready' | 'rolling' | 'rolled'
  colors: readonly string[]
  roll: (results?: readonly import('../../rules/diceRoll').RolledFace[]) => boolean | void
}

export type TrayRollDie = {
  copy: Object3D
  support: Vector3[]
  normals: Vector3[]
}

/** Toss the borrowed dice in tray-local space, preserving their approved faces. */
export function createAttackTrayRoll(dice: readonly TrayRollDie[], interior: FloatingTrayInterior,
  started: number, random = Math.random, faceIndices?: readonly number[]) {
  const up = new Vector3(0, 1, 0), point = new Vector3(), spin = new Quaternion()
  const throws = dice.map((die, index) => {
    const face = die.normals[faceIndices?.[index] ?? Math.floor(random() * die.normals.length)] ?? up
    const target = new Quaternion().setFromUnitVectors(face, up)
      .premultiply(new Quaternion().setFromAxisAngle(up, random() * Math.PI * 2))
    const axis = new Vector3(random() - .5, .3 + random(), random() - .5).normalize()
    return { ...die, from: die.copy.position.clone(), rotation: die.copy.quaternion.clone(), target, axis,
      turns: 2 + random(), duration: 1.2 + random() * .28, height: .42 + random() * .18 }
  })
  return {
    advance(now: number) {
      let done = true
      for (const die of throws) {
        const t = Math.max(0, Math.min(1, (now - started) / die.duration))
        const progress = 1 - (1 - t) ** 2
        spin.setFromAxisAngle(die.axis, die.turns * Math.PI * 2 * progress)
        die.copy.quaternion.copy(die.rotation).multiply(spin)
        if (t > .55) {
          const blend = (t - .55) / .45
          die.copy.quaternion.slerp(die.target, blend * blend * (3 - 2 * blend))
        }
        let minY = Infinity, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity
        for (const vertex of die.support) {
          point.copy(vertex).applyQuaternion(die.copy.quaternion)
          minY = Math.min(minY, point.y)
          minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x)
          minZ = Math.min(minZ, point.z); maxZ = Math.max(maxZ, point.z)
        }
        const phase = t < .58 ? t / .58 : t < .85 ? (t - .58) / .27 : (t - .85) / .15
        const bounce = 4 * phase * (1 - phase) * (t < .58 ? 1 : t < .85 ? .2 : .045)
        const drift = Math.sin(Math.PI * progress) * .065
        // Hull-based floor/rim limits also work for the larger ivory dice.
        die.copy.position.set(
          Math.max(-interior.halfW - minX + .01, Math.min(interior.halfW - maxX - .01, die.from.x + drift * die.axis.x)),
          interior.floorY + .008 - minY + Math.max(0, bounce) * die.height,
          Math.max(-interior.halfD - minZ + .01, Math.min(interior.halfD - maxZ - .01, die.from.z + drift * die.axis.z)),
        )
        if (t < 1) done = false
      }
      return done
    },
  }
}

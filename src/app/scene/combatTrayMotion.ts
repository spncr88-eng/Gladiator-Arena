import type { CombatCommand, CombatExchange } from '../../rules/combatExchange'
import { combatTrayPoseAt, type CombatTrayPose } from '../../rules/combatTrayGlide'
import type { TrayGlidePlan } from '../../data/trayGlideMotion'

type Send = (command: CombatCommand) => void
type Motion = { pose: CombatTrayPose; glide?: TrayGlidePlan }

/** One immediate visual pose for both trays. Pointer traffic never drives React renders. */
export class CombatTrayMotion {
  private local: Motion | null = null
  private releasedAt: number | null = null
  private sentAt = 0
  dragging = false

  poseAt(exchange: CombatExchange, now: number): CombatTrayPose {
    // Fall back to authority if a release was rejected or the connection was lost.
    if (this.releasedAt !== null && now - this.releasedAt > 2000) this.reset()
    return combatTrayPoseAt(this.local ?? exchange, now)
  }

  begin(pose: CombatTrayPose, attackId: number, now: number, send: Send) {
    this.local = { pose }; this.dragging = true; this.releasedAt = null; this.sentAt = now
    send({ type: 'move-trays', attackId, pose })
  }

  move(pose: CombatTrayPose, attackId: number, now: number, broadcast: boolean, send: Send) {
    this.local = { pose }
    // Other seats get bounded updates; the dragging player uses the local pose every frame.
    if (broadcast && now - this.sentAt >= 100) {
      this.sentAt = now
      send({ type: 'move-trays', attackId, pose })
    }
  }

  release(pose: CombatTrayPose, glide: TrayGlidePlan | null, attackId: number, now: number, send: Send) {
    this.local = { pose, glide: glide ?? undefined }; this.dragging = false; this.releasedAt = now
    send({ type: 'release-trays', attackId, pose, glide })
  }

  acknowledge(exchange: CombatExchange) {
    if (!this.local || this.releasedAt === null) return
    const { pose, glide } = this.local
    const near = (a: number | undefined, b: number | undefined) => a === b || (a !== undefined && b !== undefined && Math.abs(a - b) < 1e-7)
    if (pose.x === exchange.pose.x && pose.z === exchange.pose.z && pose.yaw === exchange.pose.yaw
      && near(glide?.distance, exchange.glide?.distance) && near(glide?.dirX, exchange.glide?.dirX)
      && near(glide?.dirZ, exchange.glide?.dirZ)) this.reset()
  }

  flush(exchange: CombatExchange, attackId: number, now: number, send: Send) {
    if (this.local) send({ type: 'move-trays', attackId, pose: this.poseAt(exchange, now) })
    this.reset()
  }

  reset() { this.local = null; this.dragging = false; this.releasedAt = null }
}

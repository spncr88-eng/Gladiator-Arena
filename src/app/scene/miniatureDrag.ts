import * as THREE from 'three'
import { createGrabAnchor } from './grabAnchor'
import type { TabletopMotion } from './tabletopMotion'

export const DRAG_LIFT = 0.8
export type DragPointer = { x: number; y: number }

/** Owns one grab, including its preview and final placement. No React updates per move. */
export class MiniatureDrag {
  readonly motion: TabletopMotion
  readonly id: string
  height: number
  private plane: THREE.Plane
  private offset: { x: number; z: number }
  private pointer: DragPointer
  private moved = false
  private hit = new THREE.Vector3()

  constructor(motion: TabletopMotion, id: string, hit: THREE.Vector3, ray: THREE.Ray, pointer: DragPointer, lowered = false) {
    this.motion = motion
    this.id = id
    this.height = lowered ? 0 : DRAG_LIFT
    this.pointer = { ...pointer }
    const anchor = createGrabAnchor(hit, motion.positions[id], this.height)
    this.plane = anchor.plane
    this.offset = anchor.offset
    motion.begin()
    // Lift vertically in place; calibrate dragging to the cursor instead of moving the base toward it.
    if (ray.intersectPlane(this.plane, this.hit)) {
      const origin = motion.positions[id]
      this.offset = { x: origin.x - this.hit.x, z: origin.z - this.hit.z }
    }
  }

  private moveToRay(ray: THREE.Ray) {
    if (!ray.intersectPlane(this.plane, this.hit)) return
    this.motion.move(this.id, { x: this.hit.x + this.offset.x, z: this.hit.z + this.offset.z })
  }

  update(ray: THREE.Ray, pointer: DragPointer) {
    // A drop at the last rendered cursor must not solve an angled collision a second time.
    if (pointer.x === this.pointer.x && pointer.y === this.pointer.y) return
    this.pointer = { ...pointer }
    this.moved = true
    this.moveToRay(ray)
  }

  setLowered(lowered: boolean, ray: THREE.Ray, pointer: DragPointer) {
    this.update(ray, pointer)
    const height = lowered ? 0 : DRAG_LIFT
    if (height === this.height) return
    this.plane.constant -= height - this.height
    this.height = height
    // Change only Y, then re-anchor the cursor so the next move cannot jump in XZ.
    if (ray.intersectPlane(this.plane, this.hit)) {
      const point = this.motion.positions[this.id]
      this.offset = { x: point.x - this.hit.x, z: point.z - this.hit.z }
    }
  }

  finish(ray: THREE.Ray, pointer: DragPointer) {
    this.update(ray, pointer) // Flush a final pointer event that arrived between frames.
    if (!this.moved) { this.cancel(); return null }
    this.height = 0
    return this.motion.finish()
  }

  cancel() { this.height = 0; this.motion.cancel() }
}

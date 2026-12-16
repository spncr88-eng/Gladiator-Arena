import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { ARENA_CONFIG } from '../../data'
import { hexToWorld } from './hexMath'
import { GladiatorSlideMotion, type GladiatorSlide, type SlidePose } from './gladiatorSlide'
import { prepareMiniatureSlideSound, startMiniatureSlideSound, type MiniatureSlideVoice } from './miniatureSlideSound'
import { MOVEMENT_ANIMATION } from './movementAnimationTuning'

/** Own only the temporary visual pose; the rules have already committed the destination. */
export function useMiniatureSlide(slide: GladiatorSlide | undefined, x: number, z: number,
  frontYaw: number, yaw: number, facing: RefObject<Group | null>) {
  const pose = useRef<SlidePose | null>(null)
  const motion = useRef<GladiatorSlideMotion | null>(null)
  const played = useRef<number | null>(null)
  const displayedYaw = useRef(yaw)
  const passageOffset = useRef(0)
  const sound = useRef<MiniatureSlideVoice | null>(null)
  const soundJourney = useRef(-1)
  useEffect(() => {
    void prepareMiniatureSlideSound()
    void prepareMiniatureSlideSound(1)
    return () => { sound.current?.stop(); sound.current = null }
  }, [])

  useLayoutEffect(() => {
    const end = slide?.path[slide.path.length - 1]
    const target = end && hexToWorld(end, ARENA_CONFIG.hexSize)
    if (!slide) {
      sound.current?.stop()
      sound.current = null
      motion.current = null
      pose.current = null
      return
    }
    // The scene confirms a new route in its layout effect. Keep an ongoing slide
    // through that intermediate render so rapid follow-up moves can queue.
    if (!target || Math.hypot(x - target[0], z - target[2]) > 0.001) return
    if (played.current === slide.token) return
    played.current = slide.token
    passageOffset.current = (motion.current?.waypointCount ?? 1) - 1
    if (!motion.current?.append(slide.path)) {
      sound.current?.stop()
      sound.current = null
      motion.current = new GladiatorSlideMotion(slide.path, displayedYaw.current, frontYaw)
      passageOffset.current = 0
    }
    pose.current = motion.current.pose
  }, [slide, x, z, frontYaw])

  useFrame((_, delta) => {
    const active = motion.current
    if (active) {
      // Select from the accepted route's step count, including queued remote moves.
      // Crossing an intermediate hex never restarts a longer route's scrape.
      if (!sound.current || soundJourney.current !== active.journeyIndex) {
        sound.current?.stop()
        sound.current = startMiniatureSlideSound(active.journeyHexCount)
        soundJourney.current = active.journeyIndex
      }
      const before = active.pose
      const step = Math.min(delta, 0.05)
      pose.current = active.advance(step, yaw)
      const cruiseSpeed = Math.sqrt(3) * ARENA_CONFIG.hexSize * MOVEMENT_ANIMATION.speedHexesPerSecond
      sound.current.setSpeed(step > 0 ? Math.hypot(active.pose.x - before.x, active.pose.z - before.z) / (step * cruiseSpeed) : 0)
      displayedYaw.current = pose.current.yaw
      if (slide?.playback) {
        slide.playback.elapsed = active.elapsed
        slide.playback.passedAt = active.passedAt.slice(passageOffset.current)
      }
      if (active.done) {
        sound.current?.stop()
        sound.current = null
        motion.current = null
        if (slide?.playback) slide.playback.done = true
        slide?.onComplete?.()
      }
    } else {
      if (slide?.playback?.done) slide.playback.elapsed += delta
      pose.current = null
      displayedYaw.current = facing.current?.rotation.y ?? yaw
    }
  })
  return pose
}

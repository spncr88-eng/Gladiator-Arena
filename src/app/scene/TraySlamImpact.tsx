import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { TraySlam } from './traySlam'
import { playTraySlamSound } from './traySlamSound'

/** Shift only the projection, leaving the orbit, zoom and player camera target intact. */
export function TraySlamImpact({ slam }: { slam: TraySlam }) {
  const activeCamera = useThree(state => state.camera)
  const stopSound = useRef<(() => void) | null>(null)
  useLayoutEffect(() => () => {
    // Allow natural impact tails after landing, but silence a cancelled drop.
    if (!slam.settled) stopSound.current?.()
    stopSound.current = null
  }, [slam])
  useLayoutEffect(() => () => activeCamera.updateProjectionMatrix(), [activeCamera])
  useFrame(({ clock, size, camera }) => {
    stopSound.current ??= playTraySlamSound(slam.settings)
    slam.advance(clock.elapsedTime * 1000)
    camera.updateProjectionMatrix()
    if (!slam.shakeX && !slam.shakeY) return
    camera.projectionMatrix.elements[8] += 2 * slam.shakeX / Math.max(1, size.width)
    camera.projectionMatrix.elements[9] += 2 * slam.shakeY / Math.max(1, size.height)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }, -0.5)
  return null
}

import { useLayoutEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import type { GoldDistributionId, RedDistributionId } from '../../data'
import type { RolledFace } from '../../rules'
import { DiceTrayContents } from './DiceTrayContents'

type Props = {
  rolls: RolledFace[]
  redDistribution: RedDistributionId
  goldDistribution: GoldDistributionId
  tossNonce: number
  onDieSettled: (id: number) => void
}

/** Overhead angle into the felt tray (not a side cutaway). */
function CameraRig() {
  const { camera } = useThree()
  useLayoutEffect(() => {
    camera.position.set(0, 9.6, 4.0)
    camera.up.set(0, 1, 0)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
  }, [camera])
  return null
}

/** Standalone canvas tray (legacy / isolated preview). Prefer TableDiceStation in-scene. */
export function DiceTrayScene({
  rolls,
  redDistribution,
  goldDistribution,
  tossNonce,
  onDieSettled,
}: Props) {
  return (
    <Canvas
      shadows
      camera={{ position: [0, 9.6, 4.0], fov: 30, near: 0.1, far: 60 }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <color attach="background" args={['#1a1612']} />
      <CameraRig />
      <ambientLight intensity={0.6} />
      <directionalLight
        castShadow
        position={[3, 10, 2]}
        intensity={1.4}
        shadow-mapSize={[512, 512]}
      />
      <pointLight position={[-2, 4, 2]} intensity={0.4} color="#ffd0a0" />

      <DiceTrayContents
        rolls={rolls}
        redDistribution={redDistribution}
        goldDistribution={goldDistribution}
        tossNonce={tossNonce}
        onDieSettled={onDieSettled}
      />
    </Canvas>
  )
}

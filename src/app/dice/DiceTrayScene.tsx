import { Canvas } from '@react-three/fiber'
import { Physics, RigidBody } from '@react-three/rapier'
import type { RedDistributionId } from '../../data'
import type { RolledFace } from '../../rules'
import { CombatDie, TRAY } from './CombatDie'

type Props = {
  rolls: RolledFace[]
  redDistribution: RedDistributionId
  tossNonce: number
  onDieSettled: (id: number) => void
}

function TrayBox() {
  const w = TRAY.halfW * 2
  const d = TRAY.halfD * 2
  const wallH = TRAY.wallH
  const wallT = 0.2

  return (
    <group>
      <RigidBody type="fixed" restitution={0.1} friction={0.95}>
        <mesh position={[0, -0.06, 0]} receiveShadow>
          <boxGeometry args={[w, 0.12, d]} />
          <meshStandardMaterial color="#3a3228" roughness={0.9} />
        </mesh>
      </RigidBody>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[w - 0.3, d - 0.3]} />
        <meshStandardMaterial color="#2c4a38" roughness={1} />
      </mesh>

      {(
        [
          [0, wallH / 2, -d / 2 + wallT / 2, w, wallH, wallT],
          [0, wallH / 2, d / 2 - wallT / 2, w, wallH, wallT],
          [-w / 2 + wallT / 2, wallH / 2, 0, wallT, wallH, d],
          [w / 2 - wallT / 2, wallH / 2, 0, wallT, wallH, d],
        ] as const
      ).map((wall, i) => (
        <RigidBody key={i} type="fixed" restitution={0.2} friction={0.6}>
          <mesh position={[wall[0], wall[1], wall[2]]} castShadow>
            <boxGeometry args={[wall[3], wall[4], wall[5]]} />
            <meshStandardMaterial color="#5a4a38" roughness={0.75} />
          </mesh>
        </RigidBody>
      ))}

      <RigidBody type="fixed" restitution={0.05} friction={0.2}>
        <mesh position={[0, wallH + 0.04, 0]} visible={false}>
          <boxGeometry args={[w - 0.08, 0.1, d - 0.08]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
      </RigidBody>
    </group>
  )
}

export function DiceTrayScene({
  rolls,
  redDistribution,
  tossNonce,
  onDieSettled,
}: Props) {
  return (
    <Canvas
      shadows
      camera={{ position: [0, 6.5, 5.5], fov: 30, near: 0.1, far: 50 }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <color attach="background" args={['#1a1612']} />
      <ambientLight intensity={0.55} />
      <directionalLight
        castShadow
        position={[4, 8, 3]}
        intensity={1.35}
        shadow-mapSize={[512, 512]}
      />
      <pointLight position={[-2, 3, 2]} intensity={0.35} color="#ffd0a0" />

      <Physics gravity={[0, -18, 0]}>
        <TrayBox />
        {rolls.map((roll, id) => (
          <CombatDie
            key={`${id}-${roll.color}-${roll.faceIndex}-${tossNonce}`}
            id={id}
            result={roll}
            redDistribution={redDistribution}
            tossNonce={tossNonce}
            onSettled={onDieSettled}
          />
        ))}
      </Physics>
    </Canvas>
  )
}

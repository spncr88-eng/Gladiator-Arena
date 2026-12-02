import { Physics, RigidBody } from '@react-three/rapier'
import type { GoldDistributionId, RedDistributionId } from '../../data'
import type { RolledFace } from '../../rules'
import { CombatDie, TRAY } from './CombatDie'
import { IDENTITY_TRAY_FRAME, type TrayFrame } from './trayFrame'

type Props = {
  rolls: RolledFace[]
  redDistribution: RedDistributionId
  goldDistribution: GoldDistributionId
  tossNonce: number
  onDieSettled: (id: number) => void
  /** World frame when this tray is translated/scaled (table station). */
  trayFrame?: TrayFrame
}

/** Felt tray + walls + dice — meant to live inside the main arena Canvas. */
export function DiceTrayContents({
  rolls,
  redDistribution,
  goldDistribution,
  tossNonce,
  onDieSettled,
  trayFrame = IDENTITY_TRAY_FRAME,
}: Props) {
  const w = TRAY.halfW * 2
  const d = TRAY.halfD * 2
  const wallVisualH = 0.85
  const wallT = 0.22
  const lidY = TRAY.wallH + 0.04

  return (
    <Physics gravity={[0, -18, 0]}>
      <group>
        <RigidBody type="fixed" restitution={0.1} friction={0.95}>
          <mesh position={[0, -0.06, 0]} receiveShadow>
            <boxGeometry args={[w, 0.12, d]} />
            <meshStandardMaterial color="#3a3228" roughness={0.9} />
          </mesh>
        </RigidBody>

        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.01, 0]}
          receiveShadow
        >
          <planeGeometry args={[w - 0.35, d - 0.35]} />
          <meshStandardMaterial color="#2c4a38" roughness={1} />
        </mesh>

        {(
          [
            [0, wallVisualH / 2, -d / 2 + wallT / 2, w, wallVisualH, wallT],
            [0, wallVisualH / 2, d / 2 - wallT / 2, w, wallVisualH, wallT],
            [-w / 2 + wallT / 2, wallVisualH / 2, 0, wallT, wallVisualH, d],
            [w / 2 - wallT / 2, wallVisualH / 2, 0, wallT, wallVisualH, d],
          ] as const
        ).map((wall, i) => (
          <RigidBody key={i} type="fixed" restitution={0.2} friction={0.6}>
            <mesh position={[wall[0], wall[1], wall[2]]} castShadow>
              <boxGeometry args={[wall[3], wall[4], wall[5]]} />
              <meshStandardMaterial color="#5a4a38" roughness={0.75} />
            </mesh>
          </RigidBody>
        ))}

        {(
          [
            [0, TRAY.wallH / 2, -d / 2 + 0.05, w, TRAY.wallH, 0.1],
            [0, TRAY.wallH / 2, d / 2 - 0.05, w, TRAY.wallH, 0.1],
            [-w / 2 + 0.05, TRAY.wallH / 2, 0, 0.1, TRAY.wallH, d],
            [w / 2 - 0.05, TRAY.wallH / 2, 0, 0.1, TRAY.wallH, d],
          ] as const
        ).map((wall, i) => (
          <RigidBody
            key={`inv-${i}`}
            type="fixed"
            restitution={0.15}
            friction={0.5}
          >
            <mesh position={[wall[0], wall[1], wall[2]]} visible={false}>
              <boxGeometry args={[wall[3], wall[4], wall[5]]} />
              <meshBasicMaterial transparent opacity={0} />
            </mesh>
          </RigidBody>
        ))}

        <RigidBody type="fixed" restitution={0.05} friction={0.2}>
          <mesh position={[0, lidY, 0]} visible={false}>
            <boxGeometry args={[w - 0.08, 0.1, d - 0.08]} />
            <meshBasicMaterial transparent opacity={0} />
          </mesh>
        </RigidBody>
      </group>

      {rolls.map((roll, id) => (
        <CombatDie
          key={`${id}-${roll.color}-${roll.faceIndex}-${tossNonce}`}
          id={id}
          result={roll}
          redDistribution={redDistribution}
          goldDistribution={goldDistribution}
          tossNonce={tossNonce}
          onSettled={onDieSettled}
          trayFrame={trayFrame}
        />
      ))}
    </Physics>
  )
}

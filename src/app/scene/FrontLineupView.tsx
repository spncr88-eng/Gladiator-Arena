import { Html } from '@react-three/drei'
import { Suspense } from 'react'
import { ARENA_CONFIG } from '../../data'
import { AttackTargetMarks } from './AttackTargetMarks'
import { GladiatorModel } from './GladiatorMesh'
import { STONE_TILE_TOP_Y } from './HexBoard'
import { frontLineSlots } from './frontLineup'
import { GLADIATOR_MODELS, usesLegacyGrounding, type MiniatureId } from './gladiatorModels'
import { hexToWorld } from './hexMath'

const SLOTS = frontLineSlots()

function FrontPiece({
  id,
  yaw,
  onHover,
}: {
  id: MiniatureId
  yaw: number
  onHover: (id: string | null) => void
}) {
  const slot = SLOTS.find((entry) => entry.id === id)!
  const url = GLADIATOR_MODELS[id]
  const [x, , z] = hexToWorld(slot.hex, ARENA_CONFIG.hexSize)
  const y = STONE_TILE_TOP_Y + (usesLegacyGrounding(url) ? 0.05 : 0)
  const label = id[0]!.toUpperCase() + id.slice(1)
  return (
    <group
      position={[x, y, z]}
      onPointerOver={(event) => {
        event.stopPropagation()
        onHover(id)
      }}
      onPointerOut={(event) => {
        event.stopPropagation()
        onHover(null)
      }}
    >
      <group rotation={[0, yaw, 0]}>
        <GladiatorModel url={url} opacity={1} />
      </group>
      <Html position={[0, 2.35, 0]} center style={{ pointerEvents: 'none' }}>
        <span className="front-lineup-name">{label}</span>
      </Html>
    </group>
  )
}

/** Every sculpt in a row, with the attack-target mark on the forward hex. */
export function FrontLineup({
  yaw,
  onHover,
}: {
  yaw: Partial<Record<MiniatureId, number>>
  onHover: (id: string | null) => void
}) {
  return (
    <Suspense fallback={null}>
      <AttackTargetMarks hexes={SLOTS.map((slot) => slot.forward)} color="red" />
      {SLOTS.map((slot) => (
        <FrontPiece key={slot.id} id={slot.id} yaw={yaw[slot.id] ?? 0} onHover={onHover} />
      ))}
    </Suspense>
  )
}

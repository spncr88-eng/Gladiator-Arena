import { memo } from 'react'
import { RoundedBox } from '@react-three/drei'
import { DigitalVitals } from './DigitalVitals'
import { PORTRAIT } from './portrait'
import type { Resources } from './resource'

// Fits below the existing gladiator card, inside the resource area. Board/card
// dimensions and all equipment, reaction and dice slots remain unchanged.
export const BOARD_VITALS = { x: -4.65, z: 1.75, width: 2.28, depth: 2.28 * PORTRAIT.height / PORTRAIT.width, y: .34 }
const screen = { position: [0, .011, 0] as [number, number, number], width: BOARD_VITALS.width, depth: BOARD_VITALS.depth }

export const BoardVitals = memo(function BoardVitals({ resources }: { resources: Resources }) {
  const { x, z, width, depth, y } = BOARD_VITALS
  return <group name="Live_Health_Stamina_Focus" position={[x, y, z]}>
    <RoundedBox args={[width + .08, .045, depth + .08]} radius={.016} smoothness={2} position={[0, -.015, 0]} raycast={() => {}}>
      <meshStandardMaterial color="#65543c" roughness={.52} metalness={.5}/>
    </RoundedBox>
    <DigitalVitals screen={screen} resources={resources}/>
  </group>
}, (a, b) => (['health', 'stamina', 'focus'] as const).every(id =>
  a.resources[id].current === b.resources[id].current && a.resources[id].max === b.resources[id].max))

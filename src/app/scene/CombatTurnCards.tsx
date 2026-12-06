import { useTexture } from '@react-three/drei'
import { DoubleSide, SRGBColorSpace } from 'three'
import { CHARACTER_MAT_PLACEMENTS, CHARACTER_MAT } from './characterMatLayout'
import { TabletopPiece } from './TabletopPieces'
import { TABLE } from './TableSurface'

export const COMBAT_TURN_CARD_URL = '/approved/rules/combat-turn-v2.png'

/** One shared rules reference at each player's left, outside the board footprint. */
export function CombatTurnCards() {
  const map = useTexture(COMBAT_TURN_CARD_URL)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  const width = 1.7
  const image = map.image as HTMLImageElement
  const height = width * image.height / image.width
  const left = -CHARACTER_MAT.width / 2 - width / 2 - .25
  return <group name="CombatTurnReferences">
    {Object.entries(CHARACTER_MAT_PLACEMENTS).map(([player, p]) => (
      <group key={player} rotation={[0, p.yaw, 0]} position={[p.x, 0, p.z]}>
        <TabletopPiece position={[left, TABLE.topY + .008, 0]} preview={{front: map, title: 'Combat Turn'}}>
          <mesh name={`CombatTurnCard_${player}`} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[width, height]}/>
            <meshStandardMaterial map={map} transparent alphaTest={.1} side={DoubleSide} roughness={.9} metalness={0}/>
          </mesh>
        </TabletopPiece>
      </group>
    ))}
  </group>
}

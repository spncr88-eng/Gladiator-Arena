import { memo } from 'react'
import type { Player } from './tabletopEquipment'
import { TABLE } from './TableSurface'
import { ARENA_BOARD_SCALE, CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { ResourceCubes } from './ResourceCubes'
import { HeroBoard } from './playerBoardLab/HeroBoard'
import { defaults } from './playerBoardLab/layout'
import type { ArenaMiniatures } from './ArenaMiniaturePicker'
import type { CardPreview } from './playerBoardLab/LabScene'

const ignoreCards = () => {}
// Keep board meshes, materials and dice out of miniature selection/drag updates.
// The board props change only for actual miniature/card configuration changes.
export const CharacterMats = memo(function CharacterMats({ miniatures, onCards = ignoreCards, onInspect = ignoreCards }: {
  miniatures?: ArenaMiniatures; onCards?: (cards: CardPreview[]) => void; onInspect?: (id: string) => void
}) {
  return <group name="CharacterMats">
    {Object.entries(CHARACTER_MAT_PLACEMENTS).map(([player, placement]) => {
      const gladiator = player === 'A' ? miniatures?.A ?? 'felix' : player === 'B' ? miniatures?.B ?? 'cassius' : player === 'C' ? 'livia' : 'varro'
      return <group key={player} name={`CharacterMat_${player}`} position={[placement.x, TABLE.topY, placement.z]} rotation={[0, placement.yaw, 0]} scale={ARENA_BOARD_SCALE}>
        <HeroBoard player={player as Player} settings={{ ...defaults('hero'), theme: placement.accent, gladiator }} resourceCubes={false}
          onCards={player === 'A' ? onCards : ignoreCards} onInspect={onInspect}/>
      </group>
    })}
    <ResourceCubes/>
  </group>
})

import { NumberedReferenceD8 } from './D8SizeComparison'
import { STANDARD_D8_TIP_WORLD } from './diceDimensions'
import { memo } from 'react'
import type { Player } from './tabletopEquipment'
import { TABLE } from './TableSurface'
import { ARENA_BOARD_SCALE, CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { ResourceCubes } from './ResourceCubes'
import { HeroBoard } from './playerBoardLab/HeroBoard'
import { tableSheets, selectedTableSheets, tableResourceCounts, type TableSheets } from './tableCharacterSheets'
import type { ArenaMiniatures } from './ArenaMiniaturePicker'
import type { CardPreview } from './playerBoardLab/LabScene'

const ignoreCards = () => {}
// Keep board meshes, materials and dice out of miniature selection/drag updates.
// The board props change only for actual miniature/card configuration changes.
//
// No Suspense around mats: ShieldToken/shell useTexture used to suspend under
// fallback={null} and tear down already-visible limestone boards.
export const CharacterMats = memo(function CharacterMats({ miniatures, sheets = tableSheets(), onCards = ignoreCards, onInspect = ignoreCards }: {
  sheets?: TableSheets; miniatures?: ArenaMiniatures; onCards?: (cards: CardPreview[]) => void; onInspect?: (id: string) => void
}) {
  const selected = selectedTableSheets(sheets, miniatures)
  const counts = tableResourceCounts(selected)
  return <group name="CharacterMats">
    {Object.entries(CHARACTER_MAT_PLACEMENTS).map(([player, placement]) => (
      <group key={player} name={`CharacterMat_${player}`} position={[placement.x, TABLE.topY, placement.z]} rotation={[0, placement.yaw, 0]} scale={ARENA_BOARD_SCALE}>
        {player === 'A' && <NumberedReferenceD8 diameter={STANDARD_D8_TIP_WORLD / ARENA_BOARD_SCALE} x={-2.5} z={-2.8} floor={.31}/>}
        <HeroBoard player={player as Player} settings={selected[player as keyof TableSheets]} resourceCubes={false}
          onCards={player === 'A' ? onCards : ignoreCards} onInspect={onInspect}/>
      </group>
    ))}
    <ResourceCubes counts={counts}/>
  </group>
})

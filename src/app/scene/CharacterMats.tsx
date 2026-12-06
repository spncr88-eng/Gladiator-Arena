import { TABLE } from './TableSurface'
import { ARENA_BOARD_SCALE, CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { ResourceCubes } from './ResourceCubes'
import { HeroBoard } from './playerBoardLab/HeroBoard'
import { tableSheets, selectedTableSheets, tableResourceCounts, type TableSheets } from './tableCharacterSheets'
import type { ArenaMiniatures } from './ArenaMiniaturePicker'
import type { CardPreview } from './playerBoardLab/LabScene'

const ignoreCards = () => {}
export function CharacterMats({ miniatures, sheets = tableSheets(), onCards = ignoreCards, onInspect = ignoreCards }: {
  sheets?: TableSheets; miniatures?: ArenaMiniatures; onCards?: (cards: CardPreview[]) => void; onInspect?: (id: string) => void
}) {
  const selected = selectedTableSheets(sheets, miniatures)
  const counts = tableResourceCounts(selected)
  return <group name="CharacterMats">
    {Object.entries(CHARACTER_MAT_PLACEMENTS).map(([player, placement]) => {
      return <group key={player} name={`CharacterMat_${player}`} position={[placement.x, TABLE.topY, placement.z]} rotation={[0, placement.yaw, 0]} scale={ARENA_BOARD_SCALE}>
        <HeroBoard settings={selected[player as keyof TableSheets]} resourceCubes={false}
          onCards={player === 'A' ? onCards : ignoreCards} onInspect={onInspect}/>
      </group>
    })}
    <ResourceCubes counts={counts}/>
  </group>
}
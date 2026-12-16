import { NumberedReferenceD8 } from './D8SizeComparison'
import { STANDARD_D8_TIP_WORLD } from './diceDimensions'
import { memo, useMemo } from 'react'
import type { Player } from './tabletopEquipment'
import { TABLE } from './TableSurface'
import { ARENA_BOARD_SCALE, CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import type { GameState } from '../../rules'
import { boardResources, liveResources } from './digitalVitals/liveResources'
import { BlackPlayerBoard } from './blackPlayerBoard/BlackPlayerBoard'
import { tableSheets, selectedTableSheets, type TableSheets } from './tableCharacterSheets'
import type { ArenaMiniatures } from './ArenaMiniaturePicker'
import type { CardPreview } from './playerBoardLab/LabScene'
import type { DraftInventory } from '../openingDraft/draftHandoff'
import { DraftedCards } from './DraftedCards'
import { useEquipmentCards } from './TabletopPieces'
import { draftLoadout } from './draftLoadout'
import { BY_ID } from './playerBoardLab/componentCatalog'
import { Suspense } from 'react'

const ignoreCards = () => {}
const defaultSheets = tableSheets()
// Keep board meshes, materials and dice out of miniature selection/drag updates.
// The board props change only for actual miniature/card configuration changes.
//
// No Suspense around mats: ShieldToken/shell useTexture used to suspend under
// fallback={null} and tear down already-visible limestone boards.
export const CharacterMats = memo(function CharacterMats({ miniatures, sheets = defaultSheets, onCards = ignoreCards, onInspect = ignoreCards, resourceState, inventory }: {
  inventory?: DraftInventory;
  resourceState?: GameState;
  sheets?: TableSheets; miniatures?: ArenaMiniatures; onCards?: (cards: CardPreview[]) => void; onInspect?: (id: string) => void
}) {
  const selected = useMemo(() => selectedTableSheets(sheets, miniatures), [sheets, miniatures])
  const equipment = useEquipmentCards()
  return <group name="CharacterMats">
    {Object.entries(CHARACTER_MAT_PLACEMENTS).map(([player, placement]) => (
      <group key={player} name={`CharacterMat_${player}`} position={[placement.x, TABLE.topY, placement.z]} rotation={[0, placement.yaw, 0]} scale={ARENA_BOARD_SCALE}>
        {player === 'A' && <NumberedReferenceD8 diameter={STANDARD_D8_TIP_WORLD / ARENA_BOARD_SCALE} x={-2.5} z={-2.8} floor={.31}/>}
        <BlackPlayerBoard player={player as Player} settings={inventory ? { ...selected[player as Player], populated: !!inventory[player as Player] } : selected[player as Player]} resourceCubes={false}
          loadout={inventory ? draftLoadout(equipment, player as Player, BY_ID[selected[player as Player].gladiator]?.baseStamina ?? 4, selected[player as Player].gladiator) : undefined}
          resources={inventory ? liveResources(resourceState?.gladiators.find(g => g.team === player), selected[player as Player].focusAvailable) : boardResources(resourceState?.gladiators.find(g => g.team === player), selected[player as keyof TableSheets])}
          onCards={player === 'A' ? onCards : ignoreCards} onInspect={onInspect}/>
        {inventory && <Suspense fallback={null}><DraftedCards inventory={inventory} player={player as Player}/></Suspense>}
      </group>
    ))}
  </group>
})

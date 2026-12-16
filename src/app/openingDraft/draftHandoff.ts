import { createInitialState } from '../../rules/state'
import { gladiatorCardHealth } from '../../data/gladiatorCardHealth'
import { BY_ID, type ComponentSpec } from '../scene/playerBoardLab/componentCatalog'
import { tableSheets } from '../scene/tableCharacterSheets'
import type { DraftState } from './draftState'
import type { Player } from '../scene/tabletopEquipment'
import type { MiniatureId } from '../scene/gladiatorModels'

export type DraftInventory = Partial<Record<Player, { gladiator: MiniatureId; cards: string[] }>>
export const DRAFT_SEATS = ['D', 'A'] as const

export function draftInventory(draft: DraftState<ComponentSpec>): DraftInventory {
  return Object.fromEntries(DRAFT_SEATS.map((team, i) => [team, {
    gladiator: draft.gladiators[i]!.id as MiniatureId, cards: draft.kept[i].map(card => card.id),
  }]))
}

export function draftMatch(inventory: DraftInventory) {
  const state = createInitialState(2, DRAFT_SEATS)
  return { ...state, phase: 'equipment' as const, phaseReady: [], seatOrder: [...DRAFT_SEATS], drafted: true,
    gladiators: state.gladiators.map(g => {
      const card = inventory[g.team as Player]!
      const health = gladiatorCardHealth(card.gladiator)
      const stamina = BY_ID[card.gladiator].baseStamina ?? 4
      return { ...g, name: BY_ID[card.gladiator].title, health, healthMax: health,
        stamina, staminaMax: stamina, weaponId: '', offhandWeaponId: null, armorPool: [], focus: 0 }
    }),
    log: [{ id: 0, text: 'Draft complete — equip your five kept cards. Both players press Begin deployment when ready.' }],
  }
}

export function draftSheets(inventory: DraftInventory) {
  const sheets = tableSheets()
  for (const team of DRAFT_SEATS) sheets[team] = { ...sheets[team], gladiator: inventory[team]!.gladiator,
    training: [], staminaSpent: 0, focusAvailable: 0, populated: true }
  return sheets
}

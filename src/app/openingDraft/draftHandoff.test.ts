import { expect, it } from 'vitest'
import { BY_ID } from '../scene/playerBoardLab/componentCatalog'
import { createDraft } from './draftState'
import { draftInventory, draftMatch, draftSheets } from './draftHandoff'
import { weaponAttackState } from '../weaponAttackAdapter'

it('carries both chosen gladiators and all five kept copies into an empty equipment setup', () => {
  const draft = createDraft([[BY_ID.felix], [BY_ID.cassius]], [[], []])
  draft.gladiators = [BY_ID.felix, BY_ID.cassius]
  draft.kept = [[BY_ID.gladius, BY_ID.dagger, BY_ID['training-max-stamina'], BY_ID['gold-1'], BY_ID['gold-1']],
    [BY_ID.mace, BY_ID.shield, BY_ID.cuirass, BY_ID.greaves, BY_ID['gold-2']]]
  const inventory = draftInventory(draft), state = draftMatch(inventory), sheets = draftSheets(inventory)
  expect(inventory.D?.cards).toHaveLength(5)
  expect(inventory.D?.cards.filter(id => id === 'gold-1')).toHaveLength(2)
  expect(state.phase).toBe('equipment')
  expect(state.seatOrder).toEqual(['D', 'A'])
  expect(state.gladiators.every(g => g.weaponId === '' && g.armorPool?.length === 0)).toBe(true)
  expect(sheets.D.gladiator).toBe('felix')
  const baseStamina = BY_ID.felix.baseStamina!
  const cards = [{ key: 'one', player: 'D' as const, slot: 'weapon', component: 'gladius' },
    { key: 'loose-armor', player: 'D' as const, slot: 'loose', component: 'cuirass' },
    { key: 'two', player: 'D' as const, slot: 'training-max-stamina:0', component: 'training-max-stamina' }]
  const equipped = weaponAttackState(state, sheets, cards).gladiators.find(g => g.team === 'D')!
  expect(equipped.weaponId).toBe('gladius')
  expect(equipped.armorPool).toEqual([])
  cards.find(card => card.key === 'loose-armor')!.slot = 'cuirass'
  expect(weaponAttackState(state, sheets, cards).gladiators.find(g => g.team === 'D')!.armorPool).toEqual([{ color: 'wood', count: 1 }])
  expect(equipped.staminaMax).toBe(baseStamina + 2)
  expect(weaponAttackState(state, sheets, []).gladiators.find(g => g.team === 'D')!.staminaMax).toBe(baseStamina)
})

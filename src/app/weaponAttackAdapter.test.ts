import { HEALTH_DEFAULTS } from '../data'
import { expect, it } from 'vitest'
import { createInitialState } from '../rules'
import { tableSheets } from './scene/tableCharacterSheets'
import { attackResourceSheets, resetAttackResources, weaponAttackState } from './weaponAttackAdapter'
import { boardResources } from './scene/digitalVitals/liveResources'
import { createCombatPracticeState } from './scene/combatPractice'
import { FOCUS_CONFIG } from '../data/focus'

it('uses cards actually equipped on the board and updates the existing sheet counters', () => {
  const sheets = tableSheets(), state = createInitialState(2)
  const next = weaponAttackState(state, sheets, [
    { key: 'sword', component: 'gladius', player: 'A', slot: 'weapon' },
    { key: 'other', component: 'gladius', player: 'A', slot: 'shield' },
  ])
  const attacker = next.gladiators[0]
  expect(attacker).toMatchObject({ weaponId: 'gladius', offhandWeaponId: 'gladius', focus: 0 })
  attacker.stamina -= 1; attacker.focus = 2
  const updated = attackResourceSheets(sheets, next, attacker.id)
  expect(updated.A).toMatchObject({ staminaSpent: 1, focusAvailable: 2 })
  expect(updated.B).toBe(sheets.B)
  expect(weaponAttackState(state, sheets, []).gladiators[0].weaponId).toBe('')
})
it('initializes every visible digital board with full health/stamina and zero Focus', () => {
  for (const settings of Object.values(tableSheets())) {
    const resources = boardResources(undefined, settings)
    expect(resources.health).toEqual({ current: HEALTH_DEFAULTS.start, max: HEALTH_DEFAULTS.max })
    expect(resources.stamina.current).toBe(resources.stamina.max)
    expect(resources.stamina.current).toBeGreaterThanOrEqual(4)
    expect(resources.focus).toEqual({ current: 0, max: 10 })
  }
})

it('starts and resets Combat testing at six Focus without changing stamina capacity or normal match defaults', () => {
  const state = createCombatPracticeState(undefined, 2)
  const sheets = resetAttackResources(tableSheets(), FOCUS_CONFIG.playtestStart)
  const live = weaponAttackState(state, sheets, [])
  expect(live.gladiators.map(g => g.focus)).toEqual([6, 6])
  expect(state.gladiators.map(g => g.focus)).toEqual([6, 6])
  for (const fighter of live.gladiators) {
    expect(fighter.stamina).toBe(fighter.staminaMax)
    expect(fighter.staminaMax).toBe(4)
  }
  expect(createInitialState(2).gladiators.map(g => g.focus)).toEqual([0, 0])
  expect(resetAttackResources(sheets).A.focusAvailable).toBe(0)
})

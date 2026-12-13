import { expect, it } from 'vitest'
import { GLADIATOR_CARD_HEALTH, gladiatorCardHealth } from '../data/gladiatorCardHealth'
import { createInitialState } from './state'
import { applySelectedCardHealth } from './cardHealth'
import { draftLoadout } from '../app/scene/draftLoadout'
import { GLADIATORS } from '../app/scene/playerBoardLab/componentCatalog'

it('prints and starts every roster card at its own health value', () => {
  expect(GLADIATORS).toHaveLength(8)
  for (const card of GLADIATORS) {
    expect(card.baseHealth).toBe(10)
    expect(card.text[0]).toContain('HP '+card.baseHealth)
    expect(draftLoadout([], 'D', 4, card.id).health).toBe(card.baseHealth)
  }
})

it('uses the selected card value and retains damage when its capacity changes', () => {
  const state = createInitialState(2)
  state.gladiators[0].health -= 3
  const old = GLADIATOR_CARD_HEALTH.felix
  try {
    GLADIATOR_CARD_HEALTH.felix = 14
    const next = applySelectedCardHealth(state, { A: 'felix' })
    expect(next.gladiators[0]).toMatchObject({ health: 11, healthMax: 14 })
    expect(applySelectedCardHealth(next, { A: 'felix' })).toBe(next)
    expect(draftLoadout([], 'D', 4, 'felix').health).toBe(14)
    state.gladiators[0].defeated = true
    state.gladiators[0].health = 0
    expect(applySelectedCardHealth(state, { A: 'felix' }).gladiators[0].health).toBe(0)
  } finally { GLADIATOR_CARD_HEALTH.felix = old }
  expect(() => gladiatorCardHealth('missing')).toThrow('Unknown Gladiator card')
})

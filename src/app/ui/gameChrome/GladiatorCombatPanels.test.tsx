// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { createInitialState, type GameState } from '../../../rules'
import { GladiatorCombatPanels } from './GladiatorCombatPanels'
import { combatPanelPools, combatPanelStatuses, diceRating } from './combatPanelModel'
import type { ArenaMiniatures } from '../../scene/ArenaMiniaturePicker'
import { STAGGERING_BLOW } from '../../../data/weaponAttacks'
import { weaponAttackState } from '../../weaponAttackAdapter'
import { tableSheets } from '../../scene/tableCharacterSheets'
import type { CardPlacement } from '../../scene/tabletopEquipment'

vi.mock('./CombatPoolPreview', () => ({ default: () => <div>Finalized dice preview</div> }))
afterEach(() => { cleanup(); vi.restoreAllMocks() })
const miniatures: ArenaMiniatures = { A:'felix', B:'cassius', C:'livia', D:'brutus', E:'talon', F:'titus', G:'decimus', H:'varro', I:'felix' }
function targetState() {
  const state = createInitialState(2)
  state.gladiators[0] = { ...state.gladiators[0], name:'Felix', weaponId:'war-hammer', health:10, healthMax:10, stamina:4, staminaMax:4, focus:2, focusMax:10 }
  state.gladiators[1] = { ...state.gladiators[1], name:'Cassius', weaponId:'gladius', health:10, healthMax:10, armorPool:[{ color:'gold', count:2 }] }
  state.attackDeclaration = { id:1, attackerId:state.gladiators[0].id, defenderId:state.gladiators[1].id, defenderReady:false }
  return state
}
function pendingState(state: GameState, stage: 'preparing' | 'attack' | 'defense' | 'returning'): GameState {
  return { ...state, attackDeclaration:null, selectedId:state.gladiators[1].id, activeGladiatorId:null,
    pendingAttack: { id:1, attackerId:state.gladiators[0].id, defenderId:state.gladiators[1].id, abilityId:STAGGERING_BLOW.id,
      pool:[{ color:'red', count:3 }], resolved:stage === 'returning', exchange:{ stage, startedAt:0, busyUntil:0,
        attackDice:[], armorDice:[], armorRolled:false, dodgeUsed:false, selection:null, pose:{x:0,z:0,yaw:0}, events:[] } } }
}

it('derives every rating from the live face tables, including alternate red tables', () => {
  const settings = createInitialState(2).playtest
  for (const [color, expected] of [['white',4],['black',7],['red',8]] as const)
    expect(diceRating([{ color, count:1 }], 'attack', settings)).toBe(expected)
  for (const [color, expected] of [['wood',4],['bronze',5],['silver',6],['gold',8]] as const)
    expect(diceRating([{ color, count:1 }], 'armor', settings)).toBe(expected)
  expect(diceRating([{ color:'red', count:3 }], 'attack', { ...settings, redDistribution:'C' })).toBe(21)
})

it('appears on targeting, keeps the same roles throughout resolution, and clears on cancel or completion', () => {
  const state = targetState()
  const view = render(<GladiatorCombatPanels state={{ ...state, attackDeclaration:null }} miniatures={miniatures}/>)
  expect(screen.queryByRole('region')).toBeNull()
  view.rerender(<GladiatorCombatPanels state={state} miniatures={miniatures}/>)
  const attacker = screen.getByRole('region', { name:'Attacker: Felix' })
  expect(within(attacker).getByRole('button', { name:'Attack rating 24' })).toBeTruthy()
  expect(screen.getByRole('region', { name:'Defender: Cassius' })).toBeTruthy()
  view.rerender(<GladiatorCombatPanels state={{ ...state, attackDeclaration:null }} miniatures={miniatures}/>)
  expect(screen.queryByRole('region')).toBeNull()
  view.rerender(<GladiatorCombatPanels state={state} miniatures={miniatures}/>)
  for (const stage of ['preparing','attack','defense','returning'] as const) {
    view.rerender(<GladiatorCombatPanels state={pendingState(state, stage)} miniatures={miniatures}/>)
    expect(screen.getByRole('region', { name:'Attacker: Felix' })).toBeTruthy()
    expect(screen.getByRole('region', { name:'Defender: Cassius' })).toBeTruthy()
  }
  view.rerender(<GladiatorCombatPanels state={{ ...state, attackDeclaration:null, pendingAttack:null }} miniatures={miniatures}/>)
  expect(screen.queryByRole('region')).toBeNull()
})

it('shows authoritative resources, flashes changes, and does not flash unrelated renders', () => {
  const animate = vi.fn(() => ({ cancel:vi.fn() }))
  Object.defineProperty(HTMLElement.prototype, 'animate', { configurable:true, value:animate })
  const state = targetState(), view = render(<GladiatorCombatPanels state={state} miniatures={miniatures}/>)
  expect(animate).not.toHaveBeenCalled()
  const next = pendingState(state, 'returning')
  next.gladiators = state.gladiators.map((g, i) => i ? { ...g, health:6 } : { ...g, stamina:2, focus:5 })
  view.rerender(<GladiatorCombatPanels state={next} miniatures={miniatures}/>)
  const defender = within(screen.getByRole('region', { name:'Defender: Cassius' }))
  expect(defender.getByRole('meter', { name:'Health' }).getAttribute('aria-valuenow')).toBe('6')
  expect(defender.getByRole('meter', { name:'Health' }).textContent).toBe('6 / 10')
  expect(animate).toHaveBeenCalledTimes(3)
  expect(JSON.stringify(animate.mock.calls)).toContain('#f34b42')
  view.rerender(<GladiatorCombatPanels state={{ ...next }} miniatures={miniatures}/>)
  expect(animate).toHaveBeenCalledTimes(3)
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate
})

it('updates equipped standard pools independently of the selected special attack', () => {
  const state = targetState(), sheets = tableSheets()
  const cards: CardPlacement[] = [
    { key:'main', component:'gladius', player:'A', slot:'weapon' },
    { key:'off', component:'dagger', player:'A', slot:'shield' },
  ]
  const equipped = weaponAttackState(state, sheets, cards)
  expect(diceRating(combatPanelPools(equipped.gladiators[0]).attack, 'attack', state.playtest)).toBe(29)
  const view = render(<GladiatorCombatPanels state={equipped} miniatures={miniatures}/>)
  expect(within(screen.getByRole('region', { name:'Attacker: Felix' })).getByRole('button', { name:'Attack rating 29' })).toBeTruthy()
  const next = weaponAttackState(state, sheets, [{ ...cards[0], component:'dagger' }])
  view.rerender(<GladiatorCombatPanels state={next} miniatures={miniatures}/>)
  expect(within(screen.getByRole('region', { name:'Attacker: Felix' })).getByRole('button', { name:'Attack rating 16' })).toBeTruthy()
})

it('exposes rating and status tooltips by pointer or keyboard without revealing a private guard choice', () => {
  const state = targetState(), defender = state.gladiators[1]
  defender.perfectGuard = true
  expect(combatPanelStatuses(state, defender)).toEqual([])
  const pending = pendingState(state, 'defense')
  const view = render(<GladiatorCombatPanels state={pending} miniatures={miniatures}/>)
  fireEvent.focus(screen.getByRole('button', { name:'Armor rating 16' }))
  expect(screen.getByRole('tooltip').textContent).toContain('Sum of blocks across all eight faces')
  fireEvent.keyDown(screen.getByRole('button', { name:'Armor rating 16' }), { key:'Escape' })
  expect(screen.queryByRole('tooltip')).toBeNull()
  fireEvent.mouseEnter(screen.getByRole('button', { name:'Reactions prevented' }))
  expect(screen.getByRole('tooltip').textContent).toContain('Staggering Blow')
  expect(screen.getByRole('button', { name:'Perfect Guard' })).toBeTruthy()
  const resolved = pendingState(state, 'returning')
  resolved.gladiators = state.gladiators.map(g => ({ ...g, perfectGuard:false }))
  view.rerender(<GladiatorCombatPanels state={resolved} miniatures={miniatures}/>)
  expect(screen.queryByRole('button', { name:'Perfect Guard' })).toBeNull()
  expect(screen.queryByRole('button', { name:'Reactions prevented' })).toBeNull()
})

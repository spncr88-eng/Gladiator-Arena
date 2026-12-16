// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { createInitialState, createMatchRng } from '../rules'
import { selectLocalCombatPlayer } from './localCombatPlayer'
import { useLocalCombatPlayer } from './useLocalCombatPlayer'
import { useAttackDeclaration } from './useAttackDeclaration'
import { useWeaponAttackFlow } from './useWeaponAttackFlow'
import { tableSheets } from './scene/tableCharacterSheets'
import { LocalPlayerChrome } from './ui/gameChrome/LocalPlayerChrome'
import { PerfectGuardResponse } from './ui/gameChrome/PerfectGuardResponse'
import { WeaponAttackChrome } from './ui/gameChrome/WeaponAttackChrome'

vi.mock('./scene/attackDiceLoadingSound', () => ({ prepareAttackDiceLoadingSound: vi.fn() }))
afterEach(() => { cleanup(); vi.useRealTimers() })

function setup(focus = 5) {
  const initial = createInitialState(2), [a, b] = initial.gladiators
  initial.phase = 'activation'; initial.playtest.combatPractice = true
  a.position = { q: 0, r: 0 }; b.position = { q: 1, r: 0 }
  const hook = renderHook(() => {
    const [state, setState] = useState(initial), [target, setTarget] = useState<string | null>(null)
    const [sheets, setSheets] = useState(() => { const s = tableSheets(); return { ...s, B: { ...s.B, focusAvailable: focus } } })
    const local = useLocalCombatPlayer(state, setState)
    const flow = useWeaponAttackFlow({ state, setState, sheets, setSheets, localActor: local.actor, rng: createMatchRng(42), onTrayState: () => {} })
    useAttackDeclaration(state, target, flow.actor, flow.command)
    return { state, sheets, local, flow, setTarget }
  })
  act(() => hook.result.current.flow.onEquipmentChange([{ key: 'sword', component: 'gladius', player: 'A', slot: 'weapon' }]))
  return { ...hook, a, b }
}

it.each(['guard', 'pass'] as const)('allows the attacker to choose first and waits for the defender to %s', response => {
  const { result, a, b } = setup(6)
  act(() => result.current.local.select(a.id))
  act(() => result.current.setTarget(b.id))
  const view = render(<><WeaponAttackChrome state={result.current.flow.combatState} attackerId={a.id} defenderId={b.id}
    onCommit={abilityId => { const ok = result.current.flow.commit(a.id, b.id, abilityId); if (ok) result.current.setTarget(null); return ok }}/>
    <PerfectGuardResponse state={result.current.flow.combatState} actor={a.team} onCommand={result.current.flow.command}/></>)
  expect(screen.queryByText('Waiting for opponent.')).toBeNull()
  expect(screen.getByRole('button', { name: 'Calculated Strike' }).getAttribute('aria-disabled')).toBe('false')
  fireEvent.click(screen.getByRole('button', { name: 'Calculated Strike' }))
  expect(result.current.state.pendingAttack).toBeFalsy()
  expect(result.current.state.attackDeclaration).toMatchObject({ defenderReady: false, attackChoice: { abilityId: 'sword-calculated-strike' } })
  expect(result.current.sheets.A.staminaSpent).toBe(0)
  expect(result.current.sheets.B.focusAvailable).toBe(6)
  expect(result.current.state.log.some(line => line.text.includes('reveals Calculated Strike'))).toBe(false)
  act(() => { expect(result.current.flow.commit(a.id, b.id, 'sword-slash')).toBe(false) })
  view.rerender(<PerfectGuardResponse state={result.current.flow.combatState} actor={a.team} onCommand={result.current.flow.command}/>)
  expect(screen.getByText('Waiting for opponent.')).toBeTruthy()
  act(() => result.current.local.select(b.id))
  view.rerender(<PerfectGuardResponse state={result.current.flow.combatState} actor={b.team} onCommand={result.current.flow.command}/>)
  expect(screen.queryByText(/Before attack selection/)).toBeNull()
  expect(screen.queryByText(/Calculated Strike/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: response === 'guard' ? 'Perfect Guard' : /^Pass$/ }))
  expect(result.current.state.attackDeclaration).toBeNull()
  expect(result.current.state.pendingAttack).toMatchObject({ abilityId: 'sword-calculated-strike', exchange: { stage: 'preparing' } })
  expect(result.current.sheets.B.focusAvailable).toBe(response === 'guard' ? 1 : 6)
  expect(result.current.state.pendingAttack!.rolls).toBeUndefined()
})

it('switches with 1/2 and preserves the blind response, revealed attack, and final resources', () => {
  vi.useFakeTimers()
  const { result, a, b } = setup()
  act(() => fireEvent.keyDown(window, { key: '1' }))
  expect(result.current.local.actor).toBe(a.team)
  act(() => result.current.setTarget(b.id))
  const declaration = result.current.state.attackDeclaration!
  expect(declaration.defenderReady).toBe(false)
  act(() => { expect(result.current.flow.command({ type: 'perfect-guard', gladiatorId: b.id })).toBe(false) })
  act(() => fireEvent.keyDown(window, { key: '2' }))
  expect(result.current.state).toMatchObject({ selectedId: b.id, activeGladiatorId: a.id, attackDeclaration: declaration })
  expect(result.current.flow.actor).toBe(b.team)
  act(() => { expect(result.current.flow.command({ type: 'perfect-guard', gladiatorId: b.id })).toBe(true) })
  expect(result.current.sheets.B.focusAvailable).toBe(5)
  act(() => fireEvent.keyDown(window, { key: '1' }))
  expect(result.current.state.attackDeclaration).toMatchObject({ id: declaration.id, defenderReady: true })
  act(() => { expect(result.current.flow.commit(a.id, b.id, 'sword-slash')).toBe(true); result.current.setTarget(null) })
  expect(result.current.sheets.B.focusAvailable).toBe(0)
  const pending = result.current.state.pendingAttack!
  act(() => fireEvent.keyDown(window, { key: '2' }))
  expect(result.current.state.pendingAttack).toBe(pending)
  act(() => vi.advanceTimersByTime(pending.exchange!.busyUntil - Date.now() + 25))
  act(() => { expect(result.current.flow.command({ type: 'roll-attack', attackId: pending.id })).toBe(false) })
  act(() => fireEvent.keyDown(window, { key: '1' }))
  act(() => { expect(result.current.flow.command({ type: 'roll-attack', attackId: pending.id })).toBe(true) })
  act(() => vi.advanceTimersByTime(2000))
  act(() => { expect(result.current.flow.command({ type: 'finish-defense', attackId: pending.id })).toBe(false) })
  act(() => fireEvent.keyDown(window, { key: '2' }))
  act(() => { expect(result.current.flow.command({ type: 'finish-defense', attackId: pending.id })).toBe(true) })
  expect(result.current.state.lastCombat).toMatchObject({ perfectGuard: true, totalDamage: 0 })
  expect(result.current.sheets.B.focusAvailable).toBe(1)
  act(() => vi.advanceTimersByTime(result.current.state.pendingAttack!.exchange!.busyUntil - Date.now() + 25))
  expect(result.current.state.pendingAttack).toBeNull()
  expect(result.current.state.activeGladiatorId).toBe(b.id)
  expect(result.current.flow.actor).toBe(b.team)
})

it('skips the guard response with fewer than five Focus and leaves attack selection with P1', () => {
  const { result, a, b } = setup(4)
  act(() => result.current.local.select(a.id))
  act(() => result.current.setTarget(b.id))
  expect(result.current.state.attackDeclaration!.defenderReady).toBe(true)
  expect(result.current.flow.actor).toBe(a.team)
  const view = render(<PerfectGuardResponse state={result.current.flow.combatState} actor={b.team} onCommand={result.current.flow.command}/>)
  expect(screen.queryByRole('button', { name: 'Perfect Guard' })).toBeNull()
  view.unmount()
})

it('shows an affordable guard only to the targeted defender before reveal, and supports Pass', () => {
  const { result, a, b } = setup(5)
  act(() => result.current.local.select(a.id))
  const view = render(<PerfectGuardResponse state={result.current.flow.combatState} actor={a.team} onCommand={result.current.flow.command}/>)
  expect(screen.queryByRole('button', { name: 'Perfect Guard' })).toBeNull()
  act(() => result.current.setTarget(b.id))
  view.rerender(<PerfectGuardResponse state={result.current.flow.combatState} actor={a.team} onCommand={result.current.flow.command}/>)
  expect(screen.queryByRole('button', { name: 'Perfect Guard' })).toBeNull()
  act(() => result.current.local.select(b.id))
  view.rerender(<PerfectGuardResponse state={result.current.flow.combatState} actor={result.current.flow.actor} onCommand={result.current.flow.command}/>)
  expect(screen.getByRole('button', { name: 'Perfect Guard' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /^Pass$/ }))
  view.rerender(<PerfectGuardResponse state={result.current.flow.combatState} actor={b.team} onCommand={result.current.flow.command}/>)
  expect(screen.queryByRole('button', { name: 'Perfect Guard' })).toBeNull()
  expect(result.current.sheets.B.focusAvailable).toBe(5)
  expect(result.current.state.attackDeclaration?.defenderReady).toBe(true)
})

it('provides clickable P1/P2 controls and ignores shortcuts while typing or with modifiers', () => {
  const { result, a, b } = setup()
  render(<LocalPlayerChrome state={result.current.state} players={result.current.local.players} selectedId={result.current.state.selectedId} onSelect={result.current.local.select}/>)
  fireEvent.click(screen.getByRole('button', { name: `Control P2: ${b.name}` }))
  expect(result.current.local.actor).toBe(b.team)
  act(() => fireEvent.keyDown(window, { key: '1', ctrlKey: true }))
  expect(result.current.local.actor).toBe(b.team)
  const input = document.createElement('input'); document.body.append(input)
  act(() => fireEvent.keyDown(input, { key: '1' }))
  expect(result.current.local.actor).toBe(b.team)
  input.remove()
  act(() => fireEvent.keyDown(window, { key: '1' }))
  expect(result.current.local.actor).toBe(a.team)
})

it('does not repurpose player three, defeated gladiators, or noncombat selection', () => {
  const state = createInitialState(3)
  expect(selectLocalCombatPlayer(state, state.gladiators[0].id)).toBe(state)
  state.playtest.combatPractice = true
  expect(selectLocalCombatPlayer(state, state.gladiators[2].id)).toBe(state)
  state.gladiators[1].defeated = true
  expect(selectLocalCombatPlayer(state, state.gladiators[1].id)).toBe(state)
})

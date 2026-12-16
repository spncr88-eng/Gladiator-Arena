// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { useState } from 'react'
import { Group } from 'three'
import { besideFightersTrayPlace } from './scene/linkedTrayPlacement'
import { combatTrayArrivalReadyAt, COMBAT_TRAY_LIFT_MS } from '../rules/combatTrayLift'
import { COMBAT_RETURN_MS } from '../data/combatTiming'
import { expect, it, vi } from 'vitest'
import { createInitialState, createMatchRng } from '../rules'
import { tableSheets } from './scene/tableCharacterSheets'
import { useWeaponAttackFlow } from './useWeaponAttackFlow'
import { useAttackDeclaration } from './useAttackDeclaration'
vi.mock('./scene/attackDiceLoadingSound', () => ({ prepareAttackDiceLoadingSound: vi.fn() }))

it.each(['perfect-guard', 'pass-guard', 'cancel-target', 'already-ready', 'no-focus', 'groundbreaker'] as const)(
  'waits for final damage before playing the shared impact: %s', response => {
    vi.useFakeTimers()
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
    const initial = createInitialState(2), [attacker, defender] = initial.gladiators
    initial.phase = 'activation'
    initial.activeGladiatorId = attacker.id
    attacker.position = { q: 0, r: 0 }
    defender.position = { q: 1, r: 0 }
    const { result, rerender, unmount } = renderHook(() => {
      const [state, setState] = useState(initial)
      const [sheets, setSheets] = useState(() => {
        const start = tableSheets()
        return { ...start, B: { ...start.B, focusAvailable: response === 'no-focus' || response === 'groundbreaker' ? 0 : 6 } }
      })
      return useWeaponAttackFlow({ state, setState, sheets, setSheets, rng: createMatchRng(42), onTrayState: () => {} })
    })
    try {
      const { command, commit } = result.current
      const rock = new Group()
      let frame = 0
      const advance = (frames: number) => {
        for (let i = 0; i < frames; i++) result.current.hammerImpact.pose(rock, attacker.id, .4, frame++ / 60)
      }
      act(() => { expect(command({ type: 'target', attackerId: attacker.id, defenderId: defender.id })).toBe(true) })
      const declarationId = result.current.combatState.attackDeclaration!.id
      if (response === 'already-ready') act(() => { expect(command({ type: 'pass-guard', declarationId })).toBe(true) })
      expect(play).not.toHaveBeenCalled()
      act(() => { expect(commit(attacker.id, defender.id, response === 'groundbreaker' ? response : 'staggering-blow')).toBe(true) })
      if (response === 'perfect-guard' || response === 'pass-guard' || response === 'cancel-target') {
        advance(60)
        expect(rock.position.length()).toBe(0)
        expect(play).not.toHaveBeenCalled()
        act(() => { expect(command(response === 'perfect-guard'
          ? { type: response, gladiatorId: defender.id } : { type: response, declarationId })).toBe(true) })
      }
      advance(120)
      expect(play).not.toHaveBeenCalled()
      expect(rock.position.length()).toBe(0)
      if (response === 'cancel-target') return
      const attackId = result.current.combatState.pendingAttack!.id
      act(() => vi.advanceTimersByTime(10000))
      act(() => { expect(command({ type: 'roll-attack', attackId })).toBe(true) })
      advance(120)
      expect(play).not.toHaveBeenCalled()
      expect(rock.position.length()).toBe(0)
      act(() => vi.advanceTimersByTime(2000))
      act(() => { expect(command({ type: 'finish-defense', attackId })).toBe(true) })
      const damage = result.current.combatState.lastCombat!.totalDamage
      expect(damage > 0).toBe(response !== 'perfect-guard')
      advance(10)
      expect(play).not.toHaveBeenCalled()
      expect(rock.position.y > 0).toBe(damage > 0)
      rerender()
      advance(110)
      if (!damage) expect(play).not.toHaveBeenCalled()
      else {
        expect(play).toHaveBeenCalledTimes(1)
        expect(play.mock.contexts[0]).toMatchObject({ src: expect.stringContaining('/audio/combat/metal-hard.mp3') })
      }
    } finally {
      unmount()
      play.mockRestore()
      vi.useRealTimers()
    }
  },
)

it('opens one response window on targeting, reserves Focus, spends at reveal and clears canceled targeting', () => {
  const initial = createInitialState(2), [a,b] = initial.gladiators
  initial.phase = 'activation'; initial.activeGladiatorId = a.id; initial.playtest.combatPractice = true
  a.position = { q:0,r:0 }; b.position = { q:1,r:0 }
  const { result, unmount } = renderHook(() => {
    const [state,setState] = useState(initial), [target,setTarget] = useState<string | null>(null)
    const [sheets,setSheets] = useState(() => { const s = tableSheets(); return { ...s,B:{ ...s.B,focusAvailable:8 } } })
    const flow = useWeaponAttackFlow({state,setState,sheets,setSheets,rng:createMatchRng(42),onTrayState:()=>{}})
    useAttackDeclaration(state,target,null,flow.command)
    return { state,sheets,flow,setTarget }
  })
  act(() => result.current.flow.onEquipmentChange([{key:'main',player:'A',component:'gladius',slot:'weapon'}]))
  act(() => result.current.setTarget(b.id))
  const selection = result.current.state.attackDeclaration!
  expect(selection.defenderReady).toBe(false)
  act(() => result.current.setTarget(null))
  expect(result.current.state.attackDeclaration).toBeNull()
  act(() => result.current.setTarget(b.id))
  expect(result.current.state.attackDeclaration!.id).not.toBe(selection.id)
  act(() => { expect(result.current.flow.command({type:'perfect-guard',gladiatorId:b.id})).toBe(true) })
  expect(result.current.state.attackDeclaration!.defenderReady).toBe(true)
  expect(result.current.sheets.B.focusAvailable).toBe(8)
  act(() => { expect(result.current.flow.commit(a.id,b.id,'sword-slash')).toBe(true); result.current.setTarget(null) })
  expect(result.current.sheets.B.focusAvailable).toBe(3)
  expect(result.current.state.pendingAttack?.rolls).toBeUndefined()
  expect(result.current.state.attackDeclaration).toBeNull()
  unmount()
})
it('reserves Perfect Guard using live Focus without draining the sheet before reveal', () => {
  const initial = createInitialState(2), id = initial.gladiators[0].id
  initial.phase = 'activation'; initial.activeGladiatorId = id
  const { result, unmount } = renderHook(() => {
    const [state, setState] = useState(initial)
    const [sheets, setSheets] = useState(() => {
      const start = tableSheets()
      return { ...start, A: { ...start.A, focusAvailable: 8 } }
    })
    const flow = useWeaponAttackFlow({ state, setState, sheets, setSheets, rng: createMatchRng(42), onTrayState: () => {} })
    return { state, sheets, flow }
  })
  act(() => {
    expect(result.current.flow.command({ type: 'perfect-guard', gladiatorId: id })).toBe(true)
    expect(result.current.flow.command({ type: 'perfect-guard', gladiatorId: id })).toBe(false)
  })
  expect(result.current.state.gladiators[0]).toMatchObject({ focus: 8, perfectGuard: true })
  expect(result.current.sheets.A.focusAvailable).toBe(8)
  act(() => result.current.flow.onEquipmentChange([{ key:'main',player:'A',component:'gladius',slot:'weapon' }]))
  expect(result.current.flow.combatState.gladiators[0]).toMatchObject({ focus: 8, perfectGuard: true })
  unmount()
})
it('keeps resources pending until Finish Defense and rejects rapid duplicate commits', () => {
  vi.useFakeTimers()
  const initial = createInitialState(2)
  initial.phase = 'activation'; initial.activeGladiatorId = initial.gladiators[0].id; initial.playtest.combatPractice = true
  initial.gladiators[0].position = { q: 0, r: 0 }; initial.gladiators[1].position = { q: 1, r: 0 }
  const { result, unmount } = renderHook(() => {
    const [state, setState] = useState(initial), [sheets, setSheets] = useState(tableSheets())
    const flow = useWeaponAttackFlow({ state, setState, sheets, setSheets, rng: createMatchRng(42), onTrayState: () => {} })
    return { state, sheets, flow }
  })
  act(() => result.current.flow.onEquipmentChange([{ key:'main',player:'A',component:'gladius',slot:'weapon' },{ key:'off',player:'A',component:'gladius',slot:'shield' }]))
  act(() => {
    expect(result.current.flow.commit(initial.gladiators[0].id, initial.gladiators[1].id, 'sword-calculated-strike')).toBe(true)
    expect(result.current.flow.commit(initial.gladiators[0].id, initial.gladiators[1].id, 'sword-calculated-strike')).toBe(false)
  })
  expect(result.current.sheets.A).toMatchObject({ staminaSpent: 0, focusAvailable: 0 })
  const { id: attackId, exchange } = result.current.state.pendingAttack!
  const [a, b] = initial.gladiators
  expect({ ...exchange!.pose, lowered: exchange!.lift?.lowered }).toEqual(besideFightersTrayPlace(initial, a.id, b.id))
  expect(exchange!.busyUntil).toBe(combatTrayArrivalReadyAt(true, exchange!.startedAt))
  act(() => vi.advanceTimersByTime(exchange!.busyUntil - Date.now() - 1))
  expect(result.current.state.pendingAttack!.exchange!.stage).toBe('preparing')
  act(() => vi.advanceTimersByTime(25))
  expect(result.current.state.pendingAttack!.exchange!.stage).toBe('attack')
  const sheetsBeforeDrag = result.current.sheets
  const persist = vi.spyOn(Storage.prototype, 'setItem')
  act(() => { result.current.flow.command({ type: 'move-trays', attackId, pose: { x: 1, z: 0, yaw: 0 } }) })
  act(() => { result.current.flow.command({ type: 'release-trays', attackId, pose: { x: 2, z: 0, yaw: 0 }, glide: null }) })
  expect(result.current.sheets).toBe(sheetsBeforeDrag)
  expect(persist).not.toHaveBeenCalled()
  persist.mockRestore()
  act(() => { result.current.flow.command({ type:'roll-attack',attackId }) })
  expect(result.current.sheets.A).toMatchObject({ staminaSpent: 0, focusAvailable: 0 })
  act(() => vi.advanceTimersByTime(2000))
  act(() => { result.current.flow.command({ type:'finish-defense',attackId }) })
  expect(result.current.sheets.A).toMatchObject({ staminaSpent: 1, focusAvailable: 3 })
  expect(result.current.sheets.B.focusAvailable).toBe(1)
  act(() => vi.advanceTimersByTime(COMBAT_RETURN_MS + COMBAT_TRAY_LIFT_MS - 1))
  expect(result.current.state.pendingAttack!.exchange!.stage).toBe('returning')
  act(() => vi.advanceTimersByTime(25))
  expect(result.current.state.pendingAttack).toBeNull()
  expect(result.current.sheets.A.focusAvailable).toBe(3)
  expect(result.current.sheets.B.focusAvailable).toBe(1)
  unmount(); vi.useRealTimers()
})

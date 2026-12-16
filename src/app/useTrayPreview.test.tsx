// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { createInitialState } from '../rules'
import { COMBAT_RETURN_MS } from '../data/combatTiming'
import { COMBAT_TRAY_LIFT_MS, COMBAT_TRAY_LANDING_MS, COMBAT_TRAY_ARRIVAL_MS, combatTrayLiftFraction } from '../rules/combatTrayLift'
import { combatTrayPoseAt } from '../rules/combatTrayGlide'
import { useTrayPreview } from './useTrayPreview'
import { prepareAttackDiceLoadingSound } from './scene/attackDiceLoadingSound'
import { openingLinkedTrayPlace } from './scene/linkedTrayPlacement'
import { DEFAULT_TRAY_SLAM } from './scene/traySlam'
import { rememberLinkedTrayPlace, readLinkedTrayPlace } from './scene/linkedTrayMemory'
import { linkedTrayPairKey } from '../rules/combatTrayGlide'

afterEach(() => { sessionStorage.clear(); vi.useRealTimers() })

vi.mock('./scene/attackDiceLoadingSound', () => ({ prepareAttackDiceLoadingSound: vi.fn() }))

it('lands beside the active attacker after lock-in and keeps Option 1 memory separate', () => {
  vi.useFakeTimers()
  const game = createInitialState(2), [a, b] = game.gladiators
  game.activeGladiatorId = b.id
  const original = { x: 8, z: -9, yaw: .2 }, key = linkedTrayPairKey(game, a.id, b.id)
  rememberLinkedTrayPlace(key, original)
  const { result, unmount } = renderHook(() => useTrayPreview(game))
  act(() => result.current.toggle('beside'))
  const pending = result.current.state!.pendingAttack!
  expect(pending.attackerId).toBe(b.id)
  expect(pending.defenderId).toBe(a.id)
  expect(pending.exchange!.pose).not.toEqual(original)
  expect(pending.exchange!.lift?.lowered).toBe(true)
  act(() => vi.advanceTimersByTime(COMBAT_TRAY_ARRIVAL_MS))
  expect(combatTrayLiftFraction(pending.exchange!.lift, Date.now())).toBe(1)
  act(() => vi.advanceTimersByTime(COMBAT_TRAY_LANDING_MS))
  expect(combatTrayLiftFraction(pending.exchange!.lift, Date.now())).toBe(0)
  act(() => result.current.onCommand({ type: 'move-trays', attackId: pending.id, pose: { x: 2, z: 3, yaw: 1 } }))
  act(() => result.current.toggle())
  act(() => vi.advanceTimersByTime(COMBAT_RETURN_MS + COMBAT_TRAY_LIFT_MS))
  expect(readLinkedTrayPlace(key)).toEqual(original)
  act(() => result.current.toggle('original'))
  expect(result.current.state!.pendingAttack!.exchange!.pose).toEqual(original)
  unmount()
})

it('keeps the full post-lock hold and landing before enabling crossed trays', () => {
  vi.useFakeTimers()
  const game = createInitialState(2), [a, b] = game.gladiators
  a.tabletopPosition = { x: 1, z: 0 }
  b.tabletopPosition = { x: -1, z: 0 }
  const { result, unmount } = renderHook(() => useTrayPreview(game))
  act(() => result.current.toggle('beside'))
  const exchange = result.current.state!.pendingAttack!.exchange!
  const descent = exchange.lift!.at - exchange.startedAt
  expect(descent).toBeGreaterThan(COMBAT_TRAY_ARRIVAL_MS)
  expect(exchange.busyUntil).toBe(exchange.lift!.at + COMBAT_TRAY_LANDING_MS)
  act(() => vi.advanceTimersByTime(descent + COMBAT_TRAY_LANDING_MS - 1))
  expect(result.current.phase).toBe('preparing')
  act(() => vi.advanceTimersByTime(1))
  expect(result.current.phase).toBe('attack')
  unmount()
})

it('replays at the moved position and preserves normal flight memory and match state', () => {
  vi.useFakeTimers()
  const game = createInitialState(2), [a, b] = game.gladiators
  const before = structuredClone(game)
  const key = linkedTrayPairKey(game, a.id, b.id)
  const original = { x: 8, z: -9, yaw: .2 }, moved = { x: 9, z: 7, yaw: .7 }
  rememberLinkedTrayPlace(key, original)
  const { result, unmount } = renderHook(() => useTrayPreview(game))
  const drop = () => {
    vi.mocked(prepareAttackDiceLoadingSound).mockClear()
    act(() => result.current.testSlam(DEFAULT_TRAY_SLAM))
    expect(prepareAttackDiceLoadingSound).toHaveBeenCalledOnce()
    expect(result.current.phase).toBe('preparing')
    const slam = result.current.slam!
    slam.includeDice(1, 2210)
    act(() => { slam.advance(0); vi.advanceTimersByTime(400); slam.advance(400) })
    expect(result.current.disabled).toBe(true)
    act(() => { vi.advanceTimersByTime(1870); slam.advance(2270) })
    expect(result.current.phase).toBe('attack')
    expect(result.current.state!.pendingAttack!.exchange!.lift?.lowered).toBe(true)
  }
  drop()
  const attackId = result.current.state!.pendingAttack!.id
  act(() => result.current.onCommand({ type: 'move-trays', attackId, pose: moved }))
  drop()
  expect(result.current.state!.pendingAttack!.exchange!.pose).toEqual(moved)
  act(() => result.current.toggle())
  act(() => vi.advanceTimersByTime(COMBAT_RETURN_MS + COMBAT_TRAY_LIFT_MS))
  expect(readLinkedTrayPlace(key)).toEqual(original)
  act(() => result.current.toggle())
  expect(result.current.slam).toBeNull()
  expect(result.current.state!.pendingAttack!.exchange!.pose).toEqual(original)
  expect(result.current.state!.pendingAttack!.exchange!.lift).toBeUndefined()
  expect(game).toEqual(before)
  unmount()
})

it('rehearses loading, movement and return repeatedly without changing the match or resources', () => {
  vi.useFakeTimers()
  const game = createInitialState(2)
  game.gladiators[0].weaponId = 'gladius'
  game.gladiators[1].armorPool = [{ color: 'bronze', count: 2 }]
  const before = structuredClone(game)
  const { result, unmount } = renderHook(() => useTrayPreview(game))
  for (let attempt = 0; attempt < 2; attempt++) {
    act(() => result.current.toggle())
    expect(result.current.disabled).toBe(true)
    expect(result.current.state!.pendingAttack!.exchange!.attackDice).toHaveLength(3)
    expect(result.current.state!.pendingAttack!.exchange!.armorDice).toHaveLength(2)
    act(() => vi.advanceTimersByTime(COMBAT_TRAY_ARRIVAL_MS + COMBAT_TRAY_LANDING_MS))
    expect(result.current.phase).toBe('attack')
    const attackId = result.current.state!.pendingAttack!.id
    act(() => result.current.onCommand({ type: 'move-trays', attackId, pose: { x: 2, z: 1, yaw: 1 } }))
    act(() => result.current.onCommand({ type: 'roll-attack', attackId }))
    expect(result.current.state!.pendingAttack!.exchange!.events).toEqual([])
    if (!result.current.state!.pendingAttack!.exchange!.lift?.lowered) {
      act(() => result.current.onCommand({ type: 'toggle-tray-lift', attackId }))
    }
    expect(result.current.state!.pendingAttack!.exchange!.lift?.lowered).toBe(true)
    act(() => vi.advanceTimersByTime(COMBAT_TRAY_LIFT_MS))
    act(() => result.current.toggle())
    expect(result.current.phase).toBe('returning')
    expect(result.current.state!.pendingAttack!.exchange!.pose).toEqual({ x: 2, z: 1, yaw: 1 })
    act(() => vi.advanceTimersByTime(COMBAT_RETURN_MS + COMBAT_TRAY_LIFT_MS))
    expect(result.current.state).toBeNull()
    expect(game).toEqual(before)
  }
  unmount()
  vi.useRealTimers()
})

it('stops a preview coast at its current position when sent home', () => {
  vi.useFakeTimers()
  const { result, unmount } = renderHook(() => useTrayPreview(createInitialState(2)))
  act(() => result.current.toggle())
  act(() => vi.advanceTimersByTime(4000))
  const attackId = result.current.state!.pendingAttack!.id
  act(() => result.current.onCommand({ type: 'release-trays', attackId, pose: { x: 0, z: 0, yaw: .5 }, glide: {
    originX: 0, originZ: 0, dirX: 1, dirZ: 0, distance: 2, duration: 1, startedAt: 0, exponent: 2,
  } }))
  act(() => vi.advanceTimersByTime(500))
  const expected = combatTrayPoseAt(result.current.state!.pendingAttack!.exchange!, Date.now())
  expect(expected.x).toBeCloseTo(1.75)
  act(() => result.current.toggle())
  expect(result.current.state!.pendingAttack!.exchange!.pose).toEqual(expected)
  expect(result.current.state!.pendingAttack!.exchange!.glide).toBeUndefined()
  unmount()
  vi.useRealTimers()
})

it('returns to a remembered ground position, including outside the arena, and remembers raising it again', () => {
  vi.useFakeTimers()
  const game = createInitialState(2)
  const first = renderHook(() => useTrayPreview(game))
  act(() => first.result.current.toggle())
  act(() => vi.advanceTimersByTime(4000))
  const attackId = first.result.current.state!.pendingAttack!.id, pose = { x: 9, z: -8, yaw: .3 }
  act(() => first.result.current.onCommand({ type: 'move-trays', attackId, pose }))
  act(() => first.result.current.onCommand({ type: 'toggle-tray-lift', attackId }))
  act(() => vi.advanceTimersByTime(COMBAT_TRAY_LIFT_MS))
  act(() => first.result.current.toggle())
  act(() => vi.advanceTimersByTime(COMBAT_RETURN_MS + COMBAT_TRAY_LIFT_MS))
  first.unmount()

  const second = renderHook(() => useTrayPreview(game))
  act(() => second.result.current.toggle())
  const exchange = second.result.current.state!.pendingAttack!.exchange!
  expect(exchange.pose).toEqual(pose)
  expect(exchange.lift?.lowered).toBe(true)
  expect(combatTrayLiftFraction(exchange.lift, Date.now() + COMBAT_TRAY_ARRIVAL_MS)).toBe(1)
  act(() => vi.advanceTimersByTime(COMBAT_TRAY_ARRIVAL_MS))
  expect(second.result.current.phase).toBe('preparing')
  expect(combatTrayLiftFraction(exchange.lift, Date.now())).toBe(1)
  act(() => vi.advanceTimersByTime(COMBAT_TRAY_LANDING_MS))
  expect(second.result.current.phase).toBe('attack')
  expect(combatTrayLiftFraction(second.result.current.state!.pendingAttack!.exchange!.lift, Date.now())).toBe(0)
  const nextId = second.result.current.state!.pendingAttack!.id
  act(() => second.result.current.onCommand({ type: 'toggle-tray-lift', attackId: nextId }))
  act(() => vi.advanceTimersByTime(COMBAT_TRAY_LIFT_MS))
  act(() => second.result.current.toggle())
  act(() => vi.advanceTimersByTime(COMBAT_RETURN_MS))
  act(() => second.result.current.toggle())
  expect(second.result.current.state!.pendingAttack!.exchange!.lift).toBeUndefined()
  second.unmount()
})

it('remembers the settled glide across reopen and remount, and relocates when a gladiator blocks that spot', () => {
  vi.useFakeTimers()
  const game = createInitialState(2), [a, b] = game.gladiators
  a.tabletopPosition = { x: 12, z: 0 }; b.tabletopPosition = { x: -12, z: 0 }
  const before = structuredClone(game)
  const first = renderHook(() => useTrayPreview(game))
  act(() => first.result.current.toggle())
  act(() => vi.advanceTimersByTime(4000))
  const attackId = first.result.current.state!.pendingAttack!.id
  act(() => first.result.current.onCommand({ type: 'release-trays', attackId, pose: { x: 1, z: 1, yaw: .4 }, glide: {
    originX: 1, originZ: 1, dirX: 1, dirZ: 0, distance: 1, duration: 1, startedAt: 0, exponent: 2,
  } }))
  act(() => vi.advanceTimersByTime(1500))
  act(() => first.result.current.toggle())
  act(() => vi.advanceTimersByTime(COMBAT_RETURN_MS))
  const saved = { x: 2, z: 1, yaw: .4 }
  act(() => first.result.current.toggle())
  expect(first.result.current.state!.pendingAttack!.exchange!.pose).toEqual(saved)
  expect(game).toEqual(before)
  first.unmount()

  const second = renderHook(() => useTrayPreview(game))
  act(() => second.result.current.toggle())
  expect(second.result.current.state!.pendingAttack!.exchange!.pose).toEqual(saved)
  second.unmount()
  a.tabletopPosition = { x: saved.x, z: saved.z }
  const blocked = renderHook(() => useTrayPreview(game))
  act(() => blocked.result.current.toggle())
  const newPose = blocked.result.current.state!.pendingAttack!.exchange!.pose
  expect(newPose).not.toEqual(saved)
  expect(newPose).toEqual(openingLinkedTrayPlace(game, a.id, b.id, saved))
  blocked.unmount()
})

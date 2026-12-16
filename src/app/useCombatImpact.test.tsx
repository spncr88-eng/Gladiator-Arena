// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import { Group } from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import { createInitialState, type GameState } from '../rules'
import { resolveAttackRolls } from '../rules/combat'
import { useCombatImpact } from './useCombatImpact'

afterEach(() => vi.restoreAllMocks())

function exchange(weaponId: string) {
  const state = createInitialState(3)
  state.phase = 'activation'
  const [a, b, c] = state.gladiators
  a.weaponId = weaponId
  a.position = { q: 0, r: 0 }; b.position = { q: 1, r: 0 }; c.position = { q: 2, r: 0 }
  state.pendingAttack = { id: 1, attackerId: a.id, defenderId: b.id, abilityId: 'standard-attack', pool: [] }
  return state
}

function resolve(state: GameState, blocked = false, multiple = false): GameState {
  const [a, b, c] = state.gladiators
  const rolls = [{ color: 'black' as const, symbol: 'hit' as const, damage: 1, faceIndex: 1,
    protection: 0, grantsPrecision: false, isCritical: false }]
  const lastCombat = resolveAttackRolls(a, { ...b, perfectGuard: blocked }, rolls)
  const extra = multiple ? [resolveAttackRolls(a, { ...c, health: 1 }, rolls)] : []
  return { ...state, lastCombat,
    pendingAttack: { ...state.pendingAttack!, resolved: true, additionalResults: extra },
    gladiators: state.gladiators.map(g => {
      const hit = [lastCombat, ...extra].find(r => r.defenderId === g.id)
      return hit ? { ...g, health: hit.defenderHealthAfter, defeated: hit.defeated } : g
    }),
  }
}

it.each(['gladius', 'greatsword', 'mace', 'war-hammer', 'axe', 'dagger', 'spear', 'trident'])(
  'uses the shared metal hit for %s once, at contact after damage', weapon => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  const state = exchange(weapon), attacker = new Group(), defender = new Group()
  const { result, rerender, unmount } = renderHook(({ game }) => useCombatImpact(game), { initialProps: { game: state } })
  let frame = 0
  const tick = (count: number) => {
    for (let i = 0; i < count; i++, frame++) {
      result.current.pose(attacker, state.gladiators[0].id, .4, frame / 60)
      result.current.pose(defender, state.gladiators[1].id, .4, frame / 60)
    }
  }
  tick(100)
  expect(attacker.position.length()).toBe(0)
  expect(play).not.toHaveBeenCalled()
  const resolved = resolve(state)
  rerender({ game: resolved })
  tick(10)
  expect(attacker.position.y).toBeGreaterThan(0)
  expect(play).not.toHaveBeenCalled()
  tick(12)
  expect(defender.position.y).toBeGreaterThan(0)
  expect(play).toHaveBeenCalledTimes(1)
  expect(play.mock.contexts[0]).toMatchObject({ src: expect.stringContaining('/audio/combat/metal-hard.mp3') })
  rerender({ game: { ...resolved } })
  tick(120)
  expect(play).toHaveBeenCalledTimes(1)
  expect(attacker.position.length() + defender.position.length()).toBe(0)
  // Completion and repeated authoritative snapshots do not replay an exchange.
  rerender({ game: { ...resolved, pendingAttack: null } })
  rerender({ game: resolved })
  tick(120)
  expect(play).toHaveBeenCalledTimes(1)
  unmount()
})

it.each([false, true])('animates only damaged targets, including lethal additional hits (primary blocked: %s)', blocked => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  const state = exchange('war-hammer')
  const { result, rerender, unmount } = renderHook(({ game }) => useCombatImpact(game), { initialProps: { game: state } })
  const resolved = resolve(state, blocked, true)
  expect(resolved.gladiators[2].defeated).toBe(true)
  rerender({ game: resolved })
  const nodes = state.gladiators.map(() => new Group())
  for (let frame = 0; frame < 22; frame++) nodes.forEach((node, index) =>
    result.current.pose(node, state.gladiators[index].id, .4, frame / 60))
  expect(nodes[0].position.y).toBeGreaterThan(0)
  expect(nodes[1].position.y > 0).toBe(!blocked)
  expect(nodes[2].position.y).toBeGreaterThan(0)
  expect(play).toHaveBeenCalledTimes(1)
  unmount()
})

it('does not replay an already resolved exchange when mounting', () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  const state = resolve(exchange('axe'))
  const { result, unmount } = renderHook(() => useCombatImpact(state))
  const node = new Group()
  for (let frame = 0; frame < 120; frame++) result.current.pose(node, state.gladiators[0].id, .4, frame / 60)
  expect(node.position.length()).toBe(0)
  expect(play).not.toHaveBeenCalled()
  unmount()
})

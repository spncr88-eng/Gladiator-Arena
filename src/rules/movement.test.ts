import { describe, expect, it } from 'vitest'
import { MOVE_ALLOWANCE, type HexCoord } from '../data'
import { applyIntent } from './intents'
import { hexKey } from './hex'
import { legalMoves, movePath, movePreviewPath, movementAllowance } from './movement'
import { attackTargets, attackTargetsAt } from './queries'
import { createInitialState, createMatchRng } from './state'
import type { GameState, GladiatorState } from './types'

function keys(hexes: HexCoord[]): Set<string> {
  return new Set(hexes.map(hexKey))
}

/** Force activation phase so the named gladiator can move. */
function readyToMove(
  base: GameState,
  id: string,
): GameState {
  return {
    ...base,
    phase: 'activation',
    actingFirst: base.gladiators.find((g) => g.id === id)!.team,
    actingTeam: base.gladiators.find((g) => g.id === id)!.team,
    activeGladiatorId: id,
    hasMoved: false,
    activatedIds: [],
  }
}

function withPositions(
  positions: Record<string, HexCoord>,
  blueOverrides: Record<string, number> = {},
): GameState {
  const state = createInitialState()
  return readyToMove(
    {
      ...state,
      gladiators: state.gladiators.map((g) => ({
        ...g,
        position: positions[g.id] ?? g.position,
        blue: blueOverrides[g.id] ?? g.blue,
      })),
    },
    Object.keys(positions)[0] ?? 'gla-a1',
  )
}

function aloneAt(
  id: string,
  position: HexCoord,
  blue: number,
): GameState {
  const state = createInitialState()
  const others = state.gladiators
    .filter((g) => g.id !== id)
    .map((g, i) => ({
      ...g,
      position: { q: 20, r: i } as HexCoord,
    }))
  const self = state.gladiators.find((g) => g.id === id)!
  return readyToMove(
    {
      ...state,
      gladiators: [{ ...self, position, blue }, ...others],
    },
    id,
  )
}

describe('movementAllowance', () => {
  it('is a fixed 3 and ignores blue dice', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    expect(movementAllowance(state, 'gla-a1')).toBe(MOVE_ALLOWANCE)
    expect(movementAllowance(state, 'gla-a1')).toBe(3)
    expect(movementAllowance(state, 'missing')).toBe(0)
  })
})

describe('legalMoves', () => {
  it('returns empty outside an activation move window', () => {
    const state = createInitialState()
    expect(legalMoves(state, 'gla-a1')).toEqual([])
  })

  it('still moves 3 when blue is 0', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const moves = keys(legalMoves(state, 'gla-a1'))
    expect(moves.has('3,0')).toBe(true)
    expect(moves.has('4,0')).toBe(false)
  })

  it('includes all adjacent empty hexes', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const moves = keys(legalMoves(state, 'gla-a1'))
    for (const hex of [
      { q: 1, r: 0 },
      { q: 1, r: -1 },
      { q: 0, r: -1 },
      { q: -1, r: 0 },
      { q: -1, r: 1 },
      { q: 0, r: 1 },
    ]) {
      expect(moves.has(`${hex.q},${hex.r}`)).toBe(true)
    }
  })

  it('does not include the current hex', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 2)
    expect(keys(legalMoves(state, 'gla-a1')).has('0,0')).toBe(false)
  })

  it('cannot enter occupied hexes', () => {
    const state = withPositions(
      {
        'gla-a1': { q: 0, r: 0 },
        'gla-b1': { q: 1, r: 0 },
      },
      { 'gla-a1': 2 },
    )
    expect(keys(legalMoves(state, 'gla-a1')).has('1,0')).toBe(false)
  })

  it('cannot enter an occupied hex, and can walk around it within move 3', () => {
    const state = withPositions(
      {
        'gla-a1': { q: 0, r: 0 },
        'gla-b1': { q: 1, r: 0 },
      },
      { 'gla-a1': 0 },
    )
    const moves = keys(legalMoves(state, 'gla-a1'))
    expect(moves.has('1,0')).toBe(false)
    expect(moves.has('2,0')).toBe(true)
  })

  it('stays within arena bounds', () => {
    const state = aloneAt('gla-a1', { q: 4, r: 0 }, 2)
    const moves = legalMoves(state, 'gla-a1')
    for (const m of moves) {
      expect(
        Math.max(Math.abs(m.q), Math.abs(m.r), Math.abs(m.q + m.r)),
      ).toBeLessThanOrEqual(4)
    }
    expect(keys(moves).has('5,0')).toBe(false)
  })

  it('walks the shortest path and stops past move 3', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    expect(movePath(state, 'gla-a1', { q: 0, r: 0 })?.map(hexKey)).toEqual(['0,0'])
    expect(movePath(state, 'gla-a1', { q: 2, r: -1 })?.map(hexKey)).toEqual(['0,0', '1,0', '2,-1'])
    expect(movePath(state, 'gla-a1', { q: 4, r: 0 })).toBeNull()
  })

  it('routes around an occupied hex', () => {
    const state = withPositions(
      {
        'gla-a1': { q: 0, r: 0 },
        'gla-b1': { q: 1, r: 0 },
      },
      { 'gla-a1': 0 },
    )
    const path = movePath(state, 'gla-a1', { q: 2, r: 0 })?.map(hexKey)
    expect(path?.[0]).toBe('0,0')
    expect(path?.at(-1)).toBe('2,0')
    expect(path).not.toContain('1,0')
    expect(path!.length).toBeLessThanOrEqual(4)
  })

  it('keeps the hex before the destination when the pointer steps onto a hex it still touches', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const aimed = movePreviewPath(state, 'gla-a1', { q: 2, r: -2 })
    expect(aimed?.map(hexKey)).toEqual(['0,0', '1,-1', '2,-2'])
    // (2,-1) is the hex below that destination. A fresh shortest walk goes
    // through (1,0) and drops (1,-1), even though (1,-1) still borders it.
    const below = movePreviewPath(state, 'gla-a1', { q: 2, r: -1 }, aimed)
    expect(below?.map(hexKey)).toEqual(['0,0', '1,-1', '2,-1'])
    expect(movePath(state, 'gla-a1', { q: 2, r: -1 })?.map(hexKey)).toEqual([
      '0,0',
      '1,0',
      '2,-1',
    ])
  })

  it('extends the same walk when the pointer steps past the destination', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const aimed = movePreviewPath(state, 'gla-a1', { q: 2, r: -2 })
    const further = movePreviewPath(state, 'gla-a1', { q: 3, r: -3 }, aimed)
    expect(further?.map(hexKey)).toEqual(['0,0', '1,-1', '2,-2', '3,-3'])
  })

  it('keeps the approach when the pointer steps below a full-length walk', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const aimed = movePreviewPath(state, 'gla-a1', { q: 3, r: -3 })
    expect(aimed?.map(hexKey)).toEqual(['0,0', '1,-1', '2,-2', '3,-3'])
    const below = movePreviewPath(state, 'gla-a1', { q: 3, r: -2 }, aimed)
    expect(below?.map(hexKey)).toEqual(['0,0', '1,-1', '2,-2', '3,-2'])
  })

  it('shortens back to a hex already on the walk', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const aimed = movePreviewPath(state, 'gla-a1', { q: 2, r: -2 })
    expect(movePreviewPath(state, 'gla-a1', { q: 1, r: -1 }, aimed)?.map(hexKey)).toEqual([
      '0,0',
      '1,-1',
    ])
    expect(movePreviewPath(state, 'gla-a1', { q: 0, r: 0 }, aimed)?.map(hexKey)).toEqual(['0,0'])
  })

  it('drops a curve when the hovered hex is one step away', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const curved = [
      { q: 0, r: 0 },
      { q: 1, r: -1 },
      { q: 1, r: 0 },
      { q: 0, r: 1 },
    ]
    expect(movePreviewPath(state, 'gla-a1', { q: 0, r: 1 }, curved)?.map(hexKey)).toEqual([
      '0,0',
      '0,1',
    ])
  })

  it('drops a curve when two steps would reach the hovered hex', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const curved = [
      { q: 0, r: 0 },
      { q: 0, r: -1 },
      { q: 1, r: -1 },
      { q: 2, r: -1 },
    ]
    expect(movePreviewPath(state, 'gla-a1', { q: 2, r: -1 }, curved)?.map(hexKey)).toEqual([
      '0,0',
      '1,-1',
      '2,-1',
    ])
    expect(movePreviewPath(state, 'gla-a1', { q: 2, r: -1 }, curved)).toHaveLength(3)
  })

  it('redraws a 3-step walk along the old path instead of the far side', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const drawn = [
      { q: 0, r: 0 },
      { q: 1, r: -1 },
      { q: 2, r: -2 },
      { q: 3, r: -3 },
    ]
    expect(movePath(state, 'gla-a1', { q: 3, r: -1 })?.map(hexKey)).toEqual([
      '0,0',
      '1,0',
      '2,0',
      '3,-1',
    ])
    expect(movePreviewPath(state, 'gla-a1', { q: 3, r: -1 }, drawn)?.map(hexKey)).toEqual([
      '0,0',
      '1,-1',
      '2,-1',
      '3,-1',
    ])
  })

  it('draws a fresh walk when the new hex does not touch the previous one', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const aimed = movePreviewPath(state, 'gla-a1', { q: 2, r: -2 })
    expect(movePreviewPath(state, 'gla-a1', { q: 0, r: 2 }, aimed)?.map(hexKey)).toEqual(
      movePath(state, 'gla-a1', { q: 0, r: 2 })?.map(hexKey),
    )
    const stale = [{ q: 3, r: -3 }, { q: 2, r: -2 }]
    expect(movePreviewPath(state, 'gla-a1', { q: 2, r: -1 }, stale)?.map(hexKey)).toEqual([
      '0,0',
      '1,0',
      '2,-1',
    ])
  })

  it('aims the preview at the closest reachable hex when the pointer is past move range', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const alongFile = movePreviewPath(state, 'gla-a1', { q: 4, r: 0 })
    expect(alongFile?.at(-1)).toEqual({ q: 3, r: 0 })
    const otherWay = movePreviewPath(state, 'gla-a1', { q: 0, r: 4 })
    expect(otherWay?.at(-1)).toEqual({ q: 0, r: 3 })
    expect(movePreviewPath(state, 'gla-a1', { q: 2, r: 0 })).toEqual(
      movePath(state, 'gla-a1', { q: 2, r: 0 }),
    )
  })

  it('keeps the last preview when the pointer is on an enemy', () => {
    const parked = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const state = {
      ...parked,
      gladiators: parked.gladiators.map((g) =>
        g.id === 'gla-b1' ? { ...g, position: { q: 2, r: 0 } } : g,
      ),
    }
    expect(movePreviewPath(state, 'gla-a1', { q: 2, r: 0 })).toBeNull()
    expect(movePreviewPath(state, 'gla-a1', { q: 1, r: 0 })?.at(-1)).toEqual({ q: 1, r: 0 })
  })

  it('stops at 3 hexes', () => {
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const moves = legalMoves(state, 'gla-a1')
    for (const m of moves) {
      const dist =
        (Math.abs(m.q) + Math.abs(m.q + m.r) + Math.abs(m.r)) / 2
      expect(dist).toBeLessThanOrEqual(3)
      expect(dist).toBeGreaterThan(0)
    }
    expect(keys(moves).has('4,0')).toBe(false)
    expect(keys(moves).has('3,0')).toBe(true)
  })

  it('names an enemy beside a hex the mover has not stepped onto', () => {
    const parked = aloneAt('gla-a1', { q: 0, r: 0 }, 0)
    const state = {
      ...parked,
      gladiators: parked.gladiators.map((g) =>
        g.id === 'gla-b1' ? { ...g, position: { q: 2, r: 0 } } : g,
      ),
    }
    expect(attackTargets(state, 'gla-a1')).toEqual([])
    expect(attackTargetsAt(state, 'gla-a1', { q: 1, r: 0 }).map((g) => g.id)).toEqual(['gla-b1'])
    expect(attackTargetsAt(state, 'gla-a1', { q: 0, r: -1 })).toEqual([])
  })
})

describe('applyIntent move', () => {
  it('moves onto a legal hex and rejects illegal', () => {
    const rng = createMatchRng(1)
    const state = aloneAt('gla-a1', { q: 0, r: 0 }, 1)
    const ok = applyIntent(
      state,
      { type: 'move', gladiatorId: 'gla-a1', to: { q: 1, r: 0 } },
      rng,
    )
    expect(ok.ok).toBe(true)
    if (ok.ok) {
      const moved = ok.state.gladiators.find(
        (g) => g.id === 'gla-a1',
      ) as GladiatorState
      expect(moved.position).toEqual({ q: 1, r: 0 })
      expect(ok.state.activatedIds).toContain('gla-a1')
      expect(ok.state.activeGladiatorId).not.toBe('gla-a1')
      expect(legalMoves(ok.state, 'gla-a1')).toEqual([])
    }

    const blocked = applyIntent(
      state,
      { type: 'move', gladiatorId: 'gla-a1', to: { q: 4, r: 0 } },
      rng,
    )
    expect(blocked.ok).toBe(false)

    const occupiedTarget = withPositions(
      {
        'gla-a1': { q: 0, r: 0 },
        'gla-b1': { q: 1, r: 0 },
      },
      { 'gla-a1': 2 },
    )
    const intoOccupied = applyIntent(
      occupiedTarget,
      { type: 'move', gladiatorId: 'gla-a1', to: { q: 1, r: 0 } },
      rng,
    )
    expect(intoOccupied.ok).toBe(false)
  })
})

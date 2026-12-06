import { afterEach, expect, test } from 'vitest'
import { __test, boardPlaytestUrl, readShared, skipOpeningDraft } from './client'

test('skipOpeningDraft matches setup=multiplayer and skipDraft=1', () => {
  expect(skipOpeningDraft('')).toBe(false)
  expect(skipOpeningDraft('?setup=draft')).toBe(false)
  expect(skipOpeningDraft('?setup=multiplayer')).toBe(true)
  expect(skipOpeningDraft('?skipDraft=1')).toBe(true)
  expect(skipOpeningDraft('?setup=multiplayer&room=abc')).toBe(true)
})

test('boardPlaytestUrl forces multiplayer board and can start deployment', () => {
  expect(boardPlaytestUrl('?setup=draft&room=abc')).toBe('/?setup=multiplayer&room=abc')
  expect(boardPlaytestUrl('?setup=draft&room=abc', { deployment: '1' })).toBe(
    '/?setup=multiplayer&room=abc&deployment=1',
  )
  expect(boardPlaytestUrl('?skipDraft=1')).toBe('/?setup=multiplayer')
})

afterEach(() => __test.reset())

test('pose-only snapshot merges keep non-pose cell identity and skip React key bumps for pieces', () => {
  const game = { selectedId: 'a', gladiators: [] }
  const sheets = { A: { weapon: 'gladius' } }
  __test.accept({
    cells: {
      game: { revision: 1, value: game },
      sheets: { revision: 1, value: sheets },
      'piece:card': { revision: 1, value: { source: 'x', p: [0, 0, 0] } },
    },
    seat: 0,
    players: [true, false],
  })
  const before = __test.readSnapshot()
  const gameRef = before.cells.game
  const sheetsRef = before.cells.sheets

  __test.accept({
    cells: {
      game: { revision: 1, value: { selectedId: 'SHOULD_NOT_REPLACE', gladiators: [] } },
      sheets: { revision: 1, value: { A: { weapon: 'SHOULD_NOT_REPLACE' } } },
      'piece:card': { revision: 2, value: { source: 'y', p: [1, 2, 3] } },
    },
    seat: 0,
    players: [true, false],
  })

  const after = __test.readSnapshot()
  expect(after.cells.game).toBe(gameRef)
  expect(after.cells.sheets).toBe(sheetsRef)
  expect(readShared('game')).toEqual(game)
  expect(readShared('piece:card')).toEqual({ source: 'y', p: [1, 2, 3] })
  expect(__test.isPoseKey('piece:card')).toBe(true)
  expect(__test.isPoseKey('game')).toBe(false)
})

test('non-pose cell revision bumps replace that cell only', () => {
  __test.accept({
    cells: {
      game: { revision: 1, value: { selectedId: null } },
      miniatures: { revision: 1, value: { A: 'felix' } },
    },
    seat: 0,
    players: [true, true],
  })
  const miniRef = __test.readSnapshot().cells.miniatures
  __test.accept({
    cells: {
      game: { revision: 2, value: { selectedId: 'g1' } },
      miniatures: { revision: 1, value: { A: 'replaced-if-buggy' } },
    },
    seat: 0,
    players: [true, true],
  })
  expect(readShared('game')).toEqual({ selectedId: 'g1' })
  expect(__test.readSnapshot().cells.miniatures).toBe(miniRef)
  expect(readShared('miniatures')).toEqual({ A: 'felix' })
})

import { describe, expect, it } from 'vitest'
import { MUSIC_TRACKS, shuffleMusicOrder } from './backgroundMusic'

describe('shuffleMusicOrder', () => {
  it('returns every track exactly once', () => {
    const ids = MUSIC_TRACKS.map((track) => track.id)
    const order = shuffleMusicOrder(ids, null, () => 0.42)
    expect(order).toHaveLength(ids.length)
    expect(new Set(order).size).toBe(ids.length)
    expect([...order].sort()).toEqual([...ids].sort())
  })

  it('avoids starting the next shuffle with the track that just finished', () => {
    const ids = MUSIC_TRACKS.map((track) => track.id)
    const previousLast = ids[0]
    // Force Fisher–Yates to leave the array unchanged, so the first track would
    // otherwise stay previousLast without the reshuffle guard.
    const order = shuffleMusicOrder(ids, previousLast, () => 0)
    expect(order[0]).not.toBe(previousLast)
    expect(order).toContain(previousLast)
  })
})

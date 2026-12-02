/**
 * Helper-only coverage for the publication fingerprint.
 * Mounted App/PowerDiceBox regression lives in
 * PowerDiceBox.stationPublication.test.tsx (jsdom).
 */
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_PLAYTEST } from '../../data'
import type { RolledFace } from '../../rules'
import { diceStationPublicationKey } from './diceStationPublication'

describe('diceStationPublicationKey (helper)', () => {
  it('stays stable when only callback identities would have changed', () => {
    const base = {
      rolls: [] as RolledFace[],
      tossNonce: 0,
      rolling: false,
      totalDice: 3,
      playtest: { ...DEFAULT_PLAYTEST },
    }
    const a = diceStationPublicationKey(base)
    const b = diceStationPublicationKey({ ...base, playtest: { ...base.playtest } })
    expect(a).toBe(b)
  })

  it('changes when a die count changes', () => {
    const before = diceStationPublicationKey({
      rolls: [],
      tossNonce: 0,
      rolling: false,
      totalDice: 3,
      playtest: { ...DEFAULT_PLAYTEST, redDiceCount: 2 },
    })
    const after = diceStationPublicationKey({
      rolls: [],
      tossNonce: 0,
      rolling: false,
      totalDice: 4,
      playtest: { ...DEFAULT_PLAYTEST, redDiceCount: 3 },
    })
    expect(before).not.toBe(after)
  })

  it('settles: repeated publish with same key is skipped by consumer logic', () => {
    const publish = vi.fn()
    let lastKey: string | null = null
    const publishIfChanged = (input: Parameters<typeof diceStationPublicationKey>[0]) => {
      const key = diceStationPublicationKey(input)
      if (lastKey === key) return
      lastKey = key
      publish(input)
    }

    const snap = {
      rolls: [],
      tossNonce: 0,
      rolling: false,
      totalDice: DEFAULT_PLAYTEST.redDiceCount,
      playtest: { ...DEFAULT_PLAYTEST },
    }

    // Initial mount + parent re-render echo
    publishIfChanged(snap)
    publishIfChanged({ ...snap, playtest: { ...snap.playtest } })
    expect(publish).toHaveBeenCalledTimes(1)

    // Count change publishes once, then settles
    const next = {
      ...snap,
      totalDice: snap.totalDice + 1,
      playtest: { ...snap.playtest, redDiceCount: snap.playtest.redDiceCount + 1 },
    }
    publishIfChanged(next)
    publishIfChanged({ ...next, playtest: { ...next.playtest } })
    publishIfChanged({ ...next, playtest: { ...next.playtest } })
    expect(publish).toHaveBeenCalledTimes(2)
  })
})

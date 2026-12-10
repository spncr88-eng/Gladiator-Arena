/**
 * @vitest-environment jsdom
 *
 * Mounted parent/child regression for the table-station publication gate.
 * Helper fingerprint coverage alone lives in diceStationPublication.test.ts;
 * this file fails if the production guard / stable publish path is removed.
 */
import { act, cleanup, render, screen } from '@testing-library/react'
import { useCallback, useRef, useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_PLAYTEST, type GoldDistributionId } from '../../data'
import type { DiceStationState } from '../scene/TableDiceStation'
import { PowerDiceBox } from './PowerDiceBox'

afterEach(() => {
  cleanup()
})

function StationHarness({
  unstableCountHandlers,
}: {
  /** When true, recreate count lambdas every render (the original loop trigger). */
  unstableCountHandlers: boolean
}) {
  const [playtest, setPlaytest] = useState({
    ...DEFAULT_PLAYTEST,
    redDiceCount: 3,
  })
  const [publishCount, setPublishCount] = useState(0)
  const publishCountRef = useRef(0)

  const onStationChange = useCallback((station: DiceStationState) => {
    void station
    publishCountRef.current += 1
    setPublishCount(publishCountRef.current)
  }, [])

  const stableRed = useCallback((n: number) => {
    setPlaytest((p) => ({ ...p, redDiceCount: n }))
  }, [])
  const stableBlue = useCallback((n: number) => {
    setPlaytest((p) => ({ ...p, blueDiceCount: n }))
  }, [])
  const stableBlack = useCallback((n: number) => {
    setPlaytest((p) => ({ ...p, blackDiceCount: n }))
  }, [])
  const stableGreen = useCallback((n: number) => {
    setPlaytest((p) => ({ ...p, greenDiceCount: n }))
  }, [])
  const stableWood = useCallback((n: number) => {
    setPlaytest((p) => ({ ...p, woodDiceCount: n }))
  }, [])
  const stableBronze = useCallback((n: number) => {
    setPlaytest((p) => ({ ...p, bronzeDiceCount: n }))
  }, [])
  const stableSilver = useCallback((n: number) => {
    setPlaytest((p) => ({ ...p, silverDiceCount: n }))
  }, [])
  const stableGold = useCallback((n: number) => {
    setPlaytest((p) => ({ ...p, goldDiceCount: n }))
  }, [])
  const stableGoldDist = useCallback((d: GoldDistributionId) => {
    setPlaytest((p) => ({ ...p, goldDistribution: d }))
  }, [])

  const onRedCount = unstableCountHandlers
    ? (n: number) => setPlaytest((p) => ({ ...p, redDiceCount: n }))
    : stableRed
  const onBlueCount = unstableCountHandlers
    ? (n: number) => setPlaytest((p) => ({ ...p, blueDiceCount: n }))
    : stableBlue
  const onBlackCount = unstableCountHandlers
    ? (n: number) => setPlaytest((p) => ({ ...p, blackDiceCount: n }))
    : stableBlack
  const onGreenCount = unstableCountHandlers
    ? (n: number) => setPlaytest((p) => ({ ...p, greenDiceCount: n }))
    : stableGreen
  const onWoodCount = unstableCountHandlers
    ? (n: number) => setPlaytest((p) => ({ ...p, woodDiceCount: n }))
    : stableWood
  const onBronzeCount = unstableCountHandlers
    ? (n: number) => setPlaytest((p) => ({ ...p, bronzeDiceCount: n }))
    : stableBronze
  const onSilverCount = unstableCountHandlers
    ? (n: number) => setPlaytest((p) => ({ ...p, silverDiceCount: n }))
    : stableSilver
  const onGoldCount = unstableCountHandlers
    ? (n: number) => setPlaytest((p) => ({ ...p, goldDiceCount: n }))
    : stableGold
  const onGoldDistribution = unstableCountHandlers
    ? (d: GoldDistributionId) =>
        setPlaytest((p) => ({ ...p, goldDistribution: d }))
    : stableGoldDist

  return (
    <div>
      <div data-testid="publish-count">{publishCount}</div>
      <button
        type="button"
        data-testid="bump-red"
        onClick={() => onRedCount(playtest.redDiceCount + 1)}
      >
        bump
      </button>
      <PowerDiceBox
        playtest={playtest}
        onRedCount={onRedCount}
        onBlueCount={onBlueCount}
        onBlackCount={onBlackCount}
        onGreenCount={onGreenCount}
        onWoodCount={onWoodCount}
        onBronzeCount={onBronzeCount}
        onSilverCount={onSilverCount}
        onGoldCount={onGoldCount}
        onGoldDistribution={onGoldDistribution}
        onStationChange={onStationChange}
      />
    </div>
  )
}

async function flushEffects() {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

describe('PowerDiceBox station publication (mounted)', () => {
  it('settles after mount even when parent count handlers are unstable', async () => {
    render(<StationHarness unstableCountHandlers />)
    await flushEffects()
    const afterMount = Number(screen.getByTestId('publish-count').textContent)
    expect(afterMount).toBeGreaterThanOrEqual(1)
    expect(afterMount).toBeLessThan(5)

    await flushEffects()
    await flushEffects()
    expect(Number(screen.getByTestId('publish-count').textContent)).toBe(
      afterMount,
    )
    expect(screen.getByRole('heading', { name: 'Dice results' })).toBeTruthy()
  })

  it('publishes once more on count change, then settles', async () => {
    render(<StationHarness unstableCountHandlers={false} />)
    await flushEffects()
    const afterMount = Number(screen.getByTestId('publish-count').textContent)

    await act(async () => {
      screen.getByTestId('bump-red').click()
    })
    await flushEffects()
    const afterBump = Number(screen.getByTestId('publish-count').textContent)
    expect(afterBump).toBe(afterMount + 1)

    await flushEffects()
    await flushEffects()
    expect(Number(screen.getByTestId('publish-count').textContent)).toBe(
      afterBump,
    )
  })
})

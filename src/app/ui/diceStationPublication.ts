import type { PlaytestSettings } from '../../data'
import type { RolledFace } from '../../rules'

/**
 * Stable fingerprint of station *data* (not callback identities).
 * Used so parent re-renders from publishing the station do not re-publish
 * forever when action callbacks are recreated inline.
 */
export function diceStationPublicationKey(input: {
  rolls: RolledFace[]
  tossNonce: number
  rolling: boolean
  totalDice: number
  playtest: PlaytestSettings
}): string {
  const p = input.playtest
  const rollKey = input.rolls
    .map((r) => `${r.color}:${r.faceIndex}:${r.symbol}`)
    .join(',')
  return [
    input.tossNonce,
    input.rolling ? 1 : 0,
    input.totalDice,
    p.redDiceCount,
    p.blueDiceCount,
    p.blackDiceCount,
    p.greenDiceCount,
    p.woodDiceCount,
    p.bronzeDiceCount,
    p.silverDiceCount,
    p.goldDiceCount,
    p.redDistribution,
    p.goldDistribution,
    rollKey,
  ].join('|')
}

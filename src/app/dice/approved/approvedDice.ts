import manifest from './approvedDice.json'

export type ApprovedDieId = keyof typeof manifest
export const approvedDice = manifest
export function approvedDieId(id: string): ApprovedDieId | undefined {
  const key = id === 'silver' ? 'iron' : id === 'gold' ? 'steel' : id
  return Object.hasOwn(manifest, key) ? key as ApprovedDieId : undefined
}
const symbols: Record<string, string> = {
  Blank: 'blank', Hit: 'single', hit: 'single', 'Double hit': 'double', doubleHit: 'double',
  Crit: 'critical', Block: 'shield', 'Double block': 'doubleShield',
}
/** Match the rules result by symbol, never by an unrelated source-model index. */
export function approvedFaceIndex(id: ApprovedDieId, symbol: string, occurrence = 0): number {
  const outcome = symbols[symbol] ?? symbol
  const faces = approvedDice[id].outcomes.flatMap((value, index) => value === outcome ? [index] : [])
  if (!faces.length) throw new Error(`No ${symbol} face on ${id}`)
  return faces[occurrence % faces.length]!
}

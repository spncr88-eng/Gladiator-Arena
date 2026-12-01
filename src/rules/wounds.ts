import type { GladiatorState } from './types'

export type AttributeColor = 'red' | 'black' | 'blue'

/**
 * Rule of One: cannot drop an attribute below 1 until all three are exactly 1.
 * After that, a sacrifice to 0 defeats the gladiator.
 */
export function canSacrificeAttribute(
  g: GladiatorState,
  attr: AttributeColor,
): boolean {
  if (g.defeated) return false
  const value = g[attr]
  if (value <= 0) return false
  if (value > 1) return true
  // value === 1: only legal if every attribute is already ≤ 1
  return g.red <= 1 && g.black <= 1 && g.blue <= 1
}

export function legalSacrificeAttributes(
  g: GladiatorState,
): AttributeColor[] {
  return (['red', 'black', 'blue'] as const).filter((a) =>
    canSacrificeAttribute(g, a),
  )
}

/** Apply one wound sacrifice. Returns updated gladiator (may be defeated). */
export function applySacrifice(
  g: GladiatorState,
  attr: AttributeColor,
): GladiatorState {
  if (!canSacrificeAttribute(g, attr)) {
    return g
  }
  const next = { ...g, [attr]: g[attr] - 1 }
  if (next.red === 0 || next.black === 0 || next.blue === 0) {
    return { ...next, defeated: true }
  }
  return next
}

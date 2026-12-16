import type { Player } from './tabletopEquipment'
import { TACTICS } from './playerBoardLab/tacticsCards'
import { CHARACTER_MAT } from './characterMatLayout'

export type TacticsHands = Record<Player, string[]>
export const emptyTacticsHands = (): TacticsHands => ({ A: [], B: [], C: [], D: [] })

export function collectTactic(
  hands: TacticsHands,
  owner: Player,
  player: Player,
  id: string,
): TacticsHands {
  if (owner !== player || !TACTICS.some((c) => c.id === id) || hands[player].length === TACTICS.length)
    return hands
  return { ...hands, [player]: TACTICS.map((c) => c.id) }
}

export function returnTactics(hands: TacticsHands, player: Player): TacticsHands {
  return { ...hands, [player]: [] }
}

/** Fan layout (legacy / tests) — cards sit just right of the board. */
export function tacticsCardPosition(index: number, player?: Player): [number, number] {
  return [(player === 'A' ? 8.5 : CHARACTER_MAT.width / 2 + .604) + (index % 3) * 0.95, -1.25 + Math.floor(index / 3) * 1.25]
}

/** Face-down initiation stack, local to each character mat (right of board). */
export const INITIATION_STACK = {
  /** Card width in board-local units (matches prior arena card size). */
  cardWidth: 0.82,
  /** Approx. card height for 2:3-ish tactics art. */
  cardHeight: 0.82 * 1.45,
  /** Center X just past the board’s right edge. */
  x: CHARACTER_MAT.width / 2 + 0.55,
  z: 0,
  stepX: 0.008,
  stepY: 0.004,
  stepZ: 0.008,
} as const

export function initiationStackPosition(index: number): [number, number, number] {
  return [
    INITIATION_STACK.x + index * INITIATION_STACK.stepX,
    index * INITIATION_STACK.stepY,
    INITIATION_STACK.z + index * INITIATION_STACK.stepZ,
  ]
}

export function initiationStackBounds() {
  const w = INITIATION_STACK.cardWidth
  const h = INITIATION_STACK.cardHeight
  return {
    x: INITIATION_STACK.x,
    z: INITIATION_STACK.z,
    width: w,
    height: h,
    pad: 0.06,
  }
}

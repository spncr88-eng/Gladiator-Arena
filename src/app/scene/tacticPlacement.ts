import { ARENA_CONFIG, type HexCoord, type TeamId } from '../../data'
import {
  hexDistance,
  hexEquals,
  hexKey,
  hexNeighbors,
  inArena,
  type GameState,
} from '../../rules'
import { PLAYER_COLORS, type Player, type PlayerColor } from './tabletopEquipment'
import { hexToWorld } from './hexMath'

/** Seat color → that color's gladiator. */
export function teamForPlayer(player: Player): TeamId {
  return player
}

/** Combat team → the seat color used when you click that gladiator. */
export function colorForTeam(team: TeamId): PlayerColor | null {
  if (team !== 'A' && team !== 'B' && team !== 'C' && team !== 'D') return null
  return PLAYER_COLORS[team]
}

/** Living gladiator the local seat controls (first if several). */
export function playerGladiator(state: GameState, player: Player) {
  const team = teamForPlayer(player)
  return (
    state.gladiators.find((g) => g.team === team && !g.defeated) ?? null
  )
}

function occupiedKeys(state: GameState): Set<string> {
  return new Set(
    state.gladiators
      .filter((g) => !g.defeated)
      .map((g) => hexKey(g.position)),
  )
}

/**
 * Empty hex in front of the gladiator (toward arena center), never on a fighter.
 * Falls back to any empty neighbor, then ring-2 empties.
 */
export function tacticHexInFront(
  state: GameState,
  gladiatorId: string,
): HexCoord | null {
  const gladiator = state.gladiators.find((g) => g.id === gladiatorId)
  if (!gladiator || gladiator.defeated) return null

  const blocked = occupiedKeys(state)
  const center: HexCoord = { q: 0, r: 0 }
  const from = gladiator.position

  const score = (hex: HexCoord) => {
    const towardCenter = hexDistance(hex, center) - hexDistance(from, center)
    const awayFromSelf = -hexDistance(hex, from)
    return towardCenter * 10 + awayFromSelf
  }

  const tryRing = (cells: HexCoord[]) => {
    const open = cells
      .filter((h) => inArena(h) && !blocked.has(hexKey(h)) && !hexEquals(h, from))
      .sort((a, b) => score(a) - score(b) || a.q - b.q || a.r - b.r)
    return open[0] ?? null
  }

  const ring1 = tryRing(hexNeighbors(from))
  if (ring1) return ring1

  const ring2: HexCoord[] = []
  for (const n of hexNeighbors(from)) {
    for (const nn of hexNeighbors(n)) ring2.push(nn)
  }
  return tryRing(ring2)
}

/** World XZ for a face-down tactic drop on the arena (hex center). */
export function tacticDropWorld(
  state: GameState,
  gladiatorId: string,
): { x: number; z: number; hex: HexCoord } | null {
  const hex = tacticHexInFront(state, gladiatorId)
  if (!hex) return null
  const [x, , z] = hexToWorld(hex, ARENA_CONFIG.hexSize)
  return { x, z, hex }
}

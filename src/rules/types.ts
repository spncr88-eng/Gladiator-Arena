import type {
  HexCoord,
  PlaytestSettings,
  TeamId,
} from '../data'
import type { RolledFace } from './diceRoll'

export type GladiatorId = string

export type Phase =
  | 'equipment'
  | 'deployed'
  /** Pre-combat gate-edge placement before the match unlocks. */
  | 'deployment'
  /** After deployment — each player locks an initiation / tactics card. */
  | 'chooseTactic'
  /** Free tabletop placement — grab/drag pieces like TTS. */
  | 'table'
  | 'initiative'
  | 'chooseOrder'
  | 'activation'
  | 'betweenRound'
  | 'matchOver'

export type GladiatorState = {
  id: GladiatorId
  name: string
  team: TeamId
  accent: string
  /** Exact tabletop position; automated movement still uses axial hexes. */
  tabletopPosition?: { x: number; z: number }
  position: HexCoord
  red: number
  black: number
  blue: number
  stamina: number
  staminaMax: number
  health: number
  healthMax: number
  weaponId: string
  offhandWeaponId?: string | null
  focus?: number
  focusMax?: number
  masteries?: readonly string[]
  armorPool?: readonly { color: import('../data').DieColor; count: number }[]
  reactions?: readonly string[]
  /** Declared before attack selection; consumed by the next enemy attack, even on a miss. */
  perfectGuard?: boolean
  /** Locked tactics card. Null until that gladiator readies one. Its printed number is initiative. */
  tacticId: string | null
  /** False while that card is face down. True after initiative is revealed. */
  tacticRevealed: boolean
  defeated: boolean
}

export type InitiativeRoll = {
  gladiatorId: GladiatorId
  team: TeamId
  tacticId: string
  value: number
}

export type LogEntry = {
  id: number
  text: string
}

export type FocusChange = {
  gladiatorId: GladiatorId
  reason: 'attacking' | 'defending' | 'ability' | 'ability-cost'
  abilityId?: string
  before: number
  after: number
  delta: number
  requestedDelta: number
}

export type FocusEvent = {
  /** Stable per attack and boundary so consumers can ignore repeated snapshots. */
  id: string
  attackId: number
  timing: 'reveal' | 'resolution'
  changes: FocusChange[]
}

export type CombatResult = {
  focusChanges?: FocusChange[]
  perfectGuard?: boolean
  preventedDamage?: number
  armorRolls?: RolledFace[]
  totalProtection?: number
  abilityId?: string
  abilityName?: string
  attackerId: string
  defenderId: string
  attackerName: string
  defenderName: string
  weaponName: string
  rolls: RolledFace[]
  totalDamage: number
  criticals: number
  precision: number
  poise: number
  defenderHealthBefore: number
  defenderHealthAfter: number
  defeated: boolean
}

export type PlaytestState = PlaytestSettings

export type DiceTrayEvent =
  | {
      id: number
      kind: 'initiative'
      groups: { label: string; color: 'blue'; values: number[] }[]
    }
  | {
      id: number
      kind: 'combat'
      focusChanges?: FocusChange[]
      totalDamage: number
      criticals: number
      precision: number
      poise: number
      groups: {
        label: string
        color: import('../data').DieColor
        symbols: RolledFace['symbol'][]
        damages: number[]
      }[]
    }

export type GameState = {
  /** Hotseat order preserved from the opening draft. */
  seatOrder?: TeamId[]
  /** Equipment originates from the five kept opening cards, not a practice preset. */
  drafted?: boolean
  /** Independent acknowledgements for the current setup handoff. */
  phaseReady?: TeamId[]
  focusEvent?: FocusEvent | null
  /** Both players choose independently; the attack is revealed only when both are ready. */
  attackDeclaration?: { id: number; attackerId: string; defenderId: string; defenderReady: boolean;
    attackChoice?: { abilityId: string; trayPose?: import('./combatTrayGlide').LinkedTrayPlace }
  } | null
  /** Shared last-used positions for each pair of physical combat trays. */
  linkedTrayPlaces?: Record<string, import('./combatTrayGlide').LinkedTrayPlace>
  pendingAttack?: {
    id: number
    attackerId: GladiatorId
    defenderId: GladiatorId
    additionalDefenderIds?: GladiatorId[]
    additionalResults?: CombatResult[]
    abilityId: string
    pool: readonly import('../data').DicePoolEntry[]
    rolls?: RolledFace[]
    resolved?: boolean
    exchange?: import('./combatExchange').CombatExchange
  } | null
  gladiators: GladiatorState[]
  selectedId: GladiatorId | null
  phase: Phase
  /** Teams that locked their gate-edge placement this deployment. */
  deploymentConfirmed: TeamId[]
  round: number
  initiativeRolls: InitiativeRoll[] | null
  initiativeWinner: TeamId | null
  actingFirst: TeamId | null
  actingTeam: TeamId | null
  activatedIds: GladiatorId[]
  activeGladiatorId: GladiatorId | null
  hasMoved: boolean
  hasAttacked: boolean
  lastCombat: CombatResult | null
  winner: TeamId | null
  playtest: PlaytestState
  diceEvent: DiceTrayEvent | null
  nextDiceEventId: number
  log: LogEntry[]
  nextLogId: number
}

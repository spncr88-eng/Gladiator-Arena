import type {
  HexCoord,
  PlaytestSettings,
  TeamId,
} from '../data'
import type { RolledFace } from './diceRoll'

export type GladiatorId = string

export type Phase =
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

export type CombatResult = {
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
      totalDamage: number
      criticals: number
      precision: number
      poise: number
      groups: {
        label: string
        color: 'red' | 'blue'
        symbols: RolledFace['symbol'][]
        damages: number[]
      }[]
    }

export type GameState = {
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

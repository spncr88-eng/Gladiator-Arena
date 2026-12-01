export { createRng, type Rng } from './rng'
export type {
  GameState,
  GladiatorId,
  GladiatorState,
  Phase,
  InitiativeRoll,
  LogEntry,
  CombatResult,
  PlaytestState,
  DiceTrayEvent,
} from './types'
export {
  createInitialState,
  createMatchRng,
  selectGladiator,
  getSelectedGladiator,
} from './state'
export { legalMoves, movementAllowance, isLegalMove } from './movement'
export { applyIntent, type Intent, type IntentResult } from './intents'
export {
  hexKey,
  hexEquals,
  hexDistance,
  hexNeighbors,
  inArena,
  hexesInRadius,
} from './hex'
export {
  compareTeamInitiative,
  resolveInitiative,
  otherTeam,
} from './initiative'
export {
  canActivate,
  canMove,
  canAttack,
  attackTargets,
  isAttackTarget,
  eligibleActivators,
  isActivated,
  checkWinner,
} from './queries'
export { resolveWeaponAttack, formatCombatResult } from './combat'
export {
  rollCustomDie,
  rollDicePool,
  playtestPool,
  weaponAttackPool,
  totalDamage,
  summarizeRolls,
  type RolledFace,
  type RollSummary,
} from './diceRoll'
export {
  createAbilitySession,
  applyReroll,
  applyLock,
  applyCommit,
  applyWild,
  applySpecialPlaceholder,
  isGreenAbilityFace,
  type AbilitySession,
} from './greenAbilities'
export {
  canSacrificeAttribute,
  legalSacrificeAttributes,
  applySacrifice,
} from './wounds'

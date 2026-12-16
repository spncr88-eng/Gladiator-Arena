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
  clampPlayerCount,
  rosterForMatch,
  createInitialState,
  createDeploymentState,
  createChooseTacticState,
  createMatchRng,
  selectGladiator,
  getSelectedGladiator,
} from './state'
export {
  deploymentHexes,
  deploymentSide,
  isDeploymentHex,
  seatedTeams,
  standardGateHexes,
  legalDeploymentHexes,
  canConfirmDeployment,
  deploymentHighlights,
  deploymentHighlightColor,
  isTeamDeploymentConfirmed,
  teamGladiatorsInZone,
  allDeploymentsConfirmed,
} from './deployment'
export { legalMoves, movePath, movePreviewPath, movementAllowance, isLegalMove } from './movement'
export { traceMovePreviewPath, validatedMoveTrail } from './tracedMovement'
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
  resolveTacticInitiative,
  otherTeam,
  tacticSelections,
  type TacticSelection,
} from './initiative'
export {
  canActivate,
  canMove,
  canAttack,
  attackTargets,
  attackTargetsAt,
  isAttackTarget,
  eligibleActivators,
  isActivated,
  checkWinner,
} from './queries'
export { attackPool, resolveWeaponAttack, formatCombatResult } from './combat'
export {
  rollCustomDie,
  rollDicePool,
  playtestPool,
  playtestArmorPool,
  playtestAllPool,
  weaponAttackPool,
  totalDamage,
  totalProtection,
  partitionRolls,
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
  createBlueAbilitySession,
  applyRecover,
  applyPrecision,
  applyKick,
  applySand,
  applyInstinctPlaceholder,
  resolveKickPlan,
  filterArmorPoolAfterSand,
  isBlueAbilityFace,
  PLAYTEST_DEFENSIVE_ABILITIES,
  type BlueAbilitySession,
  type KickPlan,
} from './blueAbilities'
export {
  absorbDamage,
  totalArmorProtection,
  canCancelOrForceRerollAttackDie,
  type ArmorAbsorbResult,
  type ActiveDefenseKind,
} from './armorResolve'
export {
  canSacrificeAttribute,
  legalSacrificeAttributes,
  applySacrifice,
} from './wounds'

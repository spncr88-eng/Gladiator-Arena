import { randomBytes } from 'node:crypto'
import { applyCombatCommand, type CombatCommand } from '../../rules/combatExchange'
import { createRng } from '../../rules/rng'
import type { GameState } from '../../rules/types'
import { weaponAttackState, attackResourceSheets } from '../weaponAttackAdapter'
import type { TableSheets } from '../scene/tableCharacterSheets'
import type { CardPlacement } from '../scene/tabletopEquipment'
import type { ArenaMiniatures } from '../scene/ArenaMiniaturePicker'
import { besideFightersTrayPlace } from '../scene/linkedTrayPlacement'

export function advance(state: GameState, now: number) {
  if (!state.pendingAttack?.exchange) return { ok: false, error: 'No combat is pending.' }
  return applyCombatCommand(state, { type: 'advance', attackId: state.pendingAttack!.id }, null, now, createRng())
}
export function command(state: GameState, sheets: TableSheets, cards: CardPlacement[], miniatures: ArenaMiniatures | undefined, action: CombatCommand, seat: number, now: number) {
  if (['commit', 'choose-attack', 'perfect-guard', 'target', 'pass-guard', 'cancel-target'].includes(action.type)) {
    const liveSheets = Object.fromEntries(Object.entries(sheets).map(([team, sheet]) => [team, { ...sheet, gladiator: miniatures?.[team as keyof ArenaMiniatures] ?? sheet.gladiator }])) as TableSheets
    state = weaponAttackState(state, liveSheets, cards)
  }
  if (action.type === 'commit' || action.type === 'choose-attack') {
    const trayPose = besideFightersTrayPlace(state, action.attackerId, action.defenderId)
    if (!trayPose) return { ok: false as const, error: 'Move a gladiator to make room for the combat trays.' }
    action = { ...action, trayPose }
  }
  const result = applyCombatCommand(state, action, seat === 0 ? 'D' : 'A', now, createRng(randomBytes(4).readUInt32LE()))
  if (!result.ok) return result
  if (!['move-trays', 'release-trays', 'toggle-tray-lift'].includes(action.type)) {
    for (const fighter of result.state.gladiators) sheets = attackResourceSheets(sheets, result.state, fighter.id)
  }
  return { ...result, sheets }
}

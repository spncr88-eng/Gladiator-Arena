import type { GameState } from '../rules'
import { DEFAULT_FOCUS_MAX } from '../rules/weaponAttacks'
import { FOCUS_CONFIG } from '../data/focus'
import { equipmentDice, type CardPlacement } from './scene/tabletopEquipment'
import type { TableSheets } from './scene/tableCharacterSheets'
import { characterSheet, staminaFromComponents } from './scene/playerBoardLab/characterSheet'
import { BY_ID } from './scene/playerBoardLab/componentCatalog'

/** Read actual equipped cards, including drag/equip changes, and existing sheet counters. */
export function weaponAttackState(state: GameState, sheets: TableSheets, cards: readonly CardPlacement[]): GameState {
  return { ...state, gladiators: state.gladiators.map(g => {
    if (!(g.team in sheets)) return g
    const settings = sheets[g.team as keyof TableSheets], sheet = characterSheet(settings)
    const equipped = cards.filter(card => card.player === g.team)
    const active = equipped.filter(card => card.slot && card.slot !== 'loose').map(card => BY_ID[card.component]).filter(Boolean)
    const stamina = state.drafted ? staminaFromComponents(sheet.character, active, [], settings.staminaSpent) : sheet.stamina
    return { ...g, name: sheet.character.title,
      weaponId: equipped.find(card => card.slot === 'weapon')?.component ?? '',
      offhandWeaponId: equipped.find(card => card.slot === 'shield')?.component ?? null,
      stamina: stamina.current, staminaMax: stamina.max,
      focus: settings.focusAvailable, focusMax: g.focusMax ?? DEFAULT_FOCUS_MAX,
      masteries: state.drafted ? active.map(card => card.id).filter(id => id.startsWith('training-')) : settings.training,
      armorPool: equipmentDice(cards.filter(card => card.slot && card.slot !== 'loose'), g.team as keyof TableSheets).filter(d => d.track === 'defense').map(d => ({ color: ({ iron: 'silver', steel: 'gold' } as Record<string,string>)[d.color] as import('../data').DieColor || d.color as import('../data').DieColor, count: 1 })),
      reactions: equipped.filter(card => card.slot?.startsWith('reaction-')).map(card => card.component),
    }
  }) }
}

export function attackResourceSheets(sheets: TableSheets, state: GameState, attackerId: string): TableSheets {
  const attacker = state.gladiators.find(g => g.id === attackerId)
  if (!attacker || !(attacker.team in sheets)) return sheets
  const team = attacker.team as keyof TableSheets
  return { ...sheets, [team]: { ...sheets[team], staminaSpent: attacker.staminaMax - attacker.stamina, focusAvailable: attacker.focus ?? 0 } }
}

export function resetAttackResources(sheets: TableSheets, focus: number = FOCUS_CONFIG.matchStart): TableSheets {
  return Object.fromEntries(Object.entries(sheets).map(([team, settings]) =>
    [team, { ...settings, staminaSpent: 0, focusAvailable: focus }])) as TableSheets
}

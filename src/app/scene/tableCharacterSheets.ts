import { defaults, sanitizeSettings, type Settings } from './playerBoardLab/layout'
import { CHARACTER_MAT_PLACEMENTS, type MatPlayer } from './characterMatLayout'
import type { ArenaMiniatures } from './ArenaMiniaturePicker'
import { characterSheet } from './playerBoardLab/characterSheet'
import type { ResourceCounts } from './resourceCubeLayout'
export type TableSheets = Record<MatPlayer, Settings>
export function tableSheets(input: unknown = {}): TableSheets {
  const saved = input && typeof input === 'object' ? input as Partial<TableSheets> : {}
  return Object.fromEntries(Object.entries(CHARACTER_MAT_PLACEMENTS).map(([player, placement]) => [player,
    sanitizeSettings('hero', { ...defaults('hero'), gladiator: ({ A: 'felix', B: 'cassius', C: 'livia', D: 'varro' } as const)[player as MatPlayer], ...saved[player as MatPlayer], theme: placement.accent }),
  ])) as TableSheets
}
export function selectedTableSheets(sheets: TableSheets, miniatures?: ArenaMiniatures): TableSheets {
  if (!miniatures) return sheets
  return {
    ...sheets,
    A: { ...sheets.A, gladiator: miniatures.A },
    B: { ...sheets.B, gladiator: miniatures.B },
    C: { ...sheets.C, gladiator: miniatures.C },
    D: { ...sheets.D, gladiator: miniatures.D },
  }
}
export function tableResourceCounts(sheets: TableSheets): ResourceCounts {
  return Object.fromEntries(Object.entries(sheets).map(([player, settings]) => [player, { stamina: characterSheet(settings).stamina.current, focus: settings.focusAvailable }])) as ResourceCounts
}

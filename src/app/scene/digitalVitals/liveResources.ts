import type { GladiatorState } from '../../../rules'
import type { Resources } from './resource'
import type { Settings } from '../playerBoardLab/layout'
import { characterSheet } from '../playerBoardLab/characterSheet'
import { HEALTH_DEFAULTS } from '../../../data'
import { FOCUS_CONFIG } from '../../../data/focus'

/** Focus uses the existing character-sheet counter and configured capacity. */
export function liveResources(gladiator: Pick<GladiatorState, 'health' | 'healthMax' | 'stamina' | 'staminaMax' | 'focusMax'> | undefined, focus: number): Resources {
  return {
    health: { current: gladiator?.health ?? 0, max: gladiator?.healthMax ?? 0 },
    stamina: { current: gladiator?.stamina ?? 0, max: gladiator?.staminaMax ?? 0 },
    focus: { current: focus, max: gladiator?.focusMax ?? FOCUS_CONFIG.maximum },
  }
}

/** Every visible board starts full, even when that seat is outside the current match. */
export function boardResources(gladiator: GladiatorState | undefined, settings: Settings): Resources {
  const stamina = characterSheet(settings).stamina
  return {
    health: { current: gladiator?.health ?? HEALTH_DEFAULTS.start, max: gladiator?.healthMax ?? HEALTH_DEFAULTS.max },
    stamina: { current: stamina.current, max: stamina.max },
    focus: { current: settings.focusAvailable, max: gladiator?.focusMax ?? FOCUS_CONFIG.maximum },
  }
}

import { FOCUS_CONFIG } from './focus'

/** Temporarily shared by arena gladiators for playtesting; character ownership comes later. */
export const PERFECT_GUARD = {
  id: 'perfect-guard',
  name: 'Perfect Guard',
  subtitle: 'Defensive Ultimate',
  description: 'Prevent all damage from the next enemy attack against you.',
  timing: 'Declare before the incoming attack is revealed.',
  range: 0,
  focusCost: FOCUS_CONFIG.costs.perfectGuard,
} as const

import type { TeamId } from '../../data'

/** Presentation identities, independent of team, weapon balance and game rules. */
export const GLADIATOR_MODELS = {
  varro: '/models/gladiators/sword-shield/hero.glb',
  felix: '/models/gladiators/felix/hero.glb',
  talon: '/models/gladiators/talon/hero.glb',
  cassius: '/models/gladiators/cassius/hero.glb',
  titus: '/models/gladiators/titus/hero.glb',
  livia: '/models/gladiators/livia/hero.glb',
  brutus: '/models/gladiators/brutus/hero.glb',
  decimus: '/models/gladiators/decimus/hero.glb',
} as const
export type MiniatureId = keyof typeof GLADIATOR_MODELS

const LEGACY_MODELS = {
  A: '/models/gladiators/axe/hero.glb',
  B: GLADIATOR_MODELS.varro,
} as const

/** Only the two original sculpts need the historical concave-base contact heuristic. */
export function usesLegacyGrounding(url: string) {
  return url === LEGACY_MODELS.A || url === LEGACY_MODELS.B
}

export function miniatureId(value: string): MiniatureId | undefined {
  const key = value.trim().toLowerCase()
  return Object.hasOwn(GLADIATOR_MODELS, key) ? key as MiniatureId : undefined
}

/** Optional art-only review overrides never change roster names, stats or weapons. */
export function gladiatorModelUrl(gladiator: { name: string; team: TeamId }, search = '') {
  const override = miniatureId(new URLSearchParams(search).get(`miniature${gladiator.team}`) ?? '')
  const id = override ?? miniatureId(gladiator.name)
  return id ? GLADIATOR_MODELS[id] : LEGACY_MODELS[gladiator.team]
}

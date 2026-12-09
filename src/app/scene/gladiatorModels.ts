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

// Fitted to the lower 12% of each shipped GLB, excluding protruding weapons and
// stray rim vertices (95th percentile radius). Selection rings are not colliders.
const BASE_RADII: Record<string, number> = {
  [GLADIATOR_MODELS.varro]: 0.335,
  [GLADIATOR_MODELS.felix]: 0.4,
  [GLADIATOR_MODELS.talon]: 0.33,
  [GLADIATOR_MODELS.cassius]: 0.37,
  [GLADIATOR_MODELS.titus]: 0.43,
  [GLADIATOR_MODELS.livia]: 0.34,
  [GLADIATOR_MODELS.brutus]: 0.37,
  [GLADIATOR_MODELS.decimus]: 0.355,
  '/models/gladiators/axe/hero.glb': 0.39,
}
export const miniatureBaseRadius = (url: string) => BASE_RADII[url] ?? 0.4

const LEGACY_MODELS = {
  A: '/models/gladiators/axe/hero.glb',
  B: GLADIATOR_MODELS.varro,
  C: GLADIATOR_MODELS.livia,
  D: GLADIATOR_MODELS.brutus,
  E: GLADIATOR_MODELS.talon,
  F: GLADIATOR_MODELS.titus,
  G: GLADIATOR_MODELS.decimus,
  H: GLADIATOR_MODELS.varro,
  I: GLADIATOR_MODELS.felix,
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

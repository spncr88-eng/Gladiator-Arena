const MODEL_FRONT_IDS = [
  'varro',
  'felix',
  'talon',
  'cassius',
  'titus',
  'livia',
  'brutus',
  'decimus',
] as const

type MiniatureId = (typeof MODEL_FRONT_IDS)[number]

const STORAGE_KEY = 'arena-model-front-yaw-v1'

/**
 * Radians added so each sculpt's face matches the game's forward.
 * At yaw 0 the game looks along world +Z. These values are what a lineup
 * lock writes once a sculpt has been turned to face that direction.
 */
export const MODEL_FRONT_YAW: Record<MiniatureId, number> = {
  varro: -0.3491, // -20°
  felix: 0, // 0°
  talon: 0.2618, // 15°
  cassius: 0.8727, // 50°
  titus: -0.3491, // -20°
  livia: 0, // 0°
  brutus: 0.0873, // 5°
  decimus: 0.0873, // 5°
}

export function parseModelFrontYaw(value: unknown): Record<MiniatureId, number> | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  const next = {} as Record<MiniatureId, number>
  for (const id of MODEL_FRONT_IDS) {
    const yaw = record[id]
    if (typeof yaw !== 'number' || !Number.isFinite(yaw)) return null
    next[id] = yaw
  }
  return next
}

/** Saved fronts, with this browser's lock winning over the file. */
export function readModelFronts(): Record<MiniatureId, number> {
  const yaw = { ...MODEL_FRONT_YAW }
  if (typeof localStorage === 'undefined') return yaw
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return yaw
    return parseModelFrontYaw(JSON.parse(raw)) ?? yaw
  } catch {
    return yaw
  }
}

export function storeModelFronts(yaw: Record<MiniatureId, number>) {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(yaw))
}

export function modelFrontYaw(id: MiniatureId | undefined): number {
  if (!id) return 0
  return readModelFronts()[id] ?? 0
}

/** Replace only the yaw table so a lock does not rewrite the rest of this file. */
export function replaceModelFrontSource(source: string, yaw: Record<MiniatureId, number>): string {
  const lines = MODEL_FRONT_IDS.map((id) => {
    const radians = Math.round(yaw[id] * 10000) / 10000
    const degrees = Math.round((yaw[id] * 180) / Math.PI)
    return `  ${id}: ${radians}, // ${degrees}°`
  })
  const table = `export const MODEL_FRONT_YAW: Record<MiniatureId, number> = {\n${lines.join('\n')}\n}`
  const next = source.replace(
    /export const MODEL_FRONT_YAW: Record<MiniatureId, number> = \{[\s\S]*?\n\}/,
    table,
  )
  if (next === source) throw new Error('model front table was not found')
  return next
}

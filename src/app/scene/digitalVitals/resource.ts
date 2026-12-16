export const RESOURCE_IDS = ['health', 'stamina', 'focus'] as const
export type ResourceId = typeof RESOURCE_IDS[number]
export type Resource = { current: number; max: number }
export type Resources = Record<ResourceId, Resource>
export type FocusColor = 'purple' | 'blue'

// Only invalid input is normalized. Fractional resources are supported.
export function normalizeResource({ current, max }: Resource): Resource {
  const capacity = Number.isFinite(max) ? Math.max(0, max) : 0
  return { max: capacity, current: Number.isFinite(current) ? Math.max(0, Math.min(capacity, current)) : 0 }
}
export function resourceFraction(value: Resource): number {
  const { current, max } = normalizeResource(value)
  return max > 0 ? current / max : 0
}
export function formatValue(value: number): string {
  return String(value)
}
export const REFERENCE_STATE: Resources = {
  health: { current: 7, max: 10 }, stamina: { current: 4, max: 6 }, focus: { current: 3, max: 8 },
}

// In board coordinates: the resource area below the gladiator card.
// Keep the reference's aspect ratio, rather than stretching the artwork.
export const SCREEN_RECT = { x: -4.65, z: 1.78, width: 2.76, depth: 2.76 * 952 / 1120 }

export function transitionFraction(from: number, to: number, elapsed: number, duration = 360): number {
  const t = Math.max(0, Math.min(1, elapsed / duration))
  return from + (to - from) * (t * t * (3 - 2 * t))
}

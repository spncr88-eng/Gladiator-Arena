/**
 * Gladiator floor-glow colors. Matches playable `DEPLOYMENT_ZONE.colors`
 * (the aura around each gladiator hex), teams A–I.
 * Kept here so the tray preview can use them before this lane syncs that data.
 */
export const GLADIATOR_GLOW_COLORS = [
  { id: 'A', name: 'Red', hex: '#c4392b' },
  { id: 'B', name: 'Blue', hex: '#0034ff' },
  { id: 'C', name: 'Yellow', hex: '#ffc400' },
  { id: 'D', name: 'Green', hex: '#12c24e' },
  { id: 'E', name: 'Orange', hex: '#ff6a00' },
  { id: 'F', name: 'Purple', hex: '#b44dff' },
  { id: 'G', name: 'Cyan', hex: '#00d4ff' },
  { id: 'H', name: 'Pink', hex: '#ff4d9a' },
  { id: 'I', name: 'White', hex: '#f4f4f4' },
] as const

export type GladiatorGlowId = (typeof GLADIATOR_GLOW_COLORS)[number]['id']

const BY_ID = Object.fromEntries(
  GLADIATOR_GLOW_COLORS.map((color) => [color.id, color.hex]),
) as Record<GladiatorGlowId, string>

export function glowHexForGladiator(id: GladiatorGlowId): string {
  return BY_ID[id]
}

import * as THREE from 'three'
import { ARENA_CONFIG } from '../../data'
import { TILE_METRICS, tileSurfaceY } from './beveledHexGeometry'

/**
 * Approved board-overlay look (December 2026).
 * Change numbers here — do not restyle overlays in place for a new ability.
 * Conventions: `docs/hex-overlay-conventions.md`
 */

export function hexOverlaySurfaceY(): number {
  return tileSurfaceY(ARENA_CONFIG.hexSize, TILE_METRICS)
}

export function hexOverlayY(lift: number): number {
  return hexOverlaySurfaceY() + lift
}

/** Height above the stone top. Zone wash sits on the surface; marks sit highest. */
export const HEX_OVERLAY_LIFT = {
  zone: 0,
  fill: 0.008,
  bleed: 0.01,
  aura: 0.011,
  glow: 0.014,
  perimeterSoft: 0.015,
  rim: 0.018,
  perimeterCore: 0.019,
  path: 0.02,
  /** Halo sits this far below the path core, same vertices. */
  pathHaloBelow: 0.003,
  mark: 0.032,
  markHaloBelow: 0.004,
} as const

export type HexOverlayVisual = 'idle' | 'hover' | 'occupied'

export type HexOverlayGlowStroke = {
  scale: number
  width: number
  opacity: number
}

export type HexOverlayStyle = {
  fill: number
  rimWidth: number
  rimOpacity: number
  outerGlow: HexOverlayGlowStroke[]
  bleed: { inner: number; peak: number } | null
}

/** Original red/blue deploy neon. Reuse for ability / AoE areas (`look: 'zone'`). */
export const HEX_ZONE_STYLE: Record<HexOverlayVisual, HexOverlayStyle> = {
  idle: {
    fill: 0.12,
    rimWidth: 0,
    rimOpacity: 0,
    outerGlow: [],
    bleed: null,
  },
  hover: {
    fill: 0.14,
    rimWidth: 2.4,
    rimOpacity: 1,
    outerGlow: [
      { scale: 1.008, width: 3.6, opacity: 0.38 },
      { scale: 1.02, width: 5.8, opacity: 0.18 },
      { scale: 1.036, width: 8.5, opacity: 0.07 },
      { scale: 1.05, width: 11, opacity: 0.03 },
    ],
    bleed: { inner: 0.9, peak: 0.12 },
  },
  occupied: {
    fill: 0.16,
    rimWidth: 3.0,
    rimOpacity: 1,
    outerGlow: [
      { scale: 1.01, width: 4.2, opacity: 0.48 },
      { scale: 1.024, width: 6.8, opacity: 0.26 },
      { scale: 1.042, width: 10, opacity: 0.12 },
      { scale: 1.06, width: 14, opacity: 0.05 },
    ],
    bleed: { inner: 0.84, peak: 0.2 },
  },
}

export const HEX_ZONE_OUTLINE = {
  coreWidth: 2.8,
  coreOpacity: 0.92,
  saturate: 1.2,
  darken: 0.88,
  glow: [
    { width: 4.6, opacity: 0.22 },
    { width: 7.2, opacity: 0.1 },
  ] as { width: number; opacity: number }[],
}

export const HEX_ZONE_MESH = {
  fillScale: 0.985,
  bleedOuterScale: 0.995,
  auraRadius: 1.36,
  auraRenderOrder: 2,
} as const

export const HEX_PATH_OVERLAY = {
  stepColor: '#f4f1ea',
  destinationColor: '#ffffff',
  glowColor: '#ffffff',
  stepWidth: 2,
  stepOpacity: 0.74,
  destinationWidth: 2.8,
  destinationOpacity: 1,
  hitRadius: 0.92,
  glow: [
    { width: 8, opacity: 0.07 },
    { width: 4.4, opacity: 0.13 },
  ] as const,
  destinationGlow: [
    { width: 11, opacity: 0.11 },
    { width: 6.2, opacity: 0.2 },
    { width: 3.6, opacity: 0.28 },
  ] as const,
}

export const HEX_TARGET_MARK = {
  white: '#ffffff',
  /** Hotter than gladiator crimson `#c4392b` so the ticks read first. */
  standoutRed: '#ff2a16',
  cornerScale: 1.06,
  reach: 0.24,
  breathSpeed: 1.6,
  coreWidth: 2.4,
  coreOpacity: 1,
  halo: [
    { width: 10, opacity: 0.2 },
    { width: 5.5, opacity: 0.32 },
  ] as const,
  breathOpacity: { min: 0.45, span: 0.55 },
  breathWidth: { min: 0.78, span: 0.06 },
} as const

/**
 * Extra strength so a team color reads on the warm stone.
 * Check order is load-bearing (pink/orange stay on the red boost, not purple).
 */
export function highlightPresence(color: string): { glow: number; fill: number } {
  const c = new THREE.Color(color)
  if (c.b > 0.7 && c.b > c.r * 2 && c.b > c.g) return { glow: 1.4, fill: 1.7 }
  if (c.r > 0.75 && c.g > 0.55 && c.b < 0.3) return { glow: 1.25, fill: 1.4 }
  if (c.g > 0.45 && c.g > c.r && c.g > c.b) return { glow: 1.2, fill: 1.35 }
  if (c.r > 0.55 && c.r > c.g * 1.4 && c.r > c.b * 1.4) return { glow: 1.2, fill: 1.35 }
  if (c.r > 0.45 && c.b > 0.7 && c.g < 0.45 && c.b > c.r) return { glow: 1.35, fill: 1.55 }
  if (c.r > 0.9 && c.g > 0.9 && c.b > 0.9) return { glow: 1.2, fill: 1.35 }
  return { glow: 1, fill: 1 }
}

export function perimeterTeamColor(color: string): string {
  const c = new THREE.Color(color)
  const hsl = { h: 0, s: 0, l: 0 }
  c.getHSL(hsl)
  c.setHSL(
    hsl.h,
    Math.min(1, hsl.s * HEX_ZONE_OUTLINE.saturate),
    Math.max(0.08, hsl.l * HEX_ZONE_OUTLINE.darken),
  )
  return `#${c.getHexString()}`
}

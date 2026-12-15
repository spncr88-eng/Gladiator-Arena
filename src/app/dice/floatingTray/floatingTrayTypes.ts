import { FLOATING_TRAY_WIDTH, FLOATING_TRAY_DEPTH } from '../../../data/tabletopDimensions'

/**
 * Adjustable visual + interior contract for the floating dice tray.
 * Independent of combat rules — Gameplay can read interior bounds later.
 */

export type FloatingTrayParams = {
  /** Outer width (X), including walls. */
  width: number
  /** Outer depth (Z), including walls. */
  depth: number
  /** Inner wall height above the rolling floor. */
  wallHeight: number
  /** Wall thickness (outer − inner). */
  wallThickness: number
  /** 45° corner cut length on the outer silhouette. */
  cornerChamfer: number
  /** Bevel size on wall top edges. */
  bevelSize: number
  /** Floor slab thickness. */
  floorThickness: number
  /** Charcoal body color. */
  bodyColor: string
  /** Recessed rolling surface color (keep mid-dark so black dice still read). */
  floorColor: string
  bodyRoughness: number
  bodyMetalness: number
  floorRoughness: number
  /** Neon rim / underglow color (player/team). */
  glowColor: string
  /** Upper + lower rim emissive strength. */
  glowIntensity: number
  /** Soft under-light strength (float cue). */
  underglowIntensity: number
  /** How high the tray sits above the preview ground plane. */
  floatHeight: number
  /** Rim strip cross-section scale. */
  rimSize: number
}

export const DEFAULT_FLOATING_TRAY: FloatingTrayParams = {
  width: FLOATING_TRAY_WIDTH,
  depth: FLOATING_TRAY_DEPTH,
  wallHeight: 0.42,
  wallThickness: 0.22,
  cornerChamfer: 0.38,
  bevelSize: 0.045,
  floorThickness: 0.08,
  bodyColor: '#1a1c20',
  floorColor: '#2a2e34',
  bodyRoughness: 0.55,
  bodyMetalness: 0.42,
  floorRoughness: 0.88,
  glowColor: '#0034ff',
  glowIntensity: 1.15,
  underglowIntensity: 0.85,
  floatHeight: 0.55,
  rimSize: 0.035,
}

/** Clear interior box Gameplay can use for collision / clamp later. */
export type FloatingTrayInterior = {
  /** Half-width of the open rolling area (inside walls). */
  halfW: number
  /** Half-depth of the open rolling area (inside walls). */
  halfD: number
  /** Local Y of the rolling floor top. */
  floorY: number
  /** Usable wall height above floorY. */
  wallInnerH: number
  wallThickness: number
  cornerChamfer: number
  /** Outer half extents including walls. */
  outerHalfW: number
  outerHalfD: number
}

export function floatingTrayInterior(
  params: Pick<
    FloatingTrayParams,
    'width' | 'depth' | 'wallHeight' | 'wallThickness' | 'cornerChamfer' | 'floorThickness'
  >,
): FloatingTrayInterior {
  const outerHalfW = params.width / 2
  const outerHalfD = params.depth / 2
  const halfW = Math.max(0.2, outerHalfW - params.wallThickness)
  const halfD = Math.max(0.2, outerHalfD - params.wallThickness)
  const innerChamfer = Math.max(
    0,
    Math.min(
      params.cornerChamfer - params.wallThickness * 0.35,
      halfW * 0.45,
      halfD * 0.45,
    ),
  )
  return {
    halfW,
    halfD,
    floorY: params.floorThickness,
    wallInnerH: params.wallHeight,
    wallThickness: params.wallThickness,
    cornerChamfer: innerChamfer,
    outerHalfW,
    outerHalfD,
  }
}

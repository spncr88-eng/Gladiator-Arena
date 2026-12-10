/**
 * Gameplay hex overlays — reuse these instead of drawing new board FX.
 * Tokens: `./hexOverlayTokens.ts`. Guide: `docs/hex-overlay-conventions.md`.
 */
export {
  DeploymentZoneOverlay,
  HexEnergyAura,
  type DeploymentZoneSpec,
} from './DeploymentZoneOverlay'
export { MovePathOverlay } from './MovePathOverlay'
export { AttackTargetMarks, type TargetMarkColor } from './AttackTargetMarks'
export {
  HEX_OVERLAY_LIFT,
  HEX_PATH_OVERLAY,
  HEX_TARGET_MARK,
  HEX_ZONE_MESH,
  HEX_ZONE_OUTLINE,
  HEX_ZONE_STYLE,
  hexOverlaySurfaceY,
  hexOverlayY,
  highlightPresence,
  perimeterTeamColor,
  type HexOverlayStyle,
  type HexOverlayVisual,
} from './hexOverlayTokens'

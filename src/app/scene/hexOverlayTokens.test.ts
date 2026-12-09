import { describe, expect, it } from 'vitest'
import {
  HEX_OVERLAY_LIFT,
  HEX_PATH_OVERLAY,
  HEX_TARGET_MARK,
  HEX_ZONE_MESH,
  HEX_ZONE_OUTLINE,
  HEX_ZONE_STYLE,
  highlightPresence,
} from './hexOverlayTokens'

describe('hex overlay tokens (approved look)', () => {
  it('keeps zone neon, path rings, and mark lifts', () => {
    expect(HEX_ZONE_STYLE.idle.fill).toBe(0.12)
    expect(HEX_ZONE_STYLE.hover.rimWidth).toBe(2.4)
    expect(HEX_ZONE_STYLE.occupied.rimWidth).toBe(3)
    expect(HEX_ZONE_OUTLINE.coreWidth).toBe(2.8)
    expect(HEX_ZONE_MESH.auraRadius).toBe(1.36)
    expect(HEX_OVERLAY_LIFT.path).toBe(0.02)
    expect(HEX_OVERLAY_LIFT.mark).toBe(0.032)
    expect(HEX_PATH_OVERLAY.stepColor).toBe('#f4f1ea')
    expect(HEX_PATH_OVERLAY.destinationColor).toBe('#ffffff')
    expect(HEX_TARGET_MARK.standoutRed).toBe('#ff2a16')
    expect(HEX_TARGET_MARK.white).toBe('#ffffff')
  })

  it('boosts team hues on sandstone in the approved order', () => {
    expect(highlightPresence('#0034ff')).toEqual({ glow: 1.4, fill: 1.7 })
    expect(highlightPresence('#ffc400')).toEqual({ glow: 1.25, fill: 1.4 })
    expect(highlightPresence('#12c24e')).toEqual({ glow: 1.2, fill: 1.35 })
    expect(highlightPresence('#c4392b')).toEqual({ glow: 1.2, fill: 1.35 })
    expect(highlightPresence('#ff6a00')).toEqual({ glow: 1.2, fill: 1.35 })
    expect(highlightPresence('#ff4d9a')).toEqual({ glow: 1.2, fill: 1.35 })
    expect(highlightPresence('#b44dff')).toEqual({ glow: 1.4, fill: 1.7 })
    expect(highlightPresence('#f4f4f4')).toEqual({ glow: 1.2, fill: 1.35 })
    expect(highlightPresence('#00d4ff').glow).toBe(1.4)
  })
})

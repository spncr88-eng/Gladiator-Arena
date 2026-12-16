import type { GladiatorSlide } from './gladiatorSlide'
import { MovePathOverlay } from './MovePathOverlay'
import { passageHighlight } from './movementAnimationTuning'
import type { HexCoord } from '../../data'

/** Read the miniature's playback clock, so delayed loading or slow frames cannot desync the light. */
export function MovementPassageOverlay({ slide, previewHexes }: { slide: GladiatorSlide; previewHexes: readonly HexCoord[] }) {
  return <MovePathOverlay hexes={slide.path.slice(1)} strengthAt={index => {
    const hex = slide.path[index + 1]!
    if (previewHexes.some(preview => preview.q === hex.q && preview.r === hex.r)) return 0
    const playback = slide.playback
    const passed = playback?.passedAt[index + 1]
    return passed === undefined || !playback ? 0
      : passageHighlight(playback.elapsed - passed, index === slide.path.length - 2)
  }} />
}

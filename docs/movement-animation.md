# Movement preview tuning

The daily preview at http://127.0.0.1:5174 uses a grounded slide of the entire miniature and base. Select a fighter in Combat or Movement, hover a destination, then click its path. Try a bend and a straight three-hex route. Escape only deselects.

Hold **Ctrl** at any point to keep the currently highlighted path and extend it by hovering adjacent hexes in order, up to three total steps. With no existing preview, tracing starts at the miniature. Detours stay exactly as drawn even when the destination is adjacent to the starting hex. Hover an earlier hex to erase back to it; blocked cells, gaps, and extra steps leave the trace unchanged. Click while Ctrl is held to commit the trace. Releasing Ctrl immediately restores the ordinary shortest-path preview beneath the pointer. Losing window focus clears tracing. The accepted local animation retains the traced route; movement allowance and activation cost are unchanged.

All visual controls live in [`movementAnimationTuning.ts`](../src/app/scene/movementAnimationTuning.ts):

The active experiment is **Sweeping**: broad curves join at shared hex edges so intermediate centers can be bypassed while every chosen hex is still visited in order. Start and destination remain exactly centered. Curves stay inside the selected hexes. This spreads the turns over more of the move, similar to Spencer's drawn examples.

**The previous movement is preserved as Classic.** Its original small-corner path builder remains in [`movementPathGeometry.ts`](../src/app/scene/movementPathGeometry.ts), and all pre-experiment tuning is saved as `CLASSIC_MOVEMENT_TUNING`. To return to the previous behavior, change only `MOVEMENT_ANIMATION.pathStyle` from `'sweeping'` to `'classic'`. Keep the saved preset intact while tuning the experiment; override values in `MOVEMENT_ANIMATION` instead. No rules, artwork, or other checkout changes need to be reverted.

| Setting | Current value | Purpose |
| --- | --- | --- |
| `pathStyle` | `sweeping` | Active path shape; `classic` restores the previous movement |
| `sweepingCornerRadiusHexes` | 0.5 | Sweeping curves span edge to edge; clamped to keep the curve inside its hex |
| `speedHexesPerSecond` | 2.7 | Cruise speed; a straight three-hex move takes about 1.35 seconds |
| `singleHexSpeedMultiplier` | 0.8 | Slower one-hex moves, about 0.70 seconds; longer routes keep their normal speed |
| `easeSeconds` | 0.24 | More gradual acceleration and braking at the two ends of the whole journey |
| `rotationResponse` | 14 | How quickly facing follows the anticipated heading |
| `rotationRadiansPerSecond` | 3π | Maximum turn speed |
| `arrivalFacingSeconds` | 0.28 | Blend into final facing during the approach; wider final turns begin earlier |
| `turnLookAheadHexes` | 0.12 | Starts the facing turn before the next segment |
| `cornerRadiusHexes` | 0.18 | Saved Classic corner size; capped at 0.24 |
| `previewStrength` | 0.65 | Preview intensity using the existing path rings |
| `passageStrength` | 0.8 | Passing-hex peak intensity |
| `highlightLeadHexes` | 0.65 | Start lighting just before hex entry, 0.65 hex before its center |
| `highlightRiseSeconds` | 0.035 | Soft illumination onset |
| `highlightHoldSeconds` | 0.18 | Intermediate-hex hold |
| `destinationHoldSeconds` | 0.42 | Longer destination hold from entry, lingering after arrival |
| `highlightFadeSeconds` | 0.48 | Smooth fade after the hold |

`GladiatorSlideMotion` samples the selected curve by arc length, preserving cruise speed through bends and landing at the exact final center. Sweeping bends cover slightly less distance, so they can finish slightly faster at the same travel speed. Final facing blends in during the approach and is exact on the arrival frame, without a second turn after stopping. All animation coordinates remain on the XZ plane and do not depend on camera orientation. No camera transforms are applied.

Spencer's December 13 audio trial now uses the supplied `woodmvmt-wood-heavy-object-push-slide-scrape-on-wood-floor-drag-scratchy-rough-deep-movement-10-esm-hygs-c9npqwxhs9.mp3`, copied unchanged to `public/audio/movement/wood-heavy-slide-10.mp3`. [`miniatureSlideSound.ts`](../src/app/scene/miniatureSlideSound.ts) exposes volume (0.36, reduced 20% from 0.45), start offset, response, and release settings. One voice runs through the route at the original pitch; volume follows actual travel speed and fades at arrival, cancellation, or unmount. Movement no longer triggers a set-down impact. Physical deployment drops retain their existing sound, including deployment click-placement.

One-hex moves also use the wood recording again; Spencer reverted the short rock-scrape trial. All move lengths share the same cached clip and movement fade settings.

Spencer removed the stone-grind layer after trying it. Movement now plays only the wood scrape at 0.36 volume; the stone clip is no longer loaded or played.

The rules still commit the move immediately. The scene captures the selected legal preview, animates only accepted moves, and locks additional local movement inputs for that fighter until arrival. Rejected moves and resets release the guard. Existing synchronized game updates remain authoritative; if a client has no local preview, it reconstructs a legal route using the existing pathfinder. Rapid accepted remote updates can queue without teleporting; their passage markers remain associated with the correct route. This does not add a network animation protocol or change movement costs.

The glow reads the miniature's actual playback clock. It reuses `MovePathOverlay` and the approved off-white/white tokens. During travel the interactive preview is hidden; afterward a new preview takes precedence over overlapping fading rings.

Validation covers timing, all neighboring corner orientations staying in the selected hexes, anticipatory turns, precise arrival, rejected/reset moves, duplicate inputs, queued updates, and fade timing. Visual tuning is preview-only until Spencer asks to save it.

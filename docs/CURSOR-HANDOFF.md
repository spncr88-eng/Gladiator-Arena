# Cursor handoff — December 16, 2026

Continue in `C:/GameDevelopment/Gladiator-Arena`, branch `local/play`. Daily preview is http://127.0.0.1:5174. Follow root AGENTS.md; do not switch to an old lane or reset this checkout. Spencer requested saving and backing up the entire current checkout for this handoff.

## Current work

- Chained draft, equipment readiness, deployment readiness, initiation, movement and combat. Each player discards one draft card and keeps five. Both players confirm Begin deployment, then Ready after deployment. Initiation winner chooses first or second; ties use Stamina, then a coin flip. Player switching with 1/2 and phase jump buttons remain available.
- Contextual mirrored combat panels show portraits, live resources, equipped Attack/Armor ratings, and statuses through combat resolution. Current panel size reflects the final requested 20% increase; preserve its margins and styling.
- Removed the old combat instruction banner, top player labels, left tray tuning controls, and click-selected right inspector from ordinary combat.
- Approved card rendering, dice, resource displays, table/tray assets, movement and combat tray work are included in this checkpoint. Preserve the original artwork and shared card rendering standard.
- All damaging attacks use the existing hammer stagger animation after final damage resolves. Zero-damage attacks do not play a hit effect. Multiple damaged defenders animate, including lethal hits.
- All attacks currently use `/audio/combat/metal-hard.mp3` (the user's hard metal hit). The earlier weapon-specific sounds are retained for testing.
- **Test attack sounds**, beside the phase buttons, opens an isolated preview with adjacent Felix/Cassius miniatures, seven sound choices, and **Play attack**. It preserves the current match. Main files: `src/app/ui/AttackSoundTester.tsx`, `AttackSoundScene.tsx`, `src/app/scene/attackSoundPreview.ts`, `attackImpactSound.ts`, and `src/app/useCombatImpact.ts`.

## Known follow-up

- Mastery design and legacy runtime still differ: current component design is 4 Reroll, 2 Focus +1, 1 Lock, 1 Wild; legacy green dice use 2 Reroll, 2 Lock, 2 Commit, 1 Special, 1 Wild. Regular weapon combat does not yet include mastery dice. The user was informed; no request to implement that integration yet.
- Fixed the sound tester immediately closing under React StrictMode: ignore stale close events after the modal reopens. Added a regression test for that lifecycle. Browser verification now confirms opening, visible adjacent gladiators, sound selection, Play attack interaction, closing and reopening. Audio contact timing and animation are covered by tests; system audio recording was unavailable for listening verification.
- Logs for the handoff validation are in ignored `.local-dev/handoff-{tests,build,lint}.log`. Existing lint and bundle-size warnings remain.

Backup destination is `origin/backup/local-play` via `tools/local/push-backup-local-play.ps1`. Remote playtest publishing is separate and was not requested.

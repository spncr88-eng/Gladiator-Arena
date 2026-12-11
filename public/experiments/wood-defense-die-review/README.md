# Wood Defense Die — Review Candidate

**Promoted after explicit approval on December 11, 2026.** This directory preserves the original review files. The current approved record is `../../approved/dice/wood-defense-recessed/manifest.json`. The notes below describe the original unapproved review; they are historical, not its current status.

Open http://127.0.0.1:5200/player-board-lab.html?layout=hero, then **Component library → Dice**. The existing **Wood defense · d8** remains labeled **Current approved**. The adjacent **Wood Defense Die — Review Candidate** has an **Unapproved** badge, an orbitable 3D preview, a GLB download, and an eight-face inspection sheet. **Compare approved and candidate** shows both in 3D side by side.

The candidate GLB lives here as `wood-defense-die-review-candidate.glb`. It is byte-identical to `C:/GameDevelopment/Asset-Studio/publish-preview/shield-d8/outputs/gladiator-arena-shield-d8-recessed.glb` (SHA-256 `5702ee582e397c03619c39919014aa1c4c59e49faf6c759ef26cd4c809501fb0`). This 298 MB high-detail source stays local and is gitignored. To restore it, copy that source to this directory using the candidate filename and verify the recorded hash.

The original geometry, grain, materials, textures, bevels, metal rim, rivets, gold bosses and recessed mounting are preserved. Four alternating major faces have shields and four remain wood; shield faces share no edges. Display-only scaling fits the preview camera. The source model is not edited by the viewer.

The candidate is registered only in `libraryReviewCandidates.ts`, imported by the component library. It is absent from the shared `CATALOG`, `DICE`, `BY_ID`, board inventory and game rules. The current approved `wood` entry, finishes, face table, default selections and daily game remain unchanged. Both versions retain four Block and four Blank outcomes, nominally 50% each. No placement or approval action is provided for the candidate.

The earlier Asset Studio export approval does not approve this candidate for the Master Design Lab collection. Its status here is explicitly **unapproved**. See `manifest.json` and the `reviewCandidates` entry in `public/asset-manifest.json`.

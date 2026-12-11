# Wood Defense Die — Approved

Approved by Spencer on December 11, 2026 with “approve and push changes”, for the Master Design Lab visual collection. Daily-game integration was explicitly excluded from the approval scope.

Open http://127.0.0.1:5200/player-board-lab.html?layout=hero → **Component library → Dice → Wood Defense Die — Approved**. **Compare approved and previous** shows the new model beside the preserved previous version, which is still used in the game. Library and Dice defaults are unchanged.

`wood-defense-die.glb` is byte-identical to the approved recessed export. SHA-256: `5702ee582e397c03619c39919014aa1c4c59e49faf6c759ef26cd4c809501fb0`. All geometry and embedded textures are preserved. Four Block and four Blank faces remain unchanged, with no shared edges between shield faces.

The 298,136,944-byte high-detail GLB stays local and gitignored per repository policy. Restore it by copying `C:/GameDevelopment/Asset-Studio/publish-preview/shield-d8/outputs/gladiator-arena-shield-d8-recessed.glb` to this directory as `wood-defense-die.glb` and verifying the hash. The original experiment GLB also remains at `public/experiments/wood-defense-die-review/wood-defense-die-review-candidate.glb`. Code, approval records and PNG previews are tracked; a fresh Git clone needs this local source restored to show the 3D model.

Approval is recorded in `manifest.json` and `public/asset-manifest.json` under `approvedWoodDefense`. The library-only entry in `libraryReviewCandidates.ts` does not modify the shared dice catalog, game renderer, rules, face tables or board inventory. The previous die and assets remain intact.

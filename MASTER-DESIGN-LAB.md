# Master Design Lab — shared project destination

Spencer designated one Master Design Lab on December 5, 2026. This is the current destination for approved visual assets across ALL chats in this project.

- Canonical folder: C:/Users/spncr/OneDrive/Documents/ChatGPT/Gladiator Arena/Master-Design-Lab
- Branch: codex/master-design-lab
- Home: http://127.0.0.1:5200/master-design-lab.html
- Board and library: http://127.0.0.1:5200/player-board-lab.html?layout=hero
- Start/reopen: run the project-root OPEN-MASTER-DESIGN-LAB.ps1. Port 5200 is reserved for this master; never silently select a different port.
- Read Master-Design-Lab/MASTER-DESIGN-LAB.md before design work. Inspect current files and git status first; other chats share these files.
- Use the master for approved assets, presentation, and review links. Do not call selected-cards, approved-dice-release, or any older checkout the current Design Lab.
- Keep experiments in separate worktrees or the experiments area. Promote only selections explicitly approved by Spencer, preserve the previous files/history, and update the asset inventory. Browser checkbox state is NOT shared approval.
- Preserve gameplay branches and all older worktrees. Do not blindly merge an older visual directory into the master. Coordinate edits to the same files; do not reset/stash another chat's changes.
- The master is the visual collection, not a claim that every component is integrated into gameplay. Follow the existing ownership guide for gameplay changes.
- These destination instructions supersede older preview addresses and source-of-truth paths in child guides, historical docs, and earlier chat messages.

## Initial consolidation

Based on selected-cards commit 2a7fd49. Includes approved dice commit 8d3f896, current weapon-specific Mastery glyphs, newer six portrait reactions, selected cards and helmet backs, wind-ripple sand board, eight roster miniatures, and five approved training cards (Sword v8, Axe v7, Dagger option 2, Blunt option 5, Focus v2). Spear v2 and Endurance v2 remain review candidates.

All original worktrees, generated variants, untracked files and source models remain in their original locations. The public asset-manifest.json records file hashes, and archive-inventory.json records the preserved worktrees. Existing source images are kept even when not selected.

## Updating

Run npm run dev:master here. Use npm test and npm run build after code integration. Refresh asset-manifest.json hashes after an approved asset change. Commit narrowly on codex/master-design-lab and push to the same branch; never force-push. Do not auto-promote the review page's local checkbox selections.

Master board settings use a separate browser storage key; old browser settings remain untouched. Use the same 127.0.0.1:5200 address for a consistent browser origin.

## Conditioning and character stamina

Focus, Strength and Max Stamina are in Conditioning. Focus dice and Strength-granted Power dice use orange; weapon Power dice retain their red finish. Stamina cubes and the rendered gladiator-card stamina badges are yellow. The MAX outline matches the cubes. The character sheet totals explicit character, equipment and training capacity bonuses. Current roster capacity is 4; Max Stamina adds 2. Cost reductions and recovery do not increase maximum stamina. Spending stamina removes cubes but leaves the outlined MAX space at capacity. Character-sheet selections are saved with the lab settings; these controls do not mutate live match state.

## Main-table resource integration
Open the main game at http://127.0.0.1:5200/ (also linked from the master home). Table character sheets now drive each board’s stamina cubes, yellow MAX marker, and available Focus. Each player’s loadout is saved separately from the Design Lab preview. Base stamina is 4; Max Stamina adds 2. Starting Focus remains undecided: the manual counter defaults to zero and is editable; special-move costs are not starting grants. Resource counters are manual tabletop bookkeeping; legacy combat automation remains separate.

## Unified game integration — December 5

Merged play-modes through bbd1015 into the Master baseline 45bf2aa. The current game is http://127.0.0.1:5200/?cam=table. Retains free miniature placement, collision/resistance, Q/E rotation, Z lowering, drag selection and group dice rolls, movable cards and cubes, F flips, active-player equipping/snapping, equipment dice, group-only golden outlines, and optimized drop/sound paths. F uses Single card flip; drops use Card stack set down; right-click equips use Card slide / pick up.

Retains all eleven approved draft-card artworks, upright Mastery glyphs, orange Conditioning dice, yellow stamina badges/cubes/MAX markers, and independent character sheets. Resource count changes preserve existing loose-piece positions. The latest rulebook PDF and editable edition match the project Rulebook files. Training/Gold artwork being approved does not imply a completed automated draft or economy; those mechanics remain separate. The requested five additional Oath-style music tracks were not generated because that chat exhausted its credits; no missing files are represented as integrated.

Reviewed the recent project chats for cards, Master assets/resources, reactions/boards, armor, miniature models, rulebooks, layout styles, asset release review, and music. Old worktrees and their uncommitted files remain preserved. Use the Master for future approved gameplay and design work.

## D8 size comparison
The main game includes a numbered 16 mm face-to-face reference on player A’s board and three same-scale samples beside it. Open /?cam=dice-size. Dimensions are inferred from the existing 41 mm equipment-card convention, not screen pixels: board D8 7.10 mm across opposite faces, roll-box D8 36.30 mm, reference 16 mm (27.71 mm tip-to-tip). Roll-box/player-board linear ratio is 5.11. Reference choice follows the 16 mm convention described by https://www.thediceshoponline.com/pages/faqs and its standard D8 product; manufacturers’ sizing conventions vary. Existing playable dice sizes are unchanged.

## Board row loading and movable dice box
In Board game mode, click Attack, Power, Mastery, Gladiator Dice or Defense on a player board to load that exact visible inventory into the roll box. Rows combine for the same player; reclicking refreshes without duplication; switching players starts their pool. Clear box empties it. Drag the corner hand grip to carry the box and its contained dice; Roll or R on the selected box uses the approved catalog faces and shows results on the dice. The tray grows to fit the selected pool without shrinking the dice. Tokens stay on the boards. Automated experimental combat retains its separate legacy station.

Roll-box controls are physical raised buttons on its wooden edges: Roll, Clear, die-type cycling and Add Die. Dropping checks the full footprint and adds base thickness so the box rests above table or arena tiles, including partial overlap. The text results menu has been removed; read the rolled symbols directly on the dice.

Dice in the tray support individual and rectangle selection. Hold left mouse on the gold hand grip at the corner to move the box; other surfaces allow dice selection. Dice dropped outside detach from the tray, and dice returned inside are carried again. The tray itself is excluded from rectangle selection.


The manual roll box now uses the same 16 mm opposite-face D8 size as the numbered reference (about 44% of the previous roll-box width); the comparison strip reflects this current size. Historical 36.30 mm tray measurements above describe the earlier oversized dice. Dedicated red, black and white rim buttons each add one matching die per click. The general die selector remains available.

Roll-box dice now tumble with a randomized sideways toss and varied bounce height. Landing paths stay inside the tray walls and preserve individual selection and carrying with the box.

Tray dice now have collision footprints that enclose their spinning corners, gentle momentum exchange, wall rebounds and friction. Dropping dice onto each other separates them; picked-up dice remain under pointer control.

## Combat Turn reference
Approved muted-gold Combat Turn v2 is on the main table to the left of each player board, oriented for that player. Cards are thin, transparent outside their rounded borders, movable, and support Alt-hover close-up. Reactions and Defense Dice say Any order; upkeep is separate at end of round. Artwork: public/approved/rules/combat-turn-v2.png. This reference does not change automated combat rules.

## Initiative card hands
Each board has its seven existing Tactics cards laid out to the player's right. Red's set sits beyond the dice-size comparison strip to avoid overlap. Left-click any one of your own Tactics cards to collect the entire seven-card set into a screen hand matching the draft presentation. Use Set cards down to return the whole set to its layout; Selecting a hand card returns the others to the table and carries the chosen card face down under the cursor. Left-click to place it anywhere; Esc cancels. Placed tactics use TabletopPiece for the same dragging, animated F flip, sounds and network pose synchronization as other cards. Hands are independent for each selected player color, and reset on page reload. Alt previews and Hide/Show hand are available. The hand does not disable orbit, pan, zoom or WASD camera movement. This is manual tabletop card handling; no automatic initiative resolution was added.

## Opening draft playtest
The opening setup is now included in the production game at /?setup=draft, linked from Start opening draft on the main table. Two players receive two gladiators and constrained eight-card packs; the AI picks against the local green player. Draft six, pass left, discard the remaining two, then select two of the six picks to discard. Four cards remain face up at normal equipment size. Chosen gladiators occupy their board slots and matching movable 3D miniatures appear in front. Right-click applies equipment, training, conditioning and gold; applied non-equipment cards stack beside the board with bonuses retained. Starting stamina, dice, health, gold and shield discount derive from the loadout. Conditional combat abilities remain manual. Reactions begin in their board slots. Click the stacked tactics to view all seven initiative cards; Set cards down returns the stack. The historical starter-deck preview now loads this same implementation.

## Internet multiplayer playtest

Two-player browser rooms are available from **Host online game**. Opening drafts assign green/red seats, keep opponent packs private on the server, wait for both humans, and pass six rounds before each player discards two. The shared manual table synchronizes registered piece positions, flips, equipment assignments, dice inventory/results and initiative hands. Cameras and hand previews stay local. Combat resolution remains manual tabletop play.

**Skip draft (lag / table playtests):** open `/?setup=multiplayer` (alias `/?skipDraft=1`), click **Host online game**, then **Copy invite link**. Both seats land on the shared board immediately without the opening draft. Normal hosting from `/` or `/?setup=draft` still starts the draft.

Run the project-root OPEN-MULTIPLAYER.ps1 for internet play. The Master remains on reserved port 5200. A separate public gateway on loopback 5201 serves the compiled Master build and an in-memory room server; Cloudflare tunnels only that gateway. It never serves Vite source or the working directory. Both players must use the public HTTPS address, then the host clicks Host online game and sends Copy invite link. Local 5200 and public rooms use separate server memory.

Keep the host PC awake and connected. The temporary public URL changes when its tunnel restarts. Reloading the same browser tab keeps its seat; closing the tab or clearing session storage can lose the seat. Rooms expire after 24 hours without activity and are lost when the gateway restarts. Use STOP-MULTIPLAYER.ps1 to stop the gateway/tunnel without touching the Master. This is a trusted-friends playtest, not ranked/anti-cheat multiplayer; table pieces remain cooperative.

Validation: production build; HTTP integration tests for duplicate joins, seat limits, authentication, private drafts, concurrent updates and all six draft rounds; two browser tabs completed the draft and retained the red seat after refresh.

Portable multiplayer launch/stop scripts are tracked in tools/multiplayer/. The project-root copies remain convenience launchers.


## Approved wooden Defense die — December 11, 2026

Spencer explicitly approved promotion and GitHub sync with “approve and push changes”. **Wood Defense Die — Approved** is now the current wooden Defense model in the **Master Design Lab visual collection**, under **Component library → Dice**. Select it and choose **Compare approved and previous** to inspect it beside **Wood defense · d8 (Previous approved · In game)**.

The approved model, thumbnail, eight-face sheet and approval record are under `public/approved/dice/wood-defense-recessed/`; `public/asset-manifest.json` records `approvedWoodDefense` and hashes. The 298 MB source GLB stays local and gitignored under the repository's oversized-source policy. Its source location and exact SHA-256 are recorded in the approved README and manifest. Code, records and preview images are tracked. A fresh clone requires restoring the local GLB.

The original experiment under `public/experiments/wood-defense-die-review/` remains intact, with its manifest marked promoted and linked to the approved record. Its old validation describes the earlier unapproved review. The previous die and all existing assets remain preserved.

Approval applies only to the Master Design Lab collection. The shared catalog, board inventory, default selections, game renderer and daily game are unchanged. Four Block and four Blank outcomes (50% each) and all game rules are unchanged. Daily-game integration requires a separate request.


## Black Walnut wood Defense release — December 11, 2026

Spencer approved and requested shipment of the second-from-left finish in the six-die study. **Wood Defense Die — Approved** now uses Black Walnut v1.1 from `public/approved/dice/wood-defense-black-walnut/`: the dark walnut body with the original round buckler and bright bronze center. The color is embedded in the portable GLB. Geometry, mounts, UVs, shield textures, size convention, and four Block/four Blank outcomes remain unchanged.

The original recessed v1.0 folder and procedural wood die remain intact. `public/asset-manifest.json` records the new current selection and previous approved manifest in `approvedWoodDefenseHistory`. The oversized GLB remains local and gitignored, with a restore path, hash, bake recipe and validation in its tracked release folder. This promotes the approved visual asset; it does not change daily-game presentation or rules.

# Approved hero player board

## Current approved ornate board — December 5, 2026

The current lab uses `ornate-approved.png`, the user's selected image, as a runtime texture atlas for the ornate frames, labels, embossed slot art and individual wells. `ornate-empty-deck.png` is a built-in Imagegen edit removing only the interior compartments to create the background plate. The source artwork is retained intact. The exact edit prompt is in `ornate-deck-prompt.txt`.

`ornateBoardArt.tsx` fits the atlas artwork around real openings without using the illustration as a dimension specification. All five equipment cards remain 41 × 56.3 mm; the gladiator is 63 × 88 mm. Openings include 0.06 scene units of clearance. Five dice rows hold ten dice each; stamina and focus each hold ten cubes in two rows of five. Reactions have four small portrait slots. The board remains 12.6 × 8.2 units (approximately 431 × 280 mm at 1.2/41 units per mm).

The actual slab and recess walls retain 3D geometry. Decorative gold carving and inset symbols use the approved painted relief artwork; they are not individually sculpted. Printed artwork uses unlit materials to avoid washing out the approved colors under the scene lights. Contact shading is restrained. Red/blue/green/yellow themes tint the burgundy lining only. The current component library supplies card faces and backs.

## Historical first hero study (superseded dimensions and artwork)

One art-led hero board in the Design Lab, with four colors of recessed fabric. The sculpted deck, tray walls, bronze lips, bevels, cards, dice and cubes are actual 3D geometry. The decorative header and border retain the approved image's texture relief rather than being individually sculpted.

- Five identical portrait equipment cards: 41 × 63 mm. Body arrangement preserved; OFFHAND and MAIN HAND are engraved on the deck.
- Gladiator card: nominal 70 × 120 mm, matching the classic larger Armada tarot format. The existing portrait artwork is contained without stretching while new gladiator artwork is deferred.
- Every dice tray accommodates 10 sample D8s; the starting Attack tray shows 6, including two white dagger dice.
- Stamina and Focus accommodate 10 cubes apiece in two rows of five. Starting, Developed and Full capacity controls demonstrate progression space.
- Reactions have four recessed bays; clicking a card selects its own enlarged image. All cards support Fit, 150% and 200% views.
- Red, blue, green and yellow change only the recessed fabric. No alternate board layouts were created for this milestone.

## Scale

Equipment width is 1.2 scene units, with 1.2/41 units per mm. Board is 15.2 × 10.2 units (approximately 519 × 349 mm at the card convention); the entire lab assembly remains an isolated study. The eventual live-table placement is not changed. Tray floor is Y=0.205 and deck top Y=0.31; card floors are Y=0.25. Card openings have 0.085 units of total clearance. Sample dice diameter is 0.36 units; cubes retain equal XYZ edges of 0.18975 units. This is a digital component concept, not fabrication tooling.

## Sources

- `approved-concept.png`: unchanged copy of the approved top-down hero concept from this chat.
- `limestone-deck.png`: Imagegen edit of the approved concept, removing the printed layout so real recesses can be cut in 3D. Exact prompt in `prompts.txt`.
- `functional-study.png`: Imagegen functional study with revised labels, six Attack dice and expanded resources. It preceded the user's 70 × 120 mm clarification; the implemented geometry is authoritative for sizing.
- `cards/weapons-01.png` through `weapons-04.png`: unchanged copies of the user's December 3, 2026 sheets from Downloads, at 06:53:10 PM-1, 06:53:11 PM-2, 06:53:12 PM-3, and 06:53:13 PM-4. Gladius/Battle Axe, Mace/Dagger, Greatsword/War Hammer, Spear/Trident. Atlas extraction preserves the printed art and text; weapon rules are not connected to the scene.
- Armor, gladiator and reaction faces are samples cropped from the approved concept. Replacing their source art later does not require changing the slot dimensions.
- Existing sandstone edge color/normal maps and colored D8 faces remain reused in place. White dagger dice are appearance samples, with no new gameplay distribution.
- Classic tarot card sizing reference: https://www.maydaygames.com/products/star-wars-armada-card-sleeve-kit (70 × 120 mm nominal).

## Validation

101 tests across 25 files pass, including common equipment proportions, large-card clearance, separate label areas, component capacity and ray tests through all 17 physical recesses. Game build, separate lab build and scoped lab lint pass. Browser review covered all four fabric colors; empty, starting, developed and full capacity; both cameras; changing weapons; on-board card clicks and 200% zoom. `review/` holds actual running-browser captures. Existing Three Clock and large-bundle deprecation/build warnings are outside the lab change.



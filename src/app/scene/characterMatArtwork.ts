/** Source-pixel regions for the supplied stone board. GPU UV crop preserves the PNG. */
export const MAT_ART = {
  path: '/models/props/character-mat/stone-player-board.png',
  width: 1448, height: 1086,
  crop: { x: 18, y: 42, width: 1412, height: 1004 },
  resourceWellWidth: 36,
} as const

// These bounds only gate color selection; original red/gold pixels define the shapes.
export const MAT_FACTION_REGIONS = [
  [145, 66, 297, 207], [1148, 66, 1304, 207], // banners
  [128, 233, 355, 282], // portrait title
  [128, 787, 381, 837], [417, 787, 668, 837], // resources
  [881, 195, 1170, 231], [893, 444, 1173, 476], [881, 589, 1173, 624], // group headings
  [748, 237, 811, 291], [748, 299, 811, 346], [748, 357, 811, 406], // offense emblems
  [748, 636, 811, 689], [747, 774, 811, 852], // defense/reactions emblems
] as const

export const MAT_PALE_GOLD_REGIONS = [
  [160, 79, 282, 170], [1165, 79, 1290, 170],
  [139, 242, 348, 276],
  [144, 795, 373, 831], [432, 795, 657, 831],
  [894, 201, 1158, 225], [903, 447, 1165, 472], [894, 594, 1160, 620],
] as const

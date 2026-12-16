import {
  BLACK_MARTIAL_DISTRIBUTION,
  BLUE_FINESSE_DISTRIBUTION,
  BRONZE_DEFENSE_DISTRIBUTION,
  GREEN_MASTERY_DISTRIBUTION,
  IRON_DEFENSE_DISTRIBUTION,
  RED_DISTRIBUTIONS,
  STEEL_DEFENSE_DISTRIBUTION,
  WOOD_DEFENSE_DISTRIBUTION,
  type DieColor,
  type DieFace,
  type GoldDistributionId,
  type RedDistributionId,
} from './dice'

/** Resolve the 8-face table for a die color. */
export function facesForColor(
  color: DieColor,
  redDistribution: RedDistributionId = 'E',
  _goldDistribution: GoldDistributionId = 'doubleHeavy',
): readonly DieFace[] {
  switch (color) {
    case 'white':
      return Array.from({ length: 8 }, (_, i) => ({ symbol: i < 4 ? 'blank' : 'hit', damage: i < 4 ? 0 : 1 }))
    case 'red':
      return RED_DISTRIBUTIONS[redDistribution]
    case 'blue':
      return BLUE_FINESSE_DISTRIBUTION
    case 'black':
      return BLACK_MARTIAL_DISTRIBUTION
    case 'green':
      return GREEN_MASTERY_DISTRIBUTION
    case 'wood':
      return WOOD_DEFENSE_DISTRIBUTION
    case 'bronze':
      return BRONZE_DEFENSE_DISTRIBUTION
    case 'silver':
      return IRON_DEFENSE_DISTRIBUTION
    case 'gold':
      return STEEL_DEFENSE_DISTRIBUTION
  }
}

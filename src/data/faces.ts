import {
  BLACK_MARTIAL_DISTRIBUTION,
  BLUE_FINESSE_DISTRIBUTION,
  BRONZE_ARMOR_DISTRIBUTION,
  GOLD_DISTRIBUTIONS,
  GREEN_MASTERY_DISTRIBUTION,
  RED_DISTRIBUTIONS,
  SILVER_ARMOR_DISTRIBUTION,
  type DieColor,
  type DieFace,
  type GoldDistributionId,
  type RedDistributionId,
} from './dice'

/** Resolve the 8-face table for a die color. */
export function facesForColor(
  color: DieColor,
  redDistribution: RedDistributionId = 'E',
  goldDistribution: GoldDistributionId = 'doubleHeavy',
): readonly DieFace[] {
  switch (color) {
    case 'red':
      return RED_DISTRIBUTIONS[redDistribution]
    case 'blue':
      return BLUE_FINESSE_DISTRIBUTION
    case 'black':
      return BLACK_MARTIAL_DISTRIBUTION
    case 'green':
      return GREEN_MASTERY_DISTRIBUTION
    case 'bronze':
      return BRONZE_ARMOR_DISTRIBUTION
    case 'silver':
      return SILVER_ARMOR_DISTRIBUTION
    case 'gold':
      return GOLD_DISTRIBUTIONS[goldDistribution]
  }
}

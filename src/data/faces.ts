import {
  BLACK_MARTIAL_DISTRIBUTION,
  BLUE_FINESSE_DISTRIBUTION,
  GREEN_MASTERY_DISTRIBUTION,
  RED_DISTRIBUTIONS,
  type DieColor,
  type DieFace,
  type RedDistributionId,
} from './dice'

/** Resolve the 8-face table for a die color. */
export function facesForColor(
  color: DieColor,
  redDistribution: RedDistributionId = 'E',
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
  }
}

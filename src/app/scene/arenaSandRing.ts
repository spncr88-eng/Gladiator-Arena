/** Circular wall from the perimeter build. Bottoms sit on Y = 0. */
export const WALL_INNER_RADIUS = 7.963080417373641

/**
 * Brown grout under the tile seams. It stops inside the wall, so the wood
 * outside the wall stays the table.
 */
export const SEAM_DISC_RADIUS = WALL_INNER_RADIUS - 0.02

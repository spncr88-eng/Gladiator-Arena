/** Printed starting health is card data, shared by artwork and match setup. */
export const GLADIATOR_CARD_HEALTH: Record<string, number> = {
  varro: 10, felix: 10, decimus: 10, titus: 10,
  cassius: 10, livia: 10, brutus: 10, talon: 10,
}

export function gladiatorCardHealth(id = 'varro'): number {
  const health = GLADIATOR_CARD_HEALTH[id]
  if (health === undefined) throw new Error('Unknown Gladiator card: ' + id)
  return health
}

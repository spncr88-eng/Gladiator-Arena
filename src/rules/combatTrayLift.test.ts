import { expect, it } from 'vitest'
import { combatTrayArrivalReadyAt, combatTrayLiftFraction, combatTrayReturnRiseMs, COMBAT_TRAY_LANDING_MS, COMBAT_TRAY_LIFT_MS, openingCombatTrayLift, toggleCombatTrayLift } from './combatTrayLift'

it('finishes flight and attachment before lowering to a remembered ground position', () => {
  const startedAt = 1000
  const floating = openingCombatTrayLift(false, startedAt)
  const grounded = openingCombatTrayLift(true, startedAt)
  const arrivalComplete = combatTrayArrivalReadyAt(false, startedAt)
  expect(arrivalComplete).toBe(startedAt + 4000)
  // Through flight, attachment and its settle interval, both arrivals have identical height.
  for (const elapsed of [0, 1700, 3204, 3300, 3650, 3800]) {
    expect(combatTrayLiftFraction(grounded, startedAt + elapsed)).toBe(combatTrayLiftFraction(floating, startedAt + elapsed))
  }
  // The lift sound uses this same timestamp, so it cannot start during attachment.
  const loweringAt = startedAt + 3800
  expect(grounded!.at).toBe(loweringAt)
  expect(combatTrayLiftFraction(grounded, loweringAt + 150)).toBeLessThan(1)
  const landingComplete = combatTrayArrivalReadyAt(true, startedAt)
  const manual = toggleCombatTrayLift(undefined, loweringAt)
  expect(combatTrayLiftFraction(grounded, loweringAt + 150)).toBeGreaterThan(combatTrayLiftFraction(manual, loweringAt + 150))
  expect(landingComplete).toBe(loweringAt + COMBAT_TRAY_LANDING_MS)
  expect(combatTrayReturnRiseMs(grounded, landingComplete)).toBe(COMBAT_TRAY_LIFT_MS)
  expect(combatTrayLiftFraction(grounded, landingComplete)).toBe(0)
})

it('lowers and raises from the current height smoothly, including a mid-motion reversal', () => {
  const down = toggleCombatTrayLift(undefined, 1000)
  expect(combatTrayLiftFraction(down, 1000)).toBe(1)
  expect(combatTrayLiftFraction(down, 1000 + COMBAT_TRAY_LIFT_MS)).toBe(0)
  const halfway = combatTrayLiftFraction(down, 1150)
  expect(halfway).toBeGreaterThan(0)
  expect(halfway).toBeLessThan(1)
  const up = toggleCombatTrayLift(down, 1150)
  expect(combatTrayLiftFraction(up, 1150)).toBe(halfway)
  expect(combatTrayLiftFraction(up, 1150 + COMBAT_TRAY_LIFT_MS)).toBe(1)
  expect(combatTrayReturnRiseMs(undefined, 1000)).toBe(0)
  expect(combatTrayReturnRiseMs(down, 1900)).toBe(COMBAT_TRAY_LIFT_MS)
  expect(combatTrayReturnRiseMs(up, 2050)).toBe(0)
})

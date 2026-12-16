import { combatTrayLiftProgress } from '../../rules/combatTrayLift'
import { COMBAT_TRAY_LANDING_MS } from '../../data/combatTiming'
import { ARENA_WALL_TOP, ATTACK_TRAY_WALL_CLEARANCE, combatTrayHomeTiming, combatTrayPathFrame, type TrayFlightPose } from './attackTrayFlight'

export { combatTrayHomeTiming }

/** Blend separation into the flight home, then lower onto the board. */
export function combatTrayReturnFrame(from: TrayFlightPose, home: TrayFlightPose, side: number,
  homeAxis: number, width: number, depth: number, elapsed: number, tileY: number): TrayFlightPose {
  const frame = combatTrayPathFrame(from, home, side, homeAxis, width, depth, elapsed)
  const { landing } = combatTrayHomeTiming(from.yaw, homeAxis)
  const settle = combatTrayLiftProgress((elapsed - landing) * 1000, COMBAT_TRAY_LANDING_MS)
  const cruise = Math.max(from.bodyY, ARENA_WALL_TOP + ATTACK_TRAY_WALL_CLEARANCE - tileY)
  return { ...frame, bodyY: cruise + (home.bodyY - cruise) * settle }
}

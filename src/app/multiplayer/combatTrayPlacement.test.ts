import { expect, it } from 'vitest'
import { createInitialState } from '../../rules/state'
import { linkedTrayPairKey } from '../../rules/combatTrayGlide'
import { command } from './combatServer'
import { tableSheets } from '../scene/tableCharacterSheets'
import { besideFightersTrayPlace } from '../scene/linkedTrayPlacement'
import { combatTrayLiftFraction, combatTrayArrivalReadyAt } from '../../rules/combatTrayLift'

it('places trays beside the fighters on the server regardless of client and saved positions', () => {
  const state = createInitialState(2), [a, b] = state.gladiators
  a.team = 'D'; b.team = 'A'; a.position = { q: 0, r: 0 }; b.position = { q: 1, r: 0 }
  a.tabletopPosition = { x: 0, z: 0 }; b.tabletopPosition = { x: 1.5, z: 0 }
  state.phase = 'activation'; state.activeGladiatorId = a.id; state.playtest.combatPractice = true
  const saved = { x: 9, z: -8, yaw: .4, lowered: true }
  state.linkedTrayPlaces = { [linkedTrayPairKey(state, a.id, b.id)]: saved }
  const action = { type: 'commit' as const, attackerId: a.id, defenderId: b.id, abilityId: 'sword-calculated-strike', trayPose: { x: 0, z: 0, yaw: 0, approachDelayMs: 9999 } }
  const cards = [{ key: 'weapon', player: 'D' as const, component: 'gladius', slot: 'weapon' as const }]
  const clear = command(state, tableSheets(), cards, undefined, action, 0, 1000)
  if (!clear.ok) throw Error(clear.error)
  const first = clear.state.pendingAttack!.exchange!
  const { approachDelayMs = 0, ...landing } = besideFightersTrayPlace(state, a.id, b.id)!
  expect({ ...first.pose, lowered: first.lift?.lowered }).toEqual(landing)
  expect(approachDelayMs).toBeGreaterThan(0)
  expect(first.busyUntil).toBe(combatTrayArrivalReadyAt(true, 1000) + approachDelayMs)
  expect(combatTrayLiftFraction(first.lift, first.busyUntil)).toBe(0)
  // A third miniature now occupies the original landing site.
  state.gladiators.push({ ...b, id: 'other', team: 'C', tabletopPosition: { x: first.pose.x, z: first.pose.z } })
  const blocked = command(state, tableSheets(), cards, undefined, { ...action, trayPose: saved }, 0, 2000)
  if (!blocked.ok) throw Error(blocked.error)
  const second = blocked.state.pendingAttack!.exchange!
  expect(second.pose).not.toEqual(first.pose)
  expect({ ...second.pose, lowered: second.lift?.lowered, approachDelayMs }).toEqual(besideFightersTrayPlace(state, a.id, b.id))
  expect(second.busyUntil).toBe(combatTrayArrivalReadyAt(true, 2000) + approachDelayMs)
  expect(state.linkedTrayPlaces[linkedTrayPairKey(state, a.id, b.id)]).toEqual(saved)
})

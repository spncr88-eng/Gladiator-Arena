import { describe, expect, it } from 'vitest'
import { liveResources } from './liveResources'
import { resourceFraction } from './resource'
import { createInitialState } from '../../../rules'

describe('live board resource display', () => {
  it('follows current health, stamina and maxima without changing the fighter', () => {
    const fighter = { health: 3, healthMax: 8, stamina: 2, staminaMax: 6 }
    const before = {...fighter}
    expect(liveResources(fighter, 7)).toEqual({health:{current:3,max:8},stamina:{current:2,max:6},focus:{current:7,max:10}})
    expect(fighter).toEqual(before)
    expect(resourceFraction(liveResources({...fighter,health:0},0).health)).toBe(0)
    expect(resourceFraction(liveResources({...fighter,stamina:6},0).stamina)).toBe(1)
  })
  it('reads real initial match values, with an empty display for an unseated fighter', () => {
    const fighter = createInitialState().gladiators[0]
    expect(liveResources(fighter,0).health.current).toBe(fighter.health)
    expect(resourceFraction(liveResources(undefined,0).health)).toBe(0)
  })
})

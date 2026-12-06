import { describe, expect, it } from 'vitest'
import { collectTactic, emptyTacticsHands, returnTactics, tacticsCardPosition } from './tacticsHand'
import { CHARACTER_MAT, CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import type { Player } from './tabletopEquipment'
import { TACTICS } from './playerBoardLab/tacticsCards'
describe('initiative hands',()=>{
  it('only collects the current player cards and prevents duplicates',()=>{
    const empty=emptyTacticsHands(),id=TACTICS[0].id
    expect(collectTactic(empty,'A','D',id)).toBe(empty)
    const held=collectTactic(empty,'D','D',id)
    expect(held.D).toEqual(TACTICS.map(c=>c.id));expect(held.A).toEqual([])
    expect(collectTactic(held,'D','D',id)).toBe(held)
    const both=collectTactic(held,'A','A',id)
    const down=returnTactics(both,'D')
    expect(down.D).toEqual([]);expect(down.A).toEqual(TACTICS.map(c=>c.id))
    expect(collectTactic(empty,'D','D','unknown')).toBe(empty)
  })
  it('lays all cards right of every board and inside the tabletop',()=>{
    for(const [player,p] of Object.entries(CHARACTER_MAT_PLACEMENTS))for(let i=0;i<TACTICS.length;i++){
      const [x,z]=tacticsCardPosition(i,player as Player)
      expect(x-.41).toBeGreaterThan(CHARACTER_MAT.width/2)
      for(const dx of [-.41,.41])for(const dz of [-.60,.60]){
        expect(Math.abs(p.x+Math.cos(p.yaw)*(x+dx)+Math.sin(p.yaw)*(z+dz))).toBeLessThan(13)
        expect(Math.abs(p.z-Math.sin(p.yaw)*(x+dx)+Math.cos(p.yaw)*(z+dz))).toBeLessThan(13)
      }
    }
  })
})

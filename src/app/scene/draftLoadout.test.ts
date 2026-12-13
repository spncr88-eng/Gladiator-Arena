import {expect,it} from 'vitest'
import {draftLoadout} from './draftLoadout'
import {EquipmentTable,type CardPlacement} from './tabletopEquipment'
const card=(component:string,slot='loose',key=component):CardPlacement=>({key,component,slot,player:'D'})
it('starts at full character stamina with no bonuses from loose cards',()=>{
 const s=draftLoadout([card('training-max-stamina'),card('cuirass'),card('gladius')],'D')
 expect(s.stamina).toEqual({max:4,current:4});expect(s.health).toBe(10);expect(s.dice).toEqual([])
})
it('counts each equipped physical training card and gold once, and removes unequipped bonuses',()=>{
 const table=new EquipmentTable()
 for(const c of [card('training-max-stamina','loose','one'),card('training-max-stamina','loose','two'),card('gold-2'),card('training-sword'),card('training-focus'),card('training-endurance'),card('training-strength')])table.register(c)
 table.equip('one','D','training-max-stamina:0');table.equip('two','D','training-max-stamina:1')
 for(const id of ['gold-2','training-sword','training-focus','training-endurance','training-strength'])table.equip(id,'D',id+':0')
 table.equip('gold-2','D','gold-2:0')
 const result=draftLoadout(table.snapshot(),'D')
 expect(result.stamina.max).toBe(8);expect(result.gold).toBe(2)
 expect(result.dice.map(d=>d.color)).toEqual(['mastery-sword','concentration','endurance','conditioning-strength'])
 table.equip('one',null,null);expect(draftLoadout(table.snapshot(),'D').stamina.max).toBe(6)
})
it('updates weapon dice, armor health and shield block costs',()=>{
 const s=draftLoadout([card('gladius','weapon'),card('shield','shield'),card('cuirass','cuirass'),card('leather-cap','helmet')],'D')
 expect(s.dice.filter(d=>d.track==='attack')).toHaveLength(3)
 expect(s.dice.filter(d=>d.track==='defense')).toHaveLength(2)
 expect(s.health).toBe(12);expect(s.blockCost).toBe(2)
})

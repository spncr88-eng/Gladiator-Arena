import { expect,it } from 'vitest'
import { EquipmentTable,equipmentDice,compatibleSlots } from './tabletopEquipment'
import { boardSlot } from './tabletopSlots'
it('tracks main-hand and offhand dice independently and removes only the unequipped source',()=>{
 const t=new EquipmentTable();t.register({key:'sword',component:'gladius',player:'C',slot:'weapon'});t.register({key:'dagger',component:'dagger',player:'C',slot:'shield'})
 expect(equipmentDice(t.snapshot(),'C').map(d=>d.color)).toEqual(['black','black','black','white','white'])
 t.equip('sword',null,null);expect(equipmentDice(t.snapshot(),'C').map(d=>d.color)).toEqual(['white','white'])
 t.equip('sword','C','weapon');t.equip('sword','C','weapon');expect(equipmentDice(t.snapshot(),'C')).toHaveLength(5)
})
it('moves a card between player boards without duplicating its dice and displaces the old card',()=>{
 const t=new EquipmentTable();t.register({key:'red',component:'gladius',player:'A',slot:'weapon'});t.register({key:'green',component:'mace',player:'C',slot:'weapon'})
 expect(t.equip('red','C','weapon')).toEqual(['green'])
 expect(equipmentDice(t.snapshot(),'A')).toHaveLength(0);expect(equipmentDice(t.snapshot(),'C').map(d=>d.color)).toEqual(['black','black','black'])
})
it('clears the offhand for two-handed weapons and prevents two-handed offhand equipment',()=>{
 const t=new EquipmentTable();t.register({key:'axe',component:'axe',player:null,slot:null});t.register({key:'dagger',component:'dagger',player:'C',slot:'shield'})
 expect(t.equip('axe','C','weapon')).toEqual(['dagger']);expect(equipmentDice(t.snapshot(),'C').map(d=>d.track)).toEqual(['attack','attack','power','power'])
 expect(t.equip('axe','C','shield')).toEqual([]);expect(t.snapshot().find(c=>c.key==='axe')?.slot).toBe('weapon')
 expect(t.equip('dagger','C','shield')).toEqual(['axe']);expect(equipmentDice(t.snapshot(),'C')).toHaveLength(2)
})
it('provides matching card and reaction slots and exact green world transforms',()=>{
 expect(compatibleSlots('livia')).toEqual(['gladiator']);expect(compatibleSlots('helmet')).toEqual(['helmet']);expect(compatibleSlots('brace')).toHaveLength(4)
 const slot=boardSlot('C','weapon')!;expect(slot.yaw).toBe(Math.PI);expect(slot.z).toBeLessThan(-10.8)
 expect(boardSlot('C','die:attack:9')).toBeDefined();expect(boardSlot('C','die:attack:10')).toBeUndefined()
})

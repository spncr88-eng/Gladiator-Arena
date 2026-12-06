import { expect,it } from 'vitest'
import { boardTrackDice,loadDiceRow,boxLayout } from './boardDiceInventory'
import { defaults } from './playerBoardLab/layout'
import { createHeroLayout } from './playerBoardLab/heroLayout'
import { equipmentDice } from './tabletopEquipment'
const s=defaults('hero'),track=(id:string)=>createHeroLayout(s).tracks.find(t=>t.id===id)!
it('loads exactly the equipped attack, power and defense marker inventories',()=>{
 const equipped=equipmentDice([{key:'weapon',component:'mace',player:'A',slot:'weapon'},{key:'offhand',component:'dagger',player:'A',slot:'shield'},{key:'armor',component:'helmet',player:'A',slot:'helmet'}],'A')
 expect(boardTrackDice(track('attack'),s,equipped,'A').map(d=>d.color)).toEqual(['black','white','white'])
 expect(boardTrackDice(track('power'),s,equipped,'A').map(d=>d.color)).toEqual(['red','red'])
 expect(boardTrackDice(track('defense'),s,equipped,'A').map(d=>d.color)).toEqual(['bronze'])
})
it('preserves conditioning and weapon-specific Mastery dice',()=>{
 const settings={...s,weapon:'dagger' as const,training:['training-strength','training-focus']}
 expect(boardTrackDice(track('power'),settings,[],'A').map(d=>d.color)).toEqual(['conditioning-strength'])
 expect(boardTrackDice(track('mastery'),settings,[],'A').every(d=>d.color==='mastery-dagger')).toBe(true)
 expect(boardTrackDice(track('gladiator'),settings,[],'A').map(d=>d.color)).toEqual(['endurance','endurance','endurance','concentration'])
})
it('combines distinct rows, refreshes repeats, and switches player without mixing inventories',()=>{
 let pool=loadDiceRow({player:null,rows:{}},'A','attack',['white','black'])
 pool=loadDiceRow(pool,'A','power',['red']);pool=loadDiceRow(pool,'A','attack',['black'])
 expect(Object.values(pool.rows).flat()).toEqual(['black','red'])
 pool=loadDiceRow(pool,'B','defense',['wood'])
 expect(pool).toEqual({player:'B',rows:{defense:['wood']}})
})
it('fits every loaded die inside the box at its original roll-box size',()=>{
 for(const n of [0,1,10,20,50]){const l=boxLayout(n);for(let i=0;i<n;i++){
 expect(Math.abs((i%l.columns-(l.columns-1)/2)*.92)+.42).toBeLessThan(l.halfW-.22)
 expect(Math.abs((Math.floor(i/l.columns)-(l.rows-1)/2)*.92)+.42).toBeLessThan(l.halfD-.22)
 }}
})

it('does not load decorative dice for an unpopulated sheet',()=>{expect(boardTrackDice(track('mastery'),{...s,populated:false},[],'A')).toEqual([])})

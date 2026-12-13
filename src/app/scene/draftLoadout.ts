import { gladiatorCardHealth } from '../../data/gladiatorCardHealth'
import {equipmentDice, type CardPlacement, type Player} from './tabletopEquipment'
/** Opening inventory: only equipped cards grant bonuses; each physical copy counts once. */
export function draftLoadout(cards:readonly CardPlacement[],player:Player,baseStamina=4,gladiatorId='varro'){
 const active=cards.filter(c=>c.player===player&&c.slot&&c.slot!=='loose')
 const count=(id:string)=>active.filter(c=>c.component===id).length
 const dice=equipmentDice(active,player)
 for(const c of active){
  const family=c.component.replace('training-','')
  const track=['sword','axe','dagger','blunt','spear'].includes(family)?'mastery':family==='strength'?'power':['focus','endurance'].includes(family)?'gladiator':null
  if(track)dice.push({key:c.key+':bonus',track,color:track==='mastery'?'mastery-'+family:family==='strength'?'conditioning-strength':family==='focus'?'concentration':'endurance'})
 }
 const max=baseStamina+2*count('training-max-stamina')
 return {stamina:{max,current:max},dice,health:gladiatorCardHealth(gladiatorId)+count('leather-cap')+count('cuirass'),gold:count('gold-1')+2*count('gold-2'),blockCost:Math.max(0,3-count('shield')-count('bronze-shield')),active}
}

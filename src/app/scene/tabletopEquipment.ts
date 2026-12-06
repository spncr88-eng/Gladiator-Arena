export type Player = 'A'|'B'|'C'|'D'
export const PLAYER_COLORS = { A:'red', B:'blue', C:'yellow', D:'green' } as const
export type PlayerColor = typeof PLAYER_COLORS[Player]
export function playerForColor(color: string): Player { return (Object.keys(PLAYER_COLORS) as Player[]).find(p=>PLAYER_COLORS[p]===color) ?? 'D' }
export type CardPlacement = {key:string;component:string;player:Player|null;slot:string|null}
export const WEAPON_DICE: Record<string,{main:string[];off?:string[]}> = {
  gladius:{main:['black','black','black'],off:['black']},
  mace:{main:['black','red','red'],off:['red']},dagger:{main:['white','white','white','white'],off:['white','white']},
  axe:{main:['black','black','red','red']},greatsword:{main:['black','black','black','black']},
  'war-hammer':{main:['red','red','red']},spear:{main:['black','black','red']},trident:{main:['black','black','black']},
}
export function compatibleSlots(component:string):string[] {
  if(component.startsWith('training-')||['gold-1','gold-2'].includes(component))return [component+':0',component+':1']
  if(component.startsWith('tactic-'))return ['tactic']
  if(WEAPON_DICE[component])return WEAPON_DICE[component].off?['weapon','shield']:['weapon']
  if(['shield','bronze-shield'].includes(component))return ['shield']
  if(['helmet','leather-cap'].includes(component))return ['helmet']
  if(['cuirass','greaves'].includes(component))return [component]
  if(['varro','felix','decimus','titus','cassius','livia','brutus','talon'].includes(component))return ['gladiator']
  if(['dodge-1','dodge-2','block','heavy-block','brace','counterblow'].includes(component))return ['reaction-0','reaction-1','reaction-2','reaction-3']
  return []
}
export class EquipmentTable {
  private cards:CardPlacement[]=[]
  private listeners=new Set<()=>void>()
  snapshot=()=>this.cards
  subscribe=(fn:()=>void)=>{this.listeners.add(fn);return()=>{this.listeners.delete(fn)}}
  private publish(cards:CardPlacement[]){this.cards=cards;this.listeners.forEach(fn=>fn())}
  register(card:CardPlacement){if(!this.cards.some(c=>c.key===card.key))this.publish([...this.cards,card])}
  restore(card:CardPlacement){this.publish(this.cards.map(c=>c.key===card.key?card:c))}
  remove(key:string){this.publish(this.cards.filter(c=>c.key!==key))}
  equip(key:string,player:Player|null,slot:string|null):string[]{
    const card=this.cards.find(c=>c.key===key)
    if(!card || (slot&&!compatibleSlots(card.component).includes(slot)))return []
    if(card.player===player&&card.slot===slot)return []
    const displaced=this.cards.filter(c=>c.key!==key&&c.player===player&&player!==null&&(
      c.slot===slot || (slot==='weapon'&&!WEAPON_DICE[card.component]?.off&&!!WEAPON_DICE[card.component]&&c.slot==='shield') ||
      (slot==='shield'&&c.slot==='weapon'&&!!WEAPON_DICE[c.component]&&!WEAPON_DICE[c.component].off)
    )).map(c=>c.key)
    this.publish(this.cards.map(c=>c.key===key?{...c,player,slot}:displaced.includes(c.key)?{...c,player:null,slot:null}:c))
    return displaced
  }
}
export function equipmentDice(cards:readonly CardPlacement[],player:Player){
  const result:{key:string;color:string;track:string}[]=[]
  for(const c of cards){
    if(c.player!==player||!c.slot)continue
    const profile=WEAPON_DICE[c.component]
    const dice=profile?(c.slot==='shield'?profile.off??[]:c.slot==='weapon'?profile.main:[]):
      ({helmet:['bronze'],shield:['wood'],'bronze-shield':['bronze'],cuirass:['wood'],greaves:['wood']} as Record<string,string[]>)[c.component]??[]
    dice.forEach((color,i)=>result.push({key:`${c.key}:${color}:${i}`,color,track:profile?(color==='red'?'power':'attack'):'defense'}))
  }
  return result
}

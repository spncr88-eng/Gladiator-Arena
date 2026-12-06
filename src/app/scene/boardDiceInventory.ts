import type { Settings, Track } from './playerBoardLab/layout'
import { shownCount } from './playerBoardLab/heroLayout'
import type { Player } from './tabletopEquipment'
export type BoardDie = {key:string;color:string;track:string}
const pools:Record<string,string[]>={attack:['black','black','black','white','white','red','white','black','red','white'],power:['red'],mastery:['green'],gladiator:['endurance'],defense:['wood','bronze','iron','steel']}
export function masteryForWeapon(weapon:string) {
 return 'mastery-'+(({mace:'blunt','war-hammer':'blunt',axe:'axe',spear:'spear',trident:'spear',dagger:'dagger'} as Record<string,string>)[weapon]??'sword')
}
/** One inventory powers both the board markers and row loading. */
export function boardTrackDice(track:Track,s:Settings,supplied:BoardDie[],player?:Player):BoardDie[] {
 if(!s.populated)return []
 const strength=s.training.includes('training-strength'),focus=s.training.includes('training-focus')
 if(player&&['attack','power','defense'].includes(track.id))return [...supplied.filter(d=>d.track===track.id),...(track.id==='power'&&strength?[{key:'training-strength',color:'conditioning-strength',track:'power'}]:[])].slice(0,10)
 const count=Math.min(10,shownCount(track,s.progression)+((track.id==='gladiator'&&focus)||(track.id==='power'&&strength)?1:0))
 return Array.from({length:count},(_,i)=>({key:track.id+':'+i,track:track.id,color:track.id==='mastery'?masteryForWeapon(s.weapon):track.id==='power'&&strength&&i===count-1?'conditioning-strength':track.id==='gladiator'?(focus&&i===count-1?'concentration':s.blueDie):pools[track.id][i%pools[track.id].length]}))
}
export type LoadedRows={player:Player|null;rows:Record<string,string[]>}
export function loadDiceRow(previous:LoadedRows,player:Player,track:string,ids:string[]):LoadedRows {
 return {player,rows:{...(previous.player===player?previous.rows:{}),[track]:[...ids]}}
}
export function boxLayout(count:number) {
 const columns=Math.max(4,Math.ceil(Math.sqrt(count*1.3))),rows=Math.max(3,Math.ceil(count/columns))
 return {columns,rows,halfW:Math.max(2.15,(columns*.92+.44)/2),halfD:Math.max(1.7,(rows*.92+.44)/2)}
}

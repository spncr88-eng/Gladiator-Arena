import { ARENA_BOARD_SCALE, CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { createHeroLayout, HERO, reactionSlots, diePositions } from './playerBoardLab/heroLayout'
import { TABLE } from './TableSurface'
import type { Player } from './tabletopEquipment'
const layout=createHeroLayout({width:12.6,depth:8.2})
export type PieceSlot={id:string;player:Player;x:number;y:number;z:number;yaw:number;radius:number}
export function boardSlot(player:Player,id:string):PieceSlot|undefined{
  const card=layout.cards.find(c=>c.id===id)
  const reaction=id.startsWith('reaction-')?reactionSlots(layout.reactions)[Number(id.split('-')[1])]:undefined
  const track=layout.tracks.find(t=>id.startsWith(`die:${t.id}:`))
  const die=track?diePositions(track)[Number(id.split(':')[2])]:undefined
  const p=card??reaction??die
  if(!p)return
  const m=CHARACTER_MAT_PLACEMENTS[player],c=Math.cos(m.yaw),s=Math.sin(m.yaw),x=p.x*ARENA_BOARD_SCALE,z=p.z*ARENA_BOARD_SCALE
  return {id,player,x:m.x+c*x+s*z,z:m.z-s*x+c*z,y:TABLE.topY+(die?HERO.trayFloorY:HERO.cardFloorY)*ARENA_BOARD_SCALE,yaw:m.yaw,radius:die?.13:card?.id==='gladiator'?.55:.36}
}

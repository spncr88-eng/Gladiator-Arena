import { ARENA_BOARD_SCALE, CHARACTER_MAT_PLACEMENTS } from './characterMatLayout'
import { blackBoardSlot } from './blackPlayerBoard/layout'
import { TABLE } from './TableSurface'
import type { Player } from './tabletopEquipment'
export type PieceSlot={id:string;player:Player;x:number;y:number;z:number;yaw:number;radius:number}
export function boardSlot(player:Player,id:string):PieceSlot|undefined{
  const passive = /^(training-[\w-]+|gold-[12]):[01]$/.test(id)
  const p=blackBoardSlot(id) ?? (passive ? { x: 8.5, z: 5.5, y: .03 } : undefined)
  const die=id.startsWith('die:')
  if(!p)return
  const m=CHARACTER_MAT_PLACEMENTS[player],c=Math.cos(m.yaw),s=Math.sin(m.yaw),x=p.x*ARENA_BOARD_SCALE,z=p.z*ARENA_BOARD_SCALE
  return {id,player,x:m.x+c*x+s*z,z:m.z-s*x+c*z,y:TABLE.topY+p.y*ARENA_BOARD_SCALE,yaw:m.yaw,radius:die?.13:id==='gladiator'?.55:.36}
}

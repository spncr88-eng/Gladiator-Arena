import {useSharedState} from '../multiplayer/client'
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import type { Player } from './tabletopEquipment'
import { loadDiceRow, type LoadedRows } from './boardDiceInventory'
const DiceBoxContext=createContext<null|{pool:LoadedRows;load:(player:Player,track:string,ids:string[])=>void;clear:()=>void;add:(id:string)=>void}>(null)
export function DiceBoxProvider({children,enabled=true}:{children:ReactNode;enabled?:boolean}) {
 const [pool,setPool]=useSharedState<LoadedRows>('dice-pool',{player:null,rows:{}})
 const load=useCallback((player:Player,track:string,ids:string[])=>setPool(old=>loadDiceRow(old,player,track,ids)),[])
 const add=useCallback((id:string)=>setPool(old=>({...old,player:old.player??'A',rows:{...old.rows,extra:[...(old.rows.extra??[]),id]}})),[])
 const clear=useCallback(()=>setPool({player:null,rows:{}}),[])
 const value=useMemo(()=>({pool,load,clear,add}),[pool,load,clear,add])
 return <DiceBoxContext.Provider value={enabled?value:null}>{children}</DiceBoxContext.Provider>
}
export const useDiceBox=()=>useContext(DiceBoxContext)

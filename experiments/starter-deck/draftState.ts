export interface DraftState<T> {
  choices: T[][]
  gladiators: (T | null)[]
  packs: T[][]
  kept: T[][]
  ready: boolean[]
  discarded: T[][]
  round: number
  complete: boolean
  discardChoices: number[][]
  finalized: boolean[]
}
export type DraftAction = {type:'discard'; player:number; index:number} | {type:'gladiator'; player:number; index:number} | {type:'pick'; player:number; index:number; round:number} | {type:'pass'; round:number}
export function createDraft<T>(choices:T[][], packs:T[][]):DraftState<T> {
  return {choices, packs, gladiators:[null,null], kept:[[],[]], ready:[false,false], discarded:[[],[]], round:1, complete:false, discardChoices:[[],[]], finalized:[false,false]}
}
export function draftReducer<T>(state:DraftState<T>, action:DraftAction):DraftState<T> {
  if(action.type==='discard') {
    const p=action.player
    if(!state.complete || (p!==0&&p!==1) || state.finalized[p] || !state.kept[p][action.index])return state
    const chosen=state.discardChoices[p].includes(action.index)?state.discardChoices[p].filter(i=>i!==action.index):[...state.discardChoices[p],action.index]
    if(chosen.length<2)return {...state,discardChoices:state.discardChoices.map((c,i)=>i===p?chosen:c)}
    return {...state, kept:state.kept.map((c,i)=>i===p?c.filter((_,j)=>!chosen.includes(j)):c), discarded:state.discarded.map((c,i)=>i===p?[...c,...state.kept[p].filter((_,j)=>chosen.includes(j))]:c), discardChoices:state.discardChoices.map((c,i)=>i===p?[]:c), finalized:state.finalized.map((v,i)=>i===p?true:v)}
  }
  if(state.complete) return state
  if(action.type==='pass') {
    if(action.round!==state.round || !state.ready.every(Boolean) || !state.gladiators.every(Boolean)) return state
    if(state.packs.every(pack=>pack.length===2)) return {...state, complete:true, discarded:state.packs, packs:[[],[]]}
    return {...state, packs:[state.packs[1],state.packs[0]], ready:[false,false], round:state.round+1}
  }
  const p=action.player
  if(p!==0&&p!==1) return state
  if(action.type==='gladiator') {
    const card=state.choices[p][action.index]
    if(state.gladiators[p] || !card) return state
    return {...state, gladiators:state.gladiators.map((g,i)=>i===p?card:g), choices:state.choices.map((g,i)=>i===p?[card]:g)}
  }
  const card=state.packs[p][action.index]
  if(action.round!==state.round || !state.gladiators[p] || state.ready[p] || !card) return state
  return {...state, packs:state.packs.map((pack,i)=>i===p?pack.filter((_,j)=>j!==action.index):pack), kept:state.kept.map((pack,i)=>i===p?[...pack,card]:pack), ready:state.ready.map((r,i)=>i===p?true:r)}
}

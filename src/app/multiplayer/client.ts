import { useCallback, useEffect, useState, useSyncExternalStore, type SetStateAction } from 'react'
import type { DraftAction, DraftState } from '../openingDraft/draftState'

type Cell = {revision:number;value:unknown}
type Snapshot = {cells:Record<string,Cell>;seat:number;players:boolean[];draft?:DraftState<any>}
export const roomId = new URLSearchParams(typeof location==='undefined'?'':location.search).get('room')
let credential = '', connected = false, message = 'Connecting…'
let snapshot:Snapshot={cells:{},seat:0,players:[]}
/** Room meta (connection / seat / players / draft) — not per-cell pose traffic. */
const roomListeners=new Set<()=>void>()
let roomVersion=0
/** Per-key React subscribers for non-pose shared state. */
const keyListeners=new Map<string,Set<()=>void>>()
const keyVersion=new Map<string,number>()
let queue=Promise.resolve()
let joining:Promise<void>|undefined
const pendingPoses=new Map<string,unknown>()
let poseWriteQueued=false

const isPoseKey=(key:string)=>key.startsWith('piece:')
const bumpKey=(key:string)=>{keyVersion.set(key,(keyVersion.get(key)??0)+1);keyListeners.get(key)?.forEach(fn=>fn())}
const emitRoom=()=>{roomVersion++;roomListeners.forEach(fn=>fn())}
const subscribeRoom=(fn:()=>void)=>{roomListeners.add(fn);return()=>{roomListeners.delete(fn)}}
const subscribeKey=(key:string,fn:()=>void)=>{
  let set=keyListeners.get(key)
  if(!set)keyListeners.set(key,set=new Set())
  set.add(fn)
  return()=>{set!.delete(fn);if(!set!.size)keyListeners.delete(key)}
}

/**
 * Merge a server snapshot into local state.
 * Unchanged revisions keep prior cell object identity so React memo keeps working.
 * Pose (`piece:`) cells update silently — connectPiece polls readShared; no React emit.
 */
function accept(data:Snapshot){
  const prev=snapshot
  const nextCells:Record<string,Cell>=Object.create(null)
  const changedKeys:string[]=[]
  for(const [key,cell] of Object.entries(data.cells)){
    const prior=prev.cells[key]
    if(prior&&prior.revision===cell.revision)nextCells[key]=prior
    else{nextCells[key]=cell;changedKeys.push(key)}
  }
  for(const key of Object.keys(prev.cells))if(!(key in data.cells))changedKeys.push(key)

  const seatChanged=prev.seat!==data.seat
  const playersChanged=JSON.stringify(prev.players)!==JSON.stringify(data.players)
  const draftChanged=JSON.stringify(prev.draft)!==JSON.stringify(data.draft)
  const wasDisconnected=!connected

  snapshot={cells:nextCells,seat:data.seat,players:data.players,draft:data.draft}
  connected=true
  message='Connected'

  if(wasDisconnected||seatChanged||playersChanged||draftChanged)emitRoom()
  for(const key of changedKeys)if(!isPoseKey(key))bumpKey(key)
}

function schedulePoseFlush(){
  if(poseWriteQueued)return
  poseWriteQueued=true
  queue=queue.then(async()=>{
    try{
      // Hold the coalesce flag for the whole round-trip so Cloudflare RTT cannot
      // pile up one POST per response — pending keys overwrite in the map instead.
      while(pendingPoses.size){
        const poses=Object.fromEntries(pendingPoses)
        pendingPoses.clear()
        await request(`/${roomId}/poses`,{poses})
        for(const [poseKey,poseValue] of Object.entries(poses)){
          const prior=snapshot.cells[poseKey]
          snapshot.cells[poseKey]={revision:(prior?.revision??0)+1,value:poseValue}
        }
      }
    }finally{
      poseWriteQueued=false
      if(pendingPoses.size)schedulePoseFlush()
    }
  }).catch(error=>{poseWriteQueued=false;message=error.message;connected=false;emitRoom();if(pendingPoses.size)schedulePoseFlush()})
}
function queuePose(key:string,value:unknown){
  pendingPoses.set(key,value)
  schedulePoseFlush()
}

const storeKey=()=>`arena-room-${roomId}`
async function request(path:string,body?:unknown) {
  const response=await fetch('/api/rooms'+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(credential?{Authorization:`Bearer ${credential}`}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000)})
  const data=await response.json()
  if(!response.ok&&!(response.status===409&&data.cells))throw new Error(data.error??'Connection failed')
  return {data,conflict:response.status===409}
}

export function roomStatus(){return {active:!!roomId,connected,message,seat:snapshot.seat,players:snapshot.players,draft:snapshot.draft,cells:snapshot.cells}}
export function useRoom(){useSyncExternalStore(subscribeRoom,()=>roomVersion);return roomStatus()}
/** True when the URL asks to skip the opening draft and land on the shared board. */
export function skipOpeningDraft(search=typeof location==='undefined'?'':location.search){
  const params=new URLSearchParams(search)
  return params.get('setup')==='multiplayer'||params.get('skipDraft')==='1'
}
/** Board table URL for playtests — keeps room/deployment flags, forces setup=multiplayer. */
export function boardPlaytestUrl(search=typeof location==='undefined'?'':location.search, extras: Record<string,string>={}){
  const params=new URLSearchParams(search)
  params.set('setup','multiplayer')
  params.delete('skipDraft')
  for(const [key,value] of Object.entries(extras)){
    if(value)params.set(key,value)
    else params.delete(key)
  }
  const query=params.toString()
  return query?`/?${query}`:'/?setup=multiplayer'
}
export async function createRoom(options?:{skipDraft?:boolean}){
  const {data}=await request('',{})
  sessionStorage.setItem(`arena-room-${data.id}`,data.token)
  // Keep ?setup=draft as the normal host path; multiplayer/skipDraft jump straight to the board.
  const skip=options?.skipDraft===true||skipOpeningDraft()
  location.href=skip?`/?setup=multiplayer&room=${data.id}`:`/?setup=draft&room=${data.id}`
}
export function startRoom(){
  if(!roomId)return()=>{}
  let stopped=false,timer:ReturnType<typeof setTimeout>
  const poll=async()=>{
    try{
      joining??=(async()=>{credential=sessionStorage.getItem(storeKey())??Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');sessionStorage.setItem(storeKey(),credential);const {data}=await request(`/${roomId}/join`,{});credential=data.token;sessionStorage.setItem(storeKey(),credential)})()
      try{await joining}catch(error){joining=undefined;throw error}
      // Serialize polling and writes so an older response cannot overwrite a newer one.
      queue=queue.then(async()=>{if(!stopped)accept((await request(`/${roomId}`)).data)}).catch(error=>{connected=false;message=error.message;emitRoom()})
      await queue
    }catch(error){connected=false;message=(error as Error).message;emitRoom()}
    if(!stopped)timer=setTimeout(poll,180)
  }
  void poll();return()=>{stopped=true;clearTimeout(timer)}
}
export function readShared<T>(key:string):T|undefined{return snapshot.cells[key]?.value as T|undefined}
export function writeShared<T>(key:string,update:SetStateAction<T>,fallback:T){
  if(!roomId||!connected)return
  if(isPoseKey(key)&&typeof update!=='function'){queuePose(key,update);return queue}
  queue=queue.then(async()=>{
    for(let attempt=0;attempt<8;attempt++){
      const cell=snapshot.cells[key],old=(cell?.value??fallback) as T
      const value=typeof update==='function'?(update as (v:T)=>T)(old):update
      const {data,conflict}=await request(`/${roomId}/state`,{key,revision:cell?.revision??0,value})
      accept(data);if(!conflict)return
    }
    throw new Error('Table is busy. Try that action again.')
  }).catch(error=>{message=error.message;connected=false;emitRoom()})
  return queue
}
export function sendCombat(command: import('../../rules/combatExchange').CombatCommand): Promise<void> {
  const operation = queue.then(async () => accept((await request(`/${roomId}/combat`, { command })).data))
  queue = operation.catch(error => { message = error.message; emitRoom() })
  return operation
}
export function sendDraft(action:DraftAction|{initial:DraftState<any>}){
  queue=queue.then(async()=>accept((await request(`/${roomId}/draft`,'initial' in action?action:{action})).data)).catch(error=>{message=error.message;emitRoom()})
}
export function useSharedState<T>(key:string,initial:T|(()=>T)):[T,(update:SetStateAction<T>)=>void]{
  const [local,setLocal]=useState(initial)
  const room=useRoom()
  // Subscribe only to this key — pose traffic and other cells do not re-render this hook.
  useSyncExternalStore(fn=>subscribeKey(key,fn),()=>keyVersion.get(key)??0)
  const value=room.active?(readShared<T>(key)??local):local
  useEffect(()=>{if(room.active&&room.connected&&readShared(key)===undefined&&room.seat===0)writeShared(key,v=>v,local)},[key,room.active,room.connected,room.seat,local])
  const set=useCallback((update:SetStateAction<T>)=>{if(roomId)writeShared(key,update,local);else setLocal(update)},[key,local])
  return [value,set]
}

/** Test helpers — not used by the game UI. */
export const __test={
  accept,
  isPoseKey,
  readSnapshot:()=>snapshot,
  reset(){
    snapshot={cells:{},seat:0,players:[]}
    connected=false;message='Connecting…';roomVersion=0;keyVersion.clear()
    pendingPoses.clear();poseWriteQueued=false;queue=Promise.resolve()
  },
  getPoseWriteQueued:()=>poseWriteQueued,
  getPendingPoseCount:()=>pendingPoses.size,
}
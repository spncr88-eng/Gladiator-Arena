import { useCallback, useEffect, useState, useSyncExternalStore, type SetStateAction } from 'react'
import type { DraftAction, DraftState } from '../openingDraft/draftState'

type Cell = {revision:number;value:unknown}
type Snapshot = {cells:Record<string,Cell>;seat:number;players:boolean[];draft?:DraftState<any>}
export const roomId = new URLSearchParams(typeof location==='undefined'?'':location.search).get('room')
let credential = '', connected = false, message = 'Connecting…'
let snapshot:Snapshot={cells:{},seat:0,players:[]}
const listeners=new Set<()=>void>()
let version=0, queue=Promise.resolve()
let joining:Promise<void>|undefined
const pendingPoses=new Map<string,unknown>()
let poseWriteQueued=false
function queuePose(key:string,value:unknown){
  pendingPoses.set(key,value)
  if(poseWriteQueued)return
  poseWriteQueued=true
  queue=queue.then(async()=>{poseWriteQueued=false;const poses=Object.fromEntries(pendingPoses);pendingPoses.clear();accept((await request(`/${roomId}/poses`,{poses})).data)}).catch(error=>{message=error.message;connected=false;emit()})
}
const emit=()=>{version++;listeners.forEach(fn=>fn())}
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}}
const storeKey=()=>`arena-room-${roomId}`
async function request(path:string,body?:unknown) {
  const response=await fetch('/api/rooms'+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(credential?{Authorization:`Bearer ${credential}`}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000)})
  const data=await response.json()
  if(!response.ok&&!(response.status===409&&data.cells))throw new Error(data.error??'Connection failed')
  return {data,conflict:response.status===409}
}
function accept(data:Snapshot){const changed=!connected||JSON.stringify(snapshot)!==JSON.stringify(data);if(changed)snapshot=data;connected=true;message='Connected';if(changed)emit()}
export function roomStatus(){return {active:!!roomId,connected,message,...snapshot}}
export function useRoom(){useSyncExternalStore(subscribe,()=>version);return roomStatus()}
export async function createRoom(){const {data}=await request('',{});sessionStorage.setItem(`arena-room-${data.id}`,data.token);location.href=`/?setup=draft&room=${data.id}`}
export function startRoom(){
  if(!roomId)return()=>{}
  let stopped=false,timer:ReturnType<typeof setTimeout>
  const poll=async()=>{
    try{
      joining??=(async()=>{credential=sessionStorage.getItem(storeKey())??Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');sessionStorage.setItem(storeKey(),credential);const {data}=await request(`/${roomId}/join`,{});credential=data.token;sessionStorage.setItem(storeKey(),credential)})()
      try{await joining}catch(error){joining=undefined;throw error}
      // Serialize polling and writes so an older response cannot overwrite a newer one.
      queue=queue.then(async()=>{if(!stopped)accept((await request(`/${roomId}`)).data)}).catch(error=>{connected=false;message=error.message;emit()})
      await queue
    }catch(error){connected=false;message=(error as Error).message;emit()}
    if(!stopped)timer=setTimeout(poll,180)
  }
  void poll();return()=>{stopped=true;clearTimeout(timer)}
}
export function readShared<T>(key:string):T|undefined{return snapshot.cells[key]?.value as T|undefined}
export function writeShared<T>(key:string,update:SetStateAction<T>,fallback:T){
  if(!roomId||!connected)return
  if(key.startsWith('piece:')&&typeof update!=='function'){queuePose(key,update);return queue}
  queue=queue.then(async()=>{
    for(let attempt=0;attempt<8;attempt++){
      const cell=snapshot.cells[key],old=(cell?.value??fallback) as T
      const value=typeof update==='function'?(update as (v:T)=>T)(old):update
      const {data,conflict}=await request(`/${roomId}/state`,{key,revision:cell?.revision??0,value})
      accept(data);if(!conflict)return
    }
    throw new Error('Table is busy. Try that action again.')
  }).catch(error=>{message=error.message;connected=false;emit()})
  return queue
}
export function sendDraft(action:DraftAction|{initial:DraftState<any>}){
  queue=queue.then(async()=>accept((await request(`/${roomId}/draft`,'initial' in action?action:{action})).data)).catch(error=>{message=error.message;emit()})
}
export function useSharedState<T>(key:string,initial:T|(()=>T)):[T,(update:SetStateAction<T>)=>void]{
  const [local,setLocal]=useState(initial)
  const room=useRoom(),value=room.active?(readShared<T>(key)??local):local
  useEffect(()=>{if(room.active&&room.connected&&readShared(key)===undefined&&room.seat===0)writeShared(key,v=>v,local)},[key,room.active,room.connected,room.seat,local])
  const set=useCallback((update:SetStateAction<T>)=>{if(roomId)writeShared(key,update,local);else setLocal(update)},[key,local])
  return [value,set]
}

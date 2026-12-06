import { afterAll, beforeAll, expect, test } from 'vitest'
import {createServer, type Server} from 'node:http'
import {createRoomHandler} from '../../../tools/multiplayer/rooms'
import {createDraft} from '../openingDraft/draftState'
let server:Server,base:string
beforeAll(async()=>{const handler=createRoomHandler();server=createServer((req,res)=>void handler(req,res,()=>{res.writeHead(404);res.end()}));await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));base=`http://127.0.0.1:${(server.address() as {port:number}).port}/api/rooms`})
afterAll(()=>new Promise<void>(r=>server.close(()=>r())))
async function api(path='',token='',body?:unknown){const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,data:await r.json()}}
test('two seats, idempotent join, authentication, reconnect, and room capacity',async()=>{
 const {data:h}=await api('','',{}),key='a'.repeat(48)
 const [a,b]=await Promise.all([api(`/${h.id}/join`,key,{}),api(`/${h.id}/join`,key,{})])
 expect(a.data.seat).toBe(1);expect(b.data.token).toBe(a.data.token)
 expect((await api(`/${h.id}/join`,'',{})).status).toBe(409)
 expect((await api(`/${h.id}`)).status).toBe(401)
 expect((await api(`/${h.id}`,key)).data.seat).toBe(1)
})
test('concurrent updates reject stale state and retain other pieces',async()=>{
 const {data:h}=await api('','',{})
 const updates=await Promise.all([1,2].map(value=>api(`/${h.id}/state`,h.token,{key:'piece:one',revision:0,value})))
 expect(updates.map(r=>r.status).sort()).toEqual([200,409])
 await api(`/${h.id}/state`,h.token,{key:'piece:two',revision:0,value:3})
 expect(Object.keys((await api(`/${h.id}`,h.token)).data.cells)).toHaveLength(2)
})
test('pose writes acknowledge without returning the full room snapshot',async()=>{
 const {data:h}=await api('','',{})
 await api(`/${h.id}/state`,h.token,{key:'game',revision:0,value:{selectedId:null}})
 const pose={source:'tester',detached:false,p:[1,0,2],q:[0,0,0,1],face:[0,0,0,1],dice:[]}
 const wrote=await api(`/${h.id}/poses`,h.token,{poses:{'piece:card':pose}})
 expect(wrote.status).toBe(200)
 expect(wrote.data).toEqual({ok:true})
 expect(wrote.data.cells).toBeUndefined()
 const room=await api(`/${h.id}`,h.token)
 expect(room.data.cells['piece:card'].value).toEqual(pose)
 expect(room.data.cells.game.value).toEqual({selectedId:null})
})
test('complete human draft, private hands, forged-seat rejection and reconnect',async()=>{
 const {data:h}=await api('','',{}),{data:g}=await api(`/${h.id}/join`,'',{})
 const initial=createDraft([['A','B'],['C','D']],[Array.from({length:8},(_,i)=>`g${i}`),Array.from({length:8},(_,i)=>`r${i}`)])
 await api(`/${h.id}/draft`,h.token,{initial})
 expect((await api(`/${h.id}`,g.token)).data.draft.packs[0]).toEqual([])
 expect((await api(`/${h.id}/draft`,g.token,{action:{type:'gladiator',player:0,index:0}})).status).toBe(403)
 const act=(token:string,action:unknown)=>api(`/${h.id}/draft`,token,{action})
 await act(h.token,{type:'gladiator',player:0,index:0});await act(g.token,{type:'gladiator',player:1,index:1})
 for(let round=1;round<=6;round++)await Promise.all([act(h.token,{type:'pick',player:0,index:0,round}),act(g.token,{type:'pick',player:1,index:0,round})])
 for(const [player,token]of [[0,h.token],[1,g.token]] as const){await act(token,{type:'discard',player,index:0});await act(token,{type:'discard',player,index:1})}
 const result=(await api(`/${h.id}`,g.token)).data.draft
 expect(result.finalized).toEqual([true,true]);expect(result.kept.map((a:unknown[])=>a.length)).toEqual([4,4]);expect(result.gladiators).toEqual(['A','D'])
})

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
 for(const [player,token]of [[0,h.token],[1,g.token]] as const){await act(token,{type:'discard',player,index:0})}
 const result=(await api(`/${h.id}`,g.token)).data.draft
 expect(result.finalized).toEqual([true,true]);expect(result.kept.map((a:unknown[])=>a.length)).toEqual([5,5]);expect(result.gladiators).toEqual(['A','D'])
})

// Exercises the real Node bridge and two HTTP clients, not just a local reducer.
test('queues an attacker choice until the other seat responds, then reveals and charges guard once', async () => {
 const {createInitialState}=await import('../../rules/state')
 const {tableSheets}=await import('../scene/tableCharacterSheets')
 const {data:h}=await api('','',{}),{data:g}=await api(`/${h.id}/join`,'',{})
 const state=createInitialState(2),[a,b]=state.gladiators
 a.team='D';b.team='A';a.position={q:0,r:0};b.position={q:1,r:0}
 state.phase='activation';state.activeGladiatorId=a.id;state.playtest.combatPractice=true
 const sheets=tableSheets();sheets.A.focusAvailable=6;sheets.D.focusAvailable=6
 for(const [key,value] of Object.entries({game:state,sheets,
   'equipment:weapon':{key:'weapon',player:'D',component:'gladius',slot:'weapon'}})) {
   expect((await api(`/${h.id}/state`,h.token,{key,revision:0,value})).status).toBe(200)
 }
 const send=(token:string,command:unknown)=>api(`/${h.id}/combat`,token,{command})
 const choose={type:'choose-attack',attackerId:a.id,defenderId:b.id,abilityId:'sword-calculated-strike'}
 expect((await send(g.token,choose)).status).toBe(400)
 const chosen=await send(h.token,choose)
 expect(chosen.status).toBe(200)
 expect(chosen.data.cells.game.value.pendingAttack).toBeFalsy()
 expect(chosen.data.cells.game.value.attackDeclaration.attackChoice.abilityId).toBe('sword-calculated-strike')
 expect(chosen.data.cells.sheets.value.A.focusAvailable).toBe(6)
 expect((await send(h.token,choose)).status).toBe(400)
 const guarded=await send(g.token,{type:'perfect-guard',gladiatorId:b.id})
 expect(guarded.status).toBe(200)
 expect(guarded.data.cells.game.value.pendingAttack).toMatchObject({abilityId:'sword-calculated-strike',exchange:{stage:'preparing'}})
 expect(guarded.data.cells.sheets.value.A.focusAvailable).toBe(1)
 expect(guarded.data.cells.sheets.value.D.staminaSpent).toBe(0)
 expect((await send(g.token,{type:'perfect-guard',gladiatorId:b.id})).status).toBe(400)
 expect((await api(`/${h.id}`,h.token)).data.cells.sheets.value.A.focusAvailable).toBe(1)
})

test('shared combat enforces seats, snapshots equipment, rejects duplicates and resolves atomically', async () => {
 const {createInitialState}=await import('../../rules/state')
 const {tableSheets}=await import('../scene/tableCharacterSheets')
 const {vi}=await import('vitest')
 let time=100000
 const now=vi.spyOn(Date,'now').mockImplementation(()=>time)
 try {
 const {data:h}=await api('','',{}),{data:g}=await api(`/${h.id}/join`,'',{})
 const state=createInitialState(2),[a,b]=state.gladiators
 a.team='D';b.team='A';a.position={q:0,r:0};b.position={q:1,r:0};b.health=20
 state.phase='activation';state.activeGladiatorId=a.id;state.playtest.combatPractice=true
 for(const [key,value] of Object.entries({game:state,sheets:tableSheets(),
   'equipment:weapon':{key:'weapon',player:'D',component:'gladius',slot:'weapon'},
   'equipment:armor':{key:'armor',player:'A',component:'helmet',slot:'helmet'},
   'equipment:reaction':{key:'reaction',player:'A',component:'dodge-1',slot:'reaction-0'}})) {
   expect((await api(`/${h.id}/state`,h.token,{key,revision:0,value})).status).toBe(200)
 }
 const send=(token:string,command:unknown)=>api(`/${h.id}/combat`,token,{command})
 const commit={type:'commit',attackerId:a.id,defenderId:b.id,abilityId:'sword-calculated-strike'}
 expect((await send(g.token,commit)).status).toBe(400)
 const committed=await Promise.all([send(h.token,commit),send(h.token,commit)])
 expect(committed.map(r=>r.status).sort()).toEqual([200,400])
 const game=committed.find(r=>r.status===200)!.data.cells.game.value
 const attackId=game.pendingAttack.id
 expect(game.gladiators[0].stamina).toBe(4)
 expect(game.pendingAttack.exchange.armorDice).toHaveLength(1)
 expect((await api(`/${h.id}/state`,h.token,{key:'game',revision:2,value:state})).status).toBe(403)
 time=game.pendingAttack.exchange.busyUntil+1
 await api(`/${h.id}`,h.token)
 expect((await send(g.token,{type:'roll-attack',attackId})).status).toBe(400)
 const rolled=await send(h.token,{type:'roll-attack',attackId})
 expect(rolled.status).toBe(200)
 expect((await api(`/${h.id}`,g.token)).data.cells.game.value).toEqual(rolled.data.cells.game.value)
 expect((await send(h.token,{type:'roll-attack',attackId})).status).toBe(400)
 time+=2000
 expect((await send(h.token,{type:'roll-armor',attackId})).status).toBe(400)
 expect((await send(g.token,{type:'finish-defense',attackId})).status).toBe(400)
 await send(g.token,{type:'begin-dodge',attackId})
 const dieId=rolled.data.cells.game.value.pendingAttack.exchange.attackDice[0].id
 const rerolls=await Promise.all([send(g.token,{type:'select-die',attackId,dieId}),send(g.token,{type:'select-die',attackId,dieId})])
 expect(rerolls.map(r=>r.status).sort()).toEqual([200,400])
 time+=2000
 expect((await send(g.token,{type:'roll-armor',attackId})).status).toBe(200)
 time+=2000
 const final=await send(g.token,{type:'finish-defense',attackId})
 expect(final.status).toBe(200)
 expect(final.data.cells.sheets.value.D).toMatchObject({staminaSpent:1,focusAvailable:2})
 expect(final.data.cells.sheets.value.A).toMatchObject({staminaSpent:1,focusAvailable:1})
 expect(final.data.cells.game.value.focusEvent.timing).toBe('resolution')
 expect((await send(g.token,{type:'finish-defense',attackId})).status).toBe(400)
 expect((await api(`/${h.id}`,h.token)).data.cells.game.value).toEqual(final.data.cells.game.value)
 time=final.data.cells.game.value.pendingAttack.exchange.busyUntil+1
 const returned = (await api(`/${h.id}`,h.token)).data.cells
 expect(returned.game.value.pendingAttack).toBeNull()
 expect(returned.sheets.value.D.focusAvailable).toBe(2)
 expect(returned.sheets.value.A.focusAvailable).toBe(1)
 } finally { now.mockRestore() }
})

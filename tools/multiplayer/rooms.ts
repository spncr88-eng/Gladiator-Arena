import { loadCombatService } from './combatBridge.ts'
import { randomBytes } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { draftReducer, type DraftState, type DraftAction } from '../../src/app/openingDraft/draftState.ts'

// Lane path-proof: owned by Multiplayer; harmless marker for playtest/live merge flow.
type Cell = { revision: number; value: unknown }
type Member = { token: string; seen: number }
type Room = { members: Member[]; cells: Record<string, Cell>; draft?: DraftState<unknown>; touched: number }
const token = () => randomBytes(24).toString('hex')
export function createRoomHandler(getCombatService = loadCombatService) {
  const rooms = new Map<string, Room>()
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    // Cloudflare quick tunnels sometimes probe with req.url === '//' which throws
    // `new URL('//', base)` (protocol-relative empty host) and would crash Vite.
    let url: URL
    try {
      url = new URL(req.url ?? '/', 'http://localhost')
    } catch {
      return next()
    }
    if (!url.pathname.startsWith('/api/rooms')) return next()
    const send = (status: number, value: unknown) => { res.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(JSON.stringify(value)) }
    // Same-origin requests only; never expose the development filesystem through this API.
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return send(403, {error:'Origin rejected'})
    try {
      let body: any = {}
      if (req.method === 'POST') {
        let raw = ''
        for await (const chunk of req) { raw += chunk; if (raw.length > 2_000_000) return send(413,{error:'Request too large'}) }
        body = JSON.parse(raw || '{}')
      }
      for (const [id, room] of rooms) if (Date.now()-room.touched > 86_400_000) rooms.delete(id)
      if (url.pathname === '/api/rooms' && req.method === 'POST') {
        if (rooms.size >= 100) return send(503,{error:'Room capacity reached'})
        const id = randomBytes(16).toString('hex'), secret = token()
        rooms.set(id,{members:[{token:secret,seen:Date.now()}],cells:Object.create(null),touched:Date.now()})
        return send(201,{id,token:secret,seat:0})
      }
      const [, , , id, action] = url.pathname.split('/')
      const room = rooms.get(id)
      if (!room) return send(404,{error:'Room expired or not found. Ask the host for a new link.'})
      const auth = req.headers.authorization?.replace(/^Bearer /,'')
      let seat = room.members.findIndex(m=>m.token===auth)
      if (action === 'join' && req.method === 'POST') {
        if (seat < 0) {
          if(room.members.length >= 2) return send(409,{error:'This two-player room is full.'})
          seat=room.members.length;room.members.push({token:auth&&/^[a-f0-9]{48}$/.test(auth)?auth:token(),seen:Date.now()})
        }
        return send(200,{id,token:room.members[seat].token,seat})
      }
      if(seat < 0) return send(401,{error:'Join this room first.'})
      room.touched=Date.now();room.members[seat].seen=Date.now()
      const snapshot = () => {
        const draft = room.draft && structuredClone(room.draft)
        if(draft && !draft.finalized.every(Boolean)) {
          const other=1-seat
          draft.packs[other]=[];draft.choices[other]=[];draft.kept[other]=[];draft.discarded[other]=[];draft.discardChoices[other]=[]
        }
        return {cells:room.cells,draft,seat,players:room.members.map(m=>Date.now()-m.seen<15000)}
      }
      const write = (key: string, value: unknown) => { room.cells[key] = { revision: (room.cells[key]?.revision ?? 0) + 1, value } }
      const game = room.cells.game?.value as any
      const exchange = game?.pendingAttack?.exchange
      if (game && exchange && ['preparing', 'returning'].includes(exchange.stage) && Date.now() >= exchange.busyUntil) {
        const service = await getCombatService()
        const advanced = service.advance(room.cells.game.value, Date.now())
        if (advanced.ok) write('game', advanced.state)
      }
      if(req.method==='GET') return send(200,snapshot())
      if(req.method!=='POST') return send(405,{error:'Method not allowed'})
      if(action==='combat') {
        const service = await getCombatService()
        const state = room.cells.game?.value as any
        const sheets = room.cells.sheets?.value as any
        if (!state || !sheets) return send(400, { error: 'The shared table is not ready.' })
        const cards = Object.entries(room.cells).filter(([key]) => key.startsWith('equipment:')).map(([, cell]) => cell.value)
        const result = service.command(state, sheets, cards, room.cells.miniatures?.value, body.command, seat, Date.now())
        if (!result.ok) return send(400, { error: result.error })
        write('game', result.state)
        write('sheets', result.sheets)
      } else if(action==='poses') {
        if ((room.cells.game?.value as any)?.pendingAttack?.exchange) return send(200, { ok: true })
        const entries=Object.entries(body.poses??{})
        if(entries.length>500||entries.some(([key])=>!/^piece:[-\w:.]{1,174}$/.test(key)))return send(400,{error:'Invalid pieces'})
        if(Object.keys(room.cells).length+entries.filter(([key])=>!room.cells[key]).length>5000)return send(413,{error:'Table capacity reached'})
        for(const [key,value]of entries)room.cells[key]={revision:(room.cells[key]?.revision??0)+1,value}
        // Ack only — full room snapshots stay on GET poll / state / draft so drag
        // traffic does not re-serialize every cell on each pose write.
        return send(200,{ok:true})
      } else if(action==='state') {
        const {key,revision,value}=body
        if(typeof key!=='string'||!/^[-\w:.]{1,180}$/.test(key)) return send(400,{error:'Invalid state key'})
        if ((room.cells.game?.value as any)?.pendingAttack?.exchange &&
          (key === 'game' || key === 'sheets' || key === 'miniatures' || key.startsWith('equipment:'))) return send(403, { error: 'Finish the shared combat exchange first.' })
        if (key === 'game' && value?.pendingAttack) return send(403, { error: 'Use a combat command.' })
        const current=room.cells[key]
        if((current?.revision??0)!==revision) return send(409,snapshot())
        if(!current && Object.keys(room.cells).length>=5000) return send(413,{error:'Table capacity reached'})
        room.cells[key]={revision:revision+1,value}
      } else if(action==='draft') {
        if(body.initial && seat===0 && !room.draft) room.draft=body.initial
        else if(room.draft && body.action) {
          const a=body.action as DraftAction
          if(a.type==='pass'||a.player!==seat||!['pick','gladiator','discard'].includes(a.type)) return send(403,{error:'Only play your own hand.'})
          room.draft=draftReducer(room.draft,a)
          if(room.draft.ready.every(Boolean)) room.draft=draftReducer(room.draft,{type:'pass',round:room.draft.round})
        }
      } else return send(404,{error:'Unknown operation'})
      return send(200,snapshot())
    } catch { if(!res.headersSent) send(400,{error:'Invalid request'}) }
  }
}

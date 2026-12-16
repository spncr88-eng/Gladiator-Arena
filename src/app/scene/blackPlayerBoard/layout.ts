import { Euler, Vector3 } from 'three'
import seats from './card-seats.json'
import fit from './tripo-fit.json'
import sockets from './all-sockets-fit.json'
import saved from './saved-layout.json'
import { HERO } from '../playerBoardLab/heroLayout'
import type { BoardLayout, Slot, Track } from '../playerBoardLab/layout'

export const BLACK_BOARD = { width: 18, depth: 9 }
export const BLACK_BOARD_SETTINGS = saved.settings
export const BLACK_BOARD_FIT = fit
export type SeatedSlot = Slot & { y: number }
const ids: Record<string, Slot['id']> = { offhand: 'shield', mainhand: 'weapon' }
function seat(kind: keyof typeof seats.groups, raw: typeof seats.groups.equipment[number]): SeatedSlot {
  const offset = saved.settings.cardPositionsMm[raw.id as keyof typeof saved.settings.cardPositionsMm]
  const point = new Vector3((offset?.horizontal ?? 0) * HERO.unitsPerMm,
    -saved.settings.cardDepthsMm[kind] * HERO.unitsPerMm, -(offset?.vertical ?? 0) * HERO.unitsPerMm)
    .applyEuler(new Euler(...raw.rotation as [number, number, number])).add(new Vector3(...raw.position))
  return { id: kind === 'reaction' ? 'reaction' : ids[raw.id] ?? raw.id as Slot['id'], label: raw.id,
    x: point.x, y: point.y, z: point.z, width: raw.width, depth: raw.depth }
}
export const blackCards = [...seats.groups.equipment.map(raw => seat('equipment', raw)), ...seats.groups.gladiator.map(raw => seat('gladiator', raw))]
export const blackReactions = seats.groups.reaction.map(raw => seat('reaction', raw))
const trackIds = ['attack', 'power', 'mastery', 'gladiator', 'defense']
export function blackDiePositions(track: Pick<Track, 'id'>) {
  const row = trackIds.indexOf(track.id)
  const measured = sockets.sockets.filter(socket => socket.row === row).map(socket => ({
    x: socket.centerXZ[0], z: socket.centerXZ[1], y: socket.mouthY + .01,
  }))
  // The sculpt has seven sockets. Keep the game's full ten-piece inventory:
  // extra markers sit immediately below the row, inside its existing spacing.
  return [...measured, ...measured.slice(0, 3).map(p => ({ ...p, z: p.z + .42, y: .64 }))]
}
export const blackLayout: BoardLayout = {
  cards: blackCards,
  tracks: trackIds.map(id => {
    const row = blackDiePositions({ id }).slice(0, 7)
    return { id, label: id.toUpperCase(), x: (row[0].x + row[6].x) / 2, z: row[0].z,
      width: row[6].x - row[0].x + .7, depth: .72, count: 10, kind: 'dice' }
  }),
  reactions: { x: 4.8, z: 3.1, width: 5.2, depth: .81 },
  slabs: [{ x: 0, z: 0, ...BLACK_BOARD }], titleZ: -4,
}
export function blackBoardSlot(id: string): SeatedSlot | { x: number; y: number; z: number } | undefined {
  if (id.startsWith('reaction-')) return blackReactions[Number(id.split('-')[1])]
  if (id.startsWith('die:')) return blackDiePositions({ id: id.split(':')[1] })[Number(id.split(':')[2])]
  return blackCards.find(card => card.id === id)
}

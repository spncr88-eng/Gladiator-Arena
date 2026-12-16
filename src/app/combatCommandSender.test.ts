import { expect, it, vi } from 'vitest'
import type { CombatCommand } from '../rules/combatExchange'
import { CombatCommandSender } from './combatCommandSender'

it('keeps the final release when pointer traffic outruns a multiplayer response', async () => {
  let complete!: () => void
  const send = vi.fn((_command: CombatCommand) => new Promise<void>(resolve => { complete = resolve }))
  const report = vi.fn(), sender = new CombatCommandSender(send, report)
  const pose = { x: 0, z: 0, yaw: 0 }
  sender.enqueue({ type: 'move-trays', attackId: 1, pose })
  for (let x = 1; x <= 5; x++) sender.enqueue({ type: 'move-trays', attackId: 1, pose: { ...pose, x } })
  const release: CombatCommand = { type: 'release-trays', attackId: 1, pose: { ...pose, x: 6 }, glide: null }
  sender.enqueue(release)
  expect(send).toHaveBeenCalledTimes(1)
  complete(); await Promise.resolve()
  expect(send).toHaveBeenCalledTimes(2)
  expect(send).toHaveBeenLastCalledWith(release)
  complete(); await Promise.resolve()
  expect(report).toHaveBeenLastCalledWith(null)
})

it('preserves move-before-X order, blocks duplicate combat actions and recovers from a failed send', async () => {
  let fail!: (error: Error) => void
  const send = vi.fn((_command: CombatCommand) => new Promise<void>((_resolve, reject) => { fail = reject }))
  const report = vi.fn(), sender = new CombatCommandSender(send, report)
  expect(sender.enqueue({ type: 'roll-attack', attackId: 1 })).toBe(true)
  expect(sender.enqueue({ type: 'roll-attack', attackId: 1 })).toBe(false)
  sender.enqueue({ type: 'move-trays', attackId: 1, pose: { x: 1, z: 0, yaw: 0 } })
  sender.enqueue({ type: 'toggle-tray-lift', attackId: 1 })
  fail(new Error('Connection lost')); await Promise.resolve()
  expect(send).toHaveBeenCalledTimes(1)
  expect(report).toHaveBeenLastCalledWith('Connection lost')
  send.mockResolvedValue(undefined)
  sender.enqueue({ type: 'move-trays', attackId: 1, pose: { x: 2, z: 0, yaw: 0 } })
  sender.enqueue({ type: 'toggle-tray-lift', attackId: 1 })
  await Promise.resolve(); await Promise.resolve()
  expect(send.mock.calls.slice(1).map(([command]) => command.type)).toEqual(['move-trays', 'toggle-tray-lift'])
})

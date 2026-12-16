import type { CombatCommand } from '../rules/combatExchange'

/** Coalesce drag traffic without dropping the final release behind an in-flight move. */
export class CombatCommandSender {
  private busy = false
  private pending: CombatCommand[] = []

  private send: (command: CombatCommand) => Promise<void>
  private report: (error: string | null) => void

  constructor(send: (command: CombatCommand) => Promise<void>, report: (error: string | null) => void) {
    this.send = send; this.report = report
  }

  enqueue(command: CombatCommand): boolean {
    if (this.busy && !['move-trays', 'release-trays', 'toggle-tray-lift'].includes(command.type)) return false
    const last = this.pending.at(-1)
    if ((command.type === 'move-trays' || command.type === 'release-trays')
      && last?.type === 'move-trays' && last.attackId === command.attackId) this.pending.pop()
    this.pending.push(command)
    void this.drain()
    return true
  }

  private async drain() {
    if (this.busy) return
    this.busy = true
    try {
      while (this.pending.length) {
        const command = this.pending.shift()!
        try { await this.send(command); this.report(null) }
        catch (error) { this.pending = []; this.report(error instanceof Error ? error.message : String(error)) }
      }
    } finally { this.busy = false }
  }
}

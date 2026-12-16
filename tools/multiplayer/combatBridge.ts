import { rolldown } from 'rolldown'
import { fileURLToPath } from 'node:url'

// Compile the same browser rules for the Node gateway, without a second rules engine
// or changing the game's existing bundler-style imports. Nothing is written to disk.
type CombatService = {
  advance: (state: any, now: number) => any
  command: (state: any, sheets: any, cards: unknown[], miniatures: unknown, command: unknown, seat: number, now: number) => any
}
let service: Promise<CombatService> | undefined
export function loadCombatService(): Promise<CombatService> {
  return service ??= (async () => {
    const bundle = await rolldown({ input: fileURLToPath(new URL('../../src/app/multiplayer/combatServer.ts', import.meta.url)), platform: 'node', external: [/^node:/] })
    try {
      const result = await bundle.generate({ format: 'esm' })
      const output = result.output.find(chunk => chunk.type === 'chunk')!
      return await import(`data:text/javascript;base64,${Buffer.from(output.code).toString('base64')}`) as CombatService
    } finally { await bundle.close() }
  })()
}

/** @vitest-environment jsdom */
import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); vi.resetModules() })

it('uses the selected MP3 for each drop, including a selection from a refreshed module', async () => {
  const played: string[] = []
  vi.stubGlobal('Audio', class {
    src: string
    constructor(src: string) { this.src = src }
    pause() {}
    load() {}
    play() { played.push(this.src); return Promise.resolve() }
  })
  const player = await import('./dropSound')
  vi.resetModules()
  const selector = await import('./dropSound')
  for (const clip of selector.DROP_SOUNDS) {
    selector.setDropSound(clip.id, 0.7)
    expect(player.playSelectedDropSound()).toBe(true)
    expect(played.at(-1)).toBe(clip.url)
  }
  selector.setDropSound('off', 0.7)
  expect(player.playSelectedDropSound()).toBe(true)
  expect(played).toHaveLength(8)
  selector.setDropSound('original', 0.7)
  expect(player.playSelectedDropSound()).toBe(false)
})

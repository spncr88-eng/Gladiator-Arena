/** @vitest-environment jsdom */
import { afterEach, expect, it, vi } from 'vitest'
import { buttonFromClick, installButtonClickSound, playButtonClickSound } from './buttonClickSound'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

function stubAudio() {
  const started: number[] = []
  class FakeAudioContext {
    state = 'running'
    currentTime = 0
    sampleRate = 8000
    destination = {}
    resume() {
      this.state = 'running'
      return Promise.resolve()
    }
    createBuffer(_channels: number, length: number) {
      const data = new Float32Array(length)
      return { getChannelData: () => data }
    }
    createBufferSource() {
      return {
        buffer: null as unknown,
        connect() {},
        start(time: number) { started.push(time) },
      }
    }
    createBiquadFilter() {
      return { type: 'bandpass', frequency: { value: 0 }, Q: { value: 0 }, connect() {} }
    }
    createGain() {
      return {
        gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
      }
    }
  }
  vi.stubGlobal('AudioContext', FakeAudioContext)
  return started
}

it('finds an enabled button and ignores everything else', () => {
  document.body.innerHTML = '<button id="ok"><span>Go</span></button><button id="off" disabled>No</button><div id="plain">Hi</div>'
  expect(buttonFromClick(document.querySelector('#ok span'))?.id).toBe('ok')
  expect(buttonFromClick(document.querySelector('#off'))).toBeNull()
  expect(buttonFromClick(document.querySelector('#plain'))).toBeNull()
  expect(buttonFromClick(null)).toBeNull()
})

it('ticks once for a button click and stays quiet for other clicks', () => {
  const started = stubAudio()
  document.body.innerHTML = '<button id="ok">Go</button><div id="plain">Hi</div>'
  const remove = installButtonClickSound()
  document.getElementById('plain')!.click()
  expect(started).toHaveLength(0)
  document.getElementById('ok')!.click()
  expect(started).toHaveLength(1)
  installButtonClickSound()
  document.getElementById('ok')!.click()
  expect(started).toHaveLength(2)
  remove()
  document.getElementById('ok')!.click()
  expect(started).toHaveLength(2)
})

it('stays silent when audio is unavailable', () => {
  vi.stubGlobal('AudioContext', class {
    constructor() { throw new Error('no audio') }
  })
  expect(() => playButtonClickSound()).not.toThrow()
})

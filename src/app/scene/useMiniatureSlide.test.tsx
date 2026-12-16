/** @vitest-environment jsdom */
import { useLayoutEffect, useRef } from 'react'
import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Group } from 'three'
import { ARENA_CONFIG, type HexCoord } from '../../data'
import type { GladiatorSlide } from './gladiatorSlide'
import { hexToWorld } from './hexMath'
import { stepFacingYaw } from './gladiatorFacing'
import { useMiniatureSlide } from './useMiniatureSlide'
import { useSmoothYaw, yawDelta, type VisualYawArrival } from './smoothYaw'
import { startMiniatureSlideSound } from './miniatureSlideSound'

vi.mock('./miniatureSlideSound', () => ({
  prepareMiniatureSlideSound: vi.fn(async () => null),
  startMiniatureSlideSound: vi.fn(() => ({ setSpeed: vi.fn(), stop: vi.fn() })),
}))

const frames = new Set<(_: unknown, delta: number) => void>()
vi.mock('@react-three/fiber', () => ({
  useFrame: (fn: (_: unknown, delta: number) => void) => {
    const latest = useRef(fn)
    latest.current = fn
    useLayoutEffect(() => {
      const frame = (_: unknown, delta: number) => latest.current(_, delta)
      frames.add(frame)
      return () => { frames.delete(frame) }
    }, [])
  },
}))
afterEach(() => { cleanup(); frames.clear(); vi.clearAllMocks() })
function tick(count = 1) {
  for (let i = 0; i < count; i++) for (const frame of frames) frame(null, 0.02)
}
const path = [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 1, r: 1 }]
type Input = { slide?: GladiatorSlide; hex: HexCoord; yaw: number; arrival?: VisualYawArrival }
function setup() {
  const facing = { current: new Group() }
  const view = renderHook(({ slide, hex, yaw, arrival }: Input) => {
    const [x, , z] = hexToWorld(hex, ARENA_CONFIG.hexSize)
    const pose = useMiniatureSlide(slide, x, z, 0, yaw, facing)
    useSmoothYaw(facing, yaw, arrival ?? null, pose)
    return pose
  }, { initialProps: { hex: path[0], yaw: 0 } as Input })
  tick()
  return { view, facing }
}

it('finishes the final facing during travel and stays still after arrival', () => {
  const { view, facing } = setup()
  const slide: GladiatorSlide = { token: 1, path, playback: { elapsed: 0, passedAt: [], done: false } }
  const finalYaw = stepFacingYaw(path[1], path[2])
  // Rules update first; the scene publishes its visual route before the next frame.
  view.rerender({ hex: path[2], yaw: finalYaw })
  view.rerender({ hex: path[2], yaw: finalYaw, slide })
  tick()
  expect(view.result.current.current?.x).toBeGreaterThan(0)
  expect(Math.abs(yawDelta(facing.current.rotation.y, stepFacingYaw(path[0], path[1])))).toBeLessThan(Math.abs(stepFacingYaw(path[0], path[1])))
  const attackYaw = finalYaw - 1
  view.rerender({ hex: path[2], yaw: attackYaw, slide, arrival: { land: attackYaw, settle: attackYaw, token: 1 } })
  tick(8)
  expect(view.result.current.current).not.toBeNull()
  expect(Math.abs(yawDelta(facing.current.rotation.y, attackYaw))).toBeGreaterThan(0.5)
  for (let frame = 0; frame < 100 && !slide.playback!.done; frame++) tick()
  expect(slide.playback!.done).toBe(true)
  expect(view.result.current.current?.yaw).toBeCloseTo(attackYaw, 10)
  expect(yawDelta(facing.current.rotation.y, attackYaw)).toBeCloseTo(0)
  const landedYaw = facing.current.rotation.y
  for (let frame = 0; frame < 50; frame++) {
    tick()
    expect(facing.current.rotation.y).toBe(landedYaw)
  }
  expect(view.result.current.current).toBeNull()
  // A genuinely new attack while stationary can still turn the piece normally.
  view.rerender({ hex: path[2], yaw: attackYaw + 1, slide,
    arrival: { land: attackYaw + 1, settle: attackYaw + 1, token: 2 } })
  tick(50)
  expect(yawDelta(facing.current.rotation.y, attackYaw + 1)).toBeCloseTo(0)
})

it('signals completion once, keeps the passage clock fading, and never writes gameplay state', () => {
  const { view } = setup()
  const onComplete = vi.fn()
  const slide: GladiatorSlide = { token: 1, path, playback: { elapsed: 0, passedAt: [], done: false }, onComplete }
  view.rerender({ hex: path[2], yaw: 0, slide })
  tick(50)
  expect(startMiniatureSlideSound).toHaveBeenCalledTimes(1)
  expect(startMiniatureSlideSound).toHaveBeenCalledWith(2)
  const voice = vi.mocked(startMiniatureSlideSound).mock.results[0].value
  expect(voice.setSpeed).toHaveBeenCalled()
  expect(voice.stop).toHaveBeenCalledTimes(1)
  expect(onComplete).toHaveBeenCalledTimes(1)
  expect(slide.playback?.done).toBe(true)
  expect(slide.playback?.passedAt[2]).toBeGreaterThan(slide.playback!.passedAt[1]!)
  const elapsed = slide.playback!.elapsed
  tick(30)
  expect(slide.playback!.elapsed).toBeGreaterThan(elapsed)
  expect(onComplete).toHaveBeenCalledTimes(1)
})

it('stops the scrape on reset and unmount without a drop sound', () => {
  const { view } = setup()
  view.rerender({ hex: path[2], yaw: 0, slide: { token: 1, path } })
  tick(3)
  const first = vi.mocked(startMiniatureSlideSound).mock.results[0].value
  view.rerender({ hex: path[0], yaw: 0 })
  expect(first.stop).toHaveBeenCalledOnce()
  view.rerender({ hex: path[2], yaw: 0, slide: { token: 2, path } })
  tick(3)
  const second = vi.mocked(startMiniatureSlideSound).mock.results[1].value
  view.unmount()
  expect(second.stop).toHaveBeenCalledOnce()
})

it('queues through the rules-first render and cancels the visual pose on reset', () => {
  const { view } = setup()
  const slide = { token: 1, path }
  view.rerender({ hex: path[2], yaw: 0, slide })
  tick(15)
  const before = { ...view.result.current.current! }
  const end = { q: 2, r: 1 }
  view.rerender({ hex: end, yaw: 0, slide })
  expect(view.result.current.current).toEqual(before)
  const queued: GladiatorSlide = { token: 2, path: [path[2], end], playback: { elapsed: 0, passedAt: [], done: false } }
  view.rerender({ hex: end, yaw: 0, slide: queued })
  expect(view.result.current.current).toEqual(before)
  tick(10)
  expect(view.result.current.current).not.toBeNull()
  expect(queued.playback?.passedAt[1]).toBeUndefined()
  tick(70)
  expect(queued.playback?.passedAt[1]).toBeGreaterThan(queued.playback!.passedAt[0]!)
  expect(vi.mocked(startMiniatureSlideSound).mock.calls).toEqual([[2], [1]])
  view.rerender({ hex: path[0], yaw: 0 })
  expect(view.result.current.current).toBeNull()
})

it('uses the short scrape once for a one-hex move', () => {
  const { view } = setup()
  view.rerender({ hex: path[1], yaw: 0, slide: { token: 1, path: path.slice(0, 2) } })
  tick(40)
  expect(startMiniatureSlideSound).toHaveBeenCalledExactlyOnceWith(1)
  expect(vi.mocked(startMiniatureSlideSound).mock.results[0].value.stop).toHaveBeenCalledOnce()
})

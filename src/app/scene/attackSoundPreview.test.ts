// @vitest-environment jsdom
import { Group } from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import { hexDistance } from '../../rules'
import { ATTACK_IMPACT_CLIPS, type AttackImpactClip } from './attackImpactSound'
import { AttackSoundPreview } from './attackSoundPreview'

afterEach(() => vi.restoreAllMocks())

it.each(Object.keys(ATTACK_IMPACT_CLIPS) as AttackImpactClip[])(
  'previews %s at contact with adjacent gladiators and unchanged health', selection => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
    const preview = new AttackSoundPreview()
    const before = structuredClone(preview.fighters)
    const [a, b] = preview.fighters
    expect(hexDistance(a.position, b.position)).toBe(1)
    const node = new Group()
    preview.play(selection)
    for (let frame = 0; frame < 10; frame++) preview.impact.pose(node, a.id, .4, frame / 60)
    expect(node.position.y).toBeGreaterThan(0)
    expect(play).not.toHaveBeenCalled()
    // Browsing another sound during the windup does not change the playing attack.
    preview.prepare(selection === 'standard' ? 'sword' : 'standard')
    for (let frame = 10; frame < 120; frame++) preview.impact.pose(node, a.id, .4, frame / 60)
    expect(play).toHaveBeenCalledTimes(1)
    expect(play.mock.contexts[0]).toMatchObject({ src: expect.stringContaining(ATTACK_IMPACT_CLIPS[selection]) })
    expect(preview.fighters).toEqual(before)
    preview.play(selection)
    preview.stop()
    for (let frame = 120; frame < 240; frame++) preview.impact.pose(node, a.id, .4, frame / 60)
    expect(play).toHaveBeenCalledTimes(1)
    expect(node.position.length()).toBe(0)
  },
)

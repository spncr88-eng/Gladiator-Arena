import { createInitialState } from '../../rules'
import { AttackImpactSound, type AttackImpactClip } from './attackImpactSound'
import { HammerImpact } from './hammerImpact'

/** Local presentation only: never reads or writes the match or player sheets. */
export class AttackSoundPreview {
  readonly fighters = createInitialState(2).gladiators.map((fighter, index) => ({
    ...fighter, name: index === 0 ? 'Felix' : 'Cassius',
    position: { q: index, r: 0 }, tabletopPosition: undefined,
  }))
  private readonly sound = new AttackImpactSound()
  private playing: AttackImpactClip = 'standard'
  readonly impact = new HammerImpact(() => this.sound.play(this.playing))

  prepare(clip: AttackImpactClip) { this.sound.prepare(clip) }

  play(clip: AttackImpactClip) {
    this.sound.stop()
    this.prepare(clip)
    this.playing = clip
    this.impact.start(this.fighters[0], this.fighters[1])
  }

  stop() { this.impact.cancel(); this.sound.stop() }
}

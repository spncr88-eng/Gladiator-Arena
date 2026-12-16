export const ATTACK_IMPACT_CLIPS = {
  standard: '/audio/combat/metal-hard.mp3',
  stagger: '/audio/abilities/staggering-blow.mp3',
  sword: '/audio/combat/sword-barbell.mp3',
  blunt: '/audio/combat/blunt-mace.mp3',
  axe: '/audio/combat/axe-clank.mp3',
  dagger: '/audio/combat/dagger-stab.mp3',
  spear: '/audio/combat/spear-slash.mp3',
} as const

export type AttackImpactClip = keyof typeof ATTACK_IMPACT_CLIPS
export const ATTACK_IMPACT_LABELS: Record<AttackImpactClip, string> = {
  standard: 'Hard metal hit · current default', stagger: 'Original hammer stagger',
  sword: 'Barbell drop', blunt: 'Mace impact', axe: 'Heavy gear clank',
  dagger: 'Dry stab', spear: 'Sword slash',
}

export class AttackImpactSound {
  private clips = new Map<string, HTMLAudioElement>()

  prepare(selection: AttackImpactClip = 'standard') {
    if (typeof Audio === 'undefined') return
    const url = ATTACK_IMPACT_CLIPS[selection]
    if (!this.clips.has(url)) {
      const clip = new Audio(url)
      clip.preload = 'auto'
      this.clips.set(url, clip)
    }
    return this.clips.get(url)
  }

  play(selection: AttackImpactClip = 'standard') {
    const clip = this.prepare(selection)
    if (!clip) return
    clip.currentTime = 0
    void clip.play().catch(() => { /* Browser audio may be blocked. */ })
  }

  stop() { for (const clip of this.clips.values()) if (!clip.paused) clip.pause() }
}

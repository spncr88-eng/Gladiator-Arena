export const DEFAULT_TRAY_SLAM = {
  height: 12, descentMs: 265, intensity: 1, recoil: .045, shakePx: 2.4, staggerMs: 60,
}
export type TraySlamSettings = typeof DEFAULT_TRAY_SLAM
const SETTLE_MS = 75

export function slamDuration(settings: TraySlamSettings) {
  return settings.staggerMs + settings.descentMs + SETTLE_MS
}

/** Time is relative to contact. Recoil can only lift the rigid tray above its resting pose. */
export function slamHeight(settings: TraySlamSettings, age: number) {
  if (age < 0) {
    const t = Math.max(0, 1 + age / settings.descentMs)
    return settings.height * (1 - t ** (2 + settings.intensity / 2))
  }
  if (age >= SETTLE_MS) return 0
  const u = age / SETTLE_MS
  return settings.intensity * settings.recoil * Math.sin(2 * Math.PI * u) ** 2 * (1 - u) ** 3
}

/** One render clock for both drops. Sample the contact frame even at low frame rates. */
export class TraySlam {
  private start: number | null = null
  private previous = -1
  private diceReadyMs = 0
  readonly heights = [0, 0]
  shakeX = 0
  shakeY = 0
  readonly settings: TraySlamSettings
  private readonly onSettled: () => void

  constructor(settings: TraySlamSettings, onSettled: () => void) {
    this.settings = settings
    this.onSettled = onSettled
  }

  get settled() { return this.previous >= Math.max(slamDuration(this.settings), this.diceReadyMs) }

  includeDice(index: number, loadingMs: number) {
    this.diceReadyMs = Math.max(this.diceReadyMs, index * this.settings.staggerMs + loadingMs)
  }

  /** Each pool follows its own tray, including when the stagger is zero. */
  dropAge(index: number) { return this.previous - index * this.settings.staggerMs }

  advance(frameMs: number) {
    const s = this.settings
    if (this.settled) return
    this.start ??= frameMs
    const elapsed = frameMs - this.start
    this.shakeX = this.shakeY = 0
    for (let index = 0; index < 2; index++) {
      const contact = s.descentMs + index * s.staggerMs
      const age = this.previous < contact && elapsed >= contact ? 0 : elapsed - contact
      this.heights[index] = slamHeight(s, age)
      if (age < 0 || age >= SETTLE_MS) continue
      const pulse = s.shakePx * s.intensity * (1 - age / SETTLE_MS) ** 2
      this.shakeY += pulse * Math.cos(age * .19)
      this.shakeX += (index ? -1 : 1) * pulse * .32 * Math.cos(age * .25)
    }
    this.previous = elapsed
    if (this.settled) {
      this.shakeX = this.shakeY = 0
      this.onSettled()
    }
  }
}

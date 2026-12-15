/** Center of the loudest 20 ms window, avoiding individual waveform spikes. */
export function whooshPeakSeconds(channels: readonly Float32Array[], sampleRate: number): number {
  const size = Math.max(1, Math.round(sampleRate * 0.02))
  const length = channels[0]?.length ?? 0
  let peak = 0, energy = -1
  for (let start = 0; start < length; start += size) {
    const end = Math.min(length, start + size)
    let sum = 0
    for (const channel of channels) for (let i = start; i < end; i++) sum += channel[i] ** 2
    const mean = sum / (end - start)
    if (mean > energy) { energy = mean; peak = (start + end) / 2 / sampleRate }
  }
  return peak
}

/** Start early enough for the swish peak; seek past buildup if already late. */
export function whooshPeakPlayback(peak: number, secondsUntilPeak: number, trim: number) {
  const startIn = secondsUntilPeak - (peak - trim)
  return { delay: Math.max(0, startIn), offset: trim + Math.max(0, -startIn) }
}

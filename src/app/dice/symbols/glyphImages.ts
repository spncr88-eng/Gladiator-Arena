import precisionUrl from './assets/precision-glyph.png'
import poiseUrl from './assets/poise-glyph.png'

type Listener = () => void

const listeners = new Set<Listener>()

export const glyphImages: {
  precision: HTMLImageElement | null
  poise: HTMLImageElement | null
  ready: boolean
} = {
  precision: null,
  poise: null,
  ready: false,
}

function load(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Failed to load ${url}`))
    img.src = url
  })
}

/** Subscribe to Finesse glyph bitmap readiness. */
export function whenFinesseGlyphsReady(cb: Listener): () => void {
  if (glyphImages.ready) {
    cb()
    return () => undefined
  }
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

let started = false
let inflight: Promise<void> | null = null

/** Kick off glyph loads once (safe to call from modules / components). */
export function ensureFinesseGlyphs(): Promise<void> {
  if (glyphImages.ready) return Promise.resolve()
  if (inflight) return inflight
  started = true
  inflight = Promise.all([load(precisionUrl), load(poiseUrl)])
    .then(([precision, poise]) => {
      glyphImages.precision = precision
      glyphImages.poise = poise
      glyphImages.ready = true
      listeners.forEach((l) => l())
      listeners.clear()
    })
    .catch((err) => {
      console.warn('Finesse glyph load failed; procedural fallback stays', err)
      started = false
      inflight = null
    })
  return inflight
}

void started

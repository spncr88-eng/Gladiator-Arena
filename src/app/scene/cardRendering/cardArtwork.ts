import * as THREE from 'three'
import { COMPONENT_ROOT, type ComponentSpec } from '../playerBoardLab/componentCatalog'
import { renderGladiatorCard } from '../playerBoardLab/staminaBadge'
import { configureCardTexture } from './cardRendering'

export type CardArtwork = { map: THREE.Texture; url: string; title: string; sample: boolean; aspect: number; backMap?: THREE.Texture; backUrl?: string }
const cache = new WeakMap<HTMLImageElement, Map<string, CardArtwork>>()
const published = new Map<string, CardArtwork>()
/** Explicit integration only; shares approved fronts with both 2D and 3D callers. */
export function registerPublishedCardArtwork(cards: Record<string, CardArtwork>) {
  for (const [id, card] of Object.entries(cards)) published.set(id, card)
}
export const originalCardUrl = (spec: Pick<ComponentSpec, 'imageUrl' | 'sheet'>) => spec.imageUrl ?? `${COMPONENT_ROOT}${spec.sheet}.png`

/** Keep layout aspect separate from source pixels so geometry does not silently resize. */
export function cardLayoutAspect(spec: ComponentSpec) {
  if (spec.category === 'Gladiators') return 63 / 88
  if (spec.category === 'Armor') return 1070 / 1470
  return spec.rect ? spec.rect[2] / spec.rect[3] : undefined
}

/** Shared by 2D and 3D. Standalone PNGs never pass through an atlas/canvas redraw. */
export function originalCardArtwork(source: HTMLImageElement, spec: ComponentSpec): CardArtwork {
  const integrated = published.get(spec.id)
  if (integrated) return integrated
  let entries = cache.get(source)
  if (!entries) { entries = new Map(); cache.set(source, entries) }
  const existing = entries.get(spec.id)
  if (existing) return existing
  const iw = source.naturalWidth || source.width, ih = source.naturalHeight || source.height
  const rect = spec.rect ?? [0, 0, iw, ih]
  const fullImage = rect[0] === 0 && rect[1] === 0 && rect[2] === iw && rect[3] === ih
  let image: HTMLImageElement | HTMLCanvasElement = source
  let url = originalCardUrl(spec)
  if (spec.category === 'Gladiators') {
    // This approved yellow stamina badge is already in ScreenHand. Same native-resolution operation.
    image = renderGladiatorCard(source, spec.id)
    url = image.toDataURL()
  } else if (!fullImage) {
    const [x, y, width, height] = rect
    image = document.createElement('canvas'); image.width = width; image.height = height
    image.getContext('2d')!.drawImage(source, x, y, width, height, 0, 0, width, height)
    url = image.toDataURL()
  }
  // A canvas used for one-time atlas extraction is still a static texture.
  const map = configureCardTexture(new THREE.Texture(image)); map.needsUpdate = true
  const asset = { map, url, title: spec.title, sample: false, aspect: cardLayoutAspect(spec) ?? iw / ih }
  entries.set(spec.id, asset)
  return asset
}

const urls = new Map<string, Promise<CardArtwork>>()
export function loadOriginalCardArtwork(spec: ComponentSpec) {
  const integrated = published.get(spec.id)
  if (integrated) return Promise.resolve(integrated)
  const key = `${spec.id}:${originalCardUrl(spec)}`
  let pending = urls.get(key)
  if (!pending) {
    pending = new Promise<CardArtwork>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(originalCardArtwork(image, spec))
      image.onerror = () => { urls.delete(key); reject(new Error(`Could not load ${spec.title} artwork`)) }
      image.src = originalCardUrl(spec)
    })
    urls.set(key, pending)
  }
  return pending
}

const backs = new WeakMap<HTMLImageElement, THREE.Texture>()
export function originalCardBack(source: HTMLImageElement) {
  let texture = backs.get(source)
  if (!texture) {
    texture = configureCardTexture(new THREE.Texture(source)); texture.needsUpdate = true
    backs.set(source, texture)
  }
  return texture
}

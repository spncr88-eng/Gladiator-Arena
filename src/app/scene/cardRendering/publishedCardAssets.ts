import * as THREE from 'three'
import { CARD_RENDERING_STANDARD, configureCardTexture } from './cardRendering'
import { registerPublishedCardArtwork, type CardArtwork } from './cardArtwork'

export const CARD_FRONT_CONTRACT = 'gladiator-arena.card-front/2'
type Entry = {
  catalogId: string; file: string; backUrl: string | null
  pixelSize: { width: number; height: number }; rendering: Record<string, unknown>
}
export function readCardFrontManifest(value: unknown): Entry[] {
  const data = value as {contract?: string; cards?: Entry[]}
  if (!data || data.contract !== CARD_FRONT_CONTRACT || !Array.isArray(data.cards)) throw new Error('Unsupported card-front manifest')
  const ids = new Set<string>()
  for (const entry of data.cards) {
    if (!entry || typeof entry.catalogId !== 'string' || ids.has(entry.catalogId)
      || typeof entry.file !== 'string' || !/^[a-z0-9_-]+\.png$/i.test(entry.file)
      || !(entry.pixelSize?.width > 0) || !(entry.pixelSize?.height > 0)
      || (entry.backUrl !== null && (typeof entry.backUrl !== 'string' || !entry.backUrl.startsWith('/')))
      || entry.rendering?.standard !== CARD_RENDERING_STANDARD
      || entry.rendering.material !== 'unlit' || entry.rendering.colorSpace !== 'srgb'
      || entry.rendering.toneMapped !== false || entry.rendering.sides !== 'independent-front-and-back') {
      throw new Error('Invalid digital card artwork entry')
    }
    ids.add(entry.catalogId)
  }
  return data.cards
}

const textures = new Map<string, Promise<THREE.Texture>>()
function loadStatic(url: string) {
  let pending = textures.get(url)
  if (!pending) {
    pending = new THREE.TextureLoader().loadAsync(url).then(texture => configureCardTexture(texture)).catch(error => {
      textures.delete(url); throw error
    })
    textures.set(url, pending)
  }
  return pending
}

/** Explicit opt-in by an approved integration. No automatic fetch or artwork replacement. */
export async function loadPublishedCardAssets(manifestUrl: string, existing: Record<string, CardArtwork>) {
  const response = await fetch(manifestUrl)
  if (!response.ok) throw new Error(`Card manifest failed: ${response.status}`)
  const entries = readCardFrontManifest(await response.json())
  const base = new URL(manifestUrl, window.location.href)
  const result: Record<string, CardArtwork> = {}
  await Promise.all(entries.map(async entry => {
    const previous = existing[entry.catalogId]
    if (!previous) throw new Error(`Register layout/catalog entry before importing ${entry.catalogId}`)
    const url = new URL(entry.file, base).href
    const [map, backMap] = await Promise.all([loadStatic(url), entry.backUrl ? loadStatic(entry.backUrl) : Promise.resolve(undefined)])
    const image = map.image as HTMLImageElement
    if (image.width !== entry.pixelSize.width || image.height !== entry.pixelSize.height) throw new Error(`Artwork dimensions differ from manifest: ${entry.catalogId}`)
    result[entry.catalogId] = {...previous, map, url, backMap, backUrl: entry.backUrl ?? undefined}
  }))
  // Atomic registration: failed imports cannot leave a partially replaced library.
  registerPublishedCardArtwork(result)
  return {...existing, ...result}
}

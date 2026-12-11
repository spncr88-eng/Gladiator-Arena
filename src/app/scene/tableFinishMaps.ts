import * as THREE from 'three'
import type { TableFinish } from './tableFinishes'

export type TableMaps = {
  diff: THREE.Texture
}

const cache = new Map<string, Promise<TableMaps>>()

function configure(texture: THREE.Texture, colorSpace: THREE.ColorSpace, anisotropy: number, period: number): void {
  texture.colorSpace = colorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1 / period, 1 / period)
  texture.anisotropy = anisotropy
  texture.needsUpdate = true
}

/** Load a finish once, then reuse it when the switcher comes back. */
export function loadTableMaps(finish: TableFinish, anisotropy: number): Promise<TableMaps> {
  const cached = cache.get(finish.id)
  if (cached) {
    return cached.then((maps) => {
      maps.diff.anisotropy = anisotropy
      maps.diff.repeat.set(1 / finish.period, 1 / finish.period)
      return maps
    })
  }
  const loader = new THREE.TextureLoader()
  const job = loader.loadAsync(finish.maps[0]).then((diff) => {
    if (!diff) throw new Error('Missing table map')
    configure(diff, THREE.SRGBColorSpace, anisotropy, finish.period)
    return { diff }
  })
  cache.set(finish.id, job)
  return job
}

import * as THREE from 'three'

/** Hash → 0..1 for procedural grit (deterministic, no Math.random). */
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

function valueNoise(x: number, y: number): number {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash2(x0, y0)
  const b = hash2(x0 + 1, y0)
  const c = hash2(x0, y0 + 1)
  const d = hash2(x0 + 1, y0 + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

function fbm(x: number, y: number, octaves: number): number {
  let amp = 0.5
  let freq = 1
  let sum = 0
  let norm = 0
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq)
    norm += amp
    amp *= 0.5
    freq *= 2.03
  }
  return sum / norm
}

type SandMaps = {
  map: THREE.CanvasTexture
  bumpMap: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
}

let cache: SandMaps | null = null

/**
 * Seamless packed-arena sand: warm grains, darker grit speckles, soft dunes.
 * Shared across floor + hexes so the pit reads as one surface.
 */
export function getSandTextures(size = 512): SandMaps {
  if (cache) return cache

  const albedo = document.createElement('canvas')
  albedo.width = size
  albedo.height = size
  const aCtx = albedo.getContext('2d')!
  const aImg = aCtx.createImageData(size, size)

  const bump = document.createElement('canvas')
  bump.width = size
  bump.height = size
  const bCtx = bump.getContext('2d')!
  const bImg = bCtx.createImageData(size, size)

  const rough = document.createElement('canvas')
  rough.width = size
  rough.height = size
  const rCtx = rough.getContext('2d')!
  const rImg = rCtx.createImageData(size, size)

  // Warm arena sand base (sRGB-ish targets)
  const baseR = 201
  const baseG = 166
  const baseB = 107

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      // Multi-scale: soft dunes + mid clumps + fine grit
      const dune = fbm(u * 3.2, v * 3.2, 4)
      const clump = fbm(u * 14 + 20, v * 14 - 7, 3)
      const grit = fbm(u * 64, v * 64, 2)
      const speck = hash2(x * 0.37, y * 0.91)

      // Blend: mostly mid sand, darker pockets, pale grains
      let shade = 0.72 + dune * 0.18 + (clump - 0.5) * 0.16 + (grit - 0.5) * 0.12
      if (speck > 0.92) shade += 0.1 // pale grain
      if (speck < 0.06) shade -= 0.14 // dark grit
      shade = Math.min(1, Math.max(0.35, shade))

      const i = (y * size + x) * 4
      aImg.data[i] = Math.round(baseR * shade)
      aImg.data[i + 1] = Math.round(baseG * shade * 0.98)
      aImg.data[i + 2] = Math.round(baseB * shade * 0.92)
      aImg.data[i + 3] = 255

      // Height: dunes + grain for bump
      const height = Math.min(
        255,
        Math.max(0, Math.round((dune * 0.55 + grit * 0.45) * 255)),
      )
      bImg.data[i] = height
      bImg.data[i + 1] = height
      bImg.data[i + 2] = height
      bImg.data[i + 3] = 255

      // Roughness: overall very matte, slightly smoother in lighter patches
      const roughV = Math.round(210 + grit * 35 - dune * 15)
      rImg.data[i] = roughV
      rImg.data[i + 1] = roughV
      rImg.data[i + 2] = roughV
      rImg.data[i + 3] = 255
    }
  }

  aCtx.putImageData(aImg, 0, 0)
  bCtx.putImageData(bImg, 0, 0)
  rCtx.putImageData(rImg, 0, 0)

  const wrap = (canvas: HTMLCanvasElement) => {
    const tex = new THREE.CanvasTexture(canvas)
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    tex.needsUpdate = true
    return tex
  }

  const map = wrap(albedo)
  const bumpMap = wrap(bump)
  bumpMap.colorSpace = THREE.NoColorSpace
  const roughnessMap = wrap(rough)
  roughnessMap.colorSpace = THREE.NoColorSpace

  cache = { map, bumpMap, roughnessMap }
  return cache
}

export function cloneSandMaps(
  maps: SandMaps,
  repeat: number,
): SandMaps {
  const clone = (t: THREE.CanvasTexture) => {
    const c = t.clone()
    c.wrapS = THREE.RepeatWrapping
    c.wrapT = THREE.RepeatWrapping
    c.repeat.set(repeat, repeat)
    c.needsUpdate = true
    return c
  }
  return {
    map: clone(maps.map),
    bumpMap: clone(maps.bumpMap),
    roughnessMap: clone(maps.roughnessMap),
  }
}

/**
 * Pack a high-poly Tripo GLB into a browser-ready hero.
 *
 * Blender is not required. meshoptimizer welds and decimates; sharp
 * resizes textures to 2K and encodes WebP. Output stays plain glTF
 * (no Draco/Meshopt) so useGLTF can load it without an extra decoder.
 *
 * Usage:
 *   node package_glb.mjs <input.glb> <output.glb> <slug>
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import {
  dedup,
  normals,
  prune,
  simplify,
  textureCompress,
  weld,
} from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const TARGET_TRIS = 40_000
const TRI_CEILING = 50_000
const MAX_ERROR = 0.08

const jobs = process.argv.slice(2)
const queue = jobs.length
  ? [[jobs[0], jobs[1], jobs[2] || 'hero']]
  : [
      [
        '../../source-models/gladiator_axe.glb',
        '../../public/models/gladiators/axe/hero.glb',
        'axe',
      ],
      [
        '../../source-models/gladiator_sword_shield.glb',
        '../../public/models/gladiators/sword-shield/hero.glb',
        'sword-shield',
      ],
    ]

await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)

for (const [inputRel, outputRel, slug] of queue) {
  const input = path.resolve(inputRel)
  const output = path.resolve(outputRel)
  console.log(`\n== ${slug} ==`)
  console.log('read', input)
  const doc = await io.read(input)
  console.log('before', JSON.stringify(stats(doc)))

  console.log('weld')
  await doc.transform(weld())

  let error = 0.01
  for (let pass = 1; pass <= 14; pass++) {
    const before = stats(doc)
    if (before.tris <= TRI_CEILING) break
    const ratio = Math.min(0.5, Math.max(0.08, (TARGET_TRIS * 0.55) / before.verts))
    await doc.transform(
      simplify({
        simplifier: MeshoptSimplifier,
        ratio,
        error,
        lockBorder: false,
      }),
    )
    const after = stats(doc)
    console.log(
      `pass ${pass} error=${error} ratio=${ratio.toFixed(4)} tris ${before.tris} -> ${after.tris}`,
    )
    if (after.tris >= before.tris * 0.9) {
      error = Math.min(MAX_ERROR, error * 2)
    }
    if (after.tris === before.tris && error >= MAX_ERROR) break
  }

  // Flat normals make a decimated sculpt faceted. Recompute only if the
  // simplifier dropped the attribute.
  const missingNormals = doc
    .getRoot()
    .listMeshes()
    .some((mesh) => mesh.listPrimitives().some((prim) => !prim.getAttribute('NORMAL')))
  if (missingNormals) {
    await doc.transform(normals({ overwrite: true }))
  }

  normalizeHeight(doc)

  console.log('textures')
  await doc.transform(
    textureCompress({
      encoder: sharp,
      resize: [2048, 2048],
      targetFormat: 'webp',
      slots: /^(baseColorTexture|metallicRoughnessTexture)$/,
      quality: 82,
      effort: 60,
    }),
    textureCompress({
      encoder: sharp,
      resize: [2048, 2048],
      targetFormat: 'webp',
      slots: /^normalTexture$/,
      nearLossless: true,
      quality: 75,
      effort: 40,
    }),
    prune(),
    dedup(),
  )

  for (const mesh of doc.getRoot().listMeshes()) mesh.setName(slug)
  for (const node of doc.getRoot().listNodes()) {
    if (node.getMesh()) node.setName(slug)
  }
  for (const material of doc.getRoot().listMaterials()) material.setName(slug)
  for (const texture of doc.getRoot().listTextures()) {
    const base = (texture.getName() || slug).replace(/\.(jpg|jpeg|png|webp)$/i, '')
    texture.setName(`${base}.webp`)
  }
  for (const ext of doc.getRoot().listExtensionsUsed()) {
    if (ext.extensionName === 'EXT_texture_webp') continue
    ext.dispose()
  }

  await mkdir(path.dirname(output), { recursive: true })
  await io.write(output, doc)
  const finalStats = stats(doc)
  const bytes = (await import('node:fs')).statSync(output).size
  console.log('after', JSON.stringify(finalStats), 'bytes', bytes)
  console.log('bounds', JSON.stringify(bounds(doc)))

  const preview = output.replace(/hero\.glb$/, 'preview.png')
  await writePreview(doc, preview)
  console.log('preview', preview)

  if (bytes > 10 * 1024 * 1024) {
    throw new Error(`${slug} is ${bytes} bytes, over the 10 MB target`)
  }
  if (finalStats.tris > TRI_CEILING) {
    throw new Error(`${slug} has ${finalStats.tris} triangles, over the 50k ceiling`)
  }
}

function stats(doc) {
  let tris = 0
  let verts = 0
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices()
      tris += idx ? idx.getCount() / 3 : 0
      const pos = prim.getAttribute('POSITION')
      verts += pos ? pos.getCount() : 0
    }
  }
  return { tris, verts }
}

function bounds(doc) {
  const box = emptyBox()
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION')
      if (!pos) continue
      const arr = pos.getArray()
      for (let i = 0; i < arr.length; i += 3) {
        box.min[0] = Math.min(box.min[0], arr[i])
        box.min[1] = Math.min(box.min[1], arr[i + 1])
        box.min[2] = Math.min(box.min[2], arr[i + 2])
        box.max[0] = Math.max(box.max[0], arr[i])
        box.max[1] = Math.max(box.max[1], arr[i + 1])
        box.max[2] = Math.max(box.max[2], arr[i + 2])
      }
    }
  }
  return {
    min: box.min,
    max: box.max,
    size: box.max.map((v, i) => v - box.min[i]),
  }
}

function emptyBox() {
  return {
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  }
}

/** Feet on Y=0, standing height = 1. Same scale on X/Z. Origin stays centered in XZ. */
function normalizeHeight(doc) {
  const box = bounds(doc)
  const height = box.size[1]
  if (!Number.isFinite(height) || height <= 0) return
  const scale = 1 / height
  const minY = box.min[1]
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION')
      if (!pos) continue
      const arr = pos.getArray()
      const next = new Float32Array(arr.length)
      for (let i = 0; i < arr.length; i += 3) {
        next[i] = arr[i] * scale
        next[i + 1] = (arr[i + 1] - minY) * scale
        next[i + 2] = arr[i + 2] * scale
      }
      pos.setArray(next)
    }
  }
}

async function writePreview(doc, file) {
  const mesh = doc.getRoot().listMeshes()[0]
  const prim = mesh.listPrimitives()[0]
  const positions = prim.getAttribute('POSITION').getArray()
  const indices = prim.getIndices().getArray()
  const uvs = prim.getAttribute('TEXCOORD_0')?.getArray()
  const material = prim.getMaterial()
  const texture =
    material?.getBaseColorTexture() ||
    doc.getRoot().listTextures()[0]
  let rgba = null
  let texW = 0
  let texH = 0
  if (texture?.getImage()) {
    const decoded = await sharp(Buffer.from(texture.getImage()))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    rgba = decoded.data
    texW = decoded.info.width
    texH = decoded.info.height
  }

  const viewSize = 280
  const views = ['front', 'back', 'right', 'left']
  const sheets = views.map((view) =>
    raster(positions, indices, uvs, rgba, texW, texH, view, viewSize),
  )
  const sheet = Buffer.alloc(viewSize * 2 * viewSize * 2 * 4)
  for (let v = 0; v < 4; v++) {
    const ox = (v % 2) * viewSize
    const oy = Math.floor(v / 2) * viewSize
    const src = sheets[v]
    for (let y = 0; y < viewSize; y++) {
      for (let x = 0; x < viewSize; x++) {
        const si = (y * viewSize + x) * 4
        const di = ((oy + y) * viewSize * 2 + (ox + x)) * 4
        sheet[di] = src[si]
        sheet[di + 1] = src[si + 1]
        sheet[di + 2] = src[si + 2]
        sheet[di + 3] = 255
      }
    }
  }
  const png = await sharp(sheet, {
    raw: { width: viewSize * 2, height: viewSize * 2, channels: 4 },
  })
    .png()
    .toBuffer()
  await writeFile(file, png)
}

function raster(positions, indices, uvs, rgba, texW, texH, view, size) {
  const color = new Uint8ClampedArray(size * size * 4)
  color.fill(32)
  for (let i = 3; i < color.length; i += 4) color[i] = 255
  const depth = new Float32Array(size * size)
  depth.fill(Infinity)

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  const projected = new Float32Array(positions.length)
  for (let i = 0; i < positions.length; i += 3) {
    const p = project(positions[i], positions[i + 1], positions[i + 2], view)
    projected[i] = p.x
    projected[i + 1] = p.y
    projected[i + 2] = p.z
    minX = Math.min(minX, p.x)
    minY = Math.min(minY, p.y)
    maxX = Math.max(maxX, p.x)
    maxY = Math.max(maxY, p.y)
  }
  const pad = 12
  const span = Math.max(maxX - minX, maxY - minY) || 1
  const draw = size - pad * 2
  const toScreen = (x, y) => {
    const sx = pad + ((x - minX) / span) * draw + (draw - ((maxX - minX) / span) * draw) / 2
    const sy = pad + ((maxY - y) / span) * draw + (draw - ((maxY - minY) / span) * draw) / 2
    return [sx, sy]
  }

  for (let t = 0; t < indices.length; t += 3) {
    const ia = indices[t]
    const ib = indices[t + 1]
    const ic = indices[t + 2]
    const ax = projected[ia * 3]
    const ay = projected[ia * 3 + 1]
    const az = projected[ia * 3 + 2]
    const bx = projected[ib * 3]
    const by = projected[ib * 3 + 1]
    const bz = projected[ib * 3 + 2]
    const cx = projected[ic * 3]
    const cy = projected[ic * 3 + 1]
    const cz = projected[ic * 3 + 2]
    const [sax, say] = toScreen(ax, ay)
    const [sbx, sby] = toScreen(bx, by)
    const [scx, scy] = toScreen(cx, cy)
    const minSX = Math.max(0, Math.floor(Math.min(sax, sbx, scx)))
    const maxSX = Math.min(size - 1, Math.ceil(Math.max(sax, sbx, scx)))
    const minSY = Math.max(0, Math.floor(Math.min(say, sby, scy)))
    const maxSY = Math.min(size - 1, Math.ceil(Math.max(say, sby, scy)))
    const area = (sbx - sax) * (scy - say) - (scx - sax) * (sby - say)
    if (area === 0) continue
    for (let y = minSY; y <= maxSY; y++) {
      for (let x = minSX; x <= maxSX; x++) {
        const px = x + 0.5
        const py = y + 0.5
        const w0 = ((sbx - px) * (scy - py) - (scx - px) * (sby - py)) / area
        const w1 = ((scx - px) * (say - py) - (sax - px) * (scy - py)) / area
        const w2 = 1 - w0 - w1
        if (w0 < 0 || w1 < 0 || w2 < 0) continue
        const z = w0 * az + w1 * bz + w2 * cz
        const pi = y * size + x
        if (z >= depth[pi]) continue
        depth[pi] = z
        let r = 180
        let g = 170
        let b = 150
        if (rgba && uvs) {
          const u = w0 * uvs[ia * 2] + w1 * uvs[ib * 2] + w2 * uvs[ic * 2]
          const v = w0 * uvs[ia * 2 + 1] + w1 * uvs[ib * 2 + 1] + w2 * uvs[ic * 2 + 1]
          const tx = Math.min(texW - 1, Math.max(0, Math.round(u * (texW - 1))))
          const ty = Math.min(texH - 1, Math.max(0, Math.round(v * (texH - 1))))
          const ti = (ty * texW + tx) * 4
          r = rgba[ti]
          g = rgba[ti + 1]
          b = rgba[ti + 2]
        }
        const ci = pi * 4
        color[ci] = r
        color[ci + 1] = g
        color[ci + 2] = b
      }
    }
  }
  return color
}

function project(x, y, z, view) {
  if (view === 'front') return { x, y, z: -z }
  if (view === 'back') return { x: -x, y, z }
  if (view === 'right') return { x: -z, y, z: -x }
  return { x: z, y, z: x }
}

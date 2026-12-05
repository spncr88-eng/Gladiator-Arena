import { readFile, writeFile, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import sharp from 'sharp'

const root = fileURLToPath(new URL('../../', import.meta.url))
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const names = ['felix', 'talon', 'cassius', 'titus', 'livia', 'brutus', 'decimus', 'varro']
const report = []
for (const name of names) {
  const relativePath = `public/models/gladiators/${name === 'varro' ? 'sword-shield' : name}/hero.glb`
  const filename = path.join(root, relativePath)
  const doc = await io.read(filename)
  let triangles = 0
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    const pos = p.getAttribute('POSITION')
    if (!pos || !p.getAttribute('NORMAL') || !p.getAttribute('TEXCOORD_0')) throw Error(`${name}: missing geometry attributes`)
    const indices = p.getIndices()?.getArray()
    if (!indices || indices.length % 3) throw Error(`${name}: invalid triangles`)
    for (const index of indices) if (index >= pos.getCount()) throw Error(`${name}: index out of bounds`)
    triangles += indices.length / 3
    const array = pos.getArray()
    for (let i = 0; i < array.length; i++) {
      if (!Number.isFinite(array[i])) throw Error(`${name}: nonfinite position`)
      min[i % 3] = Math.min(min[i % 3], array[i]); max[i % 3] = Math.max(max[i % 3], array[i])
    }
  }
  const textures = []
  for (const tex of doc.getRoot().listTextures()) {
    const meta = await sharp(Buffer.from(tex.getImage())).metadata()
    if (meta.width > 2048 || meta.height > 2048) throw Error(`${name}: oversized texture`)
    textures.push({ format: meta.format, width: meta.width, height: meta.height })
  }
  const bytes = (await stat(filename)).size
  if (triangles > 50000 || bytes > 10 * 1024 * 1024 || Math.abs(min[1]) > 1e-5 || Math.abs(max[1] - 1) > 1e-5) throw Error(`${name}: runtime budget or scale violated`)
  const sha256 = createHash('sha256').update(await readFile(filename)).digest('hex')
  const source = name === 'varro' ? null : path.join(root, 'source-models', `${name}.glb`)
  report.push({ name, path: relativePath, triangles, bytes, bounds: { min, max }, textures, sha256,
    source: source ? { file: `source-models/${name}.glb`, sha256: createHash('sha256').update(await readFile(source)).digest('hex') } : { retained: 'Existing sword-shield hero; unchanged' } })
}
await writeFile(path.join(root, 'public/models/gladiators/roster-manifest.json'), JSON.stringify({ units: 'Y-up, +Z forward, bottom Y=0, total height=1', pipeline: 'Existing package_glb.mjs; 50k triangle ceiling, 2K WebP textures', models: report }, null, 2) + '\n')
console.log(report.map(({ name, triangles, bytes }) => ({ name, triangles, megabytes: +(bytes / 1e6).toFixed(2) })))

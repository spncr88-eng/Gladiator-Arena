/** Lossless texture packaging, retaining every original 4K texel. */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { textureCompress, dedup, prune } from '@gltf-transform/functions'
import sharp from 'sharp'
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(process.argv[2])
// Degenerate UVs on concealed caps can produce zero tangents in Blender.
// Give only those vertices a valid orthogonal basis; leave visible bases alone.
for (const mesh of doc.getRoot().listMeshes()) for (const primitive of mesh.listPrimitives()) {
  const tangents = primitive.getAttribute('TANGENT'), normals = primitive.getAttribute('NORMAL')
  if (!tangents || !normals) continue
  const t = [], n = []
  for (let i=0;i<tangents.getCount();i++) {
    tangents.getElement(i,t)
    if (Math.hypot(t[0],t[1],t[2]) > .00001) continue
    normals.getElement(i,n)
    const v = Math.abs(n[1]) < .9 ? [n[2],0,-n[0]] : [0,-n[2],n[1]]
    const length = Math.hypot(...v)
    tangents.setElement(i,[...v.map(x=>x/length),t[3] < 0 ? -1 : 1])
  }
}
const originals = await Promise.all(doc.getRoot().listTextures().map(async t => ({
  texture:t, pixels:await sharp(t.getImage()).ensureAlpha().raw().toBuffer(),
})))
await doc.transform(textureCompress({encoder:sharp,targetFormat:'webp',slots:/^normalTexture$/,lossless:true,effort:30}),dedup(),prune())
for(const {texture,pixels} of originals) {
  const packed = await sharp(texture.getImage()).ensureAlpha().raw().toBuffer()
  if(!pixels.equals(packed))throw new Error('Lossless texture validation failed')
}
await io.write(process.argv[3],doc)
console.log('Packed GLB; all decoded texture pixels preserved exactly.')

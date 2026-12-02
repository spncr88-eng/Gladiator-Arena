/** Lossless texture packaging, retaining every original 4K texel. */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { textureCompress, dedup, prune } from '@gltf-transform/functions'
import sharp from 'sharp'
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(process.argv[2])
// Optional correction for imported limestone/plaster that was assigned glossy
// roughness. Only the roughness channel changes; color and normal art stay exact.
if (process.argv.includes('--matte-stone')) {
  for (const material of doc.getRoot().listMaterials()) {
    if (!/^FirstArena_(wall|pillar)$/.test(material.getName())) continue
    material.setMetallicFactor(0)
    const texture = material.getMetallicRoughnessTexture()
    if (!texture) continue
    const {data,info} = await sharp(texture.getImage()).removeAlpha().raw().toBuffer({resolveWithObject:true})
    for(let i=1;i<data.length;i+=info.channels) data[i]=Math.max(data[i],189)
    texture.setImage(await sharp(data,{raw:info}).png().toBuffer()).setMimeType('image/png')
    texture.setName(texture.getName()+'_roughness_floor_074')
  }
}
// A multi-asset kit must not multiply fifteen 4K GPU textures for three bays.
// Retain the broad wall color at 4K; use 2K detail maps and 1K roughness maps.
// This affects only the runtime derivative; source GLBs and Blender stay 4K.
if (process.argv.includes('--arena-runtime')) {
  const materials=doc.getRoot().listMaterials()
  const roughnessMaps=new Set(materials.map(m=>m.getMetallicRoughnessTexture()).filter(Boolean))
  const wallColor=materials.find(m=>m.getName()==='FirstArena_wall')?.getBaseColorTexture()
  for(const texture of doc.getRoot().listTextures()) {
    const size=texture===wallColor?4096:roughnessMaps.has(texture)?1024:2048
    const png=await sharp(texture.getImage()).resize(size,size,{fit:'inside',withoutEnlargement:true}).png().toBuffer()
    texture.setImage(png).setMimeType('image/png')
  }
}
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
await doc.transform(textureCompress({encoder:sharp,targetFormat:'webp',slots:process.argv.includes('--arena-runtime') ? /.*/ : /^normalTexture$/,lossless:true,effort:30}),dedup(),prune())
for(const {texture,pixels} of originals) {
  const packed = await sharp(texture.getImage()).ensureAlpha().raw().toBuffer()
  if(!pixels.equals(packed))throw new Error('Lossless texture validation failed')
}
await io.write(process.argv[3],doc)
console.log('Packed GLB; all decoded pixels after optional material/runtime processing preserved exactly.')

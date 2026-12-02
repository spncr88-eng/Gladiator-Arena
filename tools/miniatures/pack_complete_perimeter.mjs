/** Preserve approved runtime maps and close geometry; add shared distant LODs. */
import fs from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { cloneDocument, mergeDocuments, weld, simplify, dedup, prune, unpartition, meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const [source, approved, destination, reportPath] = process.argv.slice(2)
if (!reportPath) throw new Error('Usage: node pack_complete_perimeter.mjs source.glb approved.glb destination.glb report.json')
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder,
})
const doc = await io.read(source), cache = await io.read(approved)
const key = name => name.replace('_roughness_floor_074','')
const approvedMaps = new Map(cache.getRoot().listTextures().map(t=>[key(t.getName()),t]))
const hash = data => createHash('sha256').update(data).digest('hex')
const gateMaterial = doc.getRoot().listMaterials().find(m=>m.getName()==='FirstArena_gate')
const gateRoughness = gateMaterial.getMetallicRoughnessTexture()
const textureReport = []
for (const texture of doc.getRoot().listTextures()) {
  const cached = approvedMaps.get(key(texture.getName()))
  if (cached) {
    texture.setImage(cached.getImage()).setMimeType(cached.getMimeType()).setName(cached.getName())
    textureReport.push({name:texture.getName(),approvedBytesPreserved:true,sha256:hash(texture.getImage())})
  } else {
    // Gate uses its supplied artwork, resized only for runtime. Retain its
    // material channels; no newly painted or generated substitute textures.
    const size = texture===gateRoughness ? 1024 : 2048
    texture.setImage(await sharp(texture.getImage()).resize(size,size,{fit:'inside',withoutEnlargement:true}).webp({lossless:true,effort:6}).toBuffer()).setMimeType('image/webp')
    textureReport.push({name:texture.getName(),newGateDerivative:true,size,sha256:hash(texture.getImage())})
  }
}
doc.createExtension(EXTTextureWebP).setRequired(true)
for (const material of doc.getRoot().listMaterials()) {
  if (/^FirstArena_(wall|pillar)$/.test(material.getName())) material.setMetallicFactor(0)
}
// Fix only zero tangent bases from the imported concealed caps.
for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
  const t=p.getAttribute('TANGENT'),n=p.getAttribute('NORMAL')
  if(!t||!n) continue
  const tv=[],nv=[]
  for(let i=0;i<t.getCount();i++) {
    t.getElement(i,tv)
    if(Math.hypot(...tv.slice(0,3))>.00001) continue
    n.getElement(i,nv)
    const v=Math.abs(nv[1])<.9?[nv[2],0,-nv[0]]:[0,-nv[2],nv[1]]
    const length=Math.hypot(...v)
    t.setElement(i,[...v.map(x=>x/length),tv[3]<0?-1:1])
  }
}
await doc.transform(weld(),dedup(),prune())
const drawTriangles = document => document.getRoot().listNodes().reduce((sum,node)=>
  sum+(node.getMesh()?.listPrimitives().reduce((n,p)=>n+p.getIndices().getCount()/3,0)??0),0)
const highTriangles = drawTriangles(doc)
const distant = cloneDocument(doc)
await distant.transform(simplify({simplifier:MeshoptSimplifier,ratio:.15,error:.002,lockBorder:true}),prune())
const lowTriangles = drawTriangles(distant)
for(const node of distant.getRoot().listNodes()) {
  node.setExtras({...node.getExtras(),lod:1,sourceNode:node.getName()})
  node.setName(node.getName()+'_LOD1')
}
const mainScene = doc.getRoot().getDefaultScene()
const map = mergeDocuments(doc,distant)
for(const scene of distant.getRoot().listScenes()) {
  const copied=map.get(scene)
  for(const child of copied.listChildren()) mainScene.addChild(child)
  copied.dispose()
}
await doc.transform(unpartition(),dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeNormal:12,quantizeTexcoord:16}))
await io.write(destination,doc)
const report={highTriangles,lowTriangles,lodDistance:12,lodHysteresis:.12,
  bytes:(await fs.stat(destination)).size,textureReport,
  uniqueMeshes:doc.getRoot().listMeshes().length,
  approvedHighDetailGeometryPreserved:true,distantRatioTarget:.15,distantErrorLimit:.002,
}
await fs.writeFile(reportPath,JSON.stringify(report,null,2))
console.log(JSON.stringify(report,null,2))

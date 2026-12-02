/** Reuse verified runtime texture derivatives during Blender fit iterations. */
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTTextureWebP} from '@gltf-transform/extensions'
import {weld,dedup,prune,meshopt} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
const [source,textureCache,destination]=process.argv.slice(2)
await MeshoptEncoder.ready;await MeshoptDecoder.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const doc=await io.read(source),cache=await io.read(textureCache)
const key=name=>name.replace('_roughness_floor_074','')
const textures=new Map(cache.getRoot().listTextures().map(t=>[key(t.getName()),t]))
for(const t of doc.getRoot().listTextures()){
 const cached=textures.get(key(t.getName()))
 if(!cached)throw new Error('No verified texture derivative for '+t.getName())
 t.setImage(cached.getImage()).setMimeType(cached.getMimeType()).setName(cached.getName())
}
doc.createExtension(EXTTextureWebP).setRequired(true)
for(const m of doc.getRoot().listMaterials())if(/^FirstArena_(wall|pillar)$/.test(m.getName()))m.setMetallicFactor(0)
for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives()){
 const t=p.getAttribute('TANGENT'),n=p.getAttribute('NORMAL');if(!t||!n)continue
 const tv=[],nv=[]
 for(let i=0;i<t.getCount();i++){
  t.getElement(i,tv);if(Math.hypot(...tv.slice(0,3))>.00001)continue
  n.getElement(i,nv);const v=Math.abs(nv[1])<.9?[nv[2],0,-nv[0]]:[0,-nv[2],nv[1]]
  const length=Math.hypot(...v);t.setElement(i,[...v.map(x=>x/length),tv[3]<0?-1:1])
 }
}
await doc.transform(weld(),dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeNormal:12,quantizeTexcoord:16}))
await io.write(destination,doc)
console.log('Reused all verified runtime texture bytes; compressed geometry at 16-bit position/UV precision.')

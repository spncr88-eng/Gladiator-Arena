/** Preserve source GLBs and 4K images; create reduced Blender working copies. */
import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { weld, simplify, dedup, prune } from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'
const [sourceDir, outputDir] = process.argv.slice(2)
if (!sourceDir || !outputDir) throw new Error('Usage: node prepare_first_arena.mjs <source folder> <output folder>')
const assets = [
 ['wall','stone pedestal 3d model.glb',.02],
 ['pillar','stone pillar 3d model.glb',.025],
 ['lion','lion head relief 3d model.glb',.035],
 ['laurel','golden laurel wreath 3d model.glb',.025],
 ['banner','red velvet banner 3d model.glb',.02],
 ['gate','ancient stone door 3d model.glb',.03],
]
await fs.mkdir(outputDir,{recursive:true})
await MeshoptSimplifier.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
const manifest=[]
for(const [name,file,ratio] of assets){
 const input=path.join(sourceDir,file), bytes=await fs.readFile(input)
 const doc=await io.read(input)
 const hashImages=()=>doc.getRoot().listTextures().map(t=>createHash('sha256').update(t.getImage()).digest('hex'))
 const beforeImages=hashImages()
 const triangles=()=>doc.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).reduce((n,p)=>n+p.getIndices().getCount()/3,0)
 const sourceTriangles=triangles()
 await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio,error:.001,lockBorder:false}),dedup(),prune())
 if(JSON.stringify(beforeImages)!==JSON.stringify(hashImages()))throw new Error('Texture bytes changed')
 await io.write(path.join(outputDir,name+'.glb'),doc)
 const record={name,file,sourceBytes:bytes.length,sourceSHA256:createHash('sha256').update(bytes).digest('hex'),sourceTriangles,workingTriangles:triangles(),ratio,sourceTextureHashes:beforeImages}
 manifest.push(record);console.log(JSON.stringify(record))
 await fs.writeFile(path.join(outputDir,'preparation.json'),JSON.stringify(manifest,null,2))
}

/** Conservative preparation; preserve original 4K textures and atlas UVs. */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { weld, simplify, dedup, prune } from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
await MeshoptSimplifier.ready
const doc = await io.read(process.argv[2])
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: .075, error: .001, lockBorder: false }), dedup(), prune())
await io.write(process.argv[3], doc)
console.log('Prepared triangles', doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n,p)=>n+p.getIndices().getCount()/3,0))

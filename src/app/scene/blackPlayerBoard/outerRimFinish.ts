import * as THREE from 'three'

type ModelFit = { scale: number; rotation: [number, number, number]; position: [number, number, number] }
type RimFinish = { setSatin(value: boolean): void }
const finishes = new WeakMap<THREE.Group, RimFinish>()

/** A reversible roughness-only treatment on the preview's already-cloned materials. */
export function createOuterRimFinish(model: THREE.Group, fit: ModelFit) {
  const existing = finishes.get(model)
  if (existing) return existing
  const enabled = { value: 1 }
  const fitMatrix = new THREE.Matrix4().compose(new THREE.Vector3(...fit.position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...fit.rotation)), new THREE.Vector3().setScalar(fit.scale))
  model.updateMatrixWorld(true)
  model.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    const localToBoard = fitMatrix.clone().multiply(object.matrixWorld)
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of materials) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue
      const previous = material.onBeforeCompile
      const previousKey = material.customProgramCacheKey.bind(material)
      material.onBeforeCompile = (shader, renderer) => {
        previous.call(material, shader, renderer)
        shader.uniforms.outerRimSatin = enabled
        shader.uniforms.outerRimLocalToBoard = { value: localToBoard }
        shader.vertexShader = `uniform mat4 outerRimLocalToBoard;
varying vec2 outerRimPoint;
` + shader.vertexShader
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
outerRimPoint = (outerRimLocalToBoard * vec4(position, 1.)).xz;
`)
        shader.fragmentShader = `uniform float outerRimSatin;
varying vec2 outerRimPoint;
` + shader.fragmentShader
        shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
// Include the narrow inward bevel and rounded returns, not only the broad outer rail.
// The black frame and bronze trim have separate boundaries to preserve the interior.
// The nameplate-side black bevel reaches farther inward than the opposite rail.
// Move only that boundary from z=-3.85 to -3.60; keep the front at z=+3.85.
vec2 rimQ = abs(outerRimPoint - vec2(0., .125)) - vec2(8.30 - .50, 3.725 - .50);
float rimDistance = length(max(rimQ, vec2(0.))) + min(max(rimQ.x, rimQ.y), 0.) - .50;
float rimExterior = smoothstep(-.045, .025, rimDistance);
float rimWarmth = max(0., diffuseColor.r - min(diffuseColor.g, diffuseColor.b)) / max(diffuseColor.r, .001);
float rimBronze = smoothstep(.52, .76, rimWarmth);
// The bronze strip extends inward beyond the black lip. Include its full width,
// rounded corners, and the bronze nameplate on the far rail.
vec2 bronzeQ = abs(outerRimPoint) - vec2(7.85 - .50, 3.40 - .50);
float bronzeDistance = length(max(bronzeQ, vec2(0.))) + min(max(bronzeQ.x, bronzeQ.y), 0.) - .50;
float bronzeExterior = smoothstep(-.045, .025, bronzeDistance);
float rimWeight = outerRimSatin * mix(rimExterior, bronzeExterior, rimBronze);
roughnessFactor = mix(roughnessFactor, max(roughnessFactor, .58), rimWeight);
`)
      }
      material.customProgramCacheKey = () => previousKey() + '|outer-rim-bronze-satin-v4'
      material.needsUpdate = true
    }
  })
  const finish = { setSatin(value: boolean) { enabled.value = value ? 1 : 0 } }
  finishes.set(model, finish)
  return finish
}

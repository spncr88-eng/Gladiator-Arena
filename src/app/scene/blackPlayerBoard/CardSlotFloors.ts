import * as THREE from 'three'
import seats from './card-seats.json'
import { createFloorRegions, floorInfluence, edgeInfluence, EQUIPMENT_IDS, REACTION_IDS } from './cardFloorMath.mjs'
import { reactionRimBands, reactionRimShader } from './reactionRimMath.mjs'
import { equipmentRimProfiles, equipmentRimShader } from './equipmentRimMath.mjs'
import { lowerScreenRecess } from './recess'

type Heights = { equipment: number; gladiator: number; reaction: number }
export type EquipmentSlotSettings = Record<string, { floor: number; left: number; right: number }>
export type ReactionSlotEdges = Record<string, { left: number; right: number }>
type ModelFit = { scale: number; rotation: [number, number, number]; position: [number, number, number] }

/** Per-preview materials and deformation attributes; cached GLB resources stay unchanged. */
export function createAdjustableCardFloors(source: THREE.Group, fit: ModelFit, unitsPerMm: number) {
  const model = source.clone(true)
  model.updateMatrixWorld(true)
  const matrix = new THREE.Matrix4().compose(new THREE.Vector3(...fit.position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...fit.rotation)), new THREE.Vector3().setScalar(fit.scale))
  const heights = { value: new Float32Array(7) }
  const leftEdges = { value: new Float32Array(9) }, rightEdges = { value: new Float32Array(9) }
  const regions = createFloorRegions(seats.groups, fit.scale)
  const rimShader = reactionRimShader(reactionRimBands(regions)) + equipmentRimShader(equipmentRimProfiles(regions)) + `
float cardLeftAmount(){float amount=cardLeftEdges[int(cardEdgeGroup)];return (cardEdgeGroup<.5||cardEdgeGroup>3.5)?max(amount,0.):amount;}
float cardRightAmount(){float amount=cardRightEdges[int(cardEdgeGroup)];return (cardEdgeGroup<.5||cardEdgeGroup>3.5)?max(amount,0.):amount;}
vec4 preservedRimShift(vec3 p){return reactionRimShift(p)+equipmentRimShift(p);}
`
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = []
  model.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    object.castShadow = object.receiveShadow = true
    const geometry = object.geometry.clone()
    geometries.push(geometry)
    object.geometry = geometry
    const localToBoard = matrix.clone().multiply(object.matrixWorld)
    lowerScreenRecess(geometry, localToBoard)
    const linear = new THREE.Matrix3().setFromMatrix4(localToBoard)
    const gradientToLocal = linear.clone().transpose()
    const up = new THREE.Vector3(0, 1, 0).applyMatrix3(linear.clone().invert())
    const right = new THREE.Vector3(1, 0, 0).applyMatrix3(linear.clone().invert())
    const positions = geometry.getAttribute('position')
    const data = new Float32Array(positions.count * 4), groups = new Uint8Array(positions.count)
    const leftData = new Float32Array(positions.count * 4), rightData = new Float32Array(positions.count * 4), edgeGroups = new Uint8Array(positions.count)
    const point = new THREE.Vector3(), gradient = new THREE.Vector3()
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(localToBoard)
      for (const region of regions) {
        for (const side of [-1, 1]) {
          const edge = edgeInfluence(region, side, point.x, point.y, point.z)
          if (!edge || edge.weight <= Math.max(leftData[i * 4], rightData[i * 4])) continue
          leftData.fill(0, i * 4, i * 4 + 4); rightData.fill(0, i * 4, i * 4 + 4)
          gradient.fromArray(edge.gradient).applyMatrix3(gradientToLocal)
          ;(side < 0 ? leftData : rightData).set([edge.weight, gradient.x, gradient.y, gradient.z], i * 4)
          edgeGroups[i] = region.edgeControlIndex
        }
        const influence = floorInfluence(region, point.x, point.y, point.z)
        if (!influence || influence.weight <= data[i * 4]) continue
        gradient.fromArray(influence.gradient).applyMatrix3(gradientToLocal)
        data.set([influence.weight, gradient.x, gradient.y, gradient.z], i * 4)
        groups[i] = region.controlIndex
      }
    }
    geometry.setAttribute('cardFloorData', new THREE.BufferAttribute(data, 4))
    geometry.setAttribute('cardFloorGroup', new THREE.BufferAttribute(groups, 1))
    geometry.setAttribute('cardLeftData', new THREE.BufferAttribute(leftData, 4))
    geometry.setAttribute('cardRightData', new THREE.BufferAttribute(rightData, 4))
    geometry.setAttribute('cardEdgeGroup', new THREE.BufferAttribute(edgeGroups, 1))
    geometry.computeBoundingBox(); geometry.boundingBox!.expandByScalar(10 * unitsPerMm * up.length())
    geometry.boundingSphere = geometry.boundingBox!.getBoundingSphere(new THREE.Sphere())
    function customize(material: THREE.Material) {
      materials.push(material)
      const prior = material.onBeforeCompile
      material.onBeforeCompile = (shader, renderer) => {
        prior.call(material, shader, renderer)
        shader.uniforms.cardFloorHeights = heights
        shader.uniforms.cardFloorUp = { value: up }
        shader.uniforms.cardEdgeRight = { value: right }
        shader.uniforms.cardLeftEdges = leftEdges
        shader.uniforms.cardRightEdges = rightEdges
        shader.uniforms.cardLocalToBoard = { value: localToBoard }
        shader.uniforms.cardGradientToLocal = { value: gradientToLocal }
        shader.vertexShader = `attribute vec4 cardFloorData;
attribute float cardFloorGroup;
attribute vec4 cardLeftData;
attribute vec4 cardRightData;
attribute float cardEdgeGroup;
uniform float cardFloorHeights[7];
uniform float cardLeftEdges[9];
uniform float cardRightEdges[9];
uniform vec3 cardFloorUp;
uniform vec3 cardEdgeRight;
float cardFloorHeight() {
  return cardFloorHeights[int(cardFloorGroup)];
}
` + rimShader + shader.vertexShader
        shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
float floorAmount = cardFloorHeight();
vec3 floorGradient = cardFloorData.yzw * floorAmount;
vec4 reactionRimNormal = preservedRimShift((cardLocalToBoard*vec4(position,1.)).xyz);
vec3 edgeGradient = -cardLeftData.yzw * cardLeftAmount() + cardRightData.yzw * cardRightAmount() + cardGradientToLocal*reactionRimNormal.yzw;
vec3 columnX = vec3(1.,0.,0.) + cardFloorUp * floorGradient.x + cardEdgeRight * edgeGradient.x;
vec3 columnY = vec3(0.,1.,0.) + cardFloorUp * floorGradient.y + cardEdgeRight * edgeGradient.y;
vec3 columnZ = vec3(0.,0.,1.) + cardFloorUp * floorGradient.z + cardEdgeRight * edgeGradient.z;
objectNormal = cross(columnY,columnZ)*objectNormal.x + cross(columnZ,columnX)*objectNormal.y + cross(columnX,columnY)*objectNormal.z;
`)
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
transformed += cardFloorUp * cardFloorHeight() * cardFloorData.x;
vec4 reactionRimPosition = preservedRimShift((cardLocalToBoard*vec4(position,1.)).xyz);
transformed += cardEdgeRight * (-cardLeftData.x * cardLeftAmount() + cardRightData.x * cardRightAmount() + reactionRimPosition.x);
`)
      }
      material.customProgramCacheKey = () => 'tripo-card-slots-v5-preserved-equipment-rims'
      return material
    }
    object.material = Array.isArray(object.material)
      ? object.material.map(material => customize(material.clone())) : customize(object.material.clone())
    object.customDepthMaterial = customize(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })) as THREE.MeshDepthMaterial
    object.customDistanceMaterial = customize(new THREE.MeshDistanceMaterial()) as THREE.MeshDistanceMaterial
  })
  return {
    model,
    setHeights(value: Heights, equipment: EquipmentSlotSettings = {}, reaction: ReactionSlotEdges = {}) {
      EQUIPMENT_IDS.forEach((id: string, i: number) => {
        heights.value[i] = (equipment[id]?.floor ?? 0) * unitsPerMm
        leftEdges.value[i] = (equipment[id]?.left ?? 0) * unitsPerMm
        rightEdges.value[i] = (equipment[id]?.right ?? 0) * unitsPerMm
      })
      REACTION_IDS.forEach((id: string, i: number) => {
        leftEdges.value[i + 5] = (reaction[id]?.left ?? 0) * unitsPerMm
        rightEdges.value[i + 5] = (reaction[id]?.right ?? 0) * unitsPerMm
      })
      heights.value[5] = value.gladiator * unitsPerMm; heights.value[6] = value.reaction * unitsPerMm
    },
    dispose() { geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose()) },
  }
}

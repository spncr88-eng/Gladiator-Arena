import * as THREE from 'three'

export type MatAccent = 'red' | 'blue' | 'green' | 'yellow'

/** Tint only the deep red fabric/enamel of the supplied art, before lighting.
 * One unchanged texture serves all seats; stone, gold, ink and slot geometry
 * keep the original color. Source intensity retains the fabric's folds/patina.
 */
export function characterMatMaterial(map: THREE.Texture, accent: MatAccent) {
  const material = new THREE.MeshStandardMaterial({
    map, roughness: 0.94, metalness: 0,
    // Printed face sits 0.001 above its backing. Keep it stable at table distance.
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  })
  material.name = `CharacterMat_${accent}`
  if (accent === 'red') return material

  const palette = {
    // Spencer's four-board reference: navy, forest emerald and amber gold.
    blue: { color: '#0b3b70', gain: 0.95 },
    green: { color: '#07533b', gain: 0.4 },
    yellow: { color: '#ffb51a', gain: 3.2 },
  } as const
  const tint = new THREE.Color(palette[accent].color)
  tint.multiplyScalar(palette[accent].gain / Math.max(tint.r, tint.g, tint.b))

  material.onBeforeCompile = shader => {
    shader.uniforms.matAccent = { value: tint }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 matAccent;')
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        #ifdef USE_MAP
          vec3 art = diffuseColor.rgb;
          // Linear-space red dominance rejects warm limestone and gold relief.
          float redDominance = (art.r - max(art.g, art.b)) / max(art.r, 0.0001);
          float accentMask = smoothstep(0.72, 0.86, redDominance);
          vec3 dyed = matAccent * art.r;
          diffuseColor.rgb = mix(art, dyed, accentMask);
        #endif
      `)
  }
  material.customProgramCacheKey = () => 'character-mat-accent-v1'
  return material
}

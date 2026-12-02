import * as THREE from 'three'

export type MatAccent = 'red' | 'blue' | 'green' | 'yellow'

/** Tint only the deep red fabric/enamel of the supplied art, before lighting.
 * One unchanged texture serves all seats; stone, gold, ink and slot geometry
 * keep the original color, except yellow's label/emblem ink is dark for contrast.
 * Source intensity retains the fabric's folds/patina.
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
    yellow: { color: '#ffb014', gain: 4.2 },
  } as const
  const tint = new THREE.Color(palette[accent].color)
  tint.multiplyScalar(palette[accent].gain / Math.max(tint.r, tint.g, tint.b))

  material.onBeforeCompile = shader => {
    shader.uniforms.matAccent = { value: tint }
    shader.uniforms.yellowInk = { value: accent === 'yellow' ? 1 : 0 }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `
        #include <common>
        uniform vec3 matAccent;
        uniform float yellowInk;
        // Source-art pixel bounds, not new lettering or a replacement texture.
        float inkRegion(vec2 p, vec4 bounds) {
          vec2 inside = smoothstep(bounds.xy - vec2(0.5), bounds.xy + vec2(0.5), p)
            * (1.0 - smoothstep(bounds.zw - vec2(0.5), bounds.zw + vec2(0.5), p));
          return inside.x * inside.y;
        }
      `)
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        #ifdef USE_MAP
          vec3 art = diffuseColor.rgb;
          // Linear-space red dominance rejects warm limestone and gold relief.
          float redDominance = (art.r - max(art.g, art.b)) / max(art.r, 0.0001);
          float accentMask = smoothstep(0.72, 0.86, redDominance);
          vec3 dyed = matAccent * art.r;
          diffuseColor.rgb = mix(art, dyed, accentMask);
          if (yellowInk > 0.5) {
            vec2 p = vec2(vMapUv.x * 1536.0, (1.0 - vMapUv.y) * 1024.0);
            // SPQR + laurels, GLADIATOR, STAMINA and FOCUS with their laurels.
            // Keep the gilded frames/fringes and sculpted equipment/dice icons.
            float labels = inkRegion(p, vec4(108.0, 12.0, 232.0, 135.0))
              + inkRegion(p, vec4(1303.0, 12.0, 1420.0, 135.0))
              + inkRegion(p, vec4(109.0, 211.0, 279.0, 239.0))
              + inkRegion(p, vec4(79.0, 211.0, 109.0, 251.0))
              + inkRegion(p, vec4(280.0, 211.0, 306.0, 251.0))
              + inkRegion(p, vec4(153.0, 797.0, 316.0, 831.0))
              + inkRegion(p, vec4(103.0, 795.0, 134.0, 837.0))
              + inkRegion(p, vec4(340.0, 795.0, 371.0, 837.0))
              + inkRegion(p, vec4(496.0, 797.0, 643.0, 831.0))
              + inkRegion(p, vec4(450.0, 795.0, 482.0, 837.0))
              + inkRegion(p, vec4(660.0, 795.0, 694.0, 837.0));
            float goldInk = (1.0 - smoothstep(0.60, 0.78, redDominance))
              * smoothstep(0.02, 0.07, art.r);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.006, 0.004, 0.002),
              min(labels, 1.0) * goldInk);
          }
        #endif
      `)
  }
  material.customProgramCacheKey = () => 'character-mat-accent-v2'
  return material
}

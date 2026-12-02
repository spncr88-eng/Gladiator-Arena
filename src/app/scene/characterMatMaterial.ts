import * as THREE from 'three'

export type MatAccent = 'red' | 'blue' | 'green' | 'yellow'

/** Tint only the deep red fabric/enamel of the supplied art, before lighting.
 * One unchanged texture serves all seats; stone, gold, ink and slot geometry
 * keep the original color. Yellow follows the latest reference: rich amber-gold
 * fabric, pale gold lettering/laurels and gold sculpted icons/frames.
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
    yellow: { color: '#ffb51b', gain: 2.25 },
  } as const
  const tint = new THREE.Color(palette[accent].color)
  tint.multiplyScalar(palette[accent].gain / Math.max(tint.r, tint.g, tint.b))

  material.onBeforeCompile = shader => {
    shader.uniforms.matAccent = { value: tint }
    shader.uniforms.yellowDetail = { value: accent === 'yellow' ? 1 : 0 }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `
        #include <common>
        uniform vec3 matAccent;
        uniform float yellowDetail;
        // Source-art pixel bounds, not new lettering or a replacement texture.
        float inkRegion(vec2 p, vec4 bounds) {
          vec2 inside = smoothstep(bounds.xy - vec2(0.5), bounds.xy + vec2(0.5), p)
            * (1.0 - smoothstep(bounds.zw - vec2(0.5), bounds.zw + vec2(0.5), p));
          return inside.x * inside.y;
        }
      `)
      .replace('#include <map_pars_fragment>', `
        #include <map_pars_fragment>
        #ifdef USE_MAP
          float originalGold(vec2 uv) {
            vec3 color = texture2D(map, uv).rgb;
            float red = (color.r - max(color.g, color.b)) / max(color.r, 0.0001);
            return (1.0 - smoothstep(0.60, 0.78, red))
              * smoothstep(0.02, 0.07, color.r);
          }
        #endif
      `)
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        #ifdef USE_MAP
          vec3 art = diffuseColor.rgb;
          // Linear-space red dominance rejects warm limestone and gold relief.
          float redDominance = (art.r - max(art.g, art.b)) / max(art.r, 0.0001);
          float accentMask = smoothstep(0.72, 0.86, redDominance);
          vec2 p = vec2(vMapUv.x * 1536.0, (1.0 - vMapUv.y) * 1024.0);
          if (yellowDetail > 0.5) {
            // Explicit faction-panel bounds keep all engraved stone outside
            // this treatment, even where its weathering is reddish brown.
            float fabric = inkRegion(p, vec4(93.0, 0.0, 247.0, 185.0))
              + inkRegion(p, vec4(1286.0, 0.0, 1439.0, 185.0))
              + inkRegion(p, vec4(67.0, 201.0, 316.0, 264.0))
              + inkRegion(p, vec4(74.0, 790.0, 389.0, 844.0))
              + inkRegion(p, vec4(421.0, 790.0, 729.0, 844.0))
              + inkRegion(p, vec4(813.0, 210.0, 894.0, 333.0))
              + inkRegion(p, vec4(813.0, 398.0, 894.0, 523.0))
              + inkRegion(p, vec4(813.0, 588.0, 894.0, 714.0))
              + inkRegion(p, vec4(813.0, 777.0, 894.0, 900.0));
            accentMask *= min(fabric, 1.0);
          }
          vec3 dyed = matAccent * art.r;
          // The reference's icon plaques have deeper amber backgrounds so
          // their unchanged gold metal relief remains distinct from the cloth.
          if (yellowDetail > 0.5 && p.x > 800.0 && p.x < 950.0) dyed *= 0.8;
          if (yellowDetail > 0.5 && p.y > 190.0 && p.x < 750.0) dyed *= 0.48;
          diffuseColor.rgb = mix(art, dyed, accentMask);
          if (yellowDetail > 0.5) {
            // Restore the master lettering, with warm ivory highlights over
            // its original gold relief. Stone engraving is outside these bounds.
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
            float lettering = (1.0 - smoothstep(0.60, 0.78, redDominance))
              * smoothstep(0.02, 0.07, art.r);
            vec3 paleGold = min(art.r * vec3(1.65, 1.42, 0.95), vec3(1.0));
            diffuseColor.rgb = mix(diffuseColor.rgb, paleGold, min(labels, 1.0) * lettering);
            if (labels > 0.0 && accentMask > 0.0) {
              vec2 pixel = vec2(1.0 / 1536.0, 1.0 / 1024.0);
              float goldHere = originalGold(vMapUv);
              float outline = max(
                max(originalGold(vMapUv + vec2(pixel.x, 0.0)),
                    originalGold(vMapUv - vec2(pixel.x, 0.0))),
                max(originalGold(vMapUv + vec2(0.0, pixel.y)),
                    originalGold(vMapUv - vec2(0.0, pixel.y))));
              float shadow = originalGold(vMapUv + vec2(-1.5, 1.5) * pixel);
              float contrast = min(labels, 1.0) * accentMask
                * max(max(0.0, outline - goldHere) * 0.75, max(0.0, shadow - goldHere) * 0.3);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.016, 0.004), contrast);
            }
          }
        #endif
      `)
  }
  material.customProgramCacheKey = () => 'character-mat-accent-v5'
  return material
}

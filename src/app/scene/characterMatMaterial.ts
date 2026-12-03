import * as THREE from 'three'
import { MAT_ART, MAT_FACTION_REGIONS, MAT_PALE_GOLD_REGIONS } from './characterMatArtwork'

export type MatAccent = 'red' | 'blue' | 'green' | 'yellow'

/** Tint only the deep red fabric/enamel of the supplied art, before lighting.
 * One unchanged texture serves all seats; stone, gold, ink and slot geometry
 * keep the original color. Yellow follows the latest reference: rich amber-gold
 * fabric, pale gold lettering/laurels and gold sculpted icons/frames.
 * Source intensity retains the fabric's folds/patina.
 */
export function characterMatMaterial(map: THREE.Texture, accent: MatAccent) {
  const material = new THREE.MeshStandardMaterial({
    map, roughness: 0.94, metalness: 0, alphaTest: 0.5,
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

  const regionMask = (regions: readonly (readonly number[])[]) => regions
    .map(bounds => `inkRegion(p, vec4(${bounds.map(value => value.toFixed(1)).join(', ')}))`).join(' + ')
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
          vec2 p = vec2(vMapUv.x * ${MAT_ART.width.toFixed(1)}, (1.0 - vMapUv.y) * ${MAT_ART.height.toFixed(1)});
          // Restrict every faction dye to its fabric/enamel regions.
          float fabric = ${regionMask(MAT_FACTION_REGIONS)};
          accentMask *= min(fabric, 1.0);
          vec3 dyed = matAccent * art.r;
          // Banners, resource headings and dice plaques share the same yellow.
          // Only the Gladiator portrait title retains its deeper background.
          if (yellowDetail > 0.5 && p.y > 232.0 && p.y < 283.0 && p.x < 360.0) dyed *= 0.48;
          diffuseColor.rgb = mix(art, dyed, accentMask);
          if (yellowDetail > 0.5) {
            // Restore the master lettering, with warm ivory highlights over
            // its original gold relief. Stone engraving is outside these bounds.
            float labels = ${regionMask(MAT_PALE_GOLD_REGIONS)};
            float lettering = (1.0 - smoothstep(0.60, 0.78, redDominance))
              * smoothstep(0.02, 0.07, art.r);
            vec3 paleGold = min(art.r * vec3(1.65, 1.42, 0.95), vec3(1.0));
            diffuseColor.rgb = mix(diffuseColor.rgb, paleGold, min(labels, 1.0) * lettering);
            if (labels > 0.0 && accentMask > 0.0) {
              vec2 pixel = vec2(1.0 / ${MAT_ART.width.toFixed(1)}, 1.0 / ${MAT_ART.height.toFixed(1)});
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
  material.customProgramCacheKey = () => 'stone-character-mat-v1'
  return material
}

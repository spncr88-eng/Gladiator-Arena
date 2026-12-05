import * as THREE from 'three'

/** Grade the board ink in the renderer, retaining the original approved artwork. */
export function ornateMaterial(parameters: THREE.MeshBasicMaterialParameters, surfaceGain = 1) {
  const material = new THREE.MeshBasicMaterial({ ...parameters, toneMapped: false })
  material.onBeforeCompile = shader => {
    shader.uniforms.boardSurfaceGain = { value: surfaceGain }
    shader.fragmentShader = 'uniform float boardSurfaceGain;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      // A small midtone lift keeps parchment readable without bleaching the gold.
      float redRatio = diffuseColor.r / max(max(diffuseColor.g, diffuseColor.b), 0.003);
      float redInk = smoothstep(2.0, 3.5, redRatio)
        * (1.0 - smoothstep(0.16, 0.30, diffuseColor.g / max(diffuseColor.r, 0.003)))
        * smoothstep(0.55, 0.95, diffuseColor.b / max(diffuseColor.g, 0.003));
      diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(0.94)) * 1.12;
      // Lift the oxblood print toward crimson; preserve its texture and shading.
      vec3 crimson = diffuseColor.rgb * vec3(2.15, 1.25, 1.15) + vec3(0.025, 0.003, 0.002);
      diffuseColor.rgb = mix(diffuseColor.rgb, crimson, redInk);
      #ifdef USE_MAP
        // Adjust only the open board surface, keeping the perimeter gold and title consistent.
        float interior = smoothstep(0.025, 0.05, vMapUv.x)
          * (1.0 - smoothstep(0.95, 0.975, vMapUv.x))
          * smoothstep(0.045, 0.075, vMapUv.y)
          * (1.0 - smoothstep(0.91, 0.94, vMapUv.y));
        diffuseColor.rgb *= mix(1.0, boardSurfaceGain, interior);
      #endif
    `)
  }
  material.customProgramCacheKey = () => 'ornate-surface-balance-v3'
  return material
}

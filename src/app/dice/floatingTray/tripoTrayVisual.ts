import * as THREE from 'three'
import type { FloatingTrayParams } from './floatingTrayTypes'

export type FloatingTrayVisual = 'original' | 'wooden' | 'tripo'
export const TRIPO_TRAY_URL = '/models/props/floating-tray/tripo-experimental.glb'

/** Wooden is the approved daily tray; other shells remain explicit review options. */
export function requestedTrayVisual(search: string): FloatingTrayVisual {
  const tray = new URLSearchParams(search).get('tray')
  return tray === 'tripo' || tray === 'original' ? tray : 'wooden'
}

/** The imported mesh is visual only. Gameplay continues to use floatingTrayInterior. */
export function fitTripoGeometry(source: THREE.BufferGeometry, params: FloatingTrayParams) {
  const geometry = source.clone()
  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const direction = new THREE.Vector3()
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    const sy = y <= .080001 ? params.floorThickness / .08 : params.wallHeight / .42
    position.setXYZ(i, position.getX(i) * params.width / 4.4,
      y <= .080001 ? y * params.floorThickness / .08 : params.floorThickness + (y - .08) * params.wallHeight / .42,
      position.getZ(i) * params.depth / 3.2)
    if (normal) {
      direction.set(normal.getX(i) * 4.4 / params.width, normal.getY(i) / sy,
        normal.getZ(i) * 3.2 / params.depth).normalize()
      normal.setXYZ(i, direction.x, direction.y, direction.z)
    }
  }
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}

/** Recolor the baked blue/cyan trim, preserving the neutral body texture. */
export function createTripoMaterial(source: THREE.MeshStandardMaterial) {
  const material = source.clone()
  const teamColor = { value: new THREE.Color('#0034ff') }
  const glowStrength = { value: 1.15 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tripoTeamColor = teamColor
    shader.uniforms.tripoGlowStrength = glowStrength
    shader.fragmentShader = `uniform vec3 tripoTeamColor;\nuniform float tripoGlowStrength;\n${shader.fragmentShader}`
      .replace('#include <map_fragment>', `#include <map_fragment>
        float tripoBlue = max(0.0, diffuseColor.b - max(diffuseColor.r * 1.4, diffuseColor.g * 0.7));
        float tripoMask = smoothstep(0.008, 0.09, tripoBlue);
        float tripoBrightness = max(diffuseColor.b, diffuseColor.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, tripoTeamColor * tripoBrightness, tripoMask);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += tripoTeamColor * tripoBrightness * tripoMask * tripoGlowStrength * 2.4;`)
  }
  material.customProgramCacheKey = () => 'tripo-team-trim-v1'
  const setTeamGlow = (color: string, strength: number) => {
    teamColor.value.set(color)
    glowStrength.value = strength
  }
  return { material, teamColor, glowStrength, setTeamGlow }
}

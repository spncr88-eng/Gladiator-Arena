import { useLayoutEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

export const CARD_RENDERING_STANDARD = 'gladiator-arena.digital-card-face/1'

/** Approved Padded Vest settings. Texture ownership remains with the asset cache. */
export function configureCardTexture<T extends THREE.Texture>(map: T, maxAnisotropy = 16): T {
  const anisotropy = Math.max(1, maxAnisotropy)
  if (map.colorSpace !== THREE.SRGBColorSpace || map.minFilter !== THREE.LinearMipmapLinearFilter
    || map.magFilter !== THREE.LinearFilter || !map.generateMipmaps || map.anisotropy !== anisotropy) {
    map.colorSpace = THREE.SRGBColorSpace
    map.minFilter = THREE.LinearMipmapLinearFilter
    map.magFilter = THREE.LinearFilter
    map.generateMipmaps = true
    map.anisotropy = anisotropy
    map.needsUpdate = true
  }
  return map
}

export const CARD_FACE_SETTINGS = {
  color: '#ffffff', toneMapped: false, fog: false, side: THREE.FrontSide,
  transparent: true, alphaTest: .1, depthTest: true, depthWrite: true,
  polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
} as const

/** The same material serves front/back, static images and explicitly updated canvases. */
export function DigitalCardMaterial({ map }: { map?: THREE.Texture }) {
  const { gl, invalidate } = useThree()
  useLayoutEffect(() => {
    if (map) configureCardTexture(map, gl.capabilities.getMaxAnisotropy())
    invalidate()
  }, [map, gl, invalidate])
  // Removing a texture changes shader defines. Recreate on visibility changes so
  // a cached USE_MAP program cannot retain the previously visible face.
  return <meshBasicMaterial key={map ? 'artwork' : 'withheld'} {...CARD_FACE_SETTINGS} map={map ?? null} color={map ? '#ffffff' : '#17130e'} />
}

/** Opt-in dynamic content: no animation loop or per-frame upload for ordinary cards. */
export function updateCardArtwork(map: THREE.Texture, invalidate: () => void) {
  map.needsUpdate = true
  invalidate()
}

/** Local XY front at z=0; thickness extends behind it. Invisible to piece hit testing. */
export function CardBody({ width, height, thickness = .002 }: { width: number; height: number; thickness?: number }) {
  return <RoundedBox args={[width, height, thickness]} position={[0, 0, -thickness / 2]}
    radius={Math.min(thickness / 4, width / 50, height / 50)} smoothness={2} castShadow receiveShadow raycast={() => {}}>
    <meshStandardMaterial color="#1a140e" roughness={.82} metalness={0} />
  </RoundedBox>
}

export function visibleCardMaps(front: THREE.Texture | undefined, back: THREE.Texture | undefined, frontAllowed: boolean) {
  // Never substitute front artwork when a back is absent or a front is unauthorized.
  return { front: frontAllowed ? front : undefined, back }
}

/** Category-independent card visual; interaction, flips and layout remain with the caller. */
export function CardVisual({ width, height, thickness = .002, front, back, frontAllowed = true, body = true }: {
  width: number; height: number; thickness?: number; front?: THREE.Texture; back?: THREE.Texture
  frontAllowed?: boolean; body?: boolean
}) {
  const maps = useMemo(() => visibleCardMaps(front, back, frontAllowed), [front, back, frontAllowed])
  return <group name="PhysicalCardDigitalArtwork">
    {body && <CardBody width={width} height={height} thickness={thickness} />}
    <mesh castShadow={false} receiveShadow={false}>
      <planeGeometry args={[width, height]} /><DigitalCardMaterial map={maps.front} />
    </mesh>
    <mesh position={[0, 0, -thickness]} rotation={[0, Math.PI, 0]} castShadow={false} receiveShadow={false}>
      <planeGeometry args={[width, height]} /><DigitalCardMaterial map={maps.back} />
    </mesh>
  </group>
}

import { Suspense, useEffect, useMemo, type Ref } from 'react'
import { TripoTrayFallback, TripoTrayShell } from './TripoTrayShell'
import type { FloatingTrayVisual } from './tripoTrayVisual'
import { useTraySelection } from './traySelection'
import { WoodenTrayShell } from './WoodenTrayShell'
import * as THREE from 'three'
import { createFloatingTrayGeometry } from './createFloatingTrayGeometry'
import {
  DEFAULT_FLOATING_TRAY,
  floatingTrayInterior,
  type FloatingTrayParams,
} from './floatingTrayTypes'

export type FloatingDiceTrayProps = {
  /** Experimental visual shell; does not supply collision or animation. */
  visual?: FloatingTrayVisual
  /** Partial overrides; merges with DEFAULT_FLOATING_TRAY. */
  params?: Partial<FloatingTrayParams>
  /** Optional world position (local origin at tray center on the ground plane). */
  position?: [number, number, number]
  /** Show soft ground catch-light under the float. */
  showGroundCatch?: boolean
  /** Body group, so a caller can ease it down onto the ground plane. */
  bodyRef?: Ref<THREE.Group>
}

function softGlowTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.05,
    size / 2,
    size / 2,
    size * 0.5,
  )
  g.addColorStop(0, 'rgba(255,255,255,0.95)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.35)')
  g.addColorStop(0.7, 'rgba(255,255,255,0.08)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Procedural floating dice tray — charcoal body, recessed floor, neon rims.
 * Presentation only; no combat / roll wiring.
 */
export function FloatingDiceTray({
  params: overrides,
  visual: overrideVisual,
  position = [0, 0, 0],
  showGroundCatch = true,
  bodyRef,
}: FloatingDiceTrayProps) {
  const selectedVisual = useTraySelection()
  const visual = overrideVisual ?? selectedVisual
  const params = useMemo(
    () => ({ ...DEFAULT_FLOATING_TRAY, ...overrides }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stable by field values
    [
      overrides?.width,
      overrides?.depth,
      overrides?.wallHeight,
      overrides?.wallThickness,
      overrides?.cornerChamfer,
      overrides?.bevelSize,
      overrides?.floorThickness,
      overrides?.bodyColor,
      overrides?.floorColor,
      overrides?.bodyRoughness,
      overrides?.bodyMetalness,
      overrides?.floorRoughness,
      overrides?.glowColor,
      overrides?.glowIntensity,
      overrides?.underglowIntensity,
      overrides?.floatHeight,
      overrides?.rimSize,
    ],
  )

  const interior = useMemo(() => floatingTrayInterior(params), [params])

  const geometry = useMemo(() => createFloatingTrayGeometry(params), [params])
  useEffect(() => () => geometry.dispose(), [geometry])

  const glowMap = useMemo(() => softGlowTexture(), [])
  useEffect(() => () => glowMap.dispose(), [glowMap])

  const bodyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: params.bodyColor,
        roughness: params.bodyRoughness,
        metalness: params.bodyMetalness,
      }),
    [params.bodyColor, params.bodyRoughness, params.bodyMetalness],
  )

  const floorMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: params.floorColor,
        roughness: params.floorRoughness,
        metalness: 0.18,
      }),
    [params.floorColor, params.floorRoughness],
  )

  const rimMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: params.glowColor,
        emissive: params.glowColor,
        emissiveIntensity: 2.4 * params.glowIntensity,
        roughness: 0.25,
        metalness: 0.1,
        toneMapped: false,
      }),
    [params.glowColor, params.glowIntensity],
  )

  const softRimMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: params.glowColor,
        transparent: true,
        opacity: 0.22 * params.glowIntensity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [params.glowColor, params.glowIntensity],
  )

  const catchMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: glowMap,
        color: params.glowColor,
        transparent: true,
        opacity: 0.55 * params.underglowIntensity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [glowMap, params.glowColor, params.underglowIntensity],
  )

  useEffect(
    () => () => {
      bodyMat.dispose()
      floorMat.dispose()
      rimMat.dispose()
      softRimMat.dispose()
      catchMat.dispose()
    },
    [bodyMat, floorMat, rimMat, softRimMat, catchMat],
  )

  const trayY = params.floatHeight
  const softScale = Math.max(params.width, params.depth) * 1.15

  const originalBody = (<>
        <mesh
          geometry={geometry.walls}
          material={bodyMat}
          castShadow
          receiveShadow
          userData={{ floatingTrayInterior: interior }}
        />
        <mesh
          geometry={geometry.floor}
          material={floorMat}
          castShadow
          receiveShadow
        />
  </>)

  return (
    <group position={position}>
      <group ref={bodyRef} position={[0, trayY, 0]}>
        {visual !== 'original' ? (
          <>
            <TripoTrayFallback key={visual} fallback={originalBody}>
              <Suspense fallback={originalBody}>
                {visual === 'wooden' ? <WoodenTrayShell params={params} /> : <TripoTrayShell params={params} />}
              </Suspense>
            </TripoTrayFallback>
            {/* Keep the exact original pointer/drag surface; imported topology is visual only. */}
            <mesh geometry={geometry.walls} userData={{ floatingTrayInterior: interior }}>
              <meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false} />
            </mesh>
            <mesh geometry={geometry.floor}>
              <meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false} />
            </mesh>
          </>
        ) : originalBody}

        {visual !== 'wooden' && <>
          <mesh geometry={geometry.upperRim} material={rimMat} />
          <mesh geometry={geometry.upperRim} material={softRimMat} scale={[1.04, 1.04, 1.04]} />
        </>}
        <mesh geometry={geometry.lowerRim} material={rimMat} />
        <mesh
          geometry={geometry.lowerRim}
          material={softRimMat}
          scale={[1.05, 1.05, 1.05]}
        />

        <pointLight
          color={params.glowColor}
          intensity={1.8 * params.underglowIntensity}
          distance={Math.max(params.width, params.depth) * 1.8}
          decay={2}
          position={[0, -0.12, 0]}
        />
        <pointLight
          color={params.glowColor}
          intensity={0.55 * params.glowIntensity}
          distance={Math.max(params.width, params.depth) * 1.2}
          decay={2}
          position={[0, params.floorThickness + params.wallHeight * 0.6, 0]}
        />
      </group>

      {showGroundCatch && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.01, 0]}
          material={catchMat}
          scale={[softScale * 0.55, softScale * 0.4, 1]}
        >
          <planeGeometry args={[1, 1]} />
        </mesh>
      )}
    </group>
  )
}

export { floatingTrayInterior, DEFAULT_FLOATING_TRAY }
export type {
  FloatingTrayParams,
  FloatingTrayInterior,
} from './floatingTrayTypes'

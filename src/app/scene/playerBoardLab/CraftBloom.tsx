import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { HalfFloatType, Vector2, WebGLRenderTarget } from 'three'

/** Soft bloom for emissive vitals cells — kept restrained so the board stays readable. */
export function CraftBloom({
  strength = 0.38,
  radius = 0.42,
  threshold = 0.72,
}: {
  strength?: number
  radius?: number
  threshold?: number
}) {
  const { gl, scene, camera, size } = useThree()
  const pipeline = useMemo(() => {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 })
    const composer = new EffectComposer(gl, target)
    const render = new RenderPass(scene, camera)
    const bloom = new UnrealBloomPass(new Vector2(1, 1), strength, radius, threshold)
    const output = new OutputPass()
    composer.addPass(render)
    composer.addPass(bloom)
    composer.addPass(output)
    return { composer, render, bloom, output }
  }, [gl, scene, camera, strength, radius, threshold])

  useEffect(() => {
    pipeline.composer.setPixelRatio(Math.min(gl.getPixelRatio(), 1.5))
    pipeline.composer.setSize(size.width, size.height)
    pipeline.bloom.resolution.set(size.width, size.height)
  }, [pipeline, gl, size.width, size.height])

  useEffect(() => () => {
    pipeline.render.dispose()
    pipeline.bloom.dispose()
    pipeline.output.dispose()
    pipeline.composer.dispose()
  }, [pipeline])

  useFrame((_, delta) => {
    pipeline.composer.render(delta)
  }, 1)

  return null
}

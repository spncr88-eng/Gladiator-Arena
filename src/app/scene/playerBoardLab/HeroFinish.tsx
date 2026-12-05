import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { HalfFloatType, WebGLRenderTarget } from 'three'

/** Contact shading makes the real pocket walls and component thickness legible. */
export function HeroFinish() {
  const { gl, scene, camera, size } = useThree()
  const pipeline = useMemo(() => {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 })
    const composer = new EffectComposer(gl, target)
    const render = new RenderPass(scene, camera)
    const ao = new GTAOPass(scene, camera)
    ao.updateGtaoMaterial({ radius: 0.18, thickness: 0.15, scale: 0.9, samples: 16 })
    ao.updatePdMaterial({ radius: 4, samples: 8 })
    ao.blendIntensity = 0.35
    const output = new OutputPass()
    composer.addPass(render); composer.addPass(ao); composer.addPass(output)
    return { composer, render, ao, output }
  }, [gl, scene, camera])
  useEffect(() => {
    pipeline.composer.setPixelRatio(Math.min(gl.getPixelRatio(), 1.5))
    pipeline.composer.setSize(size.width, size.height)
  }, [pipeline, gl, size.width, size.height])
  useEffect(() => () => {
    pipeline.render.dispose(); pipeline.ao.dispose(); pipeline.output.dispose(); pipeline.composer.dispose()
  }, [pipeline])
  useFrame((_, delta) => pipeline.composer.render(delta), 1)
  return null
}

export function HeroTable() {
  return <mesh position={[0, -0.31, 0]} receiveShadow>
    <boxGeometry args={[38, 0.58, 38]} />
    <meshStandardMaterial color="#35251d" roughness={0.78} metalness={0} envMapIntensity={0.18} />
  </mesh>
}

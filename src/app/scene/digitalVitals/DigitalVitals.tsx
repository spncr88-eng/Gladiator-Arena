import { useEffect, useMemo, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { createDisplay, loadArtwork, type Artwork } from './artwork'
import { PORTRAIT, portraitBase, drawPortrait } from './portrait'
import { RESOURCE_IDS, resourceFraction, transitionFraction, type Resources, type FocusColor } from './resource'

type Screen = { position: [number, number, number]; rotation?: [number, number, number]; width: number; depth: number }
type Prepared = { art: Artwork; backgrounds: Record<FocusColor, HTMLCanvasElement> }
let assets: Promise<Prepared> | undefined
function prepareArtwork() {
  assets ??= loadArtwork().then(art => ({ art, backgrounds: { purple: portraitBase(art.base), blue: portraitBase(art.blueBase) } }))
    .catch(error => { assets = undefined; throw error })
  return assets
}

export function DigitalVitals({ screen, resources: input, focusColor = 'purple', smooth = false, glow = 0, onError }: {
  screen: Screen; resources: Resources; focusColor?: FocusColor; smooth?: boolean; glow?: number; onError?: (error: string) => void
}) {
  const { current: health, max: healthMax } = input.health
  const { current: stamina, max: staminaMax } = input.stamina
  const { current: focus, max: focusMax } = input.focus
  const resources = useMemo(() => ({ health: { current: health, max: healthMax },
    stamina: { current: stamina, max: staminaMax }, focus: { current: focus, max: focusMax } }),
  [health, healthMax, stamina, staminaMax, focus, focusMax])
  const invalidate = useThree(state => state.invalidate)
  const maxAnisotropy = useThree(state => state.gl.capabilities.getMaxAnisotropy())
  const [display] = useState(() => {
    const result = createDisplay(PORTRAIT.width, PORTRAIT.height)
    const ctx = result.surface.getContext('2d')!
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, result.surface.width, result.surface.height)
    result.texture.anisotropy = maxAnisotropy
    return result
  })
  const [prepared, setPrepared] = useState<Prepared | null>(null)
  const fractions = useRef(RESOURCE_IDS.map(id => resourceFraction(resources[id])))
  useEffect(() => {
    let active = true
    prepareArtwork().then(result => { if (active) { setPrepared(result); invalidate() } })
      .catch(error => { if (active) onError?.(String(error)) })
    return () => { active = false }
  }, [invalidate, onError])
  useEffect(() => () => display.texture.dispose(), [display])
  useEffect(() => {
    if (!prepared) return
    const start = performance.now(), from = [...fractions.current], target = RESOURCE_IDS.map(id => resourceFraction(resources[id]))
    const animate = smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    const draw = (now: number) => {
      fractions.current = target.map((to, i) => animate ? transitionFraction(from[i], to, now - start) : to)
      drawPortrait(display, prepared.art, prepared.backgrounds, resources, fractions.current, focusColor, glow)
      invalidate()
      if (animate && now - start < 360) frame = requestAnimationFrame(draw)
    }
    draw(start)
    return () => cancelAnimationFrame(frame)
  }, [prepared, resources, focusColor, smooth, glow, display, invalidate])
  return <group position={screen.position} rotation={screen.rotation ?? [0, 0, 0]} name="Tripo_Digital_Status_Screen">
    <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => {}}>
      <planeGeometry args={[screen.width, screen.depth]} />
      <meshBasicMaterial map={display.texture} color="#ffffff"
        toneMapped={false} fog={false} polygonOffset polygonOffsetFactor={-1} />
    </mesh>
  </group>
}

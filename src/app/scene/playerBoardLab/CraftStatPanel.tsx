import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { chamferedRectShape, chamferedRectPerimeter } from '../../dice/floatingTray/createFloatingTrayGeometry'
import { bodyMaterial, CRAFT, recessMaterial, rimMaterial, softRimMaterial } from './craftMaterials'

type Meter = { id: 'health' | 'stamina' | 'focus'; label: string; value: number; max: number; color: string }

const METERS: Meter[] = [
  { id: 'health', label: 'HEALTH', value: 10, max: 10, color: '#e23b32' },
  { id: 'stamina', label: 'STAMINA', value: 4, max: 6, color: '#e6b422' },
  { id: 'focus', label: 'FOCUS', value: 3, max: 8, color: '#9b5cff' },
]

function extrude(shape: THREE.Shape, depth: number, bevel: number) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0.001, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 2, curveSegments: 1,
  })
  geo.rotateX(-Math.PI / 2)
  geo.computeVertexNormals()
  return geo
}

function drawIcon(ctx: CanvasRenderingContext2D, id: Meter['id'], x: number, y: number, size: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.lineWidth = size * 0.08
  ctx.lineJoin = 'round'
  if (id === 'health') {
    const s = size * 0.5
    ctx.beginPath()
    ctx.moveTo(0, s * 0.7)
    ctx.bezierCurveTo(s * 0.95, s * 0.15, s * 0.85, -s * 0.55, 0, -s * 0.2)
    ctx.bezierCurveTo(-s * 0.85, -s * 0.55, -s * 0.95, s * 0.15, 0, s * 0.7)
    ctx.fill()
  } else if (id === 'stamina') {
    ctx.beginPath()
    ctx.moveTo(-size * 0.12, -size * 0.48)
    ctx.lineTo(size * 0.22, -size * 0.08)
    ctx.lineTo(size * 0.02, -size * 0.08)
    ctx.lineTo(size * 0.18, size * 0.48)
    ctx.lineTo(-size * 0.22, size * 0.05)
    ctx.lineTo(-size * 0.02, size * 0.05)
    ctx.closePath()
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2)
    ctx.moveTo(0, -size * 0.48)
    ctx.lineTo(0, size * 0.48)
    ctx.moveTo(-size * 0.48, 0)
    ctx.lineTo(size * 0.48, 0)
    ctx.moveTo(-size * 0.34, -size * 0.34)
    ctx.lineTo(size * 0.34, size * 0.34)
    ctx.moveTo(size * 0.34, -size * 0.34)
    ctx.lineTo(-size * 0.34, size * 0.34)
    ctx.stroke()
  }
  ctx.restore()
}

/** Shared meter face for craft studies and the assembled Concept C board. */
export function paintCraftMeters(meters: Meter[] = METERS, mode: 'study' | 'board' = 'study') {
  const board = mode === 'board'
  const w = board ? 1536 : 1280
  const h = board ? 2048 : 1600
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#05070b'
  ctx.fillRect(0, 0, w, h)

  const pad = board ? 48 : 72
  ctx.fillStyle = '#8b95a3'
  ctx.font = board ? '700 48px "Segoe UI", system-ui, sans-serif' : '600 44px "Segoe UI", system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('GLADIATOR SYSTEMS', pad, board ? 70 : 88)

  const headerH = board ? 110 : 160
  const footer = board ? 36 : 40
  const row = board ? Math.floor((h - headerH - footer) / meters.length) : 340
  let y = headerH
  const valueSize = board ? 220 : 150
  const maxSize = board ? 100 : 72
  const barH = board ? Math.min(168, Math.floor(row * 0.34)) : 96
  const icon = board ? 120 : 72
  for (const meter of meters) {
    drawIcon(ctx, meter.id, pad + icon * 0.55, y + icon * 0.15, icon, meter.color)

    ctx.fillStyle = '#dce3ec'
    ctx.font = board ? '800 72px "Segoe UI", system-ui, sans-serif' : '700 48px "Segoe UI", system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(meter.label, pad + icon + 40, y + (board ? 52 : 24))

    const valueY = y + (board ? 58 : 36)
    ctx.fillStyle = '#f8fbff'
    ctx.font = `600 ${valueSize}px "Segoe UI", system-ui, sans-serif`
    ctx.textAlign = 'right'
    const valueStr = String(meter.value)
    const maxStr = `/ ${meter.max}`
    ctx.font = `600 ${maxSize}px "Segoe UI", system-ui, sans-serif`
    const maxW = ctx.measureText(maxStr).width
    ctx.font = `600 ${valueSize}px "Segoe UI", system-ui, sans-serif`
    ctx.fillText(valueStr, w - pad - maxW - 18, valueY)
    ctx.fillStyle = '#a8b4c2'
    ctx.font = `700 ${maxSize}px "Segoe UI", system-ui, sans-serif`
    ctx.fillText(maxStr, w - pad, valueY)

    const barX = pad, barW = w - pad * 2, barY = y + (board ? Math.floor(row * 0.42) : 78)
    // Dark instrument channel
    ctx.fillStyle = '#080a0e'
    ctx.beginPath()
    ctx.roundRect(barX, barY, barW, barH, 6)
    ctx.fill()
    ctx.strokeStyle = '#1a222c'
    ctx.lineWidth = 2
    ctx.stroke()

    const gap = board ? 8 : 7
    const segW = (barW - gap * (meter.max - 1)) / meter.max
    for (let i = 0; i < meter.max; i++) {
      const x = barX + i * (segW + gap)
      const on = i < meter.value
      const inset = board ? 5 : 6
      if (on) {
        // Flat illuminated indicator — soft core, not glossy plastic
        ctx.fillStyle = meter.color
        ctx.globalAlpha = 0.22
        ctx.beginPath()
        ctx.roundRect(x, barY + inset - 2, segW, barH - inset * 2 + 4, 4)
        ctx.fill()
        ctx.globalAlpha = 1
        const core = ctx.createLinearGradient(x, barY, x, barY + barH)
        core.addColorStop(0, '#ffffff33')
        core.addColorStop(0.35, meter.color)
        core.addColorStop(1, '#00000044')
        ctx.fillStyle = core
        ctx.beginPath()
        ctx.roundRect(x, barY + inset, segW, barH - inset * 2, 4)
        ctx.fill()
        ctx.fillStyle = '#ffffff55'
        ctx.fillRect(x + segW * 0.18, barY + inset + 3, segW * 0.64, Math.max(3, barH * 0.08))
      } else {
        ctx.fillStyle = '#10141a'
        ctx.beginPath()
        ctx.roundRect(x, barY + inset, segW, barH - inset * 2, 4)
        ctx.fill()
        ctx.strokeStyle = '#243040'
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.fillStyle = '#06080c'
        ctx.fillRect(x + segW * 0.2, barY + barH / 2 - 4, segW * 0.6, 8)
      }
    }
    y += row
  }

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 16
  map.needsUpdate = true
  return map
}

/** Premium inset digital instrument — health / stamina / focus. */
export function CraftStatPanel({ width = 2.55, depth = 3.35 }: { width?: number; depth?: number }) {
  const display = useMemo(() => paintCraftMeters(METERS), [])
  const shell = useMemo(() => {
    const halfW = width / 2, halfD = depth / 2
    const body = extrude(chamferedRectShape(halfW + 0.07, halfD + 0.07, 0.16), 0.2, 0.024)
    const frameShape = chamferedRectShape(halfW, halfD, 0.14)
    frameShape.holes.push(chamferedRectShape(halfW - 0.16, halfD - 0.18, 0.08))
    const frame = extrude(frameShape, 0.1, 0.02)
    frame.translate(0, 0.2, 0)
    const well = extrude(chamferedRectShape(halfW - 0.16, halfD - 0.18, 0.08), 0.05, 0.008)
    well.translate(0, 0.16, 0)
    const topY = 0.3
    const rim = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(chamferedRectPerimeter(halfW - 0.05, halfD - 0.05, 0.12, topY), true, 'catmullrom', 0.05),
      80, 0.02, 8, true,
    )
    return { body, frame, well, rim, topY }
  }, [width, depth])

  const mats = useMemo(() => ({
    body: bodyMaterial(),
    frame: bodyMaterial(CRAFT.gunmetal),
    well: recessMaterial('#05070a'),
    rim: rimMaterial(0.65),
    soft: softRimMaterial(0.55),
  }), [])

  useEffect(() => () => {
    display.dispose()
    shell.body.dispose(); shell.frame.dispose(); shell.well.dispose(); shell.rim.dispose()
    Object.values(mats).forEach(m => m.dispose())
  }, [display, shell, mats])

  return <group name="CraftStatPanel">
    <mesh geometry={shell.body} material={mats.body} castShadow receiveShadow />
    <mesh geometry={shell.frame} material={mats.frame} castShadow receiveShadow />
    <mesh geometry={shell.well} material={mats.well} receiveShadow />
    <mesh position={[0, 0.255, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[width - 0.4, depth - 0.44]} />
      <meshStandardMaterial map={display} roughness={0.42} metalness={0.04} />
    </mesh>
    <mesh geometry={shell.rim} material={mats.rim} />
    <mesh geometry={shell.rim} material={mats.soft} scale={[1.03, 1.03, 1.03]} />
  </group>
}

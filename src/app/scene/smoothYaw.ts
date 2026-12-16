import { useLayoutEffect, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'

/** Shortest signed turn from `from` to `to`, in (-PI, PI]. */
export function yawDelta(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from))
}

function smoothstep(t: number): number {
  const u = Math.min(1, Math.max(0, t))
  return u * u * (3 - 2 * u)
}

/** Yaw at progress `t` (0–1) along the short arc. */
export function yawAlong(from: number, to: number, t: number): number {
  return from + yawDelta(from, to) * smoothstep(t)
}

/** Pause on the landing facing before the turn starts. */
export const ENEMY_TURN_HOLD = 0.08

/** How long the turn itself takes. A wider angle gets a little more time. */
export function enemyTurnDuration(from: number, to: number): number {
  const span = Math.abs(yawDelta(from, to))
  return 0.22 + (span / Math.PI) * 0.34
}

export function enemyTurnYaw(from: number, to: number, elapsed: number): number {
  if (elapsed <= ENEMY_TURN_HOLD) return from
  return yawAlong(from, to, (elapsed - ENEMY_TURN_HOLD) / enemyTurnDuration(from, to))
}

export function enemyTurnDone(from: number, to: number, elapsed: number): boolean {
  return elapsed >= ENEMY_TURN_HOLD + enemyTurnDuration(from, to)
}

export type VisualYawArrival = {
  land: number
  settle: number
  token: number
}

/**
 * Snap to `yaw`, except when `arrival` is a new landing beside an enemy:
 * keep the angle already on the piece, hold, then turn from that angle onto the enemy.
 * A later yaw change (Q/E) cancels the turn.
 */
export function useSmoothYaw(
  group: RefObject<Group | null>,
  yaw: number,
  arrival: VisualYawArrival | null,
  movement?: RefObject<{ yaw: number } | null>,
): void {
  const shown = useRef(yaw)
  const lastYaw = useRef(yaw)
  const committed = useRef(yaw)
  const played = useRef<number | null>(null)
  const spin = useRef<{ from: number; to: number; elapsed: number } | null>(null)
  const wasMoving = useRef(false)
  const arrivalLand = arrival?.land
  const arrivalSettle = arrival?.settle
  const arrivalToken = arrival?.token

  useLayoutEffect(() => {
    const node = group.current
    if (movement?.current) {
      shown.current = movement.current.yaw
      spin.current = null
      wasMoving.current = true
      if (node) node.rotation.y = shown.current
      return
    }
    if (
      arrivalToken != null &&
      arrivalLand != null &&
      arrivalSettle != null &&
      arrivalToken !== played.current
    ) {
      played.current = arrivalToken
      committed.current = arrivalSettle
      // Keep the angle already on the miniature. A computed step yaw would
      // twist it to a new heading before the turn to the enemy.
      const from = shown.current
      if (Math.abs(yawDelta(from, arrivalSettle)) > 0.02) {
        spin.current = { from, to: arrivalSettle, elapsed: 0 }
      } else {
        spin.current = null
        shown.current = arrivalSettle
      }
    } else if (
      Math.abs(yawDelta(yaw, lastYaw.current)) > 1e-4 &&
      Math.abs(yawDelta(yaw, committed.current)) > 0.02
    ) {
      spin.current = null
      shown.current = yaw
      committed.current = yaw
    } else if (!spin.current) {
      shown.current = yaw
      committed.current = yaw
    }
    lastYaw.current = yaw
    if (node) node.rotation.y = shown.current
  }, [arrivalLand, arrivalSettle, arrivalToken, group, yaw, movement])

  useFrame((_, delta) => {
    const node = group.current
    if (!node) return
    if (movement?.current) {
      shown.current = movement.current.yaw
      spin.current = null
      wasMoving.current = true
      node.rotation.y = shown.current
      return
    }
    if (wasMoving.current) {
      wasMoving.current = false
      played.current = arrivalToken ?? played.current
      committed.current = yaw
      lastYaw.current = yaw
      // The slide has already finished on this facing. Do not start a second
      // held turn after the miniature has stopped translating.
      spin.current = null
    }
    const spinState = spin.current
    if (spinState) {
      spinState.elapsed += Math.min(delta, 0.05)
      if (enemyTurnDone(spinState.from, spinState.to, spinState.elapsed)) {
        shown.current = spinState.to
        spin.current = null
      } else {
        shown.current = enemyTurnYaw(spinState.from, spinState.to, spinState.elapsed)
      }
    }
    node.rotation.y = shown.current
  })
}

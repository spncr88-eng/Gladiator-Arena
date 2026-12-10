import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Html } from '@react-three/drei'
import type { TeamId } from '../../data'
import { TACTIC_TITLES, type TacticKey } from '../../data/tactics'
import type { TacticEmblemState } from '../../rules/tacticEmblems'
import { TACTICS } from './playerBoardLab/tacticsCards'
import { COMPONENT_ROOT } from './playerBoardLab/componentCatalog'
import './tacticEmblem.css'

const TEAM_FILL: Record<TeamId, string> = {
  A: '#6e2428',
  B: '#1c3f86',
  C: '#8a6410',
  D: '#146b34',
  E: '#8a3d08',
  F: '#5c248c',
  G: '#0c6e86',
  H: '#8a2458',
  I: '#8a8a8a',
}

/** Sit just above a miniature. World units, parented to the moving piece. */
const EMBLEM_Y = 1.32

const RULES: Record<TacticKey, string> = {
  haste: 'No additional effect.',
  sprint: 'Spend 1 Stamina to gain 1 Movement if you are not engaged.',
  footwork: 'You may move 1 hex after defending an attack.',
  counterattack:
    'Roll 1 black Attack Die against each opponent that attacks you. This die cannot be blocked or defended.',
  concentration: 'Gain 2 Focus.',
  'defensive-stance': 'Take 1 less damage from each attack this turn.',
  walk: 'Returns to your hand at the end of each round.',
}

function tacticKey(id: string): TacticKey | null {
  const key = id.startsWith('tactic-') ? id.slice('tactic-'.length) : id
  return key in TACTIC_TITLES ? (key as TacticKey) : null
}

function useCardFace(tacticId: string): string | null {
  const spec = TACTICS.find((card) => card.id === tacticId)
  const rect = spec?.rect
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!rect) return
    const [x, y, w, h] = rect
    const image = new Image()
    let cancelled = false
    image.onload = () => {
      if (cancelled) return
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d')?.drawImage(image, x, y, w, h, 0, 0, w, h)
      setUrl(canvas.toDataURL())
    }
    image.src = COMPONENT_ROOT + 'tactics.png'
    return () => {
      cancelled = true
    }
  }, [tacticId, rect])
  return url
}

export function TacticEmblem({ emblem, team }: { emblem: TacticEmblemState; team: TeamId }) {
  const anchor = useRef<HTMLDivElement>(null)
  const [tipAt, setTipAt] = useState<{ x: number; y: number } | null>(null)
  const key = tacticKey(emblem.tacticId)
  const title = key ? TACTIC_TITLES[key] : 'Tactic'
  const rule = key ? RULES[key] : ''
  const art = useCardFace(emblem.tacticId)
  const gold = `tactic-gold-${emblem.gladiatorId}`
  const label =
    emblem.mark === 'completed'
      ? `${title}, activation ${emblem.order}, done`
      : `${title}, activation ${emblem.order}`

  return (
    <Html
      position={[0, EMBLEM_Y, 0]}
      center
      distanceFactor={6}
      pointerEvents="none"
      wrapperClass="tactic-emblem-anchor"
      zIndexRange={[40, 0]}
    >
      <div
        ref={anchor}
        className={
          'tactic-emblem' + (emblem.mark === 'activating' ? ' tactic-emblem--activating' : '')
        }
        onPointerEnter={() => {
          const box = anchor.current?.getBoundingClientRect()
          if (box) setTipAt({ x: box.left + box.width / 2, y: box.top })
        }}
        onPointerLeave={() => setTipAt(null)}
        onFocus={() => {
          const box = anchor.current?.getBoundingClientRect()
          if (box) setTipAt({ x: box.left + box.width / 2, y: box.top })
        }}
        onBlur={() => setTipAt(null)}
      >
        <span className="tactic-emblem__badge" aria-hidden="true">
          {emblem.mark === 'completed' ? (
            <svg viewBox="0 0 12 12">
              <path
                d="M2 6.2 L4.7 9 L10 3"
                fill="none"
                stroke="#1c140c"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            emblem.order
          )}
        </span>
        <svg className="tactic-emblem__plate" viewBox="0 0 68 74" role="img" aria-label={label}>
          <defs>
            <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f8e7b8" />
              <stop offset="0.35" stopColor="#a56b2e" />
              <stop offset="0.62" stopColor="#f0d48a" />
              <stop offset="1" stopColor="#6a481c" />
            </linearGradient>
          </defs>
          <polygon points="34,2 64,18 64,56 34,72 4,56 4,18" fill={`url(#${gold})`} />
          <polygon points="34,7 59,20 59,54 34,67 9,54 9,20" fill={TEAM_FILL[team]} />
          <g
            className={
              'tactic-emblem__symbol' + (emblem.expired ? ' tactic-emblem__symbol--expired' : '')
            }
            transform="translate(18, 22)"
          >
            <TacticSymbol tactic={key} />
          </g>
        </svg>
        {tipAt &&
          createPortal(
            <div
              className="tactic-emblem__tip"
              role="tooltip"
              style={{ left: tipAt.x, top: tipAt.y }}
            >
              {art && <img className="tactic-emblem__art" src={art} alt="" />}
              <div className="tactic-emblem__copy">
                <strong>{title}</strong>
                <p>{rule}</p>
              </div>
            </div>,
            document.body,
          )}
      </div>
    </Html>
  )
}

function TacticSymbol({ tactic }: { tactic: TacticKey | null }) {
  if (tactic === 'haste') {
    return (
      <path
        d="M20 1 L6 18 H15 L12 31 L28 13 H18 Z"
        fill="currentColor"
      />
    )
  }
  if (tactic === 'sprint') {
    return (
      <g fill="currentColor">
        <circle cx="22" cy="5" r="3.2" />
        <path d="M8 16 L16 13 L20 18 L26 14 L30 20 L22 22 L18 27 L22 31 L16 31 L12 24 L8 28 L4 25 Z" />
      </g>
    )
  }
  if (tactic === 'footwork') {
    return (
      <path
        d="M8 28 C8 20 12 16 16 16 L18 8 C18 4 22 3 24 6 L26 14 C30 14 34 18 34 24 L34 30 L8 30 Z"
        fill="currentColor"
      />
    )
  }
  if (tactic === 'counterattack') {
    return (
      <g fill="currentColor">
        <path d="M6 4 L10 4 L28 26 L28 30 L24 30 L6 8 Z" />
        <path d="M26 4 L30 4 L30 8 L12 30 L8 30 L8 26 Z" />
      </g>
    )
  }
  if (tactic === 'concentration') {
    return (
      <g fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="16" cy="16" r="11" />
        <circle cx="16" cy="16" r="5" />
        <path d="M16 1 V7 M16 25 V31 M1 16 H7 M25 16 H31" />
      </g>
    )
  }
  if (tactic === 'defensive-stance') {
    return (
      <path
        d="M16 1 L29 6 V16 C29 24 23 29 16 32 C9 29 3 24 3 16 V6 Z"
        fill="currentColor"
      />
    )
  }
  if (tactic === 'walk') {
    return (
      <g fill="currentColor">
        <circle cx="16" cy="5" r="3.2" />
        <path d="M14 10 H18 L20 18 L24 28 H19 L16 20 L13 28 H8 L13 17 Z" />
      </g>
    )
  }
  return <circle cx="16" cy="16" r="6" fill="currentColor" />
}

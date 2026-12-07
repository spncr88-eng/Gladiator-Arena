/** Decorative SVG crests for the Roman game-action chrome. */

let crestUid = 0
function uid(prefix: string) {
  crestUid += 1
  return `${prefix}-${crestUid}`
}

export function GladiatorHelmetCrest({ className }: { className?: string }) {
  const gold = uid('helmGold')
  const shine = uid('helmShine')
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      aria-hidden
      focusable="false"
    >
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f6e2a8" />
          <stop offset="45%" stopColor="#d4a84a" />
          <stop offset="100%" stopColor="#8a5a18" />
        </linearGradient>
        <linearGradient id={shine} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff6d4" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#d4a84a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M30 8c2 6 3 12 2 18h4c0-7 1-13 4-20-4 1-7 1-10 2z"
        fill={`url(#${gold})`}
      />
      <path
        d="M14 30c2-12 12-18 20-18s18 6 20 18c1 8-3 14-10 16v4c-3 1-7 2-10 2s-7-1-10-2v-4c-7-2-11-8-10-16z"
        fill={`url(#${gold})`}
      />
      <path
        d="M18 28c2-8 9-13 16-13s14 5 16 13c.5 3-.5 6-2.5 8H20.5c-2-2-3-5-2.5-8z"
        fill={`url(#${shine})`}
      />
      <path
        d="M20 36h10c1 4 3 6 4 7 1-1 3-3 4-7h10c-2 8-7 12-14 12s-12-4-14-12z"
        fill="#a87322"
        opacity="0.55"
      />
      <path d="M28 34h8v3h-8z" fill="#f0d58a" opacity="0.7" />
    </svg>
  )
}

export function LaurelWreath({ className, flip }: { className?: string; flip?: boolean }) {
  const gold = uid('laurelGold')
  return (
    <svg
      className={className}
      viewBox="0 0 48 40"
      aria-hidden
      focusable="false"
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f3df9c" />
          <stop offset="100%" stopColor="#9a6a1e" />
        </linearGradient>
      </defs>
      {Array.from({ length: 7 }, (_, i) => {
        const t = i / 6
        const x = 8 + t * 28
        const y = 28 - Math.sin(t * Math.PI) * 18
        const rot = -55 + t * 110
        return (
          <ellipse
            key={i}
            cx={x}
            cy={y}
            rx="5.5"
            ry="2.4"
            fill={`url(#${gold})`}
            transform={`rotate(${rot} ${x} ${y})`}
          />
        )
      })}
      <path
        d="M8 28c8-16 24-16 32 0"
        fill="none"
        stroke="#c4922e"
        strokeWidth="1.4"
        opacity="0.7"
      />
    </svg>
  )
}

export function RedBanner({ className, side }: { className?: string; side: 'left' | 'right' }) {
  const mirror = side === 'right'
  const cloth = uid('cloth')
  const pole = uid('pole')
  const fold = uid('fold')
  return (
    <svg
      className={className}
      viewBox="0 0 56 120"
      aria-hidden
      focusable="false"
      style={mirror ? { transform: 'scaleX(-1)' } : undefined}
    >
      <defs>
        <linearGradient id={cloth} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8a1c1c" />
          <stop offset="40%" stopColor="#c42828" />
          <stop offset="100%" stopColor="#5c1010" />
        </linearGradient>
        <linearGradient id={pole} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f0d58a" />
          <stop offset="100%" stopColor="#8a5a18" />
        </linearGradient>
        <linearGradient id={fold} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#000" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <rect x="2" y="8" width="42" height="3.5" rx="1" fill={`url(#${pole})`} />
      <circle cx="4" cy="10" r="3" fill="#e8c56a" />
      <path
        d="M6 12h34c1 10 2 28-1 48-2 14-1 28 2 46l-7 4c-4-16-6-30-5-44-1-18 0-34-1-50H10c-1 16 0 32-1 50-1 14-3 28-7 44l-6-3c3-18 4-32 2-46-3-20-2-38-1-51z"
        fill={`url(#${cloth})`}
      />
      <path
        d="M12 14h22c0 18 1 36-1 52-1 12 0 24 1 38H14c1-14 2-26 1-38-2-16-1-34-3-52z"
        fill={`url(#${fold})`}
      />
      <path
        d="M8 108l3 6 3-5 3 7 3-6 3 5 3-7 3 6"
        fill="none"
        stroke="#3a0a0a"
        strokeWidth="1.2"
        opacity="0.55"
      />
    </svg>
  )
}

import { useId } from 'react'
import type { ReactNode } from 'react'
import { initial } from '../lib/turkish'

const TONES = ['gul', 'seftali', 'lavanta', 'fildisi', 'visne'] as const
const LINERS = ['cizgi', 'benek', 'dalga', 'kare', 'yaprak'] as const
export type Tone = (typeof TONES)[number]
export type Liner = (typeof LINERS)[number]

/** The same sender always gets the same paper and the same liner. */
export function envelopeStyle(seed: string): { tone: Tone; liner: Liner } {
  let hash = 7
  for (const char of seed) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0
  return { tone: TONES[hash % TONES.length], liner: LINERS[(hash >>> 4) % LINERS.length] }
}

function LinerPattern({ id, liner }: { id: string; liner: Liner }) {
  const common = { id, patternUnits: 'userSpaceOnUse' as const }
  switch (liner) {
    case 'cizgi': return <pattern {...common} width="14" height="14" patternTransform="rotate(38)"><rect width="6" height="14" className="liner-ink" /></pattern>
    case 'benek': return <pattern {...common} width="18" height="18"><g className="liner-ink"><circle cx="4.5" cy="4.5" r="3" /><circle cx="13.5" cy="13.5" r="3" /></g></pattern>
    case 'dalga': return <pattern {...common} width="24" height="12"><path d="M0 6q6-7 12 0t12 0" fill="none" strokeWidth="2.6" className="liner-line" /></pattern>
    case 'kare': return <pattern {...common} width="20" height="20"><g className="liner-ink"><rect width="10" height="10" /><rect x="10" y="10" width="10" height="10" /></g></pattern>
    case 'yaprak': return <pattern {...common} width="24" height="24"><g className="liner-ink"><path d="M4 12C4 5 9 2 12 2c0 7-4 10-8 10z" /><path d="M16 24c0-7 5-10 8-10 0 7-4 10-8 10z" /></g></pattern>
  }
}

export function Seal({ name, className = '' }: { name: string; className?: string }) {
  return (
    <svg className={`seal ${className}`} viewBox="0 0 64 64" aria-hidden="true">
      <path className="seal-wax" d="M32 2c8-1 11 4 17 7s12 7 12 15-1 11-1 17-6 13-13 16-12 5-19 4-13-4-18-10S2 40 3 31 6 17 12 11 24 3 32 2z" />
      <circle className="seal-ring" cx="32" cy="32" r="20" />
      <text x="32" y="41" textAnchor="middle">{initial(name)}</text>
    </svg>
  )
}

type Props = {
  tone?: Tone
  liner?: Liner
  open?: boolean
  /** Whatever sticks out of the pocket. */
  children?: ReactNode
  /** Written on the pocket. */
  label?: ReactNode
  seal?: string
  className?: string
}

/** Back view of an envelope. `open` drives the flap; the paper inside is `children`. */
export function Envelope({ tone = 'gul', liner = 'cizgi', open = false, children, label, seal, className = '' }: Props) {
  const id = useId()
  return (
    <div className={`env env-${tone} ${open ? 'is-open' : ''} ${className}`}>
      <svg className="env-layer env-back" viewBox="0 0 300 200" aria-hidden="true">
        <defs><LinerPattern id={id} liner={liner} /></defs>
        <rect x="1" width="298" height="198" rx="4" className="liner-ground" />
        <rect x="1" width="298" height="198" rx="4" fill={`url(#${id})`} />
        <rect x="1" width="298" height="198" rx="4" className="env-inner-shade" />
      </svg>
      <div className="env-flap" aria-hidden="true">
        <svg className="env-flap-in" viewBox="0 0 300 126">
          <path d="M0 0H300L162 119q-12 9-24 0z" className="env-paper" />
          <path d="M20 0H280L160 105q-10 8-20 0z" className="liner-ground" />
          <path d="M20 0H280L160 105q-10 8-20 0z" fill={`url(#${id})`} />
        </svg>
        <svg className="env-flap-out" viewBox="0 0 300 126">
          <path d="M0 0H300L162 119q-12 9-24 0z" className="env-paper-top" />
        </svg>
      </div>
      {children && <div className="env-letter">{children}</div>}
      <svg className="env-layer env-pocket" viewBox="0 0 300 200" aria-hidden="true">
        <path d="M0 0L140 99 0 200z" className="env-paper-side" />
        <path d="M300 0L160 99 300 200z" className="env-paper-side" />
        <path d="M0 195L136 96q14-10 28 0L300 195q0 5-5 5H5q-5 0-5-5z" className="env-paper" />
      </svg>
      {label && <div className="env-label">{label}</div>}
      {seal && <Seal name={seal} className="env-seal" />}
    </div>
  )
}

import { useId } from 'react'
import type { ReactNode } from 'react'
import { AVATARS } from '../../../shared/domain'
import type { Avatar } from '../../../shared/domain'

export const avatarNames: Record<Avatar, string> = {
  yildiz: 'Yıldız', kalp: 'Kalp', ay: 'Ay', gunes: 'Güneş', cicek: 'Çiçek', bulut: 'Bulut',
}

const ray = (count: number, draw: (angle: number) => ReactNode) => Array.from({ length: count }, (_, i) => draw((360 / count) * i))

/** Each drawing is two or three flat inks, the second one printed slightly off register. */
const art: Record<Avatar, { ground: string; draw: ReactNode }> = {
  yildiz: {
    ground: '#7c2142',
    draw: <>
      <path d="M52 28l8 18 20 2-15 13 5 20-18-11-17 11 5-20-15-13 19-2z" fill="#f0b48f" />
      <path d="M49 25l8 18 20 2-15 13 5 20-18-11-17 11 5-20-15-13 19-2z" fill="#fffaf2" />
      <g fill="#d9a0a0"><circle cx="24" cy="26" r="2" /><circle cx="78" cy="30" r="1.6" /><circle cx="22" cy="86" r="1.6" /><circle cx="72" cy="92" r="2.2" /><circle cx="46" cy="97" r="1.4" /></g>
    </>,
  },
  kalp: {
    ground: '#f3cdb2',
    draw: <>
      <path d="M53 88C18 66 22 38 38 37c8 0 13 6 15 11 2-5 7-11 15-11 16 1 20 29-15 51z" fill="#d98b86" />
      <path d="M50 85C15 63 19 35 35 34c8 0 13 6 15 11 2-5 7-11 15-11 16 1 20 29-15 51z" fill="#7c2142" />
      <path d="M31 49c0-5 2-7 6-8" stroke="#fffaf2" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </>,
  },
  ay: {
    ground: '#574a78',
    draw: <>
      <path d="M63 27a34 34 0 1 0 14 52A30 30 0 0 1 63 27z" fill="#a99cc9" />
      <path d="M60 25a34 34 0 1 0 14 52A30 30 0 0 1 60 25z" fill="#fffaf2" />
      <g fill="#f0b48f"><circle cx="70" cy="42" r="2.4" /><circle cx="79" cy="56" r="1.7" /><circle cx="66" cy="60" r="1.5" /></g>
    </>,
  },
  gunes: {
    ground: '#eeb086',
    draw: <>
      {ray(12, angle => <path key={angle} d="M50 22v11" transform={`rotate(${angle} 50 60)`} stroke="#7c2142" strokeWidth="4" strokeLinecap="round" />)}
      <circle cx="52.5" cy="62" r="20" fill="#d9756a" />
      <circle cx="50" cy="60" r="20" fill="#fffaf2" />
      <path d="M42 57v2M58 57v2M43 66c4 4 10 4 14 0" stroke="#7c2142" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </>,
  },
  cicek: {
    ground: '#ecc3c0',
    draw: <>
      <path d="M50 58c-2 18-1 30 1 46M51 90c8-12 16-13 21-12-1 8-9 14-21 14M49 98c-7-10-15-11-20-9 2 7 9 12 20 11" fill="#6f7f5c" stroke="#6f7f5c" strokeWidth="2.6" strokeLinejoin="round" />
      {ray(6, angle => <ellipse key={angle} cx="51.5" cy="33.5" rx="9" ry="14" transform={`rotate(${angle} 51.5 49.5)`} fill="#c0606f" />)}
      {ray(6, angle => <ellipse key={angle} cx="50" cy="32" rx="8.4" ry="13" transform={`rotate(${angle} 50 48)`} fill="#7c2142" />)}
      <circle cx="50" cy="48" r="7.5" fill="#f0b48f" />
    </>,
  },
  bulut: {
    ground: '#b8c0d8',
    draw: <>
      <path d="M31 68a14 14 0 0 1 1-28 20 20 0 0 1 38-2 15 15 0 0 1 2 30z" fill="#8c84ad" transform="translate(3 3)" />
      <path d="M31 68a14 14 0 0 1 1-28 20 20 0 0 1 38-2 15 15 0 0 1 2 30z" fill="#fffaf2" />
      <path d="M36 80l-4 10M51 80l-4 10M66 80l-4 10" stroke="#7c2142" strokeWidth="3.4" strokeLinecap="round" />
    </>,
  },
}

/** Perforated outline: 8 scallops across, 10 down, on a 100 × 120 sheet. */
const outline = (() => {
  const r = 3.4
  let d = 'M4 4'
  const side = (count: number, dx: number, dy: number, length: number) => {
    const pitch = length / count
    const flat = (pitch - r * 2) / 2
    for (let i = 0; i < count; i++) {
      d += `l${dx * flat} ${dy * flat}a${r} ${r} 0 0 0 ${dx * r * 2} ${dy * r * 2}l${dx * flat} ${dy * flat}`
    }
  }
  side(9, 1, 0, 92)
  side(11, 0, 1, 112)
  side(9, -1, 0, 92)
  side(11, 0, -1, 112)
  return `${d}z`
})()

export function Stamp({ avatar, className = '', label }: { avatar: Avatar | null; className?: string; label?: string }) {
  const id = useId()
  const { ground, draw } = art[avatar ?? AVATARS[0]]
  return (
    <svg className={`stamp ${className}`} viewBox="0 0 100 120" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <path d={outline} fill="#fffdf8" />
      <clipPath id={id}><rect x="11" y="11" width="78" height="98" /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x="11" y="11" width="78" height="98" fill={ground} />
        {draw}
      </g>
    </svg>
  )
}

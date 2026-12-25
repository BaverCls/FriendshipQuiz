import { MAX_SCORE } from '../../../shared/domain'

const point = (angle: number, radius: number) => {
  const rad = ((angle - 90) * Math.PI) / 180
  return `${(100 + radius * Math.cos(rad)).toFixed(2)} ${(100 + radius * Math.sin(rad)).toFixed(2)}`
}
const arc = (index: number) => {
  const start = index * 36 + 3.5
  return `M${point(start, 89)}A89 89 0 0 1 ${point(start + 29, 89)}`
}

/** The score, struck as a postmark. The ring has ten segments, one for every ten points. */
export function ScorePostmark({ score, className = '' }: { score: number; className?: string }) {
  return (
    <svg className={`postmark ${className}`} viewBox="0 0 200 200" role="img" aria-label={`${MAX_SCORE} üzerinden ${score} puan`}>
      {Array.from({ length: 10 }, (_, index) => (
        <path key={index} d={arc(index)} fill="none" stroke="currentColor" strokeWidth="11" opacity={index < score / 10 ? 1 : 0.17} />
      ))}
      <circle cx="100" cy="100" r="75" fill="none" stroke="currentColor" strokeWidth="2" />
      <text x="100" y="118" textAnchor="middle" className="postmark-score">{score}</text>
      <text x="100" y="143" textAnchor="middle" className="postmark-note">100 üzerinden</text>
    </svg>
  )
}

/** The wavy lines a sorting machine leaves across a stamp. */
export function CancelWaves({ className = '' }: { className?: string }) {
  return (
    <svg className={`waves ${className}`} viewBox="0 0 200 70" aria-hidden="true">
      {[8, 21, 34, 47, 60].map(y => (
        <path key={y} d={`M0 ${y}c17-10 33 10 50 0s33 10 50 0 33 10 50 0 33 10 50 0`} fill="none" stroke="currentColor" strokeWidth="3" />
      ))}
    </svg>
  )
}

/** A short word struck in a rough box, for states such as “Kapandı”. */
export function RubberStamp({ children }: { children: string }) {
  return <span className="rubber" aria-hidden="true">{children}</span>
}

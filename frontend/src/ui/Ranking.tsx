import type { LeaderboardEntry } from '../../../shared/contracts'
import { IconButton } from './Button'
import { Seal } from './Envelope'

type Row = LeaderboardEntry & { id?: string }

function Ticks({ score }: { score: number }) {
  return <span className="ticks" aria-hidden="true">{Array.from({ length: 10 }, (_, index) => <i key={index} className={index < score / 10 ? 'is-full' : ''} />)}</span>
}

export function Ranking({ entries, ownIndex = -1, onRemove }: { entries: Row[]; ownIndex?: number; onRemove?: (entry: Row) => void }) {
  const top = entries.length >= 3 ? entries.slice(0, 3) : []
  return (
    <>
      {top.length > 0 && (
        <ol className="podium" aria-label="İlk üç">
          {top.map((entry, index) => (
            <li key={index} className={index === ownIndex ? 'is-me' : ''}>
              <span className="podium-rank">{entry.rank}<span className="sr-only">. sırada</span></span>
              <Seal name={entry.displayName} />
              <strong>{entry.displayName}{index === ownIndex && <em>Sen</em>}</strong>
              <span className="podium-score">{entry.score}</span>
            </li>
          ))}
        </ol>
      )}
      <ol className="ranking" start={top.length + 1}>
        {(onRemove ? entries : entries.slice(top.length)).map((entry, offset) => {
          const index = onRemove ? offset : offset + top.length
          return (
            <li key={entry.id ?? index} className={index === ownIndex ? 'is-me' : ''}>
              <span className="ranking-rank">{entry.rank}<span className="sr-only">. sırada</span></span>
              <span className="ranking-name">{entry.displayName}{index === ownIndex && <em>Sen</em>}</span>
              <Ticks score={entry.score} />
              <span className="ranking-score">{entry.score}</span>
              {onRemove && <IconButton icon="trash" label={`${entry.displayName} adını sıralamadan çıkar`} onClick={() => onRemove(entry)} />}
            </li>
          )
        })}
      </ol>
    </>
  )
}

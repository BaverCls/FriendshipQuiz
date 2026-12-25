import type { LeaderboardEntry, Letter, ManagedLeaderboardEntry, Page } from '../../shared/contracts'
import { HttpError } from './http'

export type Paging = { limit?: number; offset?: number }

async function page<T>(query: D1PreparedStatement, quizId: string, paging: Paging): Promise<Page<T>> {
  const limit = paging.limit ?? 20
  const offset = paging.offset ?? 0
  const { results } = await query.bind(quizId, limit + 1, offset).all<T>()
  return {
    items: results.slice(0, limit),
    nextOffset: results.length > limit && offset + limit <= 10000 ? offset + limit : null,
  }
}

export function leaderboard(db: D1Database, quizId: string, paging: Paging, managed: true): Promise<Page<ManagedLeaderboardEntry>>
export function leaderboard(db: D1Database, quizId: string, paging: Paging, managed?: false): Promise<Page<LeaderboardEntry>>
export function leaderboard(db: D1Database, quizId: string, paging: Paging, managed = false) {
  return page<LeaderboardEntry | ManagedLeaderboardEntry>(db.prepare(`
    WITH visible AS (
      SELECT id, display_name, score FROM attempts WHERE quiz_id = ? AND display_name IS NOT NULL
    ), ranked AS (
      SELECT id, display_name, score, RANK() OVER (ORDER BY score DESC) AS rank FROM visible
    )
    SELECT ${managed ? 'id,' : ''} display_name AS displayName, score, rank
    FROM ranked ORDER BY score DESC, id LIMIT ? OFFSET ?
  `), quizId, paging)
}

const letterFields = 'l.id, a.display_name AS displayName, l.text, l.created_at AS createdAt, l.read_at AS readAt'

export function letters(db: D1Database, quizId: string, paging: Paging): Promise<Page<Letter>> {
  return page<Letter>(db.prepare(`
    SELECT ${letterFields} FROM letters l JOIN attempts a ON a.id = l.attempt_id
    WHERE l.quiz_id = ? ORDER BY l.created_at DESC, l.id LIMIT ? OFFSET ?
  `), quizId, paging)
}

export async function letterDetail(db: D1Database, quizId: string, id: string) {
  const letter = await db.prepare(`
    SELECT ${letterFields} FROM letters l JOIN attempts a ON a.id = l.attempt_id
    WHERE l.quiz_id = ? AND l.id = ?
  `).bind(quizId, id).first<Letter>()
  if (!letter) throw new HttpError(404, 'NOT_FOUND')
  return letter
}

export async function readLetter(db: D1Database, quizId: string, id: string) {
  const row = await db.prepare(`
    UPDATE letters SET read_at = COALESCE(read_at, ?) WHERE quiz_id = ? AND id = ?
    RETURNING read_at AS readAt
  `).bind(new Date().toISOString(), quizId, id).first<{ readAt: string }>()
  if (!row) throw new HttpError(404, 'NOT_FOUND')
  return row
}

export async function deleteLetter(db: D1Database, quizId: string, id: string) {
  const result = await db.prepare('DELETE FROM letters WHERE quiz_id = ? AND id = ?').bind(quizId, id).run()
  if (!result.meta.changes) throw new HttpError(404, 'NOT_FOUND')
}

export async function removeEntry(db: D1Database, quizId: string, id: string) {
  const [update] = await db.batch([
    db.prepare(`
      UPDATE attempts SET display_name = NULL, removed_at = ?
      WHERE quiz_id = ? AND id = ? AND display_name IS NOT NULL
    `).bind(new Date().toISOString(), quizId, id),
    db.prepare('DELETE FROM letters WHERE quiz_id = ? AND attempt_id = ?').bind(quizId, id),
  ])
  if (!update.meta.changes) throw new HttpError(404, 'NOT_FOUND')
}

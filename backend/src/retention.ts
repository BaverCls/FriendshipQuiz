import { RETENTION_DAYS } from '../../shared/domain'

const DAY = 86_400_000

/** Runs daily. Foreign keys cascade to questions, attempts, answers, letters and sessions. */
export async function purgeExpired(db: D1Database, now = Date.now()) {
  await db.batch([
    db.prepare('DELETE FROM quizzes WHERE created_at < ?').bind(new Date(now - RETENTION_DAYS * DAY).toISOString()),
    db.prepare('DELETE FROM management_sessions WHERE expires_at <= ?').bind(Math.floor(now / 1000)),
  ])
}

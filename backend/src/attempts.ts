import type { AnswerInput, AttemptState, Score } from '../../shared/contracts'
import { MAX_SCORE, POINTS_PER_ANSWER, QUESTION_COUNT } from '../../shared/domain'
import { HttpError } from './http'

export type Attempt = {
  id: string
  quiz_id: string
  answered_count: number
  score: number
  completed_at: string | null
  registered_at: string | null
  removed_at: string | null
}

function attemptQuery(db: D1Database, quizId: string, browser: string) {
  return db.prepare(`
    SELECT id, quiz_id, answered_count, score, completed_at, registered_at, removed_at
    FROM attempts WHERE quiz_id = ? AND browser_hash = ?
  `).bind(quizId, browser)
}

export async function requireAttempt(db: D1Database, quizId: string, browser: string) {
  const attempt = await attemptQuery(db, quizId, browser).first<Attempt>()
  if (!attempt) throw new HttpError(404, 'ATTEMPT_REQUIRED')
  return attempt
}

export async function startAttempt(db: D1Database, quizId: string, browser: string) {
  const [created, selected] = await db.batch<Attempt>([
    db.prepare(`
      INSERT INTO attempts (id, quiz_id, browser_hash, started_at)
      SELECT ?, id, ?, ? FROM quizzes WHERE id = ? AND status = 'open'
      ON CONFLICT(quiz_id, browser_hash) DO NOTHING
    `).bind(crypto.randomUUID(), browser, new Date().toISOString(), quizId),
    attemptQuery(db, quizId, browser),
  ])
  const attempt = selected.results[0]
  if (!attempt) throw new HttpError(409, 'QUIZ_CLOSED')
  if (attempt.completed_at) throw new HttpError(409, 'ALREADY_COMPLETED')
  return { attempt, created: created.meta.changes === 1 }
}

export function score(attempt: Attempt): Score {
  if (!attempt.completed_at) throw new HttpError(409, 'ATTEMPT_INCOMPLETE')
  return { score: attempt.score, maxScore: MAX_SCORE, correctCount: attempt.score / POINTS_PER_ANSWER }
}

export async function attemptState(db: D1Database, attempt: Attempt): Promise<AttemptState> {
  if (attempt.completed_at) {
    return {
      status: 'completed', answeredCount: QUESTION_COUNT, result: score(attempt),
      registration: attempt.removed_at ? 'removed' : attempt.registered_at ? 'registered' : 'pending',
    }
  }

  const position = attempt.answered_count + 1
  const { results } = await db.prepare(`
    SELECT q.text AS question_text, o.position, o.text FROM questions q
    JOIN question_options o ON o.quiz_id = q.quiz_id AND o.question_position = q.position
    WHERE q.quiz_id = ? AND q.position = ? ORDER BY o.position
  `).bind(attempt.quiz_id, position).all<{ question_text: string; position: number; text: string }>()
  if (!results.length) throw new HttpError(404, 'NOT_FOUND')
  return {
    status: 'active', answeredCount: attempt.answered_count,
    question: { position, text: results[0].question_text, options: results.map(row => ({ position: row.position, text: row.text })) },
  }
}

export async function answer(db: D1Database, quizId: string, browser: string, input: AnswerInput) {
  const { questionPosition, optionPosition } = input
  const [write, read] = await db.batch<Attempt>([
    db.prepare(`
      INSERT INTO attempt_answers (quiz_id, attempt_id, question_position, option_position, answered_at)
      SELECT a.quiz_id, a.id, ?, ?, ? FROM attempts a
      WHERE a.quiz_id = ? AND a.browser_hash = ? AND a.answered_count = ?
        AND EXISTS (SELECT 1 FROM question_options WHERE quiz_id = a.quiz_id AND question_position = ? AND position = ?)
    `).bind(questionPosition, optionPosition, new Date().toISOString(), quizId, browser,
      questionPosition - 1, questionPosition, optionPosition),
    attemptQuery(db, quizId, browser),
  ])
  const attempt = read.results[0]
  if (!attempt) throw new HttpError(404, 'ATTEMPT_REQUIRED')
  if (!write.meta.changes) throw new HttpError(409, attempt.completed_at ? 'ALREADY_COMPLETED' : 'ANSWER_OUT_OF_ORDER')
  return attempt
}

export async function register(db: D1Database, attempt: Attempt, displayName: string, letter?: string) {
  const now = new Date().toISOString()
  const statements: D1PreparedStatement[] = []
  if (letter) {
    statements.push(db.prepare(`
      INSERT INTO letters (id, quiz_id, attempt_id, text, created_at)
      SELECT ?, quiz_id, id, ?, ? FROM attempts WHERE id = ? AND completed_at IS NOT NULL AND registered_at IS NULL
    `).bind(crypto.randomUUID(), letter, now, attempt.id))
  }
  statements.push(
    db.prepare(`
      UPDATE attempts SET registered_at = ?, display_name = ?
      WHERE id = ? AND completed_at IS NOT NULL AND registered_at IS NULL
    `).bind(now, displayName, attempt.id),
    db.prepare('SELECT * FROM attempts WHERE id = ?').bind(attempt.id),
  )
  const result = (await db.batch<Attempt>(statements)).at(-1)?.results[0]
  if (!result) throw new HttpError(404, 'ATTEMPT_REQUIRED')
  if (result.removed_at) throw new HttpError(409, 'RESULT_REMOVED')
  return result
}

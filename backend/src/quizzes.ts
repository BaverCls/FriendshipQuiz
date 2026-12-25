import type { ManagementQuiz, PublicQuiz, QuizDefinition, QuizStatus } from '../../shared/contracts'
import { QUESTION_COUNT } from '../../shared/domain'
import { HttpError } from './http'
import { publicCode } from './security'

export type QuizRow = {
  id: string
  code: string
  creator_name: string
  title: string
  welcome_message: string | null
  avatar: PublicQuiz['avatar']
  status: QuizStatus
  management_hash: string
  created_at: string
}

export const findQuiz = (db: D1Database, code: string) => db.prepare(
  'SELECT id, code, creator_name, title, welcome_message, avatar, status, management_hash, created_at FROM quizzes WHERE code = ?',
).bind(code).first<QuizRow>()

export async function requireQuiz(db: D1Database, code: string) {
  const quiz = await findQuiz(db, code)
  if (!quiz) throw new HttpError(404, 'NOT_FOUND')
  return quiz
}

export function publicQuiz(row: QuizRow): PublicQuiz {
  return {
    code: row.code,
    creatorName: row.creator_name,
    title: row.title,
    welcomeMessage: row.welcome_message,
    avatar: row.avatar,
    status: row.status,
    questionCount: QUESTION_COUNT,
  }
}

function questionWrites(db: D1Database, quizId: string, revision: string, questions: QuizDefinition['questions']) {
  const questionRows = questions.map((question, index) => [index + 1, question.text, question.correctOption])
  const optionRows = questions.flatMap((question, index) =>
    question.options.map((option, position) => [index + 1, position + 1, option]),
  )

  // Bound each statement below D1's 100-parameter limit. A failed publication
  // or edit leaves no matching revision, so none of the child writes run.
  const values = (rows: (string | number)[][]) => rows.map(() => '(?, ?, ?)').join(', ')
  return [
    db.prepare(`
      WITH incoming(position, text, correct_option) AS (VALUES ${values(questionRows)})
      INSERT INTO questions (quiz_id, position, text, correct_option)
      SELECT quizzes.id, incoming.position, incoming.text, incoming.correct_option
      FROM quizzes CROSS JOIN incoming WHERE quizzes.id = ? AND quizzes.revision = ?
    `).bind(...questionRows.flat(), quizId, revision),
    ...[optionRows.slice(0, 20), optionRows.slice(20)].map(rows => db.prepare(`
      WITH incoming(question_position, position, text) AS (VALUES ${values(rows)})
      INSERT INTO question_options (quiz_id, question_position, position, text)
      SELECT quizzes.id, incoming.question_position, incoming.position, incoming.text
      FROM quizzes CROSS JOIN incoming WHERE quizzes.id = ? AND quizzes.revision = ?
    `).bind(...rows.flat(), quizId, revision)),
  ]
}

export async function publishQuiz(
  db: D1Database, input: QuizDefinition, managementHash: string, nextCode = publicCode,
): Promise<PublicQuiz> {
  const id = crypto.randomUUID()
  const revision = crypto.randomUUID()
  const createdAt = new Date().toISOString()
  const welcome = input.welcomeMessage || null
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = nextCode()
    const [publication] = await db.batch([
      db.prepare(`
        INSERT INTO quizzes (id, code, creator_name, title, welcome_message, avatar, management_hash, created_at, revision)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(code) DO NOTHING
      `).bind(id, code, input.creatorName, input.title, welcome, input.avatar ?? null, managementHash, createdAt, revision),
      ...questionWrites(db, id, revision, input.questions),
    ])
    if (publication.meta.changes === 1) {
      return { code, creatorName: input.creatorName, title: input.title, welcomeMessage: welcome,
        avatar: input.avatar ?? null, status: 'open', questionCount: QUESTION_COUNT }
    }
  }
  throw new HttpError(503, 'SERVICE_UNAVAILABLE')
}

export async function editQuiz(db: D1Database, quizId: string, input: QuizDefinition) {
  const revision = crypto.randomUUID()
  const [edit] = await db.batch([
    db.prepare(`
      UPDATE quizzes SET creator_name = ?, title = ?, welcome_message = ?, avatar = ?, revision = ?
      WHERE id = ? AND NOT EXISTS (SELECT 1 FROM attempts WHERE quiz_id = quizzes.id)
    `).bind(input.creatorName, input.title, input.welcomeMessage || null, input.avatar ?? null, revision, quizId),
    db.prepare(`
      DELETE FROM questions WHERE quiz_id = ?
        AND EXISTS (SELECT 1 FROM quizzes WHERE id = ? AND revision = ?)
    `).bind(quizId, quizId, revision),
    ...questionWrites(db, quizId, revision, input.questions),
  ])
  if (!edit.meta.changes) {
    if (!await db.prepare('SELECT 1 FROM quizzes WHERE id = ?').bind(quizId).first()) {
      throw new HttpError(404, 'NOT_FOUND')
    }
    throw new HttpError(409, 'QUIZ_LOCKED')
  }
}

export async function quizDashboard(db: D1Database, quizId: string): Promise<ManagementQuiz> {
  type QuestionRow = { text: string; correct_option: number; option_text: string }
  type Stats = { can_edit: number; participant_count: number; average_score: number | null;
    highest_score: number | null; unread_count: number }
  const [quizResult, questionResult, statsResult] = await db.batch([
    db.prepare('SELECT * FROM quizzes WHERE id = ?').bind(quizId),
    db.prepare(`
      SELECT q.text, q.correct_option, o.text AS option_text
      FROM questions q JOIN question_options o ON o.quiz_id = q.quiz_id AND o.question_position = q.position
      WHERE q.quiz_id = ? ORDER BY q.position, o.position
    `).bind(quizId),
    db.prepare(`
      SELECT NOT EXISTS (SELECT 1 FROM attempts WHERE quiz_id = ?) AS can_edit,
        COUNT(*) AS participant_count, AVG(score) AS average_score, MAX(score) AS highest_score,
        (SELECT COUNT(*) FROM letters WHERE quiz_id = ? AND read_at IS NULL) AS unread_count
      FROM attempts WHERE quiz_id = ? AND display_name IS NOT NULL
    `).bind(quizId, quizId, quizId),
  ])
  const quiz = quizResult.results[0] as QuizRow | undefined
  if (!quiz) throw new HttpError(404, 'NOT_FOUND')
  const stats = statsResult.results[0] as Stats
  const rows = questionResult.results as QuestionRow[]
  const questions = rows.filter((_, index) => index % 4 === 0).map((row, index) => ({
    text: row.text, correctOption: row.correct_option,
    options: rows.slice(index * 4, index * 4 + 4).map(option => option.option_text) as QuizDefinition['questions'][number]['options'],
  }))
  return {
    quiz: publicQuiz(quiz), createdAt: quiz.created_at, questions, canEdit: Boolean(stats.can_edit),
    stats: { participantCount: stats.participant_count, averageScore: stats.average_score,
      highestScore: stats.highest_score, unreadLetterCount: stats.unread_count },
  }
}

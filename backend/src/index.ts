import { Hono } from 'hono'
import { cors } from 'hono/cors'
import {
  answerSchema, categorySchema, codeSchema, finalizeSchema, idSchema, managementSchema, pageSchema,
  publishSchema, quizSchema, statusSchema,
} from '../../shared/contracts'
import type { PublishedQuiz } from '../../shared/contracts'
import { API_PREFIX, categories } from '../../shared/domain'
import { purgeExpired } from './retention'
import {
  answer, attemptState, register, requireAttempt, score, startAttempt,
} from './attempts'
import type { Bindings, WorkerEnv } from './env'
import { data, failure, HttpError, json, limitBody, parse } from './http'
import type { ApiContext } from './http'
import { deleteLetter, leaderboard, letterDetail, letters, readLetter, removeEntry } from './leaderboard'
import { randomTemplates, templates } from './question-bank'
import { editQuiz, publicQuiz, publishQuiz, quizDashboard, requireQuiz } from './quizzes'
import type { QuizRow } from './quizzes'
import {
  browserHash, checkTurnstile, enforceLimit, hash, initializeBrowser, managementExpiry,
  managementHash, requireBrowser, setManagementCookie, token,
} from './security'

const api = new Hono<WorkerEnv>().basePath(API_PREFIX)

api.use('*', async (c, next) => {
  c.header('Cache-Control', 'no-store')
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'no-referrer')
  c.header('Vary', 'Origin')
  await next()
})
api.use('*', cors({
  origin: (origin, c) => origin === c.env.APP_ORIGIN ? origin : undefined,
  credentials: true,
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type'],
  exposeHeaders: ['Retry-After'],
  maxAge: 600,
}))
api.use('*', async (c, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) && c.req.header('Origin') !== c.env.APP_ORIGIN) {
    throw new HttpError(403, 'ORIGIN_FORBIDDEN')
  }
  await enforceLimit(c, 'TRAFFIC_LIMIT', 'api')
  await next()
})
api.use('*', limitBody)
api.onError((error, c) => {
  if (error instanceof HttpError) return failure(c, error)
  // Exception text may contain request data from dependencies.
  console.error('friendship-quiz: unhandled API error')
  return failure(c, new HttpError(500, 'INTERNAL_ERROR'))
})
api.notFound(c => failure(c, new HttpError(404, 'NOT_FOUND')))

function quiz(c: ApiContext) {
  return requireQuiz(c.env.DB, parse(codeSchema, c.req.param('code'), 'INVALID_CODE'))
}

async function authorizedOwner(c: ApiContext, target: QuizRow) {
  const session = await managementHash(c)
  if (!session) return false
  const valid = await c.env.DB.prepare(`
    SELECT 1 FROM management_sessions WHERE token_hash = ? AND quiz_id = ? AND expires_at > ?
  `).bind(session, target.id, Math.floor(Date.now() / 1000)).first()
  return Boolean(valid)
}

async function ownedQuiz(c: ApiContext) {
  const target = await quiz(c)
  if (!await authorizedOwner(c, target)) throw new HttpError(401, 'MANAGEMENT_REQUIRED')
  return target
}

const paging = (c: ApiContext) => parse(pageSchema, c.req.query())
const resourceId = (c: ApiContext) => parse(idSchema, c.req.param('id'))

api.get('/health', c => data(c, { ok: true }))
api.get('/question-bank/categories', c => data(c, categories))
api.get('/question-bank/templates', c => {
  const category = c.req.query('category')
  return data(c, templates(category === undefined ? undefined : parse(categorySchema, category)))
})
api.get('/question-bank/random', c => data(c, randomTemplates()))

api.post('/browser-session', async c => {
  await initializeBrowser(c)
  return data(c, { ready: true })
})

api.post('/quizzes', async c => {
  await enforceLimit(c, 'WRITE_LIMIT', 'publish')
  const { turnstileToken, ...input } = await json(c, publishSchema)
  await checkTurnstile(c, turnstileToken, 'publish')
  const secret = token()
  const published = await publishQuiz(c.env.DB, input, await hash(secret))
  const publicUrl = new URL(`/quiz/${published.code}`, c.env.APP_ORIGIN).href
  const managementUrl = new URL(`/yonet/${published.code}#secret=${secret}`, c.env.APP_ORIGIN).href
  return data<PublishedQuiz>(c, { quiz: published, publicUrl, managementUrl, managementSecret: secret }, 201)
})
api.get('/quizzes/:code', async c => data(c, publicQuiz(await quiz(c))))

api.post('/quizzes/:code/attempt', async c => {
  const target = await quiz(c)
  const { attempt, created } = await startAttempt(c.env.DB, target.id, await requireBrowser(c))
  return data(c, await attemptState(c.env.DB, attempt), created ? 201 : 200)
})
api.get('/quizzes/:code/attempt', async c => {
  const target = await quiz(c)
  const attempt = await requireAttempt(c.env.DB, target.id, await requireBrowser(c))
  return data(c, await attemptState(c.env.DB, attempt))
})
api.get('/quizzes/:code/attempt/question', async c => {
  const target = await quiz(c)
  const attempt = await requireAttempt(c.env.DB, target.id, await requireBrowser(c))
  const state = await attemptState(c.env.DB, attempt)
  if (state.status !== 'active') throw new HttpError(409, 'ALREADY_COMPLETED')
  return data(c, state.question)
})
api.post('/quizzes/:code/attempt/answers', async c => {
  const input = await json(c, answerSchema)
  const target = await quiz(c)
  const attempt = await answer(c.env.DB, target.id, await requireBrowser(c), input)
  return data(c, await attemptState(c.env.DB, attempt))
})
api.get('/quizzes/:code/attempt/result', async c => {
  const target = await quiz(c)
  const attempt = await requireAttempt(c.env.DB, target.id, await requireBrowser(c))
  return data(c, score(attempt))
})
api.post('/quizzes/:code/attempt/registration', async c => {
  const input = await json(c, finalizeSchema)
  const target = await quiz(c)
  const attempt = await requireAttempt(c.env.DB, target.id, await requireBrowser(c))
  score(attempt)
  if (attempt.removed_at) throw new HttpError(409, 'RESULT_REMOVED')
  if (attempt.registered_at) return data(c, await attemptState(c.env.DB, attempt))
  await enforceLimit(c, 'WRITE_LIMIT', 'register')
  await checkTurnstile(c, input.turnstileToken, 'register')
  const registered = await register(c.env.DB, attempt, input.displayName, input.letter)
  return data(c, await attemptState(c.env.DB, registered))
})
api.delete('/quizzes/:code/attempt/registration', async c => {
  const target = await quiz(c)
  const browser = await requireBrowser(c)
  const attempt = await requireAttempt(c.env.DB, target.id, browser)
  if (!attempt.removed_at) await removeEntry(c.env.DB, target.id, attempt.id)
  return data(c, await attemptState(c.env.DB, await requireAttempt(c.env.DB, target.id, browser)))
})

api.get('/quizzes/:code/leaderboard', async c => {
  const target = await quiz(c)
  if (!await authorizedOwner(c, target)) {
    const browser = await browserHash(c)
    const registered = browser && await c.env.DB.prepare(`
      SELECT 1 FROM attempts WHERE quiz_id = ? AND browser_hash = ? AND display_name IS NOT NULL
    `).bind(target.id, browser).first()
    if (!registered) throw new HttpError(403, 'LEADERBOARD_FORBIDDEN')
  }
  return data(c, await leaderboard(c.env.DB, target.id, paging(c)))
})

api.post('/quizzes/:code/manage/session', async c => {
  await enforceLimit(c, 'WRITE_LIMIT', 'manage')
  const { secret, remember } = await json(c, managementSchema)
  const target = await quiz(c)
  const session = token()
  const expires = managementExpiry(remember)
  const material = await Promise.all([hash(session), hash(secret)])
  const now = Math.floor(Date.now() / 1000)
  const [, result] = await c.env.DB.batch([
    c.env.DB.prepare(`
      DELETE FROM management_sessions WHERE quiz_id = ? AND expires_at <= ?
    `).bind(target.id, now),
    c.env.DB.prepare(`
      INSERT INTO management_sessions (token_hash, quiz_id, expires_at)
      SELECT ?, id, ? FROM quizzes WHERE id = ? AND management_hash = ?
    `).bind(material[0], expires, target.id, material[1]),
  ])
  if (!result.meta.changes) throw new HttpError(401, 'MANAGEMENT_REQUIRED')
  setManagementCookie(c, target.code, session, remember)
  return data(c, { expiresAt: new Date(expires * 1000).toISOString() })
})
api.get('/quizzes/:code/manage', async c => {
  const target = await ownedQuiz(c)
  return data(c, await quizDashboard(c.env.DB, target.id))
})
api.put('/quizzes/:code/manage', async c => {
  const target = await ownedQuiz(c)
  await editQuiz(c.env.DB, target.id, await json(c, quizSchema))
  return data(c, await quizDashboard(c.env.DB, target.id))
})
api.patch('/quizzes/:code/manage/status', async c => {
  const target = await ownedQuiz(c)
  const { status } = await json(c, statusSchema)
  const row = await c.env.DB.prepare('UPDATE quizzes SET status = ? WHERE id = ? RETURNING *')
    .bind(status, target.id).first<QuizRow>()
  if (!row) throw new HttpError(404, 'NOT_FOUND')
  return data(c, publicQuiz(row))
})
api.delete('/quizzes/:code/manage', async c => {
  const target = await ownedQuiz(c)
  const deleted = await c.env.DB.prepare('DELETE FROM quizzes WHERE id = ?').bind(target.id).run()
  if (!deleted.meta.changes) throw new HttpError(404, 'NOT_FOUND')
  return data(c, { deleted: true })
})
api.get('/quizzes/:code/manage/leaderboard', async c => {
  const target = await ownedQuiz(c)
  return data(c, await leaderboard(c.env.DB, target.id, paging(c), true))
})
api.delete('/quizzes/:code/manage/entries/:id', async c => {
  const target = await ownedQuiz(c)
  await removeEntry(c.env.DB, target.id, resourceId(c))
  return data(c, { deleted: true })
})
api.get('/quizzes/:code/manage/letters', async c => {
  const target = await ownedQuiz(c)
  return data(c, await letters(c.env.DB, target.id, paging(c)))
})
api.get('/quizzes/:code/manage/letters/:id', async c => {
  const target = await ownedQuiz(c)
  return data(c, await letterDetail(c.env.DB, target.id, resourceId(c)))
})
api.patch('/quizzes/:code/manage/letters/:id/read', async c => {
  const target = await ownedQuiz(c)
  return data(c, await readLetter(c.env.DB, target.id, resourceId(c)))
})
api.delete('/quizzes/:code/manage/letters/:id', async c => {
  const target = await ownedQuiz(c)
  await deleteLetter(c.env.DB, target.id, resourceId(c))
  return data(c, { deleted: true })
})

export default {
  fetch: api.fetch,
  async scheduled(_event, env) { await purgeExpired(env.DB) },
} satisfies ExportedHandler<Bindings>

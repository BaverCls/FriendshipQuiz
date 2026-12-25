import { env } from 'cloudflare:workers'
import { applyD1Migrations } from 'cloudflare:test'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type {
  ApiResponse, AttemptState, Letter, ManagementQuiz, ManagedLeaderboardEntry, Page,
  PublishedQuiz, QuestionTemplate, QuizInput, Score,
} from '../../shared/contracts'
import { quizSchema } from '../../shared/contracts'
import { API_PREFIX, CODE_ALPHABET, DEFAULT_QUIZ_TITLE, RETENTION_DAYS } from '../../shared/domain'
import type { Bindings } from '../src/env'
import app from '../src/index'
import { publishQuiz } from '../src/quizzes'
import { purgeExpired } from '../src/retention'
import { hash } from '../src/security'

const bindings = env as unknown as Bindings & { TEST_MIGRATIONS: Parameters<typeof applyD1Migrations>[1] }
const db = bindings.DB
const testing: Bindings = { ...bindings, TRAFFIC_LIMIT: undefined, WRITE_LIMIT: undefined }
const ORIGIN = 'http://localhost:5173'
const input: QuizInput = {
  creatorName: 'Çağla',
  welcomeMessage: 'Hoş geldin!',
  avatar: 'cicek',
  questions: Array.from({ length: 10 }, (_, index) => ({
    text: `En sevdiğim seçenek hangisi? (${index + 1})`,
    options: ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü'],
    correctOption: 2,
  })),
}

beforeAll(async () => { await applyD1Migrations(db, bindings.TEST_MIGRATIONS) })
afterEach(() => vi.unstubAllGlobals())

class Client {
  cookies = new Map<string, string>()

  constructor(private worker: Bindings = testing) {}

  async call(method: string, path: string, body?: unknown, headers?: HeadersInit) {
    const requestHeaders = new Headers({
      Origin: this.worker.APP_ORIGIN,
      Cookie: [...this.cookies.values()].join('; '),
    })
    if (body !== undefined) requestHeaders.set('Content-Type', 'application/json')
    new Headers(headers).forEach((value, key) => requestHeaders.set(key, value))
    const base = this.worker.APP_MODE === 'local' ? 'http://localhost:8787' : 'https://api.example.com'
    const response = await app.fetch(new Request(base + API_PREFIX + path, {
      method, headers: requestHeaders, body: body === undefined ? undefined : JSON.stringify(body),
    }), this.worker)
    for (const cookie of response.headers.getSetCookie()) {
      const value = cookie.split(';')[0]
      this.cookies.set(value.split('=')[0], value)
    }
    return response
  }

  async ok<T>(method: string, path: string, body?: unknown, status = 200): Promise<T> {
    const response = await this.call(method, path, body)
    const payload = await response.json<ApiResponse<T>>()
    expect(response.status, JSON.stringify(payload)).toBe(status)
    if (!('data' in payload)) throw new Error(payload.error.code)
    return payload.data
  }

  async error(method: string, path: string, status: number, code: string, body?: unknown, headers?: HeadersInit) {
    const response = await this.call(method, path, body, headers)
    expect(response.status).toBe(status)
    expect(await response.json()).toMatchObject({ error: { code } })
    return response
  }
}

const pathOf = (code: string) => '/quizzes/' + code
async function publish(client = new Client()) {
  const published = await client.ok<PublishedQuiz>('POST', '/quizzes', input, 201)
  return { ...published, path: pathOf(published.quiz.code) }
}
type Publication = Awaited<ReturnType<typeof publish>>

async function owner(quiz: Publication) {
  const client = new Client()
  await client.ok('POST', quiz.path + '/manage/session', { secret: quiz.managementSecret, remember: true })
  return client
}

async function participant(path: string) {
  const client = new Client()
  await client.ok('POST', '/browser-session')
  const attempt = await client.ok<AttemptState>('POST', path + '/attempt', undefined, 201)
  expect(attempt).toMatchObject({ status: 'active', answeredCount: 0, question: { position: 1 } })
  return client
}

async function finish(client: Client, path: string, correct: number, from = 1) {
  let state: AttemptState | undefined
  for (let position = from; position <= 10; position++) {
    state = await client.ok<AttemptState>('POST', path + '/attempt/answers', {
      questionPosition: position, optionPosition: position <= correct ? 2 : 1,
    })
  }
  expect(state).toMatchObject({
    status: 'completed', registration: 'pending',
    result: { score: 10 * correct, maxScore: 100, correctCount: correct },
  })
}

describe('question bank and publication', () => {
  it('serves 50 distinct Turkish templates in the specified category counts and samples without replacement', async () => {
    const client = new Client()
    const items = await client.ok<QuestionTemplate[]>('GET', '/question-bank/templates')
    expect(items).toHaveLength(50)
    expect(new Set(items.map(item => item.id)).size).toBe(50)
    expect(new Set(items.map(item => item.text)).size).toBe(50)
    for (const item of items) {
      expect(Object.keys(item).sort()).toEqual(['category', 'id', 'options', 'text'])
      expect(new Set(item.options).size).toBe(4)
    }
    const expected = { favoriler: 10, kisilik: 10, gunluk: 8, eglenceli: 8, arkadaslik: 6, gecmis: 4, gelecek: 4 }
    const categories = await client.ok<{ id: string }[]>('GET', '/question-bank/categories')
    expect(categories.map(category => category.id)).toEqual(Object.keys(expected))
    for (const [category, count] of Object.entries(expected)) {
      const filtered = await client.ok<QuestionTemplate[]>('GET', '/question-bank/templates?category=' + category)
      expect(filtered).toHaveLength(count)
      expect(filtered.every(item => item.category === category)).toBe(true)
    }
    const sample = await client.ok<QuestionTemplate[]>('GET', '/question-bank/random')
    expect(sample).toHaveLength(10)
    expect(new Set(sample.map(item => item.id)).size).toBe(10)
    expect(sample.every(item => items.some(template => template.id === item.id))).toBe(true)
  })

  it('publishes ten questions and exposes only public metadata, with lowercase lookup', async () => {
    const client = new Client()
    const quiz = await publish(client)
    expect(quiz.quiz.title).toBe(DEFAULT_QUIZ_TITLE)
    expect(quiz.quiz.code).toMatch(new RegExp('^[' + CODE_ALPHABET + ']{6}$'))
    expect(quiz.managementSecret).toMatch(/^[0-9a-f]{64}$/)
    expect(new URL(quiz.managementUrl).hash).toBe('#secret=' + quiz.managementSecret)
    expect(quiz.publicUrl).toBe(ORIGIN + '/quiz/' + quiz.quiz.code)
    const info = await client.ok('GET', quiz.path.toLowerCase())
    expect(info).toEqual({
      code: quiz.quiz.code, creatorName: 'Çağla', title: DEFAULT_QUIZ_TITLE,
      welcomeMessage: 'Hoş geldin!', avatar: 'cicek', questionCount: 10, status: 'open',
    })
    const dashboard = await (await owner(quiz)).ok<ManagementQuiz>('GET', quiz.path + '/manage')
    expect(dashboard.questions).toEqual(input.questions)
    const stored = await db.prepare('SELECT management_hash FROM quizzes WHERE code = ?').bind(quiz.quiz.code).first<string>('management_hash')
    expect(stored).toBe(await hash(quiz.managementSecret))
  })

  it('rejects wrong counts, blank options, incorrect option positions and implicit ordering fields', async () => {
    const client = new Client()
    for (const questions of [
      input.questions.slice(1), [...input.questions, input.questions[0]],
      [{ ...input.questions[0], options: ['a', 'b', 'c'] }, ...input.questions.slice(1)],
      [{ ...input.questions[0], options: ['a', 'b', '  ', 'd'] }, ...input.questions.slice(1)],
      [{ ...input.questions[0], correctOption: 5 }, ...input.questions.slice(1)],
      [{ ...input.questions[0], position: 7 }, ...input.questions.slice(1)],
    ]) {
      await client.error('POST', '/quizzes', 400, 'INVALID_INPUT', { ...input, questions })
    }
  })

  it('retries a public-code collision without changing the existing quiz or creating orphan rows', async () => {
    const credential = await hash('test')
    const first = await publishQuiz(db, quizSchema.parse(input), credential, () => 'Z9Z9Z9')
    const nextCode = vi.fn().mockReturnValueOnce(first.code).mockReturnValueOnce('Z9Z9Z7')
    const distinct = await publishQuiz(db, quizSchema.parse({ ...input, creatorName: 'Deniz' }), credential, nextCode)
    expect(nextCode).toHaveBeenCalledTimes(2)
    expect(distinct.code).toBe('Z9Z9Z7')
    expect(await new Client().ok('GET', pathOf(first.code))).toMatchObject({ creatorName: 'Çağla' })
    const options = await db.prepare(`
      SELECT COUNT(*) AS amount FROM question_options JOIN quizzes ON quizzes.id = question_options.quiz_id
      WHERE quizzes.code = ?
    `).bind(distinct.code).first<number>('amount')
    expect(options).toBe(40)
  })
})

describe('participation and registration', () => {
  it('requires a signed browser session, starts once under concurrency, resumes and keeps questions private', async () => {
    const quiz = await publish()
    const client = new Client()
    await client.error('POST', quiz.path + '/attempt', 401, 'BROWSER_SESSION_REQUIRED', undefined,
      { Cookie: 'fq_browser=' + 'f'.repeat(64) })
    await client.ok('POST', '/browser-session')
    const starts = await Promise.all([client.call('POST', quiz.path + '/attempt'), client.call('POST', quiz.path + '/attempt')])
    expect(starts.map(response => response.status).sort()).toEqual([200, 201])
    const state = await client.ok<AttemptState>('GET', quiz.path + '/attempt')
    expect(state).toEqual({
      status: 'active', answeredCount: 0,
      question: {
        position: 1, text: input.questions[0].text,
        options: input.questions[0].options.map((text, index) => ({ position: index + 1, text })),
      },
    })
    expect(await client.ok('GET', quiz.path + '/attempt/question')).toEqual(state.status === 'active' && state.question)
    const refreshed = new Client()
    refreshed.cookies = new Map(client.cookies)
    await refreshed.ok('POST', '/browser-session')
    expect(await refreshed.ok('GET', quiz.path + '/attempt')).toEqual(state)
    await new Client().error('GET', quiz.path + '/attempt', 401, 'BROWSER_SESSION_REQUIRED')
  })

  it('rejects skipping, changes and forged scores, and scores one of two concurrent answers', async () => {
    const quiz = await publish()
    const client = await participant(quiz.path)
    const answerPath = quiz.path + '/attempt/answers'
    await client.error('POST', answerPath, 409, 'ANSWER_OUT_OF_ORDER', { questionPosition: 2, optionPosition: 1 })
    await client.error('POST', answerPath, 400, 'INVALID_INPUT', { questionPosition: 1, optionPosition: 5 })
    await client.error('POST', answerPath, 400, 'INVALID_INPUT', { questionPosition: 1, optionPosition: 2, score: 100 })
    await client.error('GET', quiz.path + '/attempt/result', 409, 'ATTEMPT_INCOMPLETE')
    const response = await Promise.all(Array.from({ length: 2 }, () =>
      client.call('POST', answerPath, { questionPosition: 1, optionPosition: 2 }),
    ))
    expect(response.map(row => row.status).sort()).toEqual([200, 409])
    await client.error('POST', answerPath, 409, 'ANSWER_OUT_OF_ORDER', { questionPosition: 1, optionPosition: 1 })
    await finish(client, quiz.path, 6, 2)
    expect(await client.ok<Score>('GET', quiz.path + '/attempt/result')).toEqual({ score: 60, maxScore: 100, correctCount: 6 })
    await client.error('GET', quiz.path + '/attempt/question', 409, 'ALREADY_COMPLETED')
    await client.error('POST', quiz.path + '/attempt', 409, 'ALREADY_COMPLETED')
    await client.error('POST', quiz.path + '/attempt/registration', 400, 'INVALID_INPUT', { displayName: 'Ece', score: 100 })
  })

  it('protects the leaderboard and letters, validates letter length and makes registration idempotent', async () => {
    const quiz = await publish()
    const client = await participant(quiz.path)
    const dashboard = await owner(quiz)
    const inbox = quiz.path + '/manage/letters'
    await client.error('GET', quiz.path + '/leaderboard', 403, 'LEADERBOARD_FORBIDDEN')
    await finish(client, quiz.path, 10)
    await client.error('GET', quiz.path + '/leaderboard', 403, 'LEADERBOARD_FORBIDDEN')
    const register = quiz.path + '/attempt/registration'
    await client.error('POST', register, 400, 'INVALID_INPUT', { displayName: 'Ece', letter: 'ş'.repeat(2001) })
    const letter = 'İyi ki varsın!\n<merhaba>'
    const responses = await Promise.all(Array.from({ length: 2 }, () => client.call('POST', register, { displayName: 'Ece', letter })))
    expect(responses.map(response => response.status)).toEqual([200, 200])
    await client.ok('POST', register, { displayName: 'Değişen ad', letter: 'Değişen mektup' })
    expect(await client.ok('GET', quiz.path + '/leaderboard')).toEqual({
      items: [{ displayName: 'Ece', score: 100, rank: 1 }], nextOffset: null,
    })
    await client.error('GET', inbox, 401, 'MANAGEMENT_REQUIRED')
    const { items } = await dashboard.ok<Page<Letter>>('GET', inbox)
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ text: letter, displayName: 'Ece', readAt: null })
    const letterPath = inbox + '/' + items[0].id
    expect(await dashboard.ok('GET', letterPath)).toEqual(items[0])
    expect(await dashboard.ok('GET', quiz.path + '/manage')).toMatchObject({ stats: { unreadLetterCount: 1 } })
    const read = await dashboard.ok('PATCH', letterPath + '/read')
    expect(await dashboard.ok('PATCH', letterPath + '/read')).toEqual(read)
    expect(await dashboard.ok('GET', quiz.path + '/manage')).toMatchObject({ stats: { unreadLetterCount: 0 } })
    await dashboard.ok('DELETE', letterPath)
    await dashboard.error('GET', letterPath, 404, 'NOT_FOUND')
    expect(await client.ok('GET', quiz.path + '/leaderboard')).toMatchObject({ items: [{ score: 100 }] })
  })
})

describe('management and lifecycle', () => {
  it('scopes management sessions, enforces expiration and permits editing only before any attempt', async () => {
    const quiz = await publish()
    const other = await publish()
    const outsider = new Client()
    await outsider.error('GET', quiz.path + '/manage', 401, 'MANAGEMENT_REQUIRED')
    await outsider.error('POST', quiz.path + '/manage/session', 401, 'MANAGEMENT_REQUIRED', { secret: other.managementSecret })
    const manager = await owner(quiz)
    await manager.error('GET', other.path + '/manage', 401, 'MANAGEMENT_REQUIRED')
    await manager.error('DELETE', other.path + '/manage', 401, 'MANAGEMENT_REQUIRED')
    const edited = { ...input, title: 'Yeni başlık', questions: [...input.questions].reverse() }
    expect(await manager.ok('PUT', quiz.path + '/manage', edited)).toMatchObject({ quiz: { title: 'Yeni başlık' }, canEdit: true })
    const client = await participant(quiz.path)
    expect(await client.ok('GET', quiz.path + '/attempt/question')).toMatchObject({ text: edited.questions[0].text })
    await manager.error('PUT', quiz.path + '/manage', 409, 'QUIZ_LOCKED', input)
    await finish(client, quiz.path, 4)
    await manager.error('PUT', quiz.path + '/manage', 409, 'QUIZ_LOCKED', input)
    await db.prepare('UPDATE management_sessions SET expires_at = 0 WHERE quiz_id = (SELECT id FROM quizzes WHERE code = ?)')
      .bind(quiz.quiz.code).run()
    await manager.error('GET', quiz.path + '/manage', 401, 'MANAGEMENT_REQUIRED')
    expect(await (await owner(quiz)).ok('GET', quiz.path + '/manage')).toMatchObject({ canEdit: false })
  })

  it('serializes a racing edit and start, so the first question always matches the committed revision', async () => {
    const quiz = await publish()
    const client = new Client()
    const manager = await owner(quiz)
    await client.ok('POST', '/browser-session')
    const questions = [...input.questions].reverse()
    const [edit, start] = await Promise.all([
      manager.call('PUT', quiz.path + '/manage', { ...input, questions }),
      client.call('POST', quiz.path + '/attempt'),
    ])
    expect([200, 409]).toContain(edit.status)
    expect(start.status).toBe(201)
    const body = await start.json()
    expect(body).toMatchObject({
      data: { question: { text: edit.status === 200 ? questions[0].text : input.questions[0].text } },
    })
  })

  it('closes to new entrants, lets active attempts finish, and reopens', async () => {
    const quiz = await publish()
    const active = await participant(quiz.path)
    const manager = await owner(quiz)
    const late = new Client()
    await late.ok('POST', '/browser-session')
    await manager.ok('PATCH', quiz.path + '/manage/status', { status: 'closed' })
    expect(await late.ok('GET', quiz.path)).toMatchObject({ status: 'closed' })
    await late.error('POST', quiz.path + '/attempt', 409, 'QUIZ_CLOSED')
    await active.ok('POST', quiz.path + '/attempt')
    await finish(active, quiz.path, 0)
    await active.ok('POST', quiz.path + '/attempt/registration', { displayName: 'Selin' })
    expect(await manager.ok('GET', quiz.path + '/manage/letters')).toEqual({ items: [], nextOffset: null })
    await active.ok('GET', quiz.path + '/leaderboard')
    await manager.ok('PATCH', quiz.path + '/manage/status', { status: 'open' })
    await late.ok('POST', quiz.path + '/attempt', undefined, 201)
  })

  it('ranks ties across pages, moderates without a replay, and cascades permanent quiz deletion', async () => {
    const quiz = await publish()
    const manager = await owner(quiz)
    const other = await publish()
    const otherManager = await owner(other)
    const people = await Promise.all(Array.from({ length: 3 }, () => participant(quiz.path)))
    await Promise.all(people.map((person, index) => finish(person, quiz.path, index < 2 ? 8 : 5)))
    await Promise.all(people.map((person, index) => person.ok('POST', quiz.path + '/attempt/registration',
      { displayName: ['Aylin', 'Eren', 'Can'][index], letter: index < 2 ? 'Teşekkürler!' : undefined })))
    const board = quiz.path + '/manage/leaderboard'
    const full = await manager.ok<Page<ManagedLeaderboardEntry>>('GET', board)
    expect(full.items.map(row => row.rank)).toEqual([1, 1, 3])
    for (let offset = 0; offset < full.items.length; offset++) {
      expect(await manager.ok('GET', board + '?limit=1&offset=' + offset)).toEqual({
        items: [full.items[offset]], nextOffset: offset < 2 ? offset + 1 : null,
      })
    }
    expect(await manager.ok('GET', quiz.path + '/manage')).toMatchObject({
      stats: { participantCount: 3, highestScore: 80, averageScore: 70, unreadLetterCount: 2 },
    })
    const entry = full.items.find(row => row.displayName === 'Aylin')!
    await otherManager.error('DELETE', other.path + '/manage/entries/' + entry.id, 404, 'NOT_FOUND')
    await manager.ok('DELETE', quiz.path + '/manage/entries/' + entry.id)
    await people[0].error('POST', quiz.path + '/attempt', 409, 'ALREADY_COMPLETED')
    await people[0].error('POST', quiz.path + '/attempt/registration', 409, 'RESULT_REMOVED', { displayName: 'Aylin' })
    await people[0].error('GET', quiz.path + '/leaderboard', 403, 'LEADERBOARD_FORBIDDEN')
    expect(await people[0].ok('GET', quiz.path + '/attempt')).toMatchObject({ registration: 'removed' })
    expect(await manager.ok('GET', quiz.path + '/manage/letters')).toMatchObject({ items: [{ displayName: 'Eren' }] })
    const quizId = await db.prepare('SELECT id FROM quizzes WHERE code = ?').bind(quiz.quiz.code).first<string>('id')
    await manager.ok('DELETE', quiz.path + '/manage')
    await new Client().error('GET', quiz.path, 404, 'NOT_FOUND')
    for (const table of ['questions', 'question_options', 'management_sessions', 'attempts', 'attempt_answers', 'letters']) {
      expect(await db.prepare('SELECT COUNT(*) AS n FROM ' + table + ' WHERE quiz_id = ?').bind(quizId).first<number>('n')).toBe(0)
    }
    await new Client().ok('GET', other.path)
  })
})

describe('request protection', () => {
  it('rejects cross-origin writes, invalid media, oversized requests and excess traffic', async () => {
    const client = new Client()
    const rejected = await client.error('POST', '/browser-session', 403, 'ORIGIN_FORBIDDEN', undefined,
      { Origin: 'https://other.example' })
    expect(rejected.headers.get('Access-Control-Allow-Origin')).toBeNull()
    const preflight = await client.call('OPTIONS', '/quizzes', undefined, { 'Access-Control-Request-Method': 'POST' })
    expect(preflight.status).toBe(204)
    expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN)
    expect(preflight.headers.get('Access-Control-Allow-Credentials')).toBe('true')
    await client.error('POST', '/quizzes', 415, 'UNSUPPORTED_MEDIA_TYPE', input, { 'Content-Type': 'text/plain' })
    await client.error('POST', '/quizzes', 413, 'PAYLOAD_TOO_LARGE', { value: 'x'.repeat(65536) })
    const limited = new Client({ ...testing, TRAFFIC_LIMIT: { limit: async () => ({ success: false }) } })
    const response = await limited.error('GET', '/health', 429, 'RATE_LIMITED')
    expect(response.headers.get('Retry-After')).toBe('60')
    expect(response.headers.get('Cache-Control')).toBe('no-store')
  })

  it('fails closed in production, checks Turnstile hostname and action and issues secure cookies', async () => {
    const limit = { limit: async () => ({ success: true }) }
    const prod = { ...testing, APP_MODE: 'production' as const, APP_ORIGIN: 'https://quiz.example.com',
      TRAFFIC_LIMIT: limit, WRITE_LIMIT: limit, BROWSER_SESSION_SECRET: '1'.repeat(64) }
    await new Client(prod).error('POST', '/quizzes', 503, 'SERVICE_UNAVAILABLE', input)
    const client = new Client({ ...prod, TURNSTILE_MODE: 'required', TURNSTILE_SECRET: 'test-key' })
    await client.error('POST', '/quizzes', 403, 'BOT_CHECK_FAILED', input)
    const fetchMock = vi.fn().mockImplementationOnce(() => Response.json({ success: true, hostname: 'wrong.example', action: 'publish' }))
      .mockImplementationOnce(() => Response.json({ success: true, hostname: 'quiz.example.com', action: 'register' }))
      .mockImplementationOnce(() => Response.json({ success: true, hostname: 'quiz.example.com', action: 'publish' }))
    vi.stubGlobal('fetch', fetchMock)
    await client.error('POST', '/quizzes', 403, 'BOT_CHECK_FAILED', { ...input, turnstileToken: 'mocked' })
    await client.error('POST', '/quizzes', 403, 'BOT_CHECK_FAILED', { ...input, turnstileToken: 'wrong-action' })
    const quiz = await client.ok<PublishedQuiz>('POST', '/quizzes', { ...input, turnstileToken: 'valid' }, 201)
    expect(fetchMock).toHaveBeenCalledTimes(3)
    const browser = await client.call('POST', '/browser-session')
    expect(browser.headers.get('Set-Cookie')).toMatch(/__Host-fq_browser=.*HttpOnly.*Secure.*SameSite=Strict/i)
    const session = await client.call('POST', pathOf(quiz.quiz.code) + '/manage/session', { secret: quiz.managementSecret })
    expect(session.headers.get('Set-Cookie')).toMatch(/__Secure-fq_manager=.*HttpOnly.*Secure.*SameSite=Strict/i)
  })
})

describe('privacy', () => {
  async function registered(path: string) {
    const client = await participant(path)
    for (let position = 1; position <= 10; position++) {
      await client.ok('POST', path + '/attempt/answers', { questionPosition: position, optionPosition: 2 })
    }
    await client.error('DELETE', path + '/attempt/registration', 404, 'NOT_FOUND')
    await client.ok('POST', path + '/attempt/registration', { displayName: 'Ece', letter: 'Merhaba' })
    return client
  }

  it('lets a participant erase their own name and letter without a replay', async () => {
    const quiz = await publish()
    const manager = await owner(quiz)
    const [client, other] = [await registered(quiz.path), await registered(quiz.path)]
    const own = quiz.path + '/attempt/registration'
    await new Client().error('DELETE', own, 401, 'BROWSER_SESSION_REQUIRED')
    await manager.error('DELETE', own, 401, 'BROWSER_SESSION_REQUIRED')
    await client.error('DELETE', own, 403, 'ORIGIN_FORBIDDEN', undefined, { Origin: 'https://evil.example' })
    for (let repeat = 0; repeat < 2; repeat++) {
      expect(await client.ok('DELETE', own)).toMatchObject({ status: 'completed', registration: 'removed', result: { score: 100 } })
    }
    await client.error('GET', quiz.path + '/leaderboard', 403, 'LEADERBOARD_FORBIDDEN')
    await client.error('POST', own, 409, 'RESULT_REMOVED', { displayName: 'Ece' })
    await client.error('POST', quiz.path + '/attempt', 409, 'ALREADY_COMPLETED')
    // Only the caller's data goes.
    expect((await manager.ok<Page<Letter>>('GET', quiz.path + '/manage/letters')).items).toHaveLength(1)
    expect((await other.ok<Page<unknown>>('GET', quiz.path + '/leaderboard')).items).toHaveLength(1)
  })

  it('purges quizzes past the retention period with everything attached, and keeps newer ones', async () => {
    const [old, recent] = [await publish(), await publish()]
    await owner(old)
    await registered(old.path)
    const age = (code: string, days: number) => db.prepare('UPDATE quizzes SET created_at = ? WHERE code = ?')
      .bind(new Date(Date.now() - days * 86_400_000).toISOString(), code).run()
    await age(old.quiz.code, RETENTION_DAYS + 1)
    await age(recent.quiz.code, RETENTION_DAYS - 1)
    const { id } = (await db.prepare('SELECT id FROM quizzes WHERE code = ?').bind(old.quiz.code).first<{ id: string }>())!
    await purgeExpired(db)
    await new Client().error('GET', old.path, 404, 'NOT_FOUND')
    await new Client().ok('GET', recent.path)
    const tables = ['questions', 'question_options', 'attempts', 'attempt_answers', 'letters', 'management_sessions']
    for (const table of tables) {
      expect(await db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE quiz_id = ?`).bind(id).first('n'), table).toBe(0)
    }
  })
})

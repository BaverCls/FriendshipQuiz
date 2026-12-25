import { answerSchema, codeSchema, finalizeSchema, managementSchema, publishSchema, quizSchema } from '../../../../shared/contracts'
import { errors } from '../../../../shared/contracts'
import type { ApiError, AttemptState, ErrorCode, ManagementQuiz, PublicQuiz, QuestionTemplate } from '../../../../shared/contracts'
import { CODE_ALPHABET, MAX_SCORE, POINTS_PER_ANSWER, QUESTION_COUNT, categories } from '../../../../shared/domain'
import bank from '../../../../backend/src/data/questions.json'
import { ApiRequestError } from '../../api'
import { APP_ORIGIN } from '../../app/config'
import { managementPath, publicPath } from '../../app/paths'
import type { Api, ScoredLetter } from '../index'
import { mutate, read } from './store'
import type { MockLetter, MockParticipant, MockQuiz, MockState } from './store'

// The bank has one source: the Worker's data file.
const questionTemplates = bank as QuestionTemplate[]
const LATENCY = 260
const status: Partial<Record<ErrorCode, number>> = {
  INVALID_INPUT: 400, INVALID_CODE: 400, MANAGEMENT_REQUIRED: 401, LEADERBOARD_FORBIDDEN: 403,
  NOT_FOUND: 404, ATTEMPT_REQUIRED: 404, SERVICE_UNAVAILABLE: 503,
}
const failure = (code: ErrorCode, issues?: ApiError['issues']) =>
  new ApiRequestError(status[code] ?? 409, { code, message: errors[code], ...(issues && { issues }) }, null)
const now = () => new Date().toISOString()
const hex = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('')
const uuid = () => {
  // crypto.randomUUID needs a secure context; phones on the LAN dev server do not have one.
  const h = hex()
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`
}

type Schema<T> = { safeParse(input: unknown): { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } }
function parse<T>(schema: Schema<T>, input: unknown, code: ErrorCode = 'INVALID_INPUT'): T {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  throw failure(code, result.error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.message })))
}

function find(state: MockState, code: string): MockQuiz {
  const quiz = state.quizzes[parse(codeSchema, code, 'INVALID_CODE')]
  if (!quiz) throw failure('NOT_FOUND')
  return quiz
}
function findManaged(state: MockState, code: string): MockQuiz {
  const quiz = find(state, code)
  if (!state.sessions.includes(quiz.code)) throw failure('MANAGEMENT_REQUIRED')
  return quiz
}
const mine = (quiz: MockQuiz) => quiz.participants.find(participant => participant.browser === 'me')
const visible = (quiz: MockQuiz) => quiz.participants.filter(participant => participant.displayName !== null)

function requireAttempt(quiz: MockQuiz) {
  const attempt = mine(quiz)
  if (!attempt) throw failure('ATTEMPT_REQUIRED')
  return attempt
}
function findLetter(quiz: MockQuiz, id: string) {
  const letter = quiz.letters.find(item => item.id === id)
  if (!letter) throw failure('NOT_FOUND')
  return letter
}

const publicQuiz = (quiz: MockQuiz): PublicQuiz => ({
  code: quiz.code, creatorName: quiz.creatorName, title: quiz.title, welcomeMessage: quiz.welcomeMessage || null,
  avatar: quiz.avatar ?? null, questionCount: QUESTION_COUNT, status: quiz.status,
})

function attemptState(quiz: MockQuiz, attempt: MockParticipant): AttemptState {
  if (attempt.completedAt) {
    return {
      status: 'completed', answeredCount: QUESTION_COUNT,
      result: { score: attempt.score, maxScore: MAX_SCORE, correctCount: attempt.score / POINTS_PER_ANSWER },
      registration: attempt.removedAt ? 'removed' : attempt.registeredAt ? 'registered' : 'pending',
    }
  }
  const question = quiz.questions[attempt.answers.length]
  return {
    status: 'active', answeredCount: attempt.answers.length,
    question: {
      position: attempt.answers.length + 1, text: question.text,
      options: question.options.map((text, index) => ({ position: index + 1, text })),
    },
  }
}

function managedQuiz(quiz: MockQuiz): ManagementQuiz {
  const scores = visible(quiz).map(participant => participant.score)
  return {
    quiz: publicQuiz(quiz), createdAt: quiz.createdAt, questions: quiz.questions,
    canEdit: quiz.participants.length === 0,
    stats: {
      participantCount: scores.length,
      averageScore: scores.length ? scores.reduce((sum, value) => sum + value, 0) / scores.length : null,
      highestScore: scores.length ? Math.max(...scores) : null,
      unreadLetterCount: quiz.letters.filter(letter => !letter.readAt).length,
    },
  }
}

function letterItem(quiz: MockQuiz, letter: MockLetter): ScoredLetter {
  const sender = quiz.participants.find(participant => participant.id === letter.participantId)
  return { id: letter.id, text: letter.text, createdAt: letter.createdAt, readAt: letter.readAt,
    displayName: sender?.displayName ?? 'Bir arkadaşın', score: sender?.score }
}

function page<T>(items: T[], limit = 20, offset = 0) {
  const end = offset + limit
  return { items: items.slice(offset, end), nextOffset: end < items.length ? end : null }
}

/** Lets the review menu show the service error screen. */
export const simulation = { fail: false }

async function respond<T>(work: () => T): Promise<T> {
  await new Promise(resolve => { setTimeout(resolve, LATENCY) })
  if (simulation.fail) throw failure('SERVICE_UNAVAILABLE')
  return structuredClone(work())
}

function ranking(quiz: MockQuiz) {
  const people = visible(quiz)
  return people
    .map(({ id, displayName, score }) => ({
      id, displayName: displayName ?? '', score, rank: 1 + people.filter(other => other.score > score).length,
    }))
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
}

export const mockApi: Api = {
  health: () => respond(() => ({ ok: true })),
  categories: () => respond(() => categories),
  templates: category => respond(() => category ? questionTemplates.filter(item => item.category === category) : questionTemplates),
  randomTemplates: () => respond(() => questionTemplates
    .map(item => ({ item, order: Math.random() })).sort((a, b) => a.order - b.order)
    .slice(0, QUESTION_COUNT).map(({ item }) => item)),
  initializeBrowser: () => respond(() => ({ ready: true })),

  publish: input => respond(() => mutate(state => {
    const { turnstileToken: _token, ...definition } = parse(publishSchema, input)
    void _token
    let code = ''
    do {
      code = Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('')
    } while (state.quizzes[code])
    const quiz: MockQuiz = { ...definition, code, status: 'open', createdAt: now(), secret: hex(), participants: [], letters: [] }
    state.quizzes[code] = quiz
    return {
      quiz: publicQuiz(quiz), publicUrl: APP_ORIGIN + publicPath(code),
      managementUrl: APP_ORIGIN + managementPath(code, quiz.secret), managementSecret: quiz.secret,
    }
  })),

  quiz: code => respond(() => publicQuiz(find(read(), code))),

  start: code => respond(() => mutate(state => {
    const quiz = find(state, code)
    let attempt = mine(quiz)
    if (attempt?.completedAt) throw failure('ALREADY_COMPLETED')
    if (!attempt) {
      if (quiz.status === 'closed') throw failure('QUIZ_CLOSED')
      attempt = { id: uuid(), browser: 'me', answers: [], score: 0, completedAt: null, displayName: null, registeredAt: null, removedAt: null }
      quiz.participants.push(attempt)
    }
    return attemptState(quiz, attempt)
  })),
  attempt: code => respond(() => {
    const quiz = find(read(), code)
    return attemptState(quiz, requireAttempt(quiz))
  }),
  question: code => respond(() => {
    const quiz = find(read(), code)
    const state = attemptState(quiz, requireAttempt(quiz))
    if (state.status !== 'active') throw failure('ALREADY_COMPLETED')
    return state.question
  }),
  answer: (code, input) => respond(() => mutate(state => {
    const quiz = find(state, code)
    const { questionPosition, optionPosition } = parse(answerSchema, input)
    const attempt = requireAttempt(quiz)
    if (attempt.completedAt) throw failure('ALREADY_COMPLETED')
    if (questionPosition !== attempt.answers.length + 1) throw failure('ANSWER_OUT_OF_ORDER')
    attempt.answers.push(optionPosition)
    if (attempt.answers.length === QUESTION_COUNT) {
      attempt.score = quiz.questions.filter((question, index) => question.correctOption === attempt.answers[index]).length * POINTS_PER_ANSWER
      attempt.completedAt = now()
    }
    return attemptState(quiz, attempt)
  })),
  result: code => respond(() => {
    const quiz = find(read(), code)
    const state = attemptState(quiz, requireAttempt(quiz))
    if (state.status !== 'completed') throw failure('ATTEMPT_INCOMPLETE')
    return state.result
  }),
  register: (code, input) => respond(() => mutate(state => {
    const quiz = find(state, code)
    const { displayName, letter } = parse(finalizeSchema, input)
    const attempt = requireAttempt(quiz)
    if (!attempt.completedAt) throw failure('ATTEMPT_INCOMPLETE')
    if (attempt.removedAt) throw failure('RESULT_REMOVED')
    if (!attempt.registeredAt) {
      attempt.displayName = displayName
      attempt.registeredAt = now()
      if (letter) quiz.letters.push({ id: uuid(), participantId: attempt.id, text: letter, createdAt: now(), readAt: null })
    }
    return attemptState(quiz, attempt)
  })),
  withdraw: code => respond(() => mutate(state => {
    const quiz = find(state, code)
    const attempt = requireAttempt(quiz)
    if (!attempt.registeredAt) throw failure('NOT_FOUND')
    attempt.displayName = null
    attempt.removedAt ??= now()
    quiz.letters = quiz.letters.filter(letter => letter.participantId !== attempt.id)
    return attemptState(quiz, attempt)
  })),
  leaderboard: (code, limit, offset) => respond(() => {
    const state = read()
    const quiz = find(state, code)
    if (!state.sessions.includes(quiz.code) && !mine(quiz)?.displayName) throw failure('LEADERBOARD_FORBIDDEN')
    return page(ranking(quiz).map(({ displayName, score, rank }) => ({ displayName, score, rank })), limit, offset)
  }),

  exchangeOwnerSecret: (code, input) => respond(() => mutate(state => {
    const quiz = find(state, code)
    const { secret, remember } = parse(managementSchema, input, 'MANAGEMENT_REQUIRED')
    if (quiz.secret !== secret) throw failure('MANAGEMENT_REQUIRED')
    if (!state.sessions.includes(quiz.code)) state.sessions.push(quiz.code)
    return { expiresAt: new Date(Date.now() + (remember ? 30 : 0.5) * 86_400_000).toISOString() }
  })),
  dashboard: code => respond(() => managedQuiz(findManaged(read(), code))),
  edit: (code, input) => respond(() => mutate(state => {
    const quiz = findManaged(state, code)
    if (quiz.participants.length) throw failure('QUIZ_LOCKED')
    Object.assign(quiz, parse(quizSchema, input))
    return managedQuiz(quiz)
  })),
  setStatus: (code, next) => respond(() => mutate(state => {
    const quiz = findManaged(state, code)
    quiz.status = next
    return publicQuiz(quiz)
  })),
  deleteQuiz: code => respond(() => mutate(state => {
    const quiz = findManaged(state, code)
    delete state.quizzes[quiz.code]
    state.sessions = state.sessions.filter(session => session !== quiz.code)
    return { deleted: true }
  })),
  managedLeaderboard: (code, limit, offset) => respond(() => page(ranking(findManaged(read(), code)), limit, offset)),
  removeEntry: (code, id) => respond(() => mutate(state => {
    const quiz = findManaged(state, code)
    const entry = quiz.participants.find(participant => participant.id === id && participant.displayName !== null)
    if (!entry) throw failure('NOT_FOUND')
    entry.displayName = null
    entry.removedAt = now()
    quiz.letters = quiz.letters.filter(letter => letter.participantId !== id)
    return { deleted: true }
  })),
  letters: (code, limit, offset) => respond(() => {
    const quiz = findManaged(read(), code)
    return page(quiz.letters.map(letter => letterItem(quiz, letter)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), limit, offset)
  }),
  letter: (code, id) => respond(() => {
    const quiz = findManaged(read(), code)
    return letterItem(quiz, findLetter(quiz, id))
  }),
  readLetter: (code, id) => respond(() => mutate(state => {
    const letter = findLetter(findManaged(state, code), id)
    letter.readAt ??= now()
    return { readAt: letter.readAt }
  })),
  deleteLetter: (code, id) => respond(() => mutate(state => {
    const quiz = findManaged(state, code)
    findLetter(quiz, id)
    quiz.letters = quiz.letters.filter(item => item.id !== id)
    return { deleted: true }
  })),
}

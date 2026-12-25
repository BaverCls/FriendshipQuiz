import { API_PREFIX, categories } from '../../shared/domain'
import type { CategoryId } from '../../shared/domain'
import type {
  AnswerInput, ApiError, ApiResponse, AttemptState, CurrentQuestion, FinalizeInput, LeaderboardEntry, Letter,
  ManagedLeaderboardEntry, ManagementInput, ManagementQuiz, ManagementSession, Page, PublicQuiz, PublishedQuiz,
  PublishInput, QuestionTemplate, QuizInput, QuizStatus, Score,
} from '../../shared/contracts'

export class ApiRequestError extends Error {
  constructor(readonly status: number, readonly details: ApiError, readonly retryAfter: string | null) {
    super(details.message)
  }
}

const endpoint = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/$/, '') + API_PREFIX
const quizPath = (code: string) => '/quizzes/' + encodeURIComponent(code.trim().toUpperCase())
const manage = (code: string) => quizPath(code) + '/manage'

async function request<T>(path: string, method = 'GET', input?: unknown): Promise<T> {
  const response = await fetch(endpoint + path, {
    method, credentials: 'include', cache: 'no-store',
    ...(input === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  })
  const result = await response.json() as ApiResponse<T>
  if ('error' in result) throw new ApiRequestError(response.status, result.error, response.headers.get('Retry-After'))
  return result.data
}

function pageQuery(limit?: number, offset?: number) {
  const params = new URLSearchParams()
  if (limit !== undefined) params.set('limit', String(limit))
  if (offset !== undefined) params.set('offset', String(offset))
  return params.size ? '?' + params.toString() : ''
}

let browserInitialization: Promise<{ ready: true }> | undefined

function initializeBrowser() {
  if (!browserInitialization) {
    const initialize = () => request<{ ready: true }>('/browser-session', 'POST')
    // Avoid competing first-set cookies in tabs of the same origin.
    browserInitialization = (navigator.locks
      ? navigator.locks.request('friendship-quiz-browser-session', initialize)
      : initialize()).finally(() => { browserInitialization = undefined })
  }
  return browserInitialization
}

export const api = {
  health: () => request<{ ok: true }>('/health'),
  categories: () => request<typeof categories>('/question-bank/categories'),
  templates: (category?: CategoryId) => request<QuestionTemplate[]>(
    '/question-bank/templates' + (category ? '?category=' + encodeURIComponent(category) : ''),
  ),
  randomTemplates: () => request<QuestionTemplate[]>('/question-bank/random'),
  publish: (input: PublishInput) => request<PublishedQuiz>('/quizzes', 'POST', input),
  quiz: (code: string) => request<PublicQuiz>(quizPath(code)),
  initializeBrowser,
  start: async (code: string) => {
    await initializeBrowser()
    return request<AttemptState>(quizPath(code) + '/attempt', 'POST')
  },
  attempt: (code: string) => request<AttemptState>(quizPath(code) + '/attempt'),
  question: (code: string) => request<CurrentQuestion>(quizPath(code) + '/attempt/question'),
  answer: (code: string, input: AnswerInput) => request<AttemptState>(quizPath(code) + '/attempt/answers', 'POST', input),
  result: (code: string) => request<Score>(quizPath(code) + '/attempt/result'),
  register: (code: string, input: FinalizeInput) =>
    request<AttemptState>(quizPath(code) + '/attempt/registration', 'POST', input),
  leaderboard: (code: string, limit?: number, offset?: number) =>
    request<Page<LeaderboardEntry>>(quizPath(code) + '/leaderboard' + pageQuery(limit, offset)),
  exchangeOwnerSecret: (code: string, input: ManagementInput) =>
    request<ManagementSession>(manage(code) + '/session', 'POST', input),
  dashboard: (code: string) => request<ManagementQuiz>(manage(code)),
  edit: (code: string, input: QuizInput) => request<ManagementQuiz>(manage(code), 'PUT', input),
  setStatus: (code: string, status: QuizStatus) => request<PublicQuiz>(manage(code) + '/status', 'PATCH', { status }),
  deleteQuiz: (code: string) => request<{ deleted: true }>(manage(code), 'DELETE'),
  managedLeaderboard: (code: string, limit?: number, offset?: number) =>
    request<Page<ManagedLeaderboardEntry>>(manage(code) + '/leaderboard' + pageQuery(limit, offset)),
  removeEntry: (code: string, id: string) => request<{ deleted: true }>(manage(code) + '/entries/' + id, 'DELETE'),
  letters: (code: string, limit?: number, offset?: number) =>
    request<Page<Letter>>(manage(code) + '/letters' + pageQuery(limit, offset)),
  letter: (code: string, id: string) => request<Letter>(manage(code) + '/letters/' + id),
  readLetter: (code: string, id: string) => request<{ readAt: string }>(manage(code) + '/letters/' + id + '/read', 'PATCH'),
  deleteLetter: (code: string, id: string) => request<{ deleted: true }>(manage(code) + '/letters/' + id, 'DELETE'),
}

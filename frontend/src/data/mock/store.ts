import type { QuizDefinition, QuizStatus } from '../../../../shared/contracts'
import { seedState } from './seed'

/**
 * Demonstration storage only. Scores, answers and management secrets sit in plain
 * localStorage, so nothing here is private or tamper-proof. The Worker owns the real rules.
 */
export type MockParticipant = {
  id: string
  browser: 'me' | 'other'
  answers: number[]
  score: number
  completedAt: string | null
  displayName: string | null
  registeredAt: string | null
  removedAt: string | null
}
export type MockLetter = { id: string; participantId: string; text: string; createdAt: string; readAt: string | null }
export type MockQuiz = QuizDefinition & {
  code: string
  status: QuizStatus
  createdAt: string
  secret: string
  participants: MockParticipant[]
  letters: MockLetter[]
}
export type MockState = { version: number; quizzes: Record<string, MockQuiz>; sessions: string[] }

const KEY = 'fq.mock'
const VERSION = 1
let memory: MockState | null = null

export function read(): MockState {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? 'null') as MockState | null
    if (stored?.version === VERSION) return stored
  } catch { /* corrupt or unavailable storage falls back to the seed */ }
  return memory ?? reset()
}

export function write(state: MockState) {
  memory = state
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* private mode: keep it in memory */ }
}

export function reset(): MockState {
  const state: MockState = { version: VERSION, quizzes: seedState(), sessions: [] }
  write(state)
  return state
}

export function mutate<T>(change: (state: MockState) => T): T {
  const state = read()
  const result = change(state)
  write(state)
  return result
}

import { api as httpApi, ApiRequestError } from '../api'
import { errors } from '../../../shared/contracts'
import type { ApiError, AttemptState, Letter } from '../../../shared/contracts'
import { mockApi } from './mock/mockApi'

/** The HTTP client's own signature is the contract; the mock has to match it to compile. */
export type Api = typeof httpApi

/** Set VITE_USE_MOCK=0 to talk to the Worker. */
export const USING_MOCK = import.meta.env.VITE_USE_MOCK !== '0'
export const api: Api = USING_MOCK ? mockApi : httpApi

/** `score` is not in the API contract yet. The mock provides it, and screens hide it when it is missing. */
export type ScoredLetter = Letter & { score?: number }

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiRequestError) return error.details
  // fetch rejects with a TypeError when the network or the Worker is down.
  if (error instanceof TypeError) return { code: 'SERVICE_UNAVAILABLE', message: errors.SERVICE_UNAVAILABLE }
  return { code: 'INTERNAL_ERROR', message: errors.INTERNAL_ERROR }
}

/** This browser's attempt, or null when it has never started the quiz. */
export async function currentAttempt(code: string): Promise<AttemptState | null> {
  try {
    return await api.attempt(code)
  } catch (error) {
    if (['ATTEMPT_REQUIRED', 'BROWSER_SESSION_REQUIRED'].includes(toApiError(error).code)) return null
    throw error
  }
}

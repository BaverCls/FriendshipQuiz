import { API_PREFIX } from '../../../shared/domain'
import type { ApiResponse, AttemptState } from '../../../shared/contracts'
import { ApiRequestError } from '../api'

const endpoint = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/$/, '') + API_PREFIX

/** Erases this browser's name and letter from a quiz. The anonymous attempt stays, so it cannot be replayed. */
export async function withdraw(code: string): Promise<AttemptState> {
  const response = await fetch(`${endpoint}/quizzes/${encodeURIComponent(code.trim().toUpperCase())}/attempt/registration`, {
    method: 'DELETE', credentials: 'include', cache: 'no-store',
  })
  const result = await response.json() as ApiResponse<AttemptState>
  if ('error' in result) throw new ApiRequestError(response.status, result.error, response.headers.get('Retry-After'))
  return result.data
}

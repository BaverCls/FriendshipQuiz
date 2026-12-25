import { bodyLimit } from 'hono/body-limit'
import type { Context } from 'hono'
import type { ZodType } from 'zod'
import { errors } from '../../shared/contracts'
import type { ApiError, ApiResponse, ErrorCode } from '../../shared/contracts'
import type { WorkerEnv } from './env'

export type ApiContext = Context<WorkerEnv>
type Status = 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429 | 500 | 503

export class HttpError extends Error {
  constructor(readonly status: Status, readonly code: ErrorCode, readonly issues?: ApiError['issues']) {
    super(errors[code])
  }
}

export function data<T>(c: ApiContext, value: T, status: 200 | 201 = 200) {
  return c.json<ApiResponse<T>>({ data: value }, status)
}

export function failure(c: ApiContext, error: HttpError) {
  if (error.status === 429) c.header('Retry-After', '60')
  return c.json<ApiResponse<never>>({
    error: { code: error.code, message: error.message, ...(error.issues && { issues: error.issues }) },
  }, error.status)
}

export function parse<T>(schema: ZodType<T>, input: unknown, code: ErrorCode = 'INVALID_INPUT'): T {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  throw new HttpError(400, code, result.error.issues.map(issue => ({
    path: issue.path.join('.'),
    message: 'Bu alanın biçimini, uzunluğunu veya değerini kontrol et.',
  })))
}

export const limitBody = bodyLimit({
  maxSize: 64 * 1024,
  onError: () => { throw new HttpError(413, 'PAYLOAD_TOO_LARGE') },
})

export async function json<T>(c: ApiContext, schema: ZodType<T>): Promise<T> {
  if (c.req.header('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    throw new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE')
  }
  const input: unknown = await c.req.json().catch(() => { throw new HttpError(400, 'INVALID_INPUT') })
  return parse(schema, input)
}

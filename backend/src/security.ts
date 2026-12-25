import { getCookie, getSignedCookie, setCookie, setSignedCookie } from 'hono/cookie'
import { API_PREFIX, CODE_ALPHABET } from '../../shared/domain'
import { HttpError } from './http'
import type { ApiContext } from './http'
import type { Bindings } from './env'

const TOKEN = /^[0-9a-f]{64}$/
const DAY = 86400

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

export function token(): string {
  return hex(crypto.getRandomValues(new Uint8Array(32)))
}

export async function hash(value: string): Promise<string> {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))))
}

export function publicCode(): string {
  // Rejection sampling keeps the characters uniformly distributed.
  const cutoff = 256 - (256 % CODE_ALPHABET.length)
  let code = ''
  while (code.length < 6) {
    for (const byte of crypto.getRandomValues(new Uint8Array(8))) {
      if (byte < cutoff) code += CODE_ALPHABET[byte % CODE_ALPHABET.length]
      if (code.length === 6) break
    }
  }
  return code
}

function secure(c: ApiContext): boolean {
  return c.env.APP_MODE !== 'local'
}

function browserCookie(c: ApiContext) {
  return secure(c) ? '__Host-fq_browser' : 'fq_browser'
}

function managementCookie(c: ApiContext) {
  return secure(c) ? '__Secure-fq_manager' : 'fq_manager'
}

function browserSigningKey(c: ApiContext) {
  const key = c.env.BROWSER_SESSION_SECRET ?? (c.env.APP_MODE === 'local' ? 'local-only-friendship-quiz-key' : '')
  if (c.env.APP_MODE !== 'local' && !TOKEN.test(key)) throw new HttpError(503, 'SERVICE_UNAVAILABLE')
  return key
}

export async function initializeBrowser(c: ApiContext) {
  const key = browserSigningKey(c)
  const existing = await getSignedCookie(c, key, browserCookie(c))
  await setSignedCookie(c, browserCookie(c), existing && TOKEN.test(existing) ? existing : token(), key, {
    path: '/', httpOnly: true, secure: secure(c), sameSite: 'Strict', maxAge: 180 * DAY,
  })
}

export async function browserHash(c: ApiContext) {
  const value = await getSignedCookie(c, browserSigningKey(c), browserCookie(c))
  return value && TOKEN.test(value) ? hash(value) : null
}

export async function requireBrowser(c: ApiContext) {
  const value = await browserHash(c)
  if (!value) throw new HttpError(401, 'BROWSER_SESSION_REQUIRED')
  return value
}

export async function managementHash(c: ApiContext) {
  const value = getCookie(c, managementCookie(c))
  return value && TOKEN.test(value) ? hash(value) : null
}

export function managementExpiry(remember: boolean) {
  return Math.floor(Date.now() / 1000) + (remember ? 30 * DAY : DAY / 2)
}

export function setManagementCookie(c: ApiContext, code: string, value: string, remember: boolean) {
  setCookie(c, managementCookie(c), value, {
    path: `${API_PREFIX}/quizzes/${code}`,
    httpOnly: true,
    secure: secure(c),
    sameSite: 'Strict',
    ...(remember && { maxAge: 30 * DAY }),
  })
}

export async function enforceLimit(c: ApiContext, kind: 'TRAFFIC_LIMIT' | 'WRITE_LIMIT', scope: string) {
  const binding = c.env[kind]
  if (!binding) {
    if (c.env.APP_MODE === 'local') return
    throw new HttpError(503, 'SERVICE_UNAVAILABLE')
  }

  // Cloudflare supplies this header at the edge. It is never persisted in D1.
  const ip = c.req.header('CF-Connecting-IP') || 'local'
  if (!(await binding.limit({ key: `${scope}:${ip}` })).success) {
    throw new HttpError(429, 'RATE_LIMITED')
  }
}

export async function checkTurnstile(c: ApiContext, response: string | undefined, action: 'publish' | 'register') {
  const env: Bindings = c.env
  const hostname = new URL(c.req.url).hostname
  if (env.APP_MODE === 'local' && env.TURNSTILE_MODE === 'bypass'
    && ['localhost', '127.0.0.1', '[::1]'].includes(hostname)) return
  if (env.TURNSTILE_MODE !== 'required' || !env.TURNSTILE_SECRET) {
    throw new HttpError(503, 'SERVICE_UNAVAILABLE')
  }
  if (!response) throw new HttpError(403, 'BOT_CHECK_FAILED')

  try {
    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response }),
      signal: AbortSignal.timeout(5000),
    })
    if (!verification.ok) throw new HttpError(503, 'SERVICE_UNAVAILABLE')
    const result = await verification.json<{ success?: boolean; hostname?: string; action?: string }>()
    if (result.success !== true || (env.APP_MODE !== 'local'
      && (result.hostname !== new URL(env.APP_ORIGIN).hostname || result.action !== action))) {
      throw new HttpError(403, 'BOT_CHECK_FAILED')
    }
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(503, 'SERVICE_UNAVAILABLE')
  }
}

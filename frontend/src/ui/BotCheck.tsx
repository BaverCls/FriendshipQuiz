import { useCallback, useEffect, useRef } from 'react'
import { errors } from '../../../shared/contracts'
import { ApiRequestError } from '../api'
import { TURNSTILE_SITE_KEY } from '../app/config'
import { USING_MOCK } from '../data'
import { toast } from './toast'

type Options = Record<string, unknown>
type Turnstile = { render: (container: HTMLElement, options: Options) => string | undefined; remove: (id: string) => void }
declare global { interface Window { turnstile?: Turnstile } }

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const failed = () => new ApiRequestError(403, { code: 'BOT_CHECK_FAILED', message: errors.BOT_CHECK_FAILED }, null)

let script: Promise<Turnstile> | undefined
function loadTurnstile() {
  script ??= new Promise<Turnstile>((resolve, reject) => {
    const tag = document.createElement('script')
    const fail = () => { clearTimeout(timer); tag.remove(); script = undefined; reject(failed()) }
    const timer = setTimeout(fail, 15_000)
    tag.src = SCRIPT
    tag.async = true
    tag.onerror = fail
    tag.onload = () => {
      if (!window.turnstile) return fail()
      clearTimeout(timer)
      resolve(window.turnstile)
    }
    document.head.appendChild(tag)
  })
  return script
}

/**
 * Cloudflare Turnstile. The script loads only when a protected form is submitted, and each
 * call returns a fresh token because tokens are single-use. Without a site key (local work)
 * the token is undefined, which the Worker accepts only in local mode.
 */
export function useBotCheck(action: 'publish' | 'register') {
  const box = useRef<HTMLDivElement>(null)
  const cleanup = useRef<(() => void) | null>(null)
  useEffect(() => () => cleanup.current?.(), [])

  const getToken = useCallback(async (): Promise<string | undefined> => {
    if (USING_MOCK || !TURNSTILE_SITE_KEY) return undefined
    const turnstile = await loadTurnstile()
    cleanup.current?.()
    const host = box.current
    if (!host) throw failed()
    return new Promise<string>((resolve, reject) => {
      const holder = host.appendChild(document.createElement('div'))
      const widget: { id?: string } = {}
      const fail = () => { cleanup.current?.(); return true }
      cleanup.current = () => {
        cleanup.current = null
        if (widget.id !== undefined) turnstile.remove(widget.id)
        holder.remove()
        reject(failed())
      }
      widget.id = turnstile.render(holder, {
        sitekey: TURNSTILE_SITE_KEY, action, language: 'tr', theme: 'light',
        appearance: 'interaction-only', retry: 'never', 'refresh-expired': 'never', 'response-field': false,
        callback: (token: string) => { resolve(token); setTimeout(() => cleanup.current?.()) },
        'before-interactive-callback': () => toast('Devam etmek için kısa doğrulamayı tamamla'),
        'error-callback': fail, 'timeout-callback': fail, 'unsupported-callback': fail,
      })
    })
  }, [action])

  return { getToken, botCheck: <div ref={box} className="bot-check" /> }
}

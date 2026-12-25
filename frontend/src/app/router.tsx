import { useEffect, useSyncExternalStore } from 'react'
import type { AnchorHTMLAttributes, MouseEvent } from 'react'

const listeners = new Set<() => void>()
const emit = () => listeners.forEach(listener => listener())
addEventListener('popstate', emit)

/** The single-file review build has no server behind it, so it keeps the address in memory. */
let virtual = import.meta.env.VITE_PREVIEW_FILE === '1' ? '/onizleme' : null
export const currentPath = () => virtual === null ? location.pathname : virtual.split('#')[0]
export const currentHash = () => virtual === null ? location.hash : virtual.slice(virtual.split('#')[0].length)

export function replaceUrl(path: string) {
  if (virtual === null) history.replaceState(null, '', path)
  else virtual = path
}

export function navigate(path: string, { replace = false } = {}) {
  if (virtual !== null) virtual = path
  else history[replace ? 'replaceState' : 'pushState'](null, '', path)
  scrollTo(0, 0)
  emit()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const usePathname = () => useSyncExternalStore(subscribe, currentPath)

/** `/quiz/:code/sonuc` style matching. Returns the parameters or null. */
export function match(pattern: string, path: string): Record<string, string> | null {
  const wanted = pattern.split('/').filter(Boolean)
  const actual = path.split('/').filter(Boolean)
  if (wanted.length !== actual.length) return null
  const params: Record<string, string> = {}
  for (const [index, part] of wanted.entries()) {
    if (part.startsWith(':')) {
      try { params[part.slice(1)] = decodeURIComponent(actual[index]) } catch { return null }
    } else if (part !== actual[index]) return null
  }
  return params
}

export function Link({ href, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(href)
  }
  return <a href={href} onClick={follow} {...props} />
}

export function Redirect({ to }: { to: string }) {
  useEffect(() => navigate(to, { replace: true }), [to])
  return null
}

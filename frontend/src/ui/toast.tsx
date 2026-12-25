import { useSyncExternalStore } from 'react'

type Toast = { id: number; text: string; tone: 'ok' | 'error' }
let current: Toast | null = null
let timer = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(listener => listener())

export function toast(text: string, tone: Toast['tone'] = 'ok') {
  current = { id: Date.now(), text, tone }
  clearTimeout(timer)
  timer = window.setTimeout(() => { current = null; emit() }, tone === 'error' ? 6000 : 3200)
  emit()
}

export function Toaster() {
  const value = useSyncExternalStore(listener => { listeners.add(listener); return () => { listeners.delete(listener) } }, () => current)
  return (
    <div className="toaster" role="status" aria-live="polite">
      {value && <p key={value.id} className={`toast toast-${value.tone}`}>{value.text}</p>}
    </div>
  )
}

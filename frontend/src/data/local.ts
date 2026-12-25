/** Small per-browser conveniences. Losing any of these never blocks a screen. */
const memory = new Map<string, unknown>()
function get<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null } catch { return (memory.get(key) ?? null) as T | null }
}
function set(key: string, value: unknown) {
  memory.set(key, value)
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch { /* storage may be full or blocked */ }
}

/** The leaderboard contract has no “this is you” flag, so the browser remembers its own row. */
export type OwnEntry = { displayName: string; score: number }
export const ownEntry = {
  get: (code: string) => get<OwnEntry>(`fq.me.${code}`),
  set: (code: string, entry: OwnEntry | null) => set(`fq.me.${code}`, entry),
}

export const letterDraft = {
  get: (code: string) => get<{ name: string; letter: string }>(`fq.letter.${code}`),
  set: (code: string, value: { name: string; letter: string } | null) => set(`fq.letter.${code}`, value),
}

export const quizDraft = {
  get: <T>() => get<T>('fq.draft'),
  set: (value: unknown) => set('fq.draft', value),
}

/** Small Turkish grammar helpers so names read naturally: Elif’in, Uğur’un, Ayşe’yi. */
const VOWELS = 'aeıioöuü'
const FOUR_WAY: Record<string, string> = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }
const TWO_WAY: Record<string, string> = { a: 'a', ı: 'a', o: 'a', u: 'a', e: 'e', i: 'e', ö: 'e', ü: 'e' }

function endOf(name: string) {
  const letters = Array.from(name.trim().toLocaleLowerCase('tr')).filter(char => /\p{L}/u.test(char))
  const lastVowel = letters.findLast(char => VOWELS.includes(char)) ?? 'e'
  return { lastVowel, endsWithVowel: VOWELS.includes(letters.at(-1) ?? '') }
}

/** Elif’in */
export function genitive(name: string) {
  const { lastVowel, endsWithVowel } = endOf(name)
  return `${name}’${endsWithVowel ? 'n' : ''}${FOUR_WAY[lastVowel]}n`
}

/** Elif’i */
export function accusative(name: string) {
  const { lastVowel, endsWithVowel } = endOf(name)
  return `${name}’${endsWithVowel ? 'y' : ''}${FOUR_WAY[lastVowel]}`
}

/** Elif’e */
export function dative(name: string) {
  const { lastVowel, endsWithVowel } = endOf(name)
  return `${name}’${endsWithVowel ? 'y' : ''}${TWO_WAY[lastVowel]}`
}

export function initial(name: string) {
  return (Array.from(name.trim())[0] ?? '?').toLocaleUpperCase('tr')
}

const longDate = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
const shortDate = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' })

export const formatDate = (iso: string) => longDate.format(new Date(iso))

export function formatDay(iso: string, now = new Date()) {
  const date = new Date(iso)
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86_400_000)
  if (days === 0) return 'Bugün'
  if (days === 1) return 'Dün'
  return shortDate.format(date)
}

export const formatNumber = (value: number) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(value)

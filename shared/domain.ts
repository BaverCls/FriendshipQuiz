export const API_PREFIX = '/api/v1'
export const QUESTION_COUNT = 10
export const OPTION_COUNT = 4
export const POINTS_PER_ANSWER = 10
export const MAX_SCORE = QUESTION_COUNT * POINTS_PER_ANSWER
/** Quizzes and everything attached to them are deleted this long after publication. */
export const RETENTION_DAYS = 365
export const DEFAULT_QUIZ_TITLE = 'Beni ne kadar tanıyorsun?'
export const DEFAULT_PROJECT_NAME = 'Arkadaşlık Testi'
export const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
export const AVATARS = ['yildiz', 'kalp', 'ay', 'gunes', 'cicek', 'bulut'] as const

export const categories = [
  { id: 'favoriler', name: 'Favoriler ve zevkler' },
  { id: 'kisilik', name: 'Kişilik ve karakter' },
  { id: 'gunluk', name: 'Günlük hayat ve alışkanlıklar' },
  { id: 'eglenceli', name: 'Eğlenceli tercihler' },
  { id: 'arkadaslik', name: 'Arkadaşlık ve ilişkiler' },
  { id: 'gecmis', name: 'Çocukluk ve geçmiş' },
  { id: 'gelecek', name: 'Hayaller ve gelecek' },
] as const
export type CategoryId = (typeof categories)[number]['id']
export type Avatar = (typeof AVATARS)[number]

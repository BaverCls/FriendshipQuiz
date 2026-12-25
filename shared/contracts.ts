import { z } from 'zod'
import { AVATARS, CODE_ALPHABET, DEFAULT_QUIZ_TITLE, OPTION_COUNT, QUESTION_COUNT, categories } from './domain'
import type { Avatar, CategoryId } from './domain'

const text = (max: number) => z.string().trim().min(1).max(max)
const optionPosition = z.number().int().min(1).max(OPTION_COUNT)
const questionPosition = z.number().int().min(1).max(QUESTION_COUNT)
const turnstileToken = text(2048).optional()

export const codeSchema = z.string().trim().toUpperCase().regex(new RegExp('^[' + CODE_ALPHABET + ']{6}$'))
export const categorySchema = z.enum(categories.map(({ id }) => id))
export const questionSchema = z.strictObject({
  text: text(240),
  options: z.tuple([text(120), text(120), text(120), text(120)]),
  correctOption: optionPosition,
})
export const quizSchema = z.strictObject({
  creatorName: text(50),
  title: text(100).default(DEFAULT_QUIZ_TITLE),
  welcomeMessage: z.string().trim().max(500).nullish(),
  avatar: z.enum(AVATARS).nullish(),
  questions: z.array(questionSchema).length(QUESTION_COUNT),
})
export const publishSchema = quizSchema.extend({ turnstileToken })
export const answerSchema = z.strictObject({ questionPosition, optionPosition })
export const finalizeSchema = z.strictObject({
  displayName: text(50),
  letter: z.string().trim().max(2000).optional(),
  turnstileToken,
})
export const managementSchema = z.strictObject({
  secret: z.string().regex(/^[0-9a-f]{64}$/),
  remember: z.boolean().default(false),
})
export const statusSchema = z.strictObject({ status: z.enum(['open', 'closed']) })
export const pageSchema = z.strictObject({
  limit: z.string().regex(/^\d{1,2}$/).transform(Number).pipe(z.number().int().min(1).max(50)).optional(),
  offset: z.string().regex(/^\d{1,5}$/).transform(Number).pipe(z.number().int().min(0).max(10000)).optional(),
})
export const idSchema = z.uuid()

export type QuizInput = z.input<typeof quizSchema>
export type QuizDefinition = z.output<typeof quizSchema>
export type PublishInput = z.input<typeof publishSchema>
export type AnswerInput = z.input<typeof answerSchema>
export type FinalizeInput = z.input<typeof finalizeSchema>
export type ManagementInput = z.input<typeof managementSchema>
export type QuizStatus = z.infer<typeof statusSchema>['status']
export type QuestionTemplate = { id: string; category: CategoryId; text: string; options: [string, string, string, string] }

export type PublicQuiz = {
  code: string
  creatorName: string
  title: string
  welcomeMessage: string | null
  avatar: Avatar | null
  questionCount: number
  status: QuizStatus
}
export type PublishedQuiz = { quiz: PublicQuiz; publicUrl: string; managementUrl: string; managementSecret: string }
export type CurrentQuestion = { position: number; text: string; options: { position: number; text: string }[] }
export type Score = { score: number; maxScore: number; correctCount: number }
export type AttemptState =
  | { status: 'active'; answeredCount: number; question: CurrentQuestion }
  | { status: 'completed'; answeredCount: number; result: Score; registration: 'pending' | 'registered' | 'removed' }
export type ManagementSession = { expiresAt: string }
export type ManagementQuiz = {
  quiz: PublicQuiz
  createdAt: string
  canEdit: boolean
  questions: z.infer<typeof questionSchema>[]
  stats: { participantCount: number; averageScore: number | null; highestScore: number | null; unreadLetterCount: number }
}
export type LeaderboardEntry = { displayName: string; score: number; rank: number }
export type ManagedLeaderboardEntry = LeaderboardEntry & { id: string }
export type Letter = { id: string; displayName: string; text: string; createdAt: string; readAt: string | null }
export type Page<T> = { items: T[]; nextOffset: number | null }

export const errors = {
  INVALID_INPUT: 'Gönderilen bilgileri kontrol et.',
  INVALID_CODE: 'Geçerli bir test kodu gir.',
  NOT_FOUND: 'İstenen kayıt bulunamadı.',
  ORIGIN_FORBIDDEN: 'Bu kaynaktan gelen isteğe izin verilmiyor.',
  MANAGEMENT_REQUIRED: 'Bu işlem için özel yönetim bağlantın gerekli.',
  BROWSER_SESSION_REQUIRED: 'Devam etmek için tarayıcı oturumu gerekli.',
  ATTEMPT_REQUIRED: 'Bu tarayıcıda teste başlamalısın.',
  QUIZ_CLOSED: 'Bu test yeni katılımlara kapalı.',
  QUIZ_LOCKED: 'Bir katılım başladıktan sonra test düzenlenemez.',
  ALREADY_COMPLETED: 'Bu testi bu tarayıcıda zaten tamamladın.',
  ATTEMPT_INCOMPLETE: 'Devam etmek için testi tamamla.',
  ANSWER_OUT_OF_ORDER: 'Bu soru artık yanıtlanamaz. Güncel soruyu aç.',
  LEADERBOARD_FORBIDDEN: 'Sıralamayı görmek için test sonucunu kaydet.',
  RESULT_REMOVED: 'Test sahibi bu sonucu sıralamadan kaldırdı.',
  PAYLOAD_TOO_LARGE: 'Gönderilen veri çok büyük.',
  UNSUPPORTED_MEDIA_TYPE: 'İstek JSON biçiminde olmalı.',
  RATE_LIMITED: 'Çok fazla istek gönderdin. Biraz sonra tekrar dene.',
  BOT_CHECK_FAILED: 'Güvenlik doğrulamasını yenileyip tekrar dene.',
  SERVICE_UNAVAILABLE: 'Hizmet şu anda kullanılamıyor. Daha sonra tekrar dene.',
  INTERNAL_ERROR: 'Bir sorun oluştu. Lütfen tekrar dene.',
} as const
export type ErrorCode = keyof typeof errors
export type ApiError = { code: ErrorCode; message: string; issues?: { path: string; message: string }[] }
export type ApiResponse<T> = { data: T } | { error: ApiError }

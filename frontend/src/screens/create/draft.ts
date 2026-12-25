import { useCallback, useState } from 'react'
import { questionSchema } from '../../../../shared/contracts'
import type { ManagementQuiz, QuestionTemplate, QuizInput } from '../../../../shared/contracts'
import { DEFAULT_QUIZ_TITLE, QUESTION_COUNT } from '../../../../shared/domain'
import type { Avatar } from '../../../../shared/domain'
import { quizDraft } from '../../data/local'

export type Options = [string, string, string, string]
export type DraftQuestion = { key: string; templateId?: string; text: string; options: Options; correctOption: number | null }
export type Draft = { creatorName: string; title: string; welcomeMessage: string; avatar: Avatar; questions: DraftQuestion[] }

export const emptyDraft: Draft = { creatorName: '', title: DEFAULT_QUIZ_TITLE, welcomeMessage: '', avatar: 'cicek', questions: [] }

let counter = 0
const newKey = () => `${Date.now().toString(36)}-${counter++}`
export const fromTemplate = (template: QuestionTemplate): DraftQuestion =>
  ({ key: newKey(), templateId: template.id, text: template.text, options: [...template.options], correctOption: null })
export const blankQuestion = (): DraftQuestion => ({ key: newKey(), text: '', options: ['', '', '', ''], correctOption: null })

export type QuestionStatus = 'ready' | 'needs-text' | 'needs-options' | 'duplicate-options' | 'needs-answer'
export function questionStatus(question: DraftQuestion): QuestionStatus {
  if (!question.text.trim()) return 'needs-text'
  const options = question.options.map(option => option.trim().toLocaleLowerCase('tr'))
  if (options.some(option => !option)) return 'needs-options'
  if (new Set(options).size < options.length) return 'duplicate-options'
  return questionSchema.safeParse(question.correctOption === null ? null : strip(question)).success ? 'ready' : 'needs-answer'
}
const strip = ({ text, options, correctOption }: DraftQuestion) => ({ text, options, correctOption: correctOption ?? 0 })

export const readyCount = (questions: DraftQuestion[]) => questions.filter(question => questionStatus(question) === 'ready').length
export const isReady = (questions: DraftQuestion[]) => questions.length === QUESTION_COUNT && readyCount(questions) === QUESTION_COUNT

export const toInput = (draft: Draft): QuizInput => ({
  creatorName: draft.creatorName.trim(),
  title: draft.title.trim() || DEFAULT_QUIZ_TITLE,
  welcomeMessage: draft.welcomeMessage.trim() || null,
  avatar: draft.avatar,
  questions: draft.questions.map(strip),
})

export const fromManaged = ({ quiz, questions }: ManagementQuiz): Draft => ({
  creatorName: quiz.creatorName, title: quiz.title, welcomeMessage: quiz.welcomeMessage ?? '', avatar: quiz.avatar ?? 'cicek',
  questions: questions.map(question => ({ ...question, key: newKey() })),
})

/** The draft survives reloads, so nobody loses ten questions to a closed tab. */
export function useStoredDraft() {
  const [draft, setState] = useState<Draft>(() => ({ ...emptyDraft, ...quizDraft.get<Draft>() }))
  const setDraft = useCallback((change: Partial<Draft>) => setState(current => {
    const next = { ...current, ...change }
    quizDraft.set(next)
    return next
  }), [])
  return [draft, setDraft] as const
}

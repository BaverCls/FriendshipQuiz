import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { AttemptState, PublicQuiz } from '../../../../shared/contracts'
import { QUESTION_COUNT } from '../../../../shared/domain'
import { publicPath, resultPath } from '../../app/paths'
import { Redirect, navigate } from '../../app/router'
import { api, currentAttempt, toApiError } from '../../data'
import { prefersReducedMotion, useAsync, wait } from '../../lib/hooks'
import { Button } from '../../ui/Button'
import { Page } from '../../ui/Page'
import { ErrorPage, LoadingPage } from '../../ui/States'
import { Stamp } from '../../ui/Stamp'
import { toast } from '../../ui/toast'

export function Play({ code }: { code: string }) {
  const { data, error, reload } = useAsync(async () => ({ quiz: await api.quiz(code), attempt: await currentAttempt(code) }), code)
  if (error) return <ErrorPage error={error} onRetry={() => void reload()} />
  if (!data) return <LoadingPage />
  if (!data.attempt) return <Redirect to={publicPath(code)} />
  if (data.attempt.status === 'completed') return <Redirect to={resultPath(code)} />
  return <Game quiz={data.quiz} first={data.attempt} />
}

type Active = Extract<AttemptState, { status: 'active' }>

function Game({ quiz, first }: { quiz: PublicQuiz; first: Active }) {
  const [attempt, setAttempt] = useState(first)
  const [picked, setPicked] = useState<number | null>(null)
  const [sending, setSending] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const { question } = attempt
  const last = question.position === QUESTION_COUNT

  // Screen readers and keyboards land on the new question after each send.
  useEffect(() => { heading.current?.focus({ preventScroll: true }); scrollTo(0, 0) }, [question.position])

  const send = async (event: FormEvent) => {
    event.preventDefault()
    if (picked === null || sending) return
    setSending(true)
    try {
      const [next] = await Promise.all([
        api.answer(quiz.code, { questionPosition: question.position, optionPosition: picked }),
        wait(prefersReducedMotion() ? 0 : 320),
      ])
      if (next.status === 'completed') return navigate(resultPath(quiz.code), { replace: true })
      setAttempt(next)
      setPicked(null)
    } catch (cause) {
      const problem = toApiError(cause)
      toast(problem.message, 'error')
      if (problem.code === 'ANSWER_OUT_OF_ORDER' || problem.code === 'ALREADY_COMPLETED') {
        // Another tab moved ahead. Continue from the server's position.
        const current = await currentAttempt(quiz.code).catch(() => null)
        if (current?.status === 'completed') return navigate(resultPath(quiz.code), { replace: true })
        if (current) { setAttempt(current); setPicked(null) }
      }
    }
    setSending(false)
  }

  return (
    <Page title={`${question.position}. soru`} bare className="play">
      <header className="play-head">
        <Stamp avatar={quiz.avatar} />
        <p>{quiz.creatorName} soruyor</p>
        <p className="play-count"><span className="sr-only">{QUESTION_COUNT} sorudan </span>{question.position}<span aria-hidden="true"> / {QUESTION_COUNT}</span></p>
        <div className="progress" aria-hidden="true">
          {Array.from({ length: QUESTION_COUNT }, (_, index) => <i key={index} className={index < question.position - 1 ? 'is-full' : index === question.position - 1 ? 'is-half' : ''} />)}
        </div>
      </header>
      <form key={question.position} onSubmit={send} className={`play-card ${sending ? 'is-leaving' : ''}`}>
        <h1 ref={heading} tabIndex={-1} id="question">{question.text}</h1>
        <div role="radiogroup" aria-labelledby="question" className="answers">
          {question.options.map(option => (
            <label key={option.position} className="answer">
              <input type="radio" name="answer" value={option.position} checked={picked === option.position} disabled={sending} onChange={() => setPicked(option.position)} />
              <span className="answer-text">{option.text}</span>
              <span className="answer-mark" aria-hidden="true" />
            </label>
          ))}
        </div>
        <div className="play-foot">
          <Button type="submit" wide disabled={picked === null} aria-busy={sending || undefined}>{last ? 'Bitir ve sonucu gör' : 'Sonraki soru'}</Button>
        </div>
      </form>
    </Page>
  )
}

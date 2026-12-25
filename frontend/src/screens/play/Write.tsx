import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { PublicQuiz } from '../../../../shared/contracts'
import { leaderboardPath, publicPath, resultPath } from '../../app/paths'
import { Redirect, navigate } from '../../app/router'
import { api, currentAttempt, toApiError } from '../../data'
import { letterDraft, ownEntry } from '../../data/local'
import { prefersReducedMotion, useAsync, wait } from '../../lib/hooks'
import { dative } from '../../lib/turkish'
import { Button } from '../../ui/Button'
import { Envelope, envelopeStyle } from '../../ui/Envelope'
import { useBotCheck } from '../../ui/BotCheck'
import { BackLink, Page, PrivacyNote } from '../../ui/Page'
import { ErrorPage, LoadingPage } from '../../ui/States'
import { Stamp } from '../../ui/Stamp'
import { toast } from '../../ui/toast'

const LIMIT = 2000

export function Write({ code }: { code: string }) {
  const { data, error, reload } = useAsync(async () => ({ quiz: await api.quiz(code), attempt: await currentAttempt(code) }), code)
  if (error) return <ErrorPage error={error} onRetry={() => void reload()} />
  if (!data) return <LoadingPage />
  if (data.attempt?.status !== 'completed') return <Redirect to={publicPath(code)} />
  if (data.attempt.registration === 'registered') return <Redirect to={leaderboardPath(code)} />
  if (data.attempt.registration === 'removed') return <Redirect to={publicPath(code)} />
  return <LetterForm quiz={data.quiz} score={data.attempt.result.score} />
}

function LetterForm({ quiz, score }: { quiz: PublicQuiz; score: number }) {
  const saved = letterDraft.get(quiz.code)
  const [name, setName] = useState(saved?.name ?? '')
  const [letter, setLetter] = useState(saved?.letter ?? '')
  const [tried, setTried] = useState(false)
  const [phase, setPhase] = useState<'write' | 'busy' | 'folding' | 'sealed'>('write')
  const { getToken, botCheck } = useBotCheck('register')
  const missing = tried && !name.trim()
  const hasLetter = Boolean(letter.trim())

  useEffect(() => { letterDraft.set(quiz.code, { name, letter }) }, [quiz.code, name, letter])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setTried(true)
    if (!name.trim()) return event.currentTarget.querySelector('input')?.focus()
    setPhase('busy')
    try {
      const turnstileToken = await getToken()
      await api.register(quiz.code, {
        displayName: name.trim(), ...(hasLetter && { letter: letter.trim() }), ...(turnstileToken && { turnstileToken }),
      })
      ownEntry.set(quiz.code, { displayName: name.trim(), score })
      letterDraft.set(quiz.code, null)
      if (hasLetter && !prefersReducedMotion()) {
        setPhase('folding')
        await wait(700)
        setPhase('sealed')
        await wait(1300)
      }
      toast(hasLetter ? 'Mektubun gönderildi' : 'Adın sıralamaya yazıldı')
      navigate(leaderboardPath(quiz.code), { replace: true })
    } catch (cause) {
      toast(toApiError(cause).message, 'error')
      setPhase('write')
    }
  }

  if (phase === 'folding' || phase === 'sealed') {
    return (
      <Page title="Mektubun gidiyor">
        <div className={`sending is-${phase}`} role="status">
          <Envelope {...envelopeStyle(name)} open={phase === 'folding'} seal={phase === 'sealed' ? name : undefined}><div className="mini-letter" /></Envelope>
          <p>Mektubun {dative(quiz.creatorName)} gidiyor</p>
        </div>
      </Page>
    )
  }

  return (
    <Page title="Birkaç kelime bırak" nav={<BackLink href={resultPath(quiz.code)}>Sonucun</BackLink>}>
      <form className="write" onSubmit={submit} noValidate>
        <header>
          <h1>Bir de birkaç kelime bırakmak ister misin?</h1>
          <p>Mektubu yalnızca {quiz.creatorName} okur, sıralamada görünmez.</p>
        </header>
        <div className="stationery">
          <Stamp avatar={quiz.avatar} className="stationery-stamp" />
          <div className="stationery-from">
            <label htmlFor="name">Adın</label>
            <input id="name" value={name} maxLength={50} autoComplete="given-name" placeholder="Sıralamada görünecek" aria-invalid={missing} aria-describedby="name-error" onChange={event => setName(event.target.value)} />
            <p id="name-error" className="field-error">{missing ? 'Sıralamada görünmek için bir ad yaz.' : ''}</p>
          </div>
          <label htmlFor="letter" className="stationery-to hand">Sevgili {quiz.creatorName},</label>
          <textarea id="letter" value={letter} maxLength={LIMIT} rows={7} placeholder="Bu kısım isteğe bağlı. Bir anı, bir teşekkür ya da sadece selam." aria-describedby="letter-count" onChange={event => setLetter(event.target.value)} />
          <div className="stationery-foot">
            <span className="hand">{name.trim()}</span>
            <span id="letter-count" className={letter.length > LIMIT * 0.9 ? 'is-near' : ''}>{letter.length.toLocaleString('tr-TR')} / {LIMIT.toLocaleString('tr-TR')}</span>
          </div>
        </div>
        <Button type="submit" wide busy={phase === 'busy'}>{hasLetter ? 'Mektubu gönder' : 'Mektupsuz devam et'}</Button>
        <PrivacyNote>Adın ve puanın sıralamada diğer katılanlara görünür. İkisini de mektubunla birlikte sonradan silebilirsin.</PrivacyNote>
      </form>
      {botCheck}
    </Page>
  )
}

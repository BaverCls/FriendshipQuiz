import { useState } from 'react'
import { createPath, homePath, leaderboardPath, playPath, resultPath, writePath } from '../../app/paths'
import { navigate } from '../../app/router'
import { api, currentAttempt, toApiError } from '../../data'
import { useAsync } from '../../lib/hooks'
import { genitive } from '../../lib/turkish'
import { Button, ButtonLink } from '../../ui/Button'
import { InvitationCard } from '../../ui/InvitationCard'
import { Page } from '../../ui/Page'
import { ErrorPage, LoadingPage, StateMessage } from '../../ui/States'
import { toast } from '../../ui/toast'

export function Invite({ code }: { code: string }) {
  const { data, error, reload } = useAsync(async () => ({ quiz: await api.quiz(code), attempt: await currentAttempt(code) }), code)
  const [busy, setBusy] = useState(false)
  if (error) return <ErrorPage error={error} onRetry={() => void reload()} />
  if (!data) return <LoadingPage />
  const { quiz, attempt } = data

  const start = async () => {
    setBusy(true)
    try {
      await api.start(code)
      navigate(playPath(code))
    } catch (cause) {
      toast(toApiError(cause).message, 'error')
      setBusy(false)
      // Closed or finished in the meantime: show the state that is true now.
      void reload()
    }
  }

  if (attempt?.status === 'completed') {
    const pending = attempt.registration === 'pending'
    const removed = attempt.registration === 'removed'
    return (
      <Page title={quiz.title}>
        <StateMessage title="Bu testi zaten çözdün" mark="Çözüldü" tone="gul" liner="yaprak"
          text={<p>{genitive(quiz.creatorName)} testinde puanın {attempt.result.score}. {removed ? 'Sonucun sıralamadan kaldırılmış.' : pending ? 'Adını henüz sıralamaya yazmadın.' : 'Her tarayıcıda bir kez çözülebiliyor.'}</p>}
          actions={<>
            {pending && <ButtonLink href={writePath(code)}>Adımı yaz</ButtonLink>}
            {!pending && !removed && <ButtonLink href={leaderboardPath(code)}>Sıralamayı gör</ButtonLink>}
            {pending && <ButtonLink look="secondary" href={resultPath(code)}>Sonucuma bak</ButtonLink>}
            {!pending && <ButtonLink look="secondary" href={createPath}>Kendi testini hazırla</ButtonLink>}
          </>} />
      </Page>
    )
  }

  if (quiz.status === 'closed' && !attempt) {
    return (
      <Page title={quiz.title}>
        <StateMessage title={`${genitive(quiz.creatorName)} testi kapandı`} mark="Kapandı" tone="lavanta" liner="benek"
          text={<p>“{quiz.title}” artık yeni cevap almıyor. Yeniden açılırsa aynı bağlantıyla girebilirsin.</p>}
          actions={<><ButtonLink href={createPath}>Kendi testini hazırla</ButtonLink><ButtonLink look="secondary" href={homePath}>Ana sayfaya dön</ButtonLink></>} />
      </Page>
    )
  }

  return (
    <Page title={quiz.title}>
      <div className="invite">
        <InvitationCard heading="h1" name={quiz.creatorName} avatar={quiz.avatar} title={quiz.title} message={quiz.welcomeMessage}>
          {attempt ? (
            <>
              <p>{attempt.answeredCount} soruyu cevaplamıştın. Cevapların duruyor.</p>
              <Button wide onClick={() => navigate(playPath(code))}>Kaldığın yerden devam et</Button>
            </>
          ) : (
            <>
              <Button wide busy={busy} onClick={() => void start()}>{busy ? 'Açılıyor' : 'Başla'}</Button>
              <p>{quiz.questionCount} soru var, süre yok. Verdiğin cevaba geri dönemezsin.</p>
            </>
          )}
        </InvitationCard>
      </div>
    </Page>
  )
}

import { useState } from 'react'
import type { PublishedQuiz } from '../../../../shared/contracts'
import { createPath, sharePath } from '../../app/paths'
import { Redirect, navigate } from '../../app/router'
import { api, toApiError } from '../../data'
import { quizDraft } from '../../data/local'
import { BackLink, Page } from '../../ui/Page'
import { useBotCheck } from '../../ui/BotCheck'
import { toast } from '../../ui/toast'
import { Builder } from './Builder'
import { Steps } from './Steps'
import { toInput, useStoredDraft } from './draft'

let current: PublishedQuiz | null = null
/** Kept in memory only: it holds the management secret, which must not sit in browser storage. */
export const lastPublished = {
  get: () => current,
  set: (value: PublishedQuiz) => { current = value },
}

export function Questions() {
  const [draft, setDraft] = useStoredDraft()
  const [busy, setBusy] = useState(false)
  const { getToken, botCheck } = useBotCheck('publish')
  if (!draft.creatorName.trim()) return <Redirect to={createPath} />

  const publish = async () => {
    setBusy(true)
    try {
      const turnstileToken = await getToken()
      lastPublished.set(await api.publish({ ...toInput(draft), ...(turnstileToken && { turnstileToken }) }))
      quizDraft.set(null)
      navigate(sharePath, { replace: true })
    } catch (error) {
      toast(toApiError(error).message, 'error')
      setBusy(false)
    }
  }

  return (
    <Page title="Soruları hazırla" ground="kagit" nav={<BackLink href={createPath}>Davetine dön</BackLink>} className="has-bar">
      <Steps current={2} />
      <Builder questions={draft.questions} onChange={questions => setDraft({ questions })} onSubmit={() => void publish()} submitLabel="Testi yayınla" busy={busy}
        intro={<div className="builder-intro"><h1>On soruda sen</h1><p>Bir soruya dokun, metnini istediğin gibi değiştir, doğru cevabı işaretle.</p></div>} />
      {botCheck}
    </Page>
  )
}

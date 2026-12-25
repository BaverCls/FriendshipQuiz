import { useState } from 'react'
import type { ManagementQuiz } from '../../../../shared/contracts'
import { managementPath } from '../../app/paths'
import { navigate } from '../../app/router'
import { api, toApiError } from '../../data'
import { useAsync } from '../../lib/hooks'
import { ButtonLink } from '../../ui/Button'
import { BackLink, Page } from '../../ui/Page'
import { ErrorPage, LoadingPage, StateMessage } from '../../ui/States'
import { toast } from '../../ui/toast'
import { Builder } from '../create/Builder'
import { DetailsFields } from '../create/DetailsFields'
import { fromManaged, toInput } from '../create/draft'
import type { Draft } from '../create/draft'

export function EditQuiz({ code }: { code: string }) {
  const { data, error, reload } = useAsync(() => api.dashboard(code), code)
  if (error) return <ErrorPage error={error} onRetry={() => void reload()} />
  if (!data) return <LoadingPage />
  if (!data.canEdit) {
    return (
      <Page title="Test kilitli" ground="kagit">
        <StateMessage title="Sorular artık değişmez" mark="Kilitli" tone="seftali"
          text={<p>Biri teste başladı. Herkesin aynı testi çözmesi için düzenleme kapandı.</p>}
          actions={<ButtonLink href={managementPath(code)}>Köşene dön</ButtonLink>} />
      </Page>
    )
  }
  return <Editor data={data} />
}

function Editor({ data }: { data: ManagementQuiz }) {
  const { code } = data.quiz
  const [draft, setDraft] = useState<Draft>(() => fromManaged(data))
  const [busy, setBusy] = useState(false)
  const nameMissing = !draft.creatorName.trim()

  const save = async () => {
    if (nameMissing) return toast('Adını yazmadan kaydedemezsin', 'error')
    setBusy(true)
    try {
      await api.edit(code, toInput(draft))
      toast('Değişiklikler kaydedildi')
      navigate(managementPath(code))
    } catch (cause) { toast(toApiError(cause).message, 'error'); setBusy(false) }
  }

  return (
    <Page title="Testini düzenle" ground="kagit" nav={<BackLink href={managementPath(code)}>Kaydetmeden çık</BackLink>} className="has-bar">
      <Builder questions={draft.questions} onChange={questions => setDraft(current => ({ ...current, questions }))} onSubmit={() => void save()} submitLabel="Değişiklikleri kaydet" busy={busy}
        intro={<div className="builder-intro">
          <h1>Testini düzenle</h1>
          <details className="edit-details" open={nameMissing || undefined}>
            <summary>Ad, pul, başlık ve karşılama notu</summary>
            <div><DetailsFields draft={draft} onChange={change => setDraft(current => ({ ...current, ...change }))} nameError={nameMissing ? 'Bir ad yaz.' : undefined} /></div>
          </details>
        </div>} />
    </Page>
  )
}

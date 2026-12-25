import { useState } from 'react'
import type { FormEvent } from 'react'
import { DEFAULT_QUIZ_TITLE } from '../../../../shared/domain'
import { homePath, questionsPath } from '../../app/paths'
import { navigate } from '../../app/router'
import { Button } from '../../ui/Button'
import { InvitationCard } from '../../ui/InvitationCard'
import { BackLink, Page, PrivacyNote } from '../../ui/Page'
import { DetailsFields } from './DetailsFields'
import { Steps } from './Steps'
import { useStoredDraft } from './draft'

export function Personalize() {
  const [draft, setDraft] = useStoredDraft()
  const [tried, setTried] = useState(false)
  const missing = !draft.creatorName.trim()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setTried(true)
    if (missing) event.currentTarget.querySelector('input')?.focus()
    else navigate(questionsPath)
  }

  return (
    <Page title="Test hazırla" ground="kagit" nav={<BackLink href={homePath}>Çık</BackLink>}>
      <Steps current={1} />
      <div className="personalize">
        <form onSubmit={submit} noValidate>
          <h1>Önce davetini hazırlayalım</h1>
          <DetailsFields draft={draft} onChange={setDraft} nameError={tried && missing ? 'Arkadaşlarının seni tanıması için bir ad yaz.' : undefined} />
          <Button type="submit" wide>Sorulara geç</Button>
          <PrivacyNote>Adın, notun ve soruların bağlantıya ya da koda sahip herkese görünür.</PrivacyNote>
        </form>
        <aside aria-label="Davetin önizlemesi">
          <InvitationCard name={draft.creatorName.trim()} avatar={draft.avatar} title={draft.title.trim() || DEFAULT_QUIZ_TITLE} message={draft.welcomeMessage.trim()} />
          <p>Arkadaşların böyle görecek.</p>
        </aside>
      </div>
    </Page>
  )
}

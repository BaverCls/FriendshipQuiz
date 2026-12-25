import { useEffect, useState } from 'react'
import { homePath, managementPath } from '../../app/paths'
import { Redirect } from '../../app/router'
import { ButtonLink } from '../../ui/Button'
import { Envelope } from '../../ui/Envelope'
import { Icon } from '../../ui/Icon'
import { Page } from '../../ui/Page'
import { CancelWaves } from '../../ui/Postmark'
import { PrivateLink, ShareBox } from '../../ui/ShareBox'
import { Stamp } from '../../ui/Stamp'
import { lastPublished } from './Questions'
import { Steps } from './Steps'

export function Share() {
  const published = lastPublished.get()
  const [saved, setSaved] = useState(false)
  // A reload would lose the private link for good, so ask first until it has been copied.
  useEffect(() => {
    if (!published || saved) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [published, saved])
  if (!published) return <Redirect to={homePath} />
  const { quiz, publicUrl, managementUrl, managementSecret } = published
  return (
    <Page title="Testin yayında">
      <Steps current={3} />
      <div className="share">
        <section className="share-public">
          <div className="share-art" aria-hidden="true">
            <Envelope tone="seftali" liner="kare" seal={quiz.creatorName} />
            <span className="share-stamp"><Stamp avatar={quiz.avatar} /><CancelWaves /></span>
          </div>
          <h1>Testin yola çıkmaya hazır</h1>
          <p className="share-title">“{quiz.title}” yayında. Şimdi seni tanıdığını söyleyenlere gönder.</p>
          <ShareBox code={quiz.code} url={publicUrl} />
        </section>
        <section className="share-private" aria-labelledby="private-title">
          <h2 id="private-title"><Icon name="key" />Bu bağlantı yalnızca senin</h2>
          <p>Sonuçları ve mektupları buradan açarsın. Arkadaşlarınla paylaşma, bağlantıya sahip olan herkes mektuplarını okuyabilir. <strong>Kaybedersen yenisini veremeyiz</strong>, şimdi kendine gönder ya da kaydet. Testin yayınlandıktan bir yıl sonra kendiliğinden silinir.</p>
          <PrivateLink url={managementUrl} onCopied={() => setSaved(true)} />
          <ButtonLink look="quiet" href={managementPath(quiz.code, managementSecret)}>Testini yönetmeye başla</ButtonLink>
        </section>
      </div>
    </Page>
  )
}

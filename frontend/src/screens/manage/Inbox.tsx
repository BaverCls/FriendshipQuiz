import { useState } from 'react'
import { letterPath, managementPath } from '../../app/paths'
import { Link } from '../../app/router'
import { api, toApiError } from '../../data'
import type { ScoredLetter } from '../../data'
import { formatDay } from '../../lib/turkish'
import { usePages } from '../../lib/usePages'
import { Button, ButtonLink, IconButton } from '../../ui/Button'
import { ConfirmDialog } from '../../ui/Dialog'
import { Envelope, envelopeStyle } from '../../ui/Envelope'
import { BackLink, Page } from '../../ui/Page'
import { ErrorPage, LoadingPage, StateMessage } from '../../ui/States'
import { toast } from '../../ui/toast'

function LetterEnvelope({ code, letter, onDelete }: { code: string; letter: ScoredLetter; onDelete: () => void }) {
  const read = Boolean(letter.readAt)
  return (
    <li className={read ? 'is-read' : 'is-unread'}>
      <Link href={letterPath(code, letter.id)} aria-label={`${letter.displayName} mektubu, ${read ? 'okundu' : 'okunmadı'}`}>
        <Envelope {...envelopeStyle(letter.id + letter.displayName)} open={read} seal={read ? undefined : letter.displayName} label={<span className="hand">{letter.displayName}</span>}>
          {read && <div className="mini-letter" />}
        </Envelope>
      </Link>
      <div className="inbox-meta">
        <p>{formatDay(letter.createdAt)}{letter.score !== undefined && <span>{letter.score} puan</span>}</p>
        <IconButton icon="trash" label={`${letter.displayName} mektubunu sil`} onClick={onDelete} />
      </div>
    </li>
  )
}

export function Inbox({ code }: { code: string }) {
  const inbox = usePages<ScoredLetter>(offset => api.letters(code, 50, offset), code)
  const [onlyUnread, setOnlyUnread] = useState(false)
  const [target, setTarget] = useState<ScoredLetter | null>(null)
  const [busy, setBusy] = useState(false)
  if (inbox.error) return <ErrorPage error={inbox.error} onRetry={() => void inbox.reload()} />
  if (!inbox.items || !inbox.page) return <LoadingPage />
  const letters = inbox.items
  const unread = letters.filter(letter => !letter.readAt)
  const read = letters.filter(letter => letter.readAt)

  const remove = async () => {
    if (!target) return
    setBusy(true)
    try {
      await api.deleteLetter(code, target.id)
      inbox.setData({ items: letters.filter(letter => letter.id !== target.id), nextOffset: inbox.page?.nextOffset ?? null })
      toast('Mektup silindi')
      setTarget(null)
    } catch (cause) { toast(toApiError(cause).message, 'error') }
    setBusy(false)
  }
  const nav = <BackLink href={managementPath(code)}>Köşene dön</BackLink>

  if (!letters.length) {
    return (
      <Page title="Mektup kutusu" ground="gul" nav={nav}>
        <StateMessage title="İlk mektubun henüz yolda" tone="fildisi" liner="yaprak" open
          text={<p>Arkadaşların testi bitirince sana birkaç satır bırakabilir. Gelen her mektup burada, kapalı zarfında seni bekler.</p>}
          actions={<ButtonLink href={managementPath(code)}>Testini paylaş</ButtonLink>} />
      </Page>
    )
  }

  const envelopes = (items: ScoredLetter[]) => <ul className="envelopes">{items.map(letter => <LetterEnvelope key={letter.id} code={code} letter={letter} onDelete={() => setTarget(letter)} />)}</ul>
  return (
    <Page title="Mektup kutusu" ground="gul" nav={nav}>
      <div className="inbox">
        <header className="inbox-head">
          <h1>Sana yazılanlar</h1>
          <div className="switch" role="group" aria-label="Mektupları süz">
            <button type="button" aria-pressed={!onlyUnread} onClick={() => setOnlyUnread(false)}>Hepsi</button>
            <button type="button" aria-pressed={onlyUnread} onClick={() => setOnlyUnread(true)}>Açılmamış{unread.length > 0 && ` (${unread.length})`}</button>
          </div>
        </header>
        {unread.length > 0 && <section><h2>Açılmayı bekleyenler</h2>{envelopes(unread)}</section>}
        {onlyUnread && !unread.length && <p className="inbox-none">Açılmamış mektubun yok, hepsini okudun.</p>}
        {!onlyUnread && read.length > 0 && <section className="inbox-read"><h2>Okudukların</h2>{envelopes(read)}</section>}
        {inbox.hasMore && <Button look="secondary" busy={inbox.loadingMore} onClick={() => void inbox.more()}>Daha eski mektuplar</Button>}
      </div>
      <ConfirmDialog open={target !== null} onClose={() => setTarget(null)} onConfirm={() => void remove()} danger busy={busy} title="Mektup silinsin mi?" confirm="Mektubu sil">
        <p>{target?.readAt ? '' : 'Bu mektubu henüz açmadın. '}{target?.displayName} tarafından yazılan mektup kalıcı olarak silinir.</p>
      </ConfirmDialog>
    </Page>
  )
}

import { useEffect, useRef, useState } from 'react'
import { lettersPath } from '../../app/paths'
import { navigate } from '../../app/router'
import { api, toApiError } from '../../data'
import type { ScoredLetter } from '../../data'
import { prefersReducedMotion, useAsync } from '../../lib/hooks'
import { formatDate } from '../../lib/turkish'
import { Button, ButtonLink } from '../../ui/Button'
import { ConfirmDialog } from '../../ui/Dialog'
import { Envelope, envelopeStyle } from '../../ui/Envelope'
import { BackLink, Page } from '../../ui/Page'
import { ErrorPage, LoadingPage } from '../../ui/States'
import { toast } from '../../ui/toast'

export function Reader({ code, id }: { code: string; id: string }) {
  const { data, error, reload } = useAsync<ScoredLetter>(() => api.letter(code, id), `${code}/${id}`)
  if (error) return <ErrorPage error={error} onRetry={() => void reload()} />
  if (!data) return <LoadingPage />
  return <Letter code={code} letter={data} />
}

/** closed → open → rising → read. A tap at any point goes straight to the letter. */
type Phase = 'closed' | 'open' | 'rising' | 'read'

function Letter({ code, letter }: { code: string; letter: ScoredLetter }) {
  const [phase, setPhase] = useState<Phase>(() => letter.readAt || prefersReducedMotion() ? 'read' : 'closed')
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const sheet = useRef<HTMLElement>(null)

  useEffect(() => {
    if (letter.readAt) return
    void api.readLetter(code, letter.id).catch(() => { /* it simply stays unread */ })
  }, [code, letter])

  useEffect(() => {
    if (phase === 'read') return
    const [delay, next] = ({ closed: [650, 'open'], open: [620, 'rising'], rising: [760, 'read'] } as const)[phase]
    const timer = setTimeout(() => setPhase(next), delay)
    return () => clearTimeout(timer)
  }, [phase])
  useEffect(() => { if (phase === 'read') sheet.current?.focus({ preventScroll: true }) }, [phase])

  const remove = async () => {
    setBusy(true)
    try {
      await api.deleteLetter(code, letter.id)
      toast('Mektup silindi')
      navigate(lettersPath(code), { replace: true })
    } catch (cause) { toast(toApiError(cause).message, 'error'); setBusy(false) }
  }

  if (phase !== 'read') {
    return (
      <Page title={`${letter.displayName} yazdı`} ground="gul" bare>
        <button type="button" className={`opening is-${phase}`} onClick={() => setPhase('read')} aria-label="Mektubu hemen göster">
          <Envelope {...envelopeStyle(letter.id + letter.displayName)} open={phase !== 'closed'} seal={phase === 'closed' ? letter.displayName : undefined}><div className="mini-letter" /></Envelope>
        </button>
      </Page>
    )
  }

  const paragraphs = letter.text.split(/\n{2,}/)
  return (
    <Page title={`${letter.displayName} yazdı`} ground="gul" nav={<BackLink href={lettersPath(code)}>Mektup kutusu</BackLink>}>
      <article ref={sheet} tabIndex={-1} className={`letter ${letter.text.length < 160 ? 'is-short' : ''}`} aria-labelledby="letter-from">
        <header>
          <h1 id="letter-from">{letter.displayName}</h1>
          <p><time dateTime={letter.createdAt}>{formatDate(letter.createdAt)}</time>{letter.score !== undefined && <span>{letter.score} puan aldı</span>}</p>
        </header>
        <div className="letter-body">{paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
        <p className="letter-sign hand" aria-hidden="true">{letter.displayName}</p>
      </article>
      <div className="letter-actions">
        <ButtonLink look="secondary" href={lettersPath(code)}>Mektup kutusuna dön</ButtonLink>
        <Button look="quiet" icon="trash" onClick={() => setConfirming(true)}>Mektubu sil</Button>
      </div>
      <ConfirmDialog open={confirming} onClose={() => setConfirming(false)} onConfirm={() => void remove()} danger busy={busy} title="Mektup silinsin mi?" confirm="Mektubu sil">
        <p>{letter.displayName} tarafından yazılan bu mektup kalıcı olarak silinir.</p>
      </ConfirmDialog>
    </Page>
  )
}

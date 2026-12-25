import type { ReactNode } from 'react'
import type { ApiError } from '../../../shared/contracts'
import { createPath, homePath, joinPath } from '../app/paths'
import { Button, ButtonLink } from './Button'
import { Envelope } from './Envelope'
import type { Liner, Tone } from './Envelope'
import { Page } from './Page'
import { RubberStamp } from './Postmark'

export function Loading({ label = 'Açılıyor' }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <svg viewBox="0 0 120 80" aria-hidden="true"><rect x="2" y="2" width="116" height="76" rx="3" /><path d="M2 4l58 44L118 4" /></svg>
      <p>{label}</p>
    </div>
  )
}

export function LoadingPage() {
  return <Page title="Açılıyor"><Loading /></Page>
}

export type StateProps = {
  title: string; text: ReactNode; mark?: string; tone?: Tone; liner?: Liner; open?: boolean; actions?: ReactNode
}

/** One composition for every dead end: an envelope, what happened, what to do next. */
export function StateMessage({ title, text, mark, tone = 'fildisi', liner = 'cizgi', open, actions }: StateProps) {
  return (
    <section className="state">
      <div className="state-art"><Envelope tone={tone} liner={liner} open={open} />{mark && <RubberStamp>{mark}</RubberStamp>}</div>
      <h1>{title}</h1>
      <div className="state-text">{text}</div>
      {actions && <div className="state-actions">{actions}</div>}
    </section>
  )
}

/** Maps contract error codes to a full screen. */
export function ErrorPage({ error, onRetry }: { error: ApiError; onRetry?: () => void }) {
  const home = <ButtonLink look="secondary" href={homePath}>Ana sayfaya dön</ButtonLink>
  const states: Partial<Record<ApiError['code'], StateProps>> = {
    INVALID_CODE: {
      title: 'Bu kod eksik ya da hatalı', mark: 'Adres eksik',
      text: <p>Test kodları altı karakterdir. Arkadaşının gönderdiği kodu yeniden gir.</p>,
      actions: <><ButtonLink href={joinPath}>Kodu yeniden gir</ButtonLink>{home}</>,
    },
    NOT_FOUND: {
      title: 'Bu adreste bir test yok', mark: 'Bulunamadı',
      text: <p>Kod yanlış yazılmış ya da test silinmiş olabilir. Arkadaşından bağlantıyı yeniden iste.</p>,
      actions: <><ButtonLink href={joinPath}>Başka bir kod gir</ButtonLink>{home}</>,
    },
    MANAGEMENT_REQUIRED: {
      title: 'Bu sayfa testi hazırlayana özel', mark: 'Kişiye özel', tone: 'visne',
      text: <p>Girmek için testi yayınladığında verilen özel yönetim bağlantısını aç. Bağlantıyı kaybettiysen yeniden oluşturamıyoruz.</p>,
      actions: <>{home}<ButtonLink look="quiet" href={createPath}>Yeni bir test hazırla</ButtonLink></>,
    },
  }
  const fallback: StateProps = {
    title: 'Sayfa açılamadı', mark: 'Gecikti', tone: 'lavanta',
    text: <p>{error.message}</p>,
    actions: <>{onRetry && <Button onClick={onRetry}>Yeniden dene</Button>}{home}</>,
  }
  const state = states[error.code] ?? fallback
  return <Page title={state.title}><StateMessage {...state} /></Page>
}

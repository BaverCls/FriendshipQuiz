import { useState } from 'react'
import type { ManagementQuiz } from '../../../../shared/contracts'
import { APP_ORIGIN } from '../../app/config'
import { editPath, homePath, lettersPath, managementPath, publicPath } from '../../app/paths'
import { navigate } from '../../app/router'
import { api, toApiError } from '../../data'
import { useAsync } from '../../lib/hooks'
import { formatDate, formatNumber, genitive } from '../../lib/turkish'
import { Button, ButtonLink } from '../../ui/Button'
import { ConfirmDialog } from '../../ui/Dialog'
import { Envelope } from '../../ui/Envelope'
import { Icon } from '../../ui/Icon'
import { Page } from '../../ui/Page'
import { ErrorPage, LoadingPage } from '../../ui/States'
import { ShareBox } from '../../ui/ShareBox'
import { Stamp } from '../../ui/Stamp'
import { toast } from '../../ui/toast'
import { claimSecret } from './session'

export function Manage({ code }: { code: string }) {
  const { data, error, reload } = useAsync(async () => {
    await claimSecret(code)
    return api.dashboard(code)
  }, code)
  if (error) return <ErrorPage error={error} onRetry={() => void reload()} />
  if (!data) return <LoadingPage />
  return <Dashboard data={data} reload={reload} />
}

function LettersPile({ unread, participants, href }: { unread: number; participants: number; href: string }) {
  return (
    <section className="pile" aria-labelledby="pile-title">
      <div className="pile-art" aria-hidden="true">
        <Envelope tone="lavanta" liner="benek" /><Envelope tone="seftali" liner="kare" /><Envelope tone="gul" liner="yaprak" seal={unread ? String(unread) : undefined} />
      </div>
      <div>
        <h2 id="pile-title">{unread ? `${unread} mektup açılmayı bekliyor` : participants ? 'Yeni mektup yok' : 'Mektup kutun hazır'}</h2>
        <p>{unread ? 'Acele yok, sen okuyana kadar burada dururlar.' : 'Biri sana yazdığında burada göreceksin.'}</p>
        <ButtonLink href={href} look={unread ? 'primary' : 'secondary'}>Mektup kutusunu aç</ButtonLink>
      </div>
    </section>
  )
}

function Dashboard({ data, reload }: { data: ManagementQuiz; reload: () => Promise<void> }) {
  const { quiz, stats, canEdit, createdAt } = data
  const [dialog, setDialog] = useState<'close' | 'delete' | null>(null)
  const [busy, setBusy] = useState(false)
  const closed = quiz.status === 'closed'

  const setStatus = async (status: 'open' | 'closed') => {
    setBusy(true)
    try {
      await api.setStatus(quiz.code, status)
      await reload()
      toast(status === 'open' ? 'Testin yeniden açıldı' : 'Testin kapandı')
      setDialog(null)
    } catch (cause) { toast(toApiError(cause).message, 'error') }
    setBusy(false)
  }
  const remove = async () => {
    setBusy(true)
    try {
      await api.deleteQuiz(quiz.code)
      toast('Testin silindi')
      navigate(homePath, { replace: true })
    } catch (cause) { toast(toApiError(cause).message, 'error'); setBusy(false) }
  }

  return (
    <Page title={quiz.title} ground="kagit">
      <div className="manage">
        <header className="manage-head">
          <Stamp avatar={quiz.avatar} />
          <div>
            <h1>{genitive(quiz.creatorName)} köşesi</h1>
            <p>“{quiz.title}”</p>
            <p className="manage-meta"><span className={`status status-${quiz.status}`}>{closed ? 'Kapalı' : 'Cevaplara açık'}</span> {formatDate(createdAt)} tarihinde yayınladın</p>
          </div>
        </header>

        <LettersPile unread={stats.unreadLetterCount} participants={stats.participantCount} href={lettersPath(quiz.code)} />

        <section className="tally" aria-labelledby="tally-title">
          <h2 id="tally-title" className="sr-only">Sonuçlar</h2>
          {stats.participantCount ? (
            <p className="tally-text">Şimdiye kadar <b>{stats.participantCount} kişi</b> katıldı. Ortalama puan <b>{formatNumber(stats.averageScore ?? 0)}</b>, en yüksek puan <b>{stats.highestScore}</b>.</p>
          ) : <p className="tally-text">Henüz kimse katılmadı. Bağlantını bir iki arkadaşına göndererek başla.</p>}
          {stats.participantCount > 0 && <ButtonLink look="secondary" href={`${managementPath(quiz.code)}/siralama`}>Sıralamayı gör</ButtonLink>}
        </section>

        <section className="manage-share" aria-labelledby="share-title">
          <h2 id="share-title">Arkadaşlarına gönder</h2>
          {closed && <p className="notice">Test kapalı. Yeniden açana kadar bu bağlantıyla yeni kimse katılamaz.</p>}
          <ShareBox code={quiz.code} url={APP_ORIGIN + publicPath(quiz.code)} />
        </section>

        <section className="manage-settings" aria-labelledby="settings-title">
          <h2 id="settings-title">Test ayarları</h2>
          <div className="setting">
            <div><h3>Soruları düzenle</h3><p>{canEdit ? 'Biri teste başlayana kadar her şeyi değiştirebilirsin.' : 'Biri teste başladığı için sorular artık değişmez. Böylece herkes aynı testi çözer.'}</p></div>
            {canEdit ? <ButtonLink look="secondary" icon="pencil" href={editPath(quiz.code)}>Düzenle</ButtonLink> : <span className="setting-locked"><Icon name="lock" />Kilitli</span>}
          </div>
          <div className="setting">
            <div><h3>{closed ? 'Testi yeniden aç' : 'Testi kapat'}</h3><p>{closed ? 'Aynı bağlantı yeniden çalışmaya başlar.' : 'Yeni kimse başlayamaz. Sonuçlar ve mektuplar durur, istediğinde yeniden açarsın.'}</p></div>
            {closed ? <Button look="secondary" busy={busy} onClick={() => void setStatus('open')}>Yeniden aç</Button> : <Button look="secondary" onClick={() => setDialog('close')}>Kapat</Button>}
          </div>
          <div className="setting setting-danger">
            <div><h3>Testi sil</h3><p>Sonuçlar ve bütün mektuplar da silinir. Geri alınamaz.</p></div>
            <Button look="danger" icon="trash" onClick={() => setDialog('delete')}>Testi sil</Button>
          </div>
        </section>
      </div>

      <ConfirmDialog open={dialog === 'close'} onClose={() => setDialog(null)} onConfirm={() => void setStatus('closed')} busy={busy} title="Testi kapatalım mı?" confirm="Testi kapat">
        <p>Başlamış olanlar bitirebilir, yeni kimse katılamaz. İstediğinde yeniden açabilirsin.</p>
      </ConfirmDialog>
      <ConfirmDialog open={dialog === 'delete'} onClose={() => setDialog(null)} onConfirm={() => void remove()} busy={busy} danger title="Test tamamen silinsin mi?" confirm="Testi ve mektupları sil">
        <p>{stats.participantCount ? `${stats.participantCount} kişinin sonucu ve sana yazılan bütün mektuplar silinecek.` : 'Test ve bağlantısı silinecek.'} Bunu geri alamayız.</p>
        {stats.unreadLetterCount > 0 && <p className="notice">Henüz açmadığın {stats.unreadLetterCount} mektup var.</p>}
      </ConfirmDialog>
    </Page>
  )
}

import { useState } from 'react'
import { createPath, publicPath } from '../../app/paths'
import { navigate } from '../../app/router'
import { api, currentAttempt, toApiError } from '../../data'
import { letterDraft, ownEntry } from '../../data/local'
import { useAsync } from '../../lib/hooks'
import { genitive, accusative } from '../../lib/turkish'
import { usePages } from '../../lib/usePages'
import { Button, ButtonLink } from '../../ui/Button'
import { ConfirmDialog } from '../../ui/Dialog'
import { Page } from '../../ui/Page'
import { Ranking } from '../../ui/Ranking'
import { ErrorPage, LoadingPage, StateMessage } from '../../ui/States'
import { Stamp } from '../../ui/Stamp'
import { toast } from '../../ui/toast'

/** Lets participants erase what they shared without having to ask the quiz owner. */
function Withdraw({ code }: { code: string }) {
  const attempt = useAsync(() => currentAttempt(code), code)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  if (attempt.data?.status !== 'completed' || attempt.data.registration !== 'registered') return null
  const withdraw = async () => {
    setBusy(true)
    try {
      await api.withdraw(code)
      ownEntry.set(code, null)
      letterDraft.set(code, null)
      toast('Adın ve mektubun silindi')
      navigate(publicPath(code), { replace: true })
    } catch (cause) { toast(toApiError(cause).message, 'error'); setBusy(false) }
  }
  return (
    <div className="board-own">
      <Button look="quiet" icon="trash" onClick={() => setOpen(true)}>Adımı ve mektubumu sil</Button>
      <ConfirmDialog open={open} onClose={() => setOpen(false)} onConfirm={() => void withdraw()} danger busy={busy} title="Adın ve mektubun silinsin mi?" confirm="Kalıcı olarak sil">
        <p>Sıralamadan çıkarsın, mektubun da silinir. Bu testi yeniden çözemez, sıralamayı da göremezsin. Geri alınamaz.</p>
      </ConfirmDialog>
    </div>
  )
}

export function Leaderboard({ code }: { code: string }) {
  const quiz = useAsync(() => api.quiz(code), code)
  const board = usePages(offset => api.leaderboard(code, 50, offset), code)
  if (quiz.error) return <ErrorPage error={quiz.error} onRetry={() => void quiz.reload()} />
  if (board.error && board.error.code !== 'LEADERBOARD_FORBIDDEN') return <ErrorPage error={board.error} onRetry={() => void board.reload()} />
  if (!quiz.data || board.loading) return <LoadingPage />
  const { creatorName, avatar } = quiz.data

  if (!board.items) {
    return (
      <Page title="Sıralama">
        <StateMessage title="Sıralama katılanlara açık" mark="Önce test" tone="lavanta" liner="kare"
          text={<p>{genitive(creatorName)} sıralamasını görmek için testi çözüp adını yazman yeterli.</p>}
          actions={<ButtonLink href={publicPath(code)}>Teste git</ButtonLink>} />
      </Page>
    )
  }

  const own = ownEntry.get(code)
  const ownIndex = own ? board.items.findIndex(entry => entry.displayName === own.displayName && entry.score === own.score) : -1
  const count = board.items.length

  return (
    <Page title="Sıralama">
      <div className="board">
        <header className="board-head">
          <Stamp avatar={avatar} />
          <div>
            <h1>{accusative(creatorName)} kim ne kadar tanıyor?</h1>
            <p>{board.hasMore ? `İlk ${count} kişi` : `${count} kişi katıldı`}</p>
          </div>
        </header>
        {count === 0
          ? <StateMessage title="Henüz kimse yok" text={<p>İlk katılan listenin başına yazılacak.</p>} />
          : <section className="board-sheet"><Ranking entries={board.items} ownIndex={ownIndex} />
              {board.hasMore && <Button look="quiet" busy={board.loadingMore} onClick={() => void board.more()}>Devamını göster</Button>}
            </section>}
        <Withdraw code={code} />
        <aside className="board-invite">
          <p>Peki seni kim ne kadar tanıyor?</p>
          <ButtonLink look="secondary" href={createPath}>Kendi testini hazırla</ButtonLink>
        </aside>
      </div>
    </Page>
  )
}

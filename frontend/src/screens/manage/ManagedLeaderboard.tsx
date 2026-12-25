import { useState } from 'react'
import type { ManagedLeaderboardEntry } from '../../../../shared/contracts'
import { managementPath } from '../../app/paths'
import { api, toApiError } from '../../data'
import { usePages } from '../../lib/usePages'
import { Button, ButtonLink } from '../../ui/Button'
import { ConfirmDialog } from '../../ui/Dialog'
import { BackLink, Page } from '../../ui/Page'
import { Ranking } from '../../ui/Ranking'
import { ErrorPage, LoadingPage, StateMessage } from '../../ui/States'
import { toast } from '../../ui/toast'

export function ManagedLeaderboard({ code }: { code: string }) {
  const board = usePages(offset => api.managedLeaderboard(code, 50, offset), code)
  const [target, setTarget] = useState<ManagedLeaderboardEntry | null>(null)
  const [busy, setBusy] = useState(false)
  if (board.error) return <ErrorPage error={board.error} onRetry={() => void board.reload()} />
  if (!board.items) return <LoadingPage />

  const remove = async () => {
    if (!target) return
    setBusy(true)
    try {
      await api.removeEntry(code, target.id)
      await board.reload()
      toast(`${target.displayName} sıralamadan çıkarıldı`)
      setTarget(null)
    } catch (cause) { toast(toApiError(cause).message, 'error') }
    setBusy(false)
  }

  return (
    <Page title="Sıralama" ground="kagit" nav={<BackLink href={managementPath(code)}>Köşene dön</BackLink>}>
      {board.items.length === 0 ? (
        <StateMessage title="Sıralama henüz boş" tone="seftali" liner="kare" open
          text={<p>Arkadaşların testi bitirip adını yazdıkça burada görünecek.</p>}
          actions={<ButtonLink href={managementPath(code)}>Testini paylaş</ButtonLink>} />
      ) : (
        <div className="board">
          <header className="board-head"><div><h1>Seni kim ne kadar tanıyor?</h1><p>{board.hasMore ? `İlk ${board.items.length} kişi` : `${board.items.length} kişi katıldı`}</p></div></header>
          <section className="board-sheet is-managed">
            <Ranking entries={board.items} onRemove={entry => setTarget(board.items?.find(item => item.id === entry.id) ?? null)} />
            {board.hasMore && <Button look="quiet" busy={board.loadingMore} onClick={() => void board.more()}>Devamını göster</Button>}
          </section>
        </div>
      )}
      <ConfirmDialog open={target !== null} onClose={() => setTarget(null)} onConfirm={() => void remove()} danger busy={busy} title={`${target?.displayName ?? ''} çıkarılsın mı?`} confirm="Sıralamadan çıkar">
        <p>Puanı listeden kalkar. Sana mektup yazdıysa o da silinir. Bunu geri alamazsın.</p>
      </ConfirmDialog>
    </Page>
  )
}

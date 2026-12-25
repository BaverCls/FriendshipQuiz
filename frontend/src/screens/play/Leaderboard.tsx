import { createPath, publicPath } from '../../app/paths'
import { api } from '../../data'
import { ownEntry } from '../../data/local'
import { useAsync } from '../../lib/hooks'
import { genitive, accusative } from '../../lib/turkish'
import { usePages } from '../../lib/usePages'
import { Button, ButtonLink } from '../../ui/Button'
import { Page } from '../../ui/Page'
import { Ranking } from '../../ui/Ranking'
import { ErrorPage, LoadingPage, StateMessage } from '../../ui/States'
import { Stamp } from '../../ui/Stamp'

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
        <aside className="board-invite">
          <p>Peki seni kim ne kadar tanıyor?</p>
          <ButtonLink look="secondary" href={createPath}>Kendi testini hazırla</ButtonLink>
        </aside>
      </div>
    </Page>
  )
}

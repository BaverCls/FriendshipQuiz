import { leaderboardPath, publicPath, writePath } from '../../app/paths'
import { Redirect } from '../../app/router'
import { api, currentAttempt } from '../../data'
import { useAsync } from '../../lib/hooks'
import { dative } from '../../lib/turkish'
import { ButtonLink } from '../../ui/Button'
import { Page } from '../../ui/Page'
import { CancelWaves, ScorePostmark } from '../../ui/Postmark'
import { ErrorPage, LoadingPage } from '../../ui/States'
import { Stamp } from '../../ui/Stamp'

/** Always in the creator's voice, and never about what was wrong. */
export function resultMessage(score: number) {
  if (score >= 90) return { title: 'Beni gerçekten çok iyi tanıyorsun.', text: 'Bazı cevapları ben bile düşünerek işaretledim.' }
  if (score >= 70) return { title: 'Beni iyi tanıyorsun.', text: 'Birkaç sırrım kalmış, onları da yüz yüze anlatırım.' }
  if (score >= 40) return { title: 'Fena değil, ama hâlâ keşfedecek çok şey var.', text: 'Bir kahveye daha ihtiyacımız var gibi görünüyor.' }
  return { title: 'Birlikte daha çok anı biriktirmemiz gerekiyor.', text: 'İyi tarafı şu: anlatacak çok şeyim var.' }
}

export function Result({ code }: { code: string }) {
  const { data, error, reload } = useAsync(async () => ({ quiz: await api.quiz(code), attempt: await currentAttempt(code) }), code)
  if (error) return <ErrorPage error={error} onRetry={() => void reload()} />
  if (!data) return <LoadingPage />
  const { quiz, attempt } = data
  if (attempt?.status !== 'completed') return <Redirect to={publicPath(code)} />
  const { score } = attempt.result
  const message = resultMessage(score)
  return (
    <Page title="Sonucun">
      <div className="result">
        <article className="result-card">
          <div className="result-marks">
            <ScorePostmark score={score} />
            <div className="result-stamp"><Stamp avatar={quiz.avatar} /><CancelWaves /></div>
          </div>
          <h1>{message.title}</h1>
          <p>{message.text}</p>
          <p className="hand">{quiz.creatorName}</p>
        </article>
        <div className="result-next">
          {attempt.registration === 'pending' ? <>
            <ButtonLink wide href={writePath(code)}>Adını yaz, sıralamaya gir</ButtonLink>
            <p>İstersen {dative(quiz.creatorName)} bir mektup da bırakabilirsin.</p>
          </> : attempt.registration === 'registered'
            ? <ButtonLink wide href={leaderboardPath(code)}>Sıralamayı gör</ButtonLink>
            : <p>Test sahibi bu sonucu sıralamadan kaldırdı.</p>}
        </div>
      </div>
    </Page>
  )
}

import { AVATARS, QUESTION_COUNT } from '../../../../shared/domain'
import type { QuestionTemplate } from '../../../../shared/contracts'
import { APP_ORIGIN } from '../../app/config'
import * as path from '../../app/paths'
import { navigate } from '../../app/router'
import { ownEntry, quizDraft } from '../../data/local'
import bank from '../../../../backend/src/data/questions.json'
import { simulation } from '../../data/mock/mockApi'
import { DEMO } from '../../data/mock/seed'
import { mutate, reset } from '../../data/mock/store'
import type { MockParticipant } from '../../data/mock/store'
import { emptyDraft, fromTemplate } from '../create/draft'
import { lastPublished } from '../create/Questions'
import { Button } from '../../ui/Button'
import { Page } from '../../ui/Page'
import { Stamp, avatarNames } from '../../ui/Stamp'
import { toast } from '../../ui/toast'

/** Review menu. It only prepares mock state and then opens the real screens. */
type Entry = [label: string, path: string, prepare?: () => void]

const me = (code: string, change: Partial<MockParticipant> | null) => mutate(state => {
  const quiz = state.quizzes[code]
  quiz.participants = quiz.participants.filter(participant => participant.browser !== 'me')
  if (change) quiz.participants.push({ id: 'ffffffff-0000-4000-8000-000000000001', browser: 'me', answers: [], score: 0, completedAt: null, displayName: null, registeredAt: null, removedAt: null, ...change })
})
const done = (score: number) => () => me(DEMO.main, { answers: Array(10).fill(1), score, completedAt: new Date().toISOString() })
const joined = () => {
  me(DEMO.main, { answers: Array(10).fill(1), score: 70, completedAt: new Date().toISOString(), displayName: 'Baver', registeredAt: new Date().toISOString() })
  ownEntry.set(DEMO.main, { displayName: 'Baver', score: 70 })
}
const owner = (code: string) => () => mutate(state => { if (!state.sessions.includes(code)) state.sessions.push(code) })
const signedOut = () => mutate(state => { state.sessions = [] })
const draft = (ready: number, total = QUESTION_COUNT) => () => quizDraft.set({
  ...emptyDraft, creatorName: 'Baver', avatar: 'yildiz', welcomeMessage: 'Kopya çekmek serbest, ama belli olur.',
  questions: (bank as QuestionTemplate[]).filter((_, index) => index % 5 === 0).slice(0, total).map((template, index) => ({ ...fromTemplate(template), correctOption: index < ready ? (index % 4) + 1 : null })),
})
const published = () => lastPublished.set({
  quiz: { code: DEMO.fresh, creatorName: 'Barış', title: 'Yıllardır arkadaşız, bakalım', welcomeMessage: null, avatar: 'bulut', questionCount: 10, status: 'open' },
  publicUrl: APP_ORIGIN + path.publicPath(DEMO.fresh), managementSecret: DEMO.secret(DEMO.fresh),
  managementUrl: APP_ORIGIN + path.managementPath(DEMO.fresh, DEMO.secret(DEMO.fresh)),
})
const letter = (index: number) => path.letterPath(DEMO.main, `00000000-0000-4001-8000-${String(index).padStart(12, '0')}`)
const unread = (index: number) => () => {
  owner(DEMO.main)()
  mutate(state => { const item = state.quizzes[DEMO.main].letters.find(entry => entry.id.endsWith(String(index).padStart(12, '0'))); if (item) item.readAt = null })
}

const groups: [string, Entry[]][] = [
  ['Test hazırlayan', [
    ['Karşılama', path.homePath],
    ['Davet hazırlama, boş', path.createPath, () => quizDraft.set(null)],
    ['Davet hazırlama, dolu', path.createPath, draft(0, 0)],
    ['Sorular, boş', path.questionsPath, draft(0, 0)],
    ['Sorular, yarısı hazır', path.questionsPath, draft(4, 7)],
    ['Sorular, hepsi hazır', path.questionsPath, draft(10)],
    ['Yayınlandı ve paylaş', path.sharePath, published],
  ]],
  ['Katılan arkadaş', [
    ['Kod ile katıl', path.joinPath],
    ['Davet', path.publicPath(DEMO.main), () => me(DEMO.main, null)],
    ['Oyun, ilk soru', path.playPath(DEMO.main), () => me(DEMO.main, {})],
    ['Oyun, son soru', path.playPath(DEMO.main), () => me(DEMO.main, { answers: [1, 3, 3, 3, 1, 4, 3, 1, 3] })],
    ['Sonuç 100', path.resultPath(DEMO.main), done(100)],
    ['Sonuç 70', path.resultPath(DEMO.main), done(70)],
    ['Sonuç 50', path.resultPath(DEMO.main), done(50)],
    ['Sonuç 0', path.resultPath(DEMO.main), done(0)],
    ['Ad ve mektup', path.writePath(DEMO.main), done(70)],
    ['Sıralama', path.leaderboardPath(DEMO.main), joined],
  ]],
  ['Test sahibi', [
    ['Yönetim, dolu', path.managementPath(DEMO.main), owner(DEMO.main)],
    ['Yönetim, henüz katılan yok', path.managementPath(DEMO.fresh), owner(DEMO.fresh)],
    ['Yönetim, kapalı test', path.managementPath(DEMO.closed), owner(DEMO.closed)],
    ['Düzenleme', path.editPath(DEMO.fresh), owner(DEMO.fresh)],
    ['Düzenleme kilitli', path.editPath(DEMO.main), owner(DEMO.main)],
    ['Sahibin sıralaması', `${path.managementPath(DEMO.main)}/siralama`, owner(DEMO.main)],
    ['Mektup kutusu', path.lettersPath(DEMO.main), owner(DEMO.main)],
    ['Mektup kutusu, boş', path.lettersPath(DEMO.fresh), owner(DEMO.fresh)],
    ['Mektup açılışı, kısa', letter(2), unread(2)],
    ['Mektup, uzun', letter(1), owner(DEMO.main)],
    ['Mektup, satır satır', letter(6), owner(DEMO.main)],
  ]],
  ['Durumlar', [
    ['Geçersiz kod', path.publicPath('ABC')],
    ['Test bulunamadı', path.publicPath('ZZZZZZ')],
    ['Kapalı test', path.publicPath(DEMO.closed)],
    ['Zaten çözülmüş', path.publicPath(DEMO.main), joined],
    ['Yarım kalmış', path.publicPath(DEMO.main), () => me(DEMO.main, { answers: [1, 3, 3, 2] })],
    ['Yetkisiz yönetim', path.managementPath(DEMO.main), signedOut],
    ['Yönetim bağlantısı eksik', '/yonet'],
    ['Sıralama erişimi yok', path.leaderboardPath(DEMO.main), () => { signedOut(); me(DEMO.main, null) }],
    ['Boş sıralama', `${path.managementPath(DEMO.fresh)}/siralama`, owner(DEMO.fresh)],
    ['Genel hata', path.publicPath(DEMO.main), () => { simulation.fail = true }],
    ['Olmayan sayfa', '/yok'],
  ]],
]

export default function Preview() {
  const open = ([, target, prepare]: Entry) => {
    simulation.fail = false
    prepare?.()
    navigate(target)
  }
  return (
    <Page title="Önizleme" ground="kagit">
      <div className="preview">
        <h1>Önizleme menüsü</h1>
        <p>Yalnızca geliştirme sırasında açılır. Her düğme örnek veriyi hazırlayıp gerçek ekrana götürür. Buraya {path.demoPath} adresinden dönersin.</p>
        <Button look="secondary" onClick={() => { reset(); ownEntry.set(DEMO.main, null); quizDraft.set(null); toast('Örnek veri ilk hâline döndü') }}>Örnek veriyi sıfırla</Button>
        <div className="preview-groups">
          {groups.map(([title, entries]) => (
            <section key={title}><h2>{title}</h2><ul>{entries.map(entry => <li key={entry[0]}><button type="button" onClick={() => open(entry)}>{entry[0]}</button></li>)}</ul></section>
          ))}
        </div>
        <h2>Pullar</h2>
        <div className="preview-stamps">{AVATARS.map(avatar => <figure key={avatar}><Stamp avatar={avatar} /><figcaption>{avatarNames[avatar]}</figcaption></figure>)}</div>
      </div>
    </Page>
  )
}

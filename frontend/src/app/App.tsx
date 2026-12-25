import { lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import { StateMessage } from '../ui/States'
import { ButtonLink } from '../ui/Button'
import { Page } from '../ui/Page'
import { Toaster } from '../ui/toast'
import { Landing } from '../screens/home/Landing'
import { Join } from '../screens/home/Join'
import { Personalize } from '../screens/create/Personalize'
import { Questions } from '../screens/create/Questions'
import { Share } from '../screens/create/Share'
import { Invite } from '../screens/play/Invite'
import { Play } from '../screens/play/Play'
import { Result } from '../screens/play/Result'
import { Write } from '../screens/play/Write'
import { Leaderboard } from '../screens/play/Leaderboard'
import { Manage } from '../screens/manage/Manage'
import { EditQuiz } from '../screens/manage/EditQuiz'
import { ManagedLeaderboard } from '../screens/manage/ManagedLeaderboard'
import { Inbox } from '../screens/manage/Inbox'
import { Reader } from '../screens/manage/Reader'
import { Privacy } from '../screens/legal/Privacy'
import { createPath, demoPath, homePath, joinPath, privacyPath, questionsPath, sharePath } from './paths'
import { match, navigate, usePathname } from './router'

// Checked inline so the bundler can drop the whole menu from production builds.
const Preview = import.meta.env.DEV || import.meta.env.VITE_ENABLE_PREVIEW === '1' || import.meta.env.VITE_PREVIEW_FILE === '1'
  ? lazy(() => import('../screens/preview/Preview')) : null

type Params = Record<string, string>
const routes: [pattern: string, render: (params: Params) => ReactNode][] = [
  [homePath, () => <Landing />],
  [joinPath, () => <Join />],
  [createPath, () => <Personalize />],
  [questionsPath, () => <Questions />],
  [sharePath, () => <Share />],
  ['/quiz/:code', ({ code }) => <Invite code={code} />],
  ['/quiz/:code/sorular', ({ code }) => <Play code={code} />],
  ['/quiz/:code/sonuc', ({ code }) => <Result code={code} />],
  ['/quiz/:code/mektup', ({ code }) => <Write code={code} />],
  ['/quiz/:code/siralama', ({ code }) => <Leaderboard code={code} />],
  [privacyPath, () => <Privacy />],
  ['/yonet', () => <MissingManagementLink />],
  ['/yonet/:code', ({ code }) => <Manage code={code} />],
  ['/yonet/:code/duzenle', ({ code }) => <EditQuiz code={code} />],
  ['/yonet/:code/siralama', ({ code }) => <ManagedLeaderboard code={code} />],
  ['/yonet/:code/mektuplar', ({ code }) => <Inbox code={code} />],
  ['/yonet/:code/mektuplar/:id', ({ code, id }) => <Reader code={code} id={id} />],
]

function MissingManagementLink() {
  return (
    <Page title="Yönetim bağlantısı eksik">
      <StateMessage title="Yönetim bağlantın eksik" mark="Eksik" tone="visne"
        text={<p>Testini yönetmek için yayınladığında sana verilen uzun bağlantının tamamını aç. Kendine gönderdiğin mesajlara bakmayı dene.</p>}
        actions={<ButtonLink look="secondary" href={homePath}>Ana sayfaya dön</ButtonLink>} />
    </Page>
  )
}

function NotFound() {
  return (
    <Page title="Sayfa bulunamadı">
      <StateMessage title="Böyle bir sayfa yok" mark="Bulunamadı" text={<p>Bağlantı eksik kopyalanmış olabilir.</p>}
        actions={<><ButtonLink href={homePath}>Ana sayfaya dön</ButtonLink><ButtonLink look="secondary" href={joinPath}>Kod ile katıl</ButtonLink></>} />
    </Page>
  )
}

export function App() {
  const path = usePathname()
  let screen: ReactNode = null
  if (Preview && path === demoPath) screen = <Suspense><Preview /></Suspense>
  for (const [pattern, render] of routes) {
    if (screen) break
    const params = match(pattern, path)
    if (params) screen = <div key={path} className="route">{render(params)}</div>
  }
  return <>{screen ?? <NotFound />}<Toaster />{import.meta.env.VITE_PREVIEW_FILE === '1' && path !== demoPath && <button type="button" className="preview-back" onClick={() => navigate(demoPath)}>Ekranlar</button>}</>
}

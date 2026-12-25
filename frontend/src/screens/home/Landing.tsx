import { PROJECT_NAME } from '../../app/config'
import { createPath, joinPath } from '../../app/paths'
import { ButtonLink } from '../../ui/Button'
import { Envelope } from '../../ui/Envelope'
import { Page } from '../../ui/Page'
import { CancelWaves, ScorePostmark } from '../../ui/Postmark'
import { Stamp } from '../../ui/Stamp'
import { HeroEnvelope } from './HeroEnvelope'

export function Landing() {
  return (
    <Page title={PROJECT_NAME} className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>Seni en iyi kim tanıyor?</h1>
          <p>Kendin hakkında on soru hazırla, arkadaşlarına gönder. Kimin ne kadar bildiğini gör, sana yazdıkları mektupları aç.</p>
          <div className="hero-actions">
            <ButtonLink href={createPath}>Test hazırla</ButtonLink>
            <ButtonLink look="secondary" href={joinPath}>Kod ile katıl</ButtonLink>
          </div>
        </div>
        <HeroEnvelope />
      </section>

      <section className="journey" aria-labelledby="journey-title">
        <h2 id="journey-title">Bir testin yolculuğu</h2>
        <ol>
          <li>
            <div className="journey-art art-stamps" aria-hidden="true"><Stamp avatar="gunes" /><Stamp avatar="bulut" /><Stamp avatar="yildiz" /></div>
            <h3>Soruları sen seçersin</h3>
            <p>Elli hazır sorudan al ya da kendin yaz. Doğru cevapları işaretle, bağlantıyı gönder.</p>
          </li>
          <li>
            <div className="journey-art art-mark" aria-hidden="true"><ScorePostmark score={80} /><CancelWaves /></div>
            <h3>Arkadaşların cevaplar</h3>
            <p>Üye olmaları gerekmez, süre de yok. Sonunda herkes 100 üzerinden puanını görür.</p>
          </li>
          <li>
            <div className="journey-art art-env" aria-hidden="true"><Envelope tone="lavanta" liner="benek" seal="Mert" /></div>
            <h3>Sana mektup bırakırlar</h3>
            <p>İsteyen birkaç satır yazar. Mektupları senden başka kimse okuyamaz.</p>
          </li>
        </ol>
      </section>

      <section className="sample" aria-labelledby="sample-title">
        <div className="sample-copy">
          <h2 id="sample-title">Puan unutulur, mektup kalır.</h2>
          <p>Söylemeye fırsat bulunmayan şeyler için küçük bir bahane.</p>
          <ButtonLink href={createPath}>Test hazırla</ButtonLink>
        </div>
        <figure className="sample-letter">
          <blockquote>
            <p>Seninle aynı masada çalışmak bu yılın en güzel tesadüfüydü. Sessiz günlerimi fark edip hiç sormadan çay getirdiğin için teşekkür ederim.</p>
          </blockquote>
          <figcaption><span className="hand">Deniz</span><small>Örnek mektup</small></figcaption>
        </figure>
      </section>
    </Page>
  )
}

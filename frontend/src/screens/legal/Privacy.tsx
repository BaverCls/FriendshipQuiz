import { RETENTION_DAYS } from '../../../../shared/domain'
import { CONTACT_EMAIL, CONTROLLER_NAME, PROJECT_NAME } from '../../app/config'
import { homePath } from '../../app/paths'
import { BackLink, Page } from '../../ui/Page'

export function Privacy() {
  const contact = CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : 'henüz belirtilmedi'
  return (
    <Page title="Gizlilik ve KVKK" ground="kagit" nav={<BackLink href={homePath}>Ana sayfa</BackLink>}>
      <article className="legal">
        <h1>Gizlilik ve KVKK aydınlatma metni</h1>
        <p>Bu metin, {PROJECT_NAME} kullanılırken hangi kişisel verilerin, neden ve ne kadar süre işlendiğini 6698 sayılı Kişisel Verilerin Korunması Kanunu’nun (KVKK) 10. maddesi kapsamında açıklar.</p>

        <h2>Veri sorumlusu</h2>
        <p>{CONTROLLER_NAME || 'Henüz belirtilmedi'}. İletişim: {contact}</p>

        <h2>Hangi veriler işlenir?</h2>
        <ul>
          <li><b>Test hazırlayan:</b> yazdığın ad, başlık, karşılama notu, sorular ve doğru cevaplar.</li>
          <li><b>Testi çözen:</b> verdiğin cevaplar, puanın, başlama ve bitirme zamanın. İstersen yazdığın ad ve mektup.</li>
          <li><b>Teknik veriler:</b> tarayıcını tanıyan rastgele bir çerez değeri. IP adresin kötüye kullanımı sınırlamak için anlık kullanılır, veritabanımıza kaydedilmez.</li>
        </ul>
        <p>Üyelik, e-posta ya da telefon istemiyoruz. Reklam ve izleme aracı kullanmıyoruz. Sağlık, inanç, siyasi görüş gibi hassas bilgileri ve başkalarının özel bilgilerini yazma. 18 yaşından küçüksen siteyi ailenin bilgisiyle kullan.</p>

        <h2>Kim neyi görür?</h2>
        <ul>
          <li>Testin adını, notunu ve sorularını bağlantıya ya da koda sahip herkes görebilir.</li>
          <li>Sıralamaya yazdığın ad ve puanı test sahibi ve sıralamaya katılan diğer kişiler görür.</li>
          <li>Mektubu uygulamada yalnızca test sahibi, yani özel yönetim bağlantısına sahip kişi okur.</li>
        </ul>

        <h2>Amaç ve hukuki sebep</h2>
        <p>Veriler, testi yayınlamak, sonucu göstermek ve mektubu iletmek için hizmetin kurulması ve ifası sebebiyle (KVKK m. 5/2-c), siteyi kötüye kullanımdan korumak için meşru menfaat sebebiyle (m. 5/2-f) işlenir. Veriler, doldurduğun formlar ve çerezler yoluyla elektronik ortamda toplanır.</p>

        <h2>Aktarım</h2>
        <p>Site, veritabanı ve bot kontrolü (Turnstile) Cloudflare altyapısında çalışır. Bu nedenle veriler yurt dışındaki sunucularda işlenebilir. Bot kontrolü yalnızca test yayınlarken ve adını kaydederken yüklenir, IP adresi ve tarayıcı bilgileri gibi teknik verileri Cloudflare’e iletir. Veriler satılmaz. Yasal zorunluluk varsa yetkili kurumlarla paylaşılabilir.</p>

        <h2>Ne kadar saklanır?</h2>
        <ul>
          <li>Test ve ona bağlı bütün cevaplar, adlar ve mektuplar yayından {RETENTION_DAYS} gün sonra kendiliğinden silinir.</li>
          <li>Test sahibi testini daha önce silerse hepsi hemen silinir.</li>
          <li>Silinen veriler Cloudflare’in geri yükleme kayıtlarında kısa bir süre daha kalabilir.</li>
        </ul>

        <h2>Çerezler ve tarayıcı kayıtları</h2>
        <p>Yalnızca sitenin çalışması için zorunlu çerezler kullanılır: testi çözen tarayıcıyı tanıyan çerez (en çok 180 gün) ve test sahibinin yönetim oturumu (en çok 30 gün). Taslakların ve sıralamadaki adın, kolaylık olsun diye kendi tarayıcında tutulur.</p>

        <h2>Verini silmek ve hakların</h2>
        <ul>
          <li>Testi çözdüysen, aynı tarayıcıda sıralama sayfasının altındaki “Adımı ve mektubumu sil” düğmesini kullan.</li>
          <li>Testi hazırladıysan, yönetim sayfandaki “Testi sil” düğmesini kullan.</li>
        </ul>
        <p>KVKK’nın 11. maddesine göre verinin işlenip işlenmediğini öğrenme, bilgi isteme, düzeltme, silme, itiraz etme ve zararın giderilmesini isteme haklarına sahipsin. Bu istekler ve uygunsuz içerik bildirimleri için bize yaz: {contact}. Başvurun en geç 30 gün içinde yanıtlanır. Yanıt yetersiz kalırsa Kişisel Verileri Koruma Kurulu’na şikâyette bulunabilirsin.</p>
      </article>
    </Page>
  )
}

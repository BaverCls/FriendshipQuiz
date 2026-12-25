# Tasarım rehberi

Arkadaşlık Testi'nin görsel dili, bileşenleri ve davranış kuralları. Yeni ekran eklemeden önce bunu oku. Kaynak her zaman koddur: tokenlar `src/styles/tokens.css`, bileşenler `src/ui/`.

## Fikir

Ürünün her parçası postadan gelir. Yeni bir öğe gerektiğinde önce "bunun postadaki karşılığı ne?" diye sor.

| Üründeki karşılığı | Nesne | Bileşen |
| --- | --- | --- |
| Test sahibinin avatarı | Tırtıklı pul | `Stamp` |
| Puan | On dilimli posta damgası | `ScorePostmark` |
| Mektup | Astarı gönderene göre değişen zarf | `Envelope`, `envelopeStyle` |
| Katılımcı | Baş harfli mühür | `Seal` |
| Davet | Kartpostal | `InvitationCard` |
| Çıkmaz durumlar | Zarfa vurulmuş kaşe | `StateMessage` |
| İlerleme | On hücre | `.progress`, `.ticks` |

Akılda kalması gereken tek şey zarf ve damgadır. Çevresindeki her şey sakin kalır.

## Renk

| Token | Değer | Kullanım |
| --- | --- | --- |
| `--paper` | `#fffaf3` | Kart, mektup, form alanı |
| `--kagit` | `#fbefe6` | Zemin: hazırlama ve yönetim |
| `--pudra` | `#f3dcd7` | Zemin: karşılama, davet, oyun, sonuç |
| `--gul` | `#dfb1ad` | Zemin: mektup kutusu ve okuma |
| `--berry` | `#7c2142` | Ana eylem, seçim, damga |
| `--ink` / `--ink-soft` | `#3d2420` / `#6e4b45` | Metin / ikincil metin |
| `--rose`, `--peach`, `--lavender`, `--plum` | | Yalnızca pul, zarf ve mühürde |
| `--danger` | `#a3261f` | Yalnızca silme ve hata |

- Zemin rengi yer bildirir. `Page` bileşenine `ground` olarak verilir.
- Bir ekranda tek dolu bordo düğme bulunur.
- Kalp yalnızca altı puldan birinde vardır. Süs olarak kullanılmaz.
- Degrade ve parlak renk yok.

## Yazı

| Aile | Kullanım |
| --- | --- |
| Young Serif | Başlıklar, sorular, puan, test kodu |
| Hanken Grotesk | Arayüz, form, cevap seçenekleri |
| Literata | Mektup ve kişisel notların gövdesi |
| Mynerve | Yalnızca imza ve hitap. Uzun metinde asla |

Fontlar depoda tutulur (`src/assets/fonts`, OFL). Latin-ext alt kümesi ğ, ı, İ ve ş için gereklidir, silme.

## Biçim

- Kâğıt nesneler 4 px, kontroller 12 px köşe alır. Her şeyi kart yapma: listeler çizgiyle ayrılır.
- Boşluklar 4 px tabanlıdır (`--s1` ile `--s9`).
- Dokunma alanı en az 44 px, ana düğme 52 px.
- Kırılma noktası 60rem. Masaüstünde düzen değişir, mobil düzen büyütülmez.

## Hareket

Hareket yalnızca kullanıcının yaptığı şeyi anlatır.

| An | Süre |
| --- | --- |
| Mektup açılışı: mühür, kapak, kâğıt | yaklaşık 2 sn, dokununca atlanır |
| Puan damgası | 0,5 sn |
| Soru geçişi | 0,3 sn çıkış, 0,4 sn giriş |
| Mektup gönderme | yaklaşık 2 sn |

Okunmuş mektup animasyonsuz açılır. `prefers-reduced-motion` açıkken bütün sahneler atlanır.

## Dil

- "Quiz" değil "test". API hata metinleri de böyle.
- Düğme, yapacağı işi söyler: "Mektubu gönder", "Testi yayınla".
- Düşük puanda da kişi utandırılmaz. Sonuç metinleri test sahibinin ağzından yazılır (`resultMessage`).
- İsimlere ek getirirken `src/lib/turkish.ts` kullanılır: Elif’in, Uğur’u, Ayşe’ye.

## Kod düzeni

```
src/app/       yönlendirme, adresler, ayarlar
src/data/      ekranların kullandığı tek veri kapısı ve mock
src/ui/        tasarım sistemi
src/screens/   home, create, play, manage, preview
src/styles/    tokens, base, components, paper, screens
src/api.ts     gerçek HTTP istemcisi
```

Ekranlar `api.ts` dosyasını doğrudan çağırmaz, `src/data` üzerinden geçer. Mock, `typeof api` tipini uygular. API imzası değişirse mock derlenmez.

- Mock (geliştirmede varsayılan): `npm run dev:web`
- Gerçek Worker: `frontend/.env.local` içine `VITE_USE_MOCK=0`
- Ekran menüsü: `http://localhost:5173/onizleme`. Üretim derlemesine girmez, `VITE_ENABLE_PREVIEW=1` ile açılır.

Mock veriyi, cevapları ve yönetim anahtarını düz `localStorage` içinde tutar. Yalnızca gösterim içindir.

## Entegrasyon notları

1. **Turnstile** `src/ui/BotCheck.tsx` içindedir. Yayınlama ve kayıt sırasında yüklenir, yalnızca gerekirse görünür.
2. **Mektupta puan yok.** `Letter` tipi `score` taşımıyor. Arayüz alanı gelirse gösterir, gelmezse gizler.
3. **"Sen" işareti yerel.** Sıralama yanıtında `isMe` olmadığı için kişinin satırı tarayıcıda saklanan ad ve puanla bulunur. Aynı ad ve puan varsa ilk satır işaretlenir.
4. **Hatırlama seçimi yok.** Yönetim oturumu her zaman `remember: true` ile açılır (30 gün). Ortak bilgisayarlar için bir onay kutusu eklenebilir.
5. **Mock yalnızca geliştirmede varsayılandır.** Derleme Worker kullanır, `VITE_USE_MOCK=1` ile mock açılır.

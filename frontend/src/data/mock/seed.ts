import type { QuizDefinition } from '../../../../shared/contracts'
import type { MockLetter, MockParticipant, MockQuiz } from './store'

export const DEMO = {
  main: 'E7KMA4',
  fresh: 'BHR5N2',
  closed: 'KPL8Z3',
  secret: (code: string) => Array.from(code, char => char.charCodeAt(0).toString(16).padStart(2, '0')).join('').padEnd(64, 'a7'),
}

type Row = [text: string, correct: number, a: string, b: string, c: string, d: string]
const rows = (list: Row[]): QuizDefinition['questions'] =>
  list.map(([text, correctOption, ...options]) => ({ text, options, correctOption }))

const daysAgo = (days: number, hour = 20) => {
  const date = new Date()
  date.setDate(date.getDate() - days)
  date.setHours(hour, 24, 0, 0)
  return (date.getTime() > Date.now() ? new Date(Date.now() - 3_600_000) : date).toISOString()
}

const longLetter = `Elifciğim,

Bunu telefonda söylesem gülüp geçerdin, o yüzden buraya yazıyorum. Üniversitenin ilk haftasını hatırlıyor musun? Yurdun kantininde ikimiz de kimseyi tanımıyorduk ve sen gelip “Bu sandalye boş mu?” diye sormuştun. Boş olan sadece sandalye değildi aslında.

O günden beri çok şey değişti. Üç ev, iki şehir, sayısız taşınma kolisi. Ama ne zaman bir şey ters gitse aklıma ilk gelen kişi hep sensin. Çözüm bulduğun için değil, bazen hiç bulamıyorsun zaten. Yanımda oturup çayını içtiğin için.

Testte çocukken neyden korktuğunu bilemedim, buna biraz bozuldum. On yıllık arkadaşım gök gürültüsünden korkuyormuş ve ben bunu bir testten öğreniyorum. Bir dahaki fırtınada seni arayacağım, haberin olsun.

Bu yaz o ertelediğimiz yolculuğa çıkalım. Kaş olur, Datça olur, senin seçtiğin yer olsun. Ben araba kullanırım, sen müzik açarsın. Yalnız aynı şarkıyı dört kereden fazla çalmak yok, anlaşalım.

İyi ki o gün o sandalye boştu.`

type Guest = [name: string, score: number, days: number, letter?: string, read?: boolean]
const guests: Guest[] = [
  ['Zeynep', 90, 6, longLetter, true],
  ['Mert', 80, 0, 'Kahve sorusunu bilmesem ayıp olurdu zaten. Cumartesi görüşüyoruz, bu sefer hesap bende.'],
  ['Teyzen Nurhan', 80, 1, 'Canım benim,\n\nTelefonu Ece tuttu, soruları ben cevapladım. Mantı sorusunu düşünmedim bile.\n\nBayramda bekliyorum. Boş gelme demeyeceğim, ama saklama kaplarımı getir.'],
  ['Deniz', 70, 2, 'Seninle aynı masada çalışmak bu yılın en güzel tesadüfüydü. Sessiz günlerimi fark edip hiç sormadan çay getirdiğin için teşekkür ederim.'],
  ['Kaan', 60, 3],
  ['Ece', 60, 1, 'abla annem sarma yaptı\nsana da ayırdı\nama ben yedim', true],
  ['Burak Can Yıldırımoğlu', 50, 4],
  ['Selin', 40, 5, 'Daha yeni tanıştık sayılır, puanım da bunu söylüyor. Ama her cevapta seni biraz daha merak ettim.', true],
  ['Ozan', 30, 5],
]

function populate(list: Guest[]): { participants: MockParticipant[]; letters: MockLetter[] } {
  const participants: MockParticipant[] = []
  const letters: MockLetter[] = []
  list.forEach(([displayName, score, days, text, read], index) => {
    const id = `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`
    const at = daysAgo(days, 12 + index)
    participants.push({ id, browser: 'other', answers: [], score, completedAt: at, displayName, registeredAt: at, removedAt: null })
    if (text) letters.push({ id: id.replace('-4000-', '-4001-'), participantId: id, text, createdAt: at, readAt: read ? at : null })
  })
  return { participants, letters }
}

const everyday = rows([
  ['Bir süper gücüm olsa hangisini seçerdim?', 3, 'Uçmak', 'Görünmez olmak', 'Zamanı durdurmak', 'Zihin okumak'],
  ['Yolda en çok ne dinlerim?', 2, 'Türkçe pop', 'Rock', 'Rap', 'Podcast'],
  ['Yeni bir işe başlarken nasılım?', 2, 'Hemen atılırım', 'Önce uzun uzun araştırırım', 'Son güne bırakırım', 'Yanıma birini ararım'],
  ['İlk fırsatta hangi ülkeye giderim?', 1, 'Japonya', 'İtalya', 'İzlanda', 'Meksika'],
  ['Evden çıkarken en çok neyi unuturum?', 1, 'Anahtarı', 'Kulaklığı', 'Cüzdanı', 'Hiçbir şeyi'],
  ['Arkadaş grubunda hangi roldeyim?', 4, 'Planı yapan', 'Herkesi güldüren', 'Dert dinleyen', 'Son anda gelen'],
  ['Çocukken en sevdiğim oyun hangisiydi?', 3, 'Saklambaç', 'Misket', 'Yakar top', 'Evcilik'],
  ['En sevdiğim mevsim hangisi?', 3, 'İlkbahar', 'Yaz', 'Sonbahar', 'Kış'],
  ['Karaoke gecesinde ne yaparım?', 1, 'Mikrofonu bırakmam', 'Sadece alkışlarım', 'Düet için birini ararım', 'O gece hasta olurum'],
  ['Piyangodan para çıksa ilk ne yaparım?', 2, 'Ev alırım', 'Dünyayı gezerim', 'Aileme veririm', 'Kimseye söylemem'],
])

export function seedState(): Record<string, MockQuiz> {
  const quizzes: MockQuiz[] = [
    {
      code: DEMO.main, status: 'open', createdAt: daysAgo(7), secret: DEMO.secret(DEMO.main),
      creatorName: 'Elif', title: 'Beni ne kadar tanıyorsun?', avatar: 'cicek',
      welcomeMessage: 'On soru hazırladım. Bazıları kolay, bazılarını annem bile bilemedi. Çayını al, acele etme.',
      questions: rows([
        ['Hangi içecek beni en çok mutlu eder?', 1, 'Demli çay', 'Türk kahvesi', 'Soğuk kahve', 'Ev yapımı limonata'],
        ['Sabahları alarmı kaç kez ertelerim?', 3, 'Hiç ertelemem', 'Bir kez', 'Üç dört kez', 'Alarm kurmam'],
        ['Çocukluğumda en çok neyden korkardım?', 3, 'Karanlıktan', 'Köpeklerden', 'Gök gürültüsünden', 'İğneden'],
        ['Bana yapılacak en güzel sürpriz ne olurdu?', 3, 'Kalabalık bir parti', 'Habersiz bir yolculuk', 'El yazısı bir mektup', 'Baş başa bir akşam yemeği'],
        ['En sevdiğim ev yemeği hangisi?', 1, 'Mantı', 'Kuru fasulye ve pilav', 'Yaprak sarma', 'Karnıyarık'],
        ['Issız adaya tek bir şey götürsem ne olurdu?', 4, 'Kitap', 'Çakı', 'Gitar', 'Yastığım'],
        ['Üzgün olduğumda ilk ne yaparım?', 3, 'Yalnız kalırım', 'Birini ararım', 'Müzik açarım', 'Uyurum'],
        ['Çocukken ne olmak isterdim?', 1, 'Öğretmen', 'Astronot', 'Doktor', 'Futbolcu'],
        ['Bir buluşmaya genelde nasıl gelirim?', 3, 'On dakika erken', 'Tam vaktinde', 'Biraz geç', 'Çok geç, bin özürle'],
        ['Hayalimdeki ev nerede?', 1, 'Deniz kıyısında', 'Ormanın içinde', 'Şehrin tam ortasında', 'Bir dağ köyünde'],
      ]),
      ...populate(guests),
    },
    {
      code: DEMO.fresh, status: 'open', createdAt: daysAgo(0, 9), secret: DEMO.secret(DEMO.fresh),
      creatorName: 'Barış', title: 'Yıllardır arkadaşız, bakalım', avatar: 'bulut', welcomeMessage: null,
      questions: everyday,
      participants: [], letters: [],
    },
    {
      code: DEMO.closed, status: 'closed', createdAt: daysAgo(30), secret: DEMO.secret(DEMO.closed),
      creatorName: 'Defne', title: 'Doğum günü testi', avatar: 'ay', welcomeMessage: null,
      questions: everyday,
      ...populate([['İrem', 70, 28], ['Tuna', 40, 27]]),
    },
  ]
  return Object.fromEntries(quizzes.map(quiz => [quiz.code, quiz]))
}

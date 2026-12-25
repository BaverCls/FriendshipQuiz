import { copyText, canShare, nativeShare, whatsappUrl } from '../lib/share'
import { Button, ButtonLink } from './Button'
import { toast } from './toast'

async function copy (text: string, done: string) {
  const copied = await copyText(text)
  if (copied) toast(done)
  else toast('Kopyalanamadı. Metni seçip elle kopyala.', 'error')
  return copied
}

export function ShareBox({ code, url }: { code: string; url: string }) {
  const text = 'Beni ne kadar tanıyorsun? On soruluk testimi çöz:'
  return (
    <div className="sharebox">
      <div className="sharebox-code">
        <span>Test kodu</span>
        <strong aria-label={Array.from(code).join(' ')}>{code}</strong>
        <Button look="quiet" icon="copy" onClick={() => void copy(code, 'Kod kopyalandı')}>Kodu kopyala</Button>
      </div>
      <p className="sharebox-url">{url.replace(/^https?:\/\//, '')}</p>
      <div className="sharebox-actions">
        <Button icon="copy" onClick={() => void copy(url, 'Bağlantı kopyalandı')}>Bağlantıyı kopyala</Button>
        <ButtonLink look="secondary" external href={whatsappUrl(`${text} ${url}`)}>WhatsApp’ta gönder</ButtonLink>
        {canShare() && <Button look="secondary" onClick={() => void nativeShare({ text, url })}>Başka yerde paylaş</Button>}
      </div>
    </div>
  )
}

export function PrivateLink({ url, onCopied }: { url: string; onCopied?: () => void }) {
  return (
    <div className="private-link">
      <code>{url.replace(/^https?:\/\//, '')}</code>
      <Button look="secondary" icon="copy" onClick={() => void copy(url, 'Yönetim bağlantın kopyalandı').then(copied => { if (copied) onCopied?.() })}>Yönetim bağlantısını kopyala</Button>
    </div>
  )
}

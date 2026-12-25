export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Clipboard API is unavailable on plain-http LAN addresses, which is how phones open the dev server.
    const area = document.createElement('textarea')
    area.value = text
    area.style.cssText = 'position:fixed;opacity:0'
    const host = document.querySelector('dialog[open]') ?? document.body
    host.appendChild(area)
    area.select()
    const copied = document.execCommand('copy')
    area.remove()
    return copied
  }
}

export const canShare = () => typeof navigator.share === 'function'

export async function nativeShare(data: ShareData) {
  try { await navigator.share(data) } catch { /* closing the share sheet is not an error */ }
}

export const whatsappUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`

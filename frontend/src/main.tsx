import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { DEFAULT_PROJECT_NAME } from '../../shared/domain'
import { api } from './api'

const name = import.meta.env.VITE_PROJECT_NAME || DEFAULT_PROJECT_NAME
document.title = name

function App() {
  const [status, setStatus] = useState('')
  const [checking, setChecking] = useState(false)

  async function check() {
    setChecking(true)
    try {
      await api.health()
      setStatus('API bağlantısı hazır.')
    } catch {
      setStatus('API bağlantısı kurulamadı.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <main>
      <h1>{name}</h1>
      <button type="button" onClick={() => void check()} disabled={checking}>API bağlantısını denetle</button>
      <p role="status">{checking ? 'Bağlantı denetleniyor…' : status}</p>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)

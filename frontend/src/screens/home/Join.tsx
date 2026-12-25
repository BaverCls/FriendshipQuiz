import { useState } from 'react'
import type { FormEvent } from 'react'
import { codeSchema } from '../../../../shared/contracts'
import { homePath, publicPath } from '../../app/paths'
import { navigate } from '../../app/router'
import { api, toApiError } from '../../data'
import { Button } from '../../ui/Button'
import { BackLink, Page } from '../../ui/Page'
import { Stamp } from '../../ui/Stamp'

/** Accepts a bare code or a whole pasted link. */
function readCode(input: string) {
  const fromLink = /\/quiz\/([^/?#\s]+)/i.exec(input)?.[1]
  return (fromLink ?? input).replace(/[\s-]/g, '').toUpperCase().slice(0, 6)
}

export function Join() {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!codeSchema.safeParse(code).success) {
      setError(code.length < 6 ? 'Kod altı karakter olmalı.' : 'Bu kodda kullanılmayan bir karakter var. I, O, 0 ve 1 kodlarda yer almaz.')
      return
    }
    setBusy(true)
    try {
      await api.quiz(code)
      navigate(publicPath(code))
    } catch (cause) {
      const problem = toApiError(cause)
      setError(problem.code === 'NOT_FOUND' ? 'Bu kodla bir test bulamadık. Kodu arkadaşınla karşılaştır.' : problem.message)
      setBusy(false)
    }
  }

  return (
    <Page title="Kod ile katıl" nav={<BackLink href={homePath}>Ana sayfa</BackLink>}>
      <form className="join" onSubmit={submit} noValidate>
        <div className="join-card">
          <Stamp avatar="bulut" className="join-stamp" />
          <h1><label htmlFor="code">Kodun nedir?</label></h1>
          <p>Arkadaşının gönderdiği altı karakteri yaz. Bağlantıyı yapıştırsan da olur.</p>
          <input id="code" className="code-input" value={code} placeholder="E7KMA4" autoComplete="off" autoCapitalize="characters" spellCheck={false}
            enterKeyHint="go" aria-invalid={Boolean(error)} aria-describedby="code-error"
            onChange={event => { setCode(readCode(event.target.value)); setError('') }} />
          <p id="code-error" className="field-error" role="alert">{error}</p>
          <Button type="submit" wide busy={busy}>{busy ? 'Aranıyor' : 'Teste git'}</Button>
        </div>
      </form>
    </Page>
  )
}

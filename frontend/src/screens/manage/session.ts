import { currentHash, replaceUrl } from '../../app/router'
import { api } from '../../data'
import type { ManagementSession } from '../../../../shared/contracts'

const pending = new Map<string, Promise<ManagementSession>>()

/** Strips the secret from the address bar first, then trades it for a session cookie. */
export async function claimSecret(code: string) {
  const secret = new URLSearchParams(currentHash().slice(1)).get('secret')
  if (secret) {
    replaceUrl(`/yonet/${code}`)
    pending.set(code, api.exchangeOwnerSecret(code, { secret, remember: true }).finally(() => pending.delete(code)))
  }
  await pending.get(code)
}

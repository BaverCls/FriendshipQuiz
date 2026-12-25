// Stops a deploy that would go live with placeholders, test keys or the in-browser mock.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'

const path = relative => fileURLToPath(new URL(relative, import.meta.url))
const env = loadEnv('production', path('../frontend'), 'VITE_')
const production = readFileSync(path('../backend/wrangler.jsonc'), 'utf8').split('"production": {')[1] ?? ''
const problems = []
const require = (ok, message) => { if (!ok) problems.push(message) }

require(!production.includes('00000000-0000-0000-0000-000000000000'), 'backend/wrangler.jsonc: env.production database_id gerçek D1 kimliği olmalı.')
require(!/SUBDOMAIN|example\.com/.test(production), 'backend/wrangler.jsonc: env.production APP_ORIGIN gerçek site adresi olmalı.')
require(env.VITE_TURNSTILE_SITE_KEY, 'frontend/.env.production: VITE_TURNSTILE_SITE_KEY eksik.')
require(!/^[123]x0/.test(env.VITE_TURNSTILE_SITE_KEY ?? ''), 'VITE_TURNSTILE_SITE_KEY bir test anahtarı.')
require(env.VITE_CONTROLLER_NAME, 'frontend/.env.production: VITE_CONTROLLER_NAME eksik (KVKK veri sorumlusu).')
require(env.VITE_CONTACT_EMAIL, 'frontend/.env.production: VITE_CONTACT_EMAIL eksik (KVKK başvuru adresi).')
require(env.VITE_USE_MOCK !== '1', 'VITE_USE_MOCK=1 canlıda kullanılamaz.')
require(env.VITE_ENABLE_PREVIEW !== '1' && env.VITE_PREVIEW_FILE !== '1', 'Önizleme menüsü canlıda açık olamaz.')
require(!env.VITE_API_ORIGIN, 'VITE_API_ORIGIN boş olmalı: arayüz ve API aynı adreste.')

if (problems.length) {
  console.error('Yayın durduruldu:\n' + problems.map(problem => '- ' + problem).join('\n'))
  process.exit(1)
}
console.log('Yayın ayarları tamam.')

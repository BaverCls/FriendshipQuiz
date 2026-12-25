export type Bindings = {
  DB: D1Database
  APP_ORIGIN: string
  APP_MODE: 'local' | 'production'
  TURNSTILE_MODE: 'bypass' | 'required'
  TURNSTILE_SECRET?: string
  BROWSER_SESSION_SECRET?: string
  TRAFFIC_LIMIT?: RateLimit
  WRITE_LIMIT?: RateLimit
}

export type WorkerEnv = { Bindings: Bindings }

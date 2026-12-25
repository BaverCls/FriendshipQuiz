/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_PROJECT_NAME?: string
  /** 1 uses the in-browser mock, 0 the Worker. Unset: mock in dev, Worker in builds. */
  readonly VITE_USE_MOCK?: string
  /** Used only by the single-file review build. */
  readonly VITE_PREVIEW_FILE?: string
  readonly VITE_API_ORIGIN?: string
  readonly VITE_TURNSTILE_SITE_KEY?: string
  readonly VITE_CONTROLLER_NAME?: string
  readonly VITE_CONTACT_EMAIL?: string
  /** Set to 1 to keep the review menu in a production build. */
  readonly VITE_ENABLE_PREVIEW?: string
}

/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_PROJECT_NAME?: string
  /** 0 uses the Worker, anything else the in-browser mock. */
  readonly VITE_USE_MOCK?: string
  /** Used only by the single-file review build. */
  readonly VITE_PREVIEW_FILE?: string
  readonly VITE_API_ORIGIN?: string
  /** Set to 1 to keep the review menu in a production build. */
  readonly VITE_ENABLE_PREVIEW?: string
}

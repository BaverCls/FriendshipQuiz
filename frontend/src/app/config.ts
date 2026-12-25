import { DEFAULT_PROJECT_NAME } from '../../../shared/domain'

export const PROJECT_NAME = import.meta.env.VITE_PROJECT_NAME || DEFAULT_PROJECT_NAME
export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''
/** The data controller named in the privacy notice. */
export const CONTROLLER_NAME = import.meta.env.VITE_CONTROLLER_NAME || ''
export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || ''
export const APP_ORIGIN = import.meta.env.VITE_PREVIEW_FILE === '1' ? 'https://quiz.example.com' : location.origin

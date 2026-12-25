import { DEFAULT_PROJECT_NAME } from '../../../shared/domain'

export const PROJECT_NAME = import.meta.env.VITE_PROJECT_NAME || DEFAULT_PROJECT_NAME
export const APP_ORIGIN = import.meta.env.VITE_PREVIEW_FILE === '1' ? 'https://quiz.example.com' : location.origin

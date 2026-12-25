/** Every URL in the app, in one place. */
export const publicPath = (code: string) => `/quiz/${code}`
export const playPath = (code: string) => `/quiz/${code}/sorular`
export const resultPath = (code: string) => `/quiz/${code}/sonuc`
export const writePath = (code: string) => `/quiz/${code}/mektup`
export const leaderboardPath = (code: string) => `/quiz/${code}/siralama`
/** The secret travels in the fragment, so it never reaches a server log or a Referer header. */
export const managementPath = (code: string, secret?: string) => `/yonet/${code}${secret ? `#secret=${secret}` : ''}`
export const editPath = (code: string) => `/yonet/${code}/duzenle`
export const lettersPath = (code: string) => `/yonet/${code}/mektuplar`
export const letterPath = (code: string, id: string) => `/yonet/${code}/mektuplar/${id}`
export const homePath = '/'
export const joinPath = '/katil'
export const createPath = '/hazirla'
export const questionsPath = '/hazirla/sorular'
export const sharePath = '/hazirla/paylas'
export const privacyPath = '/gizlilik'
export const demoPath = '/onizleme'

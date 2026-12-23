export const authPages = [
  'auth-login',
  'auth-register',
  'auth-confirm',
  'auth-forgot',
  'auth-reset',
] as const

export type AuthPageName = (typeof authPages)[number]

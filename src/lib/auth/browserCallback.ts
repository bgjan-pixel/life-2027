import { callbackAttempt, cleanAuthCallbackUrl } from './authCallback'

export function takeCallback() {
  const url = window.location.href
  const attempt = callbackAttempt(url)
  if (attempt.clean) history.replaceState(null, '', cleanAuthCallbackUrl(url))
  return attempt
}

export const initialCallback = takeCallback()

export function authErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const message = error.message.toLowerCase()
    if (message.includes('invalid login credentials')) {
      return 'E-Mail-Adresse oder Passwort sind nicht korrekt.'
    }
    if (message.includes('email not confirmed')) {
      return 'Bitte bestätige zuerst deine E-Mail-Adresse.'
    }
    if (message.includes('user already registered')) {
      return 'Für diese E-Mail-Adresse existiert bereits ein Konto.'
    }
    if (message.includes('rate limit')) {
      return 'Zu viele Versuche. Bitte warte kurz und versuche es erneut.'
    }
    if (message.includes('password')) {
      return 'Das Passwort konnte nicht verarbeitet werden.'
    }
    if (error.name === 'TimeoutError') {
      return 'Zeitüberschreitung. Bitte prüfe den aktuellen Stand vor einem erneuten Versuch.'
    }
  }
  return 'Die Anfrage konnte nicht verarbeitet werden.'
}

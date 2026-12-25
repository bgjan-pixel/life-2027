import type { Prefs } from './personal'
export interface NotificationChannel {
  request: () => Promise<boolean>
  signal: (prefs: Pick<Prefs, 'browser' | 'sound'>, count: number) => void
}
export const browserChannel: NotificationChannel = {
  async request() {
    try {
      return (
        typeof Notification !== 'undefined' &&
        (await Notification.requestPermission()) === 'granted'
      )
    } catch {
      return false
    }
  },
  signal,
}
let audio: AudioContext | undefined
export function prepareAudio() {
  try {
    audio ??= new AudioContext()
    void audio.resume().catch(() => {})
  } catch {
    /* Audio ist optional. */
  }
}
function signal(p: Pick<Prefs, 'browser' | 'sound'>, count: number) {
  if (
    p.browser &&
    typeof Notification !== 'undefined' &&
    Notification.permission === 'granted'
  ) {
    try {
      new Notification('life.2027', {
        body:
          count === 1
            ? 'Eine Erinnerung ist fällig.'
            : count + ' Erinnerungen sind fällig.',
        tag: 'life-reminders',
        silent: true,
      })
    } catch {
      /* Der Eintrag bleibt in der App. */
    }
  }
  if (p.sound && audio?.state === 'running') {
    const tone = audio.createOscillator(),
      gain = audio.createGain()
    gain.gain.value = 0.04
    tone.connect(gain).connect(audio.destination)
    tone.start()
    tone.stop(audio.currentTime + 0.18)
  }
}

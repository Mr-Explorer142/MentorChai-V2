/**
 * Notification sound: plays the bundled ding at
 * `public/sounds/notification.mp3` ("Clear Bell Ding" from
 * DailySounds.org — free for personal and commercial use, credit
 * optional: https://dailysounds.org/sounds/6142). Replace that file
 * with any other mp3 to change the sound; no code change needed.
 *
 * Browsers block audio before the user has interacted with the page,
 * so the element is primed on the first pointer/key interaction (see
 * `unlockNotificationSound` in providers). If the file fails to load
 * or playback is blocked, a louder WebAudio two-tone beep is the
 * fallback; callers also show a visual toast + badge either way.
 */

const SOUND_URL = "/sounds/notification.mp3"

let audio: HTMLAudioElement | null = null
let audioContext: AudioContext | null = null
let unlocked = false

function getAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") {
    return null
  }
  audio ??= new Audio(SOUND_URL)
  audio.preload = "auto"
  return audio
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null
  }
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) {
    return null
  }
  audioContext ??= new Ctor()
  return audioContext
}

/** Prime the audio element + resume the AudioContext after a gesture. */
export function unlockNotificationSound(): void {
  if (!unlocked) {
    unlocked = true
    const element = getAudio()
    if (element) {
      element.volume = 0
      void element
        .play()
        .then(() => {
          element.pause()
          element.currentTime = 0
          element.volume = 1
        })
        .catch(() => {
          element.volume = 1
        })
    }
  }
  const ctx = getAudioContext()
  if (ctx?.state === "suspended") {
    void ctx.resume().catch(() => undefined)
  }
}

function playFallbackBeep(): boolean {
  const ctx = getAudioContext()
  if (!ctx || ctx.state !== "running") {
    return false
  }
  try {
    const now = ctx.currentTime
    for (const [offset, frequency] of [
      [0, 880],
      [0.14, 1174.66],
    ] as const) {
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.type = "sine"
      oscillator.frequency.value = frequency
      gain.gain.setValueAtTime(0.0001, now + offset)
      gain.gain.exponentialRampToValueAtTime(0.35, now + offset + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.3)
      oscillator.connect(gain).connect(ctx.destination)
      oscillator.start(now + offset)
      oscillator.stop(now + offset + 0.35)
    }
    return true
  } catch {
    return false
  }
}

/** Play the notification ding. Returns false when blocked/unavailable. */
export function playNotificationSound(): boolean {
  const element = getAudio()
  if (element) {
    element.volume = 1
    element.currentTime = 0
    void element.play().catch(() => {
      playFallbackBeep()
    })
    return true
  }
  return playFallbackBeep()
}

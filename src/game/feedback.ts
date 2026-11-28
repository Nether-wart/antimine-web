let audioContext: AudioContext | null = null
let musicTimer: number | null = null
let musicStep = 0

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioContext) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    audioContext = new Ctor()
  }
  if (audioContext.state === 'suspended') {
    void audioContext.resume()
  }
  return audioContext
}

export function unlockAudio() {
  context()
}

function tone(frequency: number, duration: number, type: OscillatorType, volume: number, delay = 0) {
  const ctx = context()
  if (!ctx) return
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + delay)
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), ctx.currentTime + delay + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(ctx.currentTime + delay)
  oscillator.stop(ctx.currentTime + delay + duration + 0.02)
}

export type SoundKind = 'open' | 'flag' | 'chord' | 'mine' | 'win' | 'lose' | 'hint' | 'click'

export function playSound(kind: SoundKind, enabled: boolean) {
  if (!enabled) return
  switch (kind) {
    case 'open':
      tone(440, 0.06, 'sine', 0.05)
      break
    case 'flag':
      tone(660, 0.05, 'square', 0.035)
      break
    case 'chord':
      tone(520, 0.07, 'triangle', 0.04)
      tone(660, 0.06, 'triangle', 0.03, 0.04)
      break
    case 'mine':
      tone(110, 0.35, 'sawtooth', 0.12)
      tone(70, 0.45, 'square', 0.08, 0.04)
      break
    case 'win':
      tone(523.25, 0.15, 'triangle', 0.08)
      tone(659.25, 0.15, 'triangle', 0.08, 0.13)
      tone(783.99, 0.25, 'triangle', 0.09, 0.26)
      tone(1046.5, 0.35, 'triangle', 0.08, 0.39)
      break
    case 'lose':
      tone(392, 0.2, 'sawtooth', 0.06)
      tone(311, 0.25, 'sawtooth', 0.06, 0.18)
      tone(196, 0.4, 'sawtooth', 0.06, 0.36)
      break
    case 'hint':
      tone(880, 0.12, 'sine', 0.05)
      tone(1174.66, 0.15, 'sine', 0.04, 0.1)
      break
    case 'click':
      tone(300, 0.03, 'sine', 0.025)
      break
  }
}

export function vibrate(enabled: boolean, level: number, pattern: number | number[] = 18) {
  if (!enabled) return
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
  const strength = Math.max(0.15, Math.min(1, level / 100))
  if (Array.isArray(pattern)) {
    navigator.vibrate(pattern.map((delay) => Math.max(8, Math.round(delay * strength))))
  } else {
    navigator.vibrate(Math.max(8, Math.round(pattern * strength)))
  }
}

const melody = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 349.23, 246.94, 293.66, 392.0, 293.66, 220.0, 261.63, 329.63, 392.0]

export function startMusic(enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return
  if (musicTimer !== null) return
  const ctx = context()
  if (!ctx) return
  const playStep = () => {
    if (document.hidden) return
    const note = melody[musicStep % melody.length]
    musicStep += 1
    tone(note, 0.55, 'sine', 0.012)
    tone(note / 2, 0.8, 'sine', 0.008)
  }
  playStep()
  musicTimer = window.setInterval(playStep, 620)
}

export function stopMusic() {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer)
    musicTimer = null
  }
}

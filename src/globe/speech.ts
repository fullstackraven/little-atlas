// Stable numeric feature IDs are shared with regions.bin. Translated display
// names must never change the lookup paths.
export const recordings = [
  'continents/africa.mp3',
  'continents/europe.mp3',
  'continents/asia.mp3',
  'continents/north-america.mp3',
  'continents/south-america.mp3',
  'continents/australia.mp3',
  'continents/antarctica.mp3',
  'oceans/atlantic-ocean.mp3',
  'oceans/indian-ocean.mp3',
  'oceans/pacific-ocean.mp3',
  'oceans/southern-ocean.mp3',
  'oceans/arctic-ocean.mp3',
  'poles/north-pole.mp3',
  'poles/south-pole.mp3',
] as const

export function preferredVoice(voices: SpeechSynthesisVoice[]) {
  let best: SpeechSynthesisVoice | undefined
  let highest = -1
  for (const voice of voices) {
    // Never opt in to a server-backed synthesizer.
    if (!voice.localService || !/^en([-_]|$)/i.test(voice.lang)) continue
    const quality = /premium|enhanced|natural|neural/i.test(voice.name) ? 4 : 0
    const score =
      quality +
      (/^en[-_]US$/i.test(voice.lang) ? 6 : 0) +
      (voice.default ? 1 : 0)
    if (score > highest) {
      highest = score
      best = voice
    }
  }
  return best
}

export class Narrator {
  private context?: AudioContext
  private active?: AudioBufferSourceNode
  private generation = 0
  private voice?: SpeechSynthesisVoice
  private synth?: SpeechSynthesis
  private waiting?: ReturnType<typeof setTimeout>
  private update = () => {
    this.voice = preferredVoice(this.synth?.getVoices() ?? [])
  }

  // Unlock audio within the gesture. Selection still waits for double-tap
  // discrimination, and no sound is emitted by this method.
  prepare() {
    try {
      this.context ??= new AudioContext()
      if (this.context.state === 'suspended')
        void this.context.resume().catch(() => {})
    } catch {
      /* Native speech can still be available. */
    }
    try {
      if (!this.synth && window.speechSynthesis) {
        this.synth = window.speechSynthesis
        this.update()
        this.synth.addEventListener('voiceschanged', this.update)
      }
    } catch {
      /* Prerecorded playback doesn't depend on speech synthesis. */
    }
  }

  stop() {
    this.generation++
    clearTimeout(this.waiting)
    this.active?.stop()
    this.active = undefined
    this.synth?.cancel()
  }

  private fallback(name: string, token: number) {
    const speak = () => {
      if (token !== this.generation || !this.synth || !this.voice) return
      try {
        const phrase = new SpeechSynthesisUtterance(name)
        phrase.voice = this.voice
        phrase.lang = this.voice.lang
        phrase.rate = 0.93
        phrase.pitch = phrase.volume = 1
        this.synth.speak(phrase)
      } catch {
        /* Labels remain available without audio. */
      }
    }
    if (this.voice) speak()
    else this.waiting = setTimeout(speak, 500)
  }

  read(lines: string[], done: (ok: boolean) => void) {
    this.stop()
    this.prepare()
    const token = this.generation
    let index = 0
    const next = () => {
      if (this.generation !== token) return
      if (index >= lines.length) return done(true)
      if (!this.voice || !this.synth) return done(false)
      try {
        const phrase = new SpeechSynthesisUtterance(lines[index++])
        phrase.voice = this.voice
        phrase.lang = this.voice.lang
        phrase.rate = 0.93
        phrase.onend = next
        phrase.onerror = () => {
          if (token === this.generation) done(false)
        }
        this.synth.speak(phrase)
      } catch {
        done(false)
      }
    }
    if (this.voice) next()
    else this.waiting = setTimeout(next, 800)
  }

  async play(id: number | string, name: string, base: string) {
    this.stop()
    const token = this.generation
    const ctx = this.context
    try {
      if (typeof id === 'string' || !ctx || ctx.state !== 'running')
        return this.fallback(name, token)
      const response = await fetch(base + 'audio/geography/' + recordings[id])
      if (!response.ok) return this.fallback(name, token)
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
      if (token !== this.generation) return
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(ctx.destination)
      source.onended = () => {
        if (this.active === source) this.active = undefined
      }
      source.start()
      this.active = source
    } catch {
      if (token === this.generation) this.fallback(name, token)
    }
  }
  dispose() {
    this.stop()
    this.synth?.removeEventListener('voiceschanged', this.update)
    this.synth = undefined
    void this.context?.close()
    this.context = undefined
  }
}

import manifest from '../narration/manifest.json' with { type: 'json' }
import { defaults, type Preferences } from '../preferences.ts'

const registry: Record<string, string | string[]> = manifest
export function clipPath(id: string, units: Preferences['units']) {
  const entry = registry[id]
  const hash = Array.isArray(entry) ? entry[units === 'metric' ? 1 : 0] : entry
  return hash ? 'narration/' + hash + '.mp3' : undefined
}

const rates = { slow: 0.92, normal: 1, fast: 1.09 }
type Status = 'idle' | 'loading' | 'playing' | 'paused' | 'done' | 'unavailable'
type Snapshot = { id: string; status: Status; enabled: boolean }

// A single transport owner. Short clips use the gesture-activated context
// because tap recognition finishes after the double-tap window. Explicit
// passages use native media playback to keep pitch stable at different speeds.
export class Narrator {
  private readonly base: string
  constructor(base = '') {
    this.base = base
  }
  private context?: AudioContext
  private source?: AudioBufferSourceNode
  private audio?: HTMLAudioElement
  private request?: AbortController
  private version = 0
  private prefs = defaults
  private listeners = new Set<() => void>()
  private state: Snapshot = { id: '', status: 'idle', enabled: true }
  snapshot = () => this.state
  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }
  private publish(status: Status, id = this.state.id) {
    this.state = { status, id, enabled: this.prefs.narration }
    this.listeners.forEach((fn) => fn())
  }
  configure(prefs: Preferences) {
    const old = this.prefs
    this.prefs = prefs
    if (
      old.units !== prefs.units ||
      old.narration !== prefs.narration ||
      ((!prefs.speak || prefs.mode === 'off') && (this.request || this.source))
    )
      this.stop()
    if (this.audio) {
      this.audio.defaultPlaybackRate = rates[prefs.speed]
      this.audio.playbackRate = rates[prefs.speed]
    }
    if (this.source) this.source.playbackRate.value = rates[prefs.speed]
  }
  prepare() {
    if (!this.prefs.narration || !this.prefs.speak || this.prefs.mode === 'off')
      return
    try {
      this.context ??= new AudioContext()
      if (this.context.state !== 'running')
        void this.context.resume().catch(() => {})
    } catch {
      /* Continue to show the written label. */
    }
  }
  private release() {
    this.version++
    this.request?.abort()
    this.request = undefined
    if (this.source) {
      this.source.onended = null
      if (this.source.buffer) this.source.stop()
      this.source.disconnect()
      this.source = undefined
    }
    if (this.audio) {
      const audio = this.audio
      this.audio = undefined
      audio.onended = audio.onerror = audio.onplaying = audio.onpause = null
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
  }
  stop(id?: string) {
    if (id !== undefined && this.state.id !== id) return
    this.release()
    this.publish('idle', '')
  }
  private finish(version: number, result: 'done' | 'unavailable') {
    if (version !== this.version) return
    this.release()
    this.publish(result)
  }
  private begin(id: string) {
    this.release()
    const path = clipPath(id, this.prefs.units)
    this.publish(path ? 'loading' : 'unavailable', id)
    return path ? this.base + path : undefined
  }
  async identify(id: string) {
    if (!this.prefs.narration || !this.prefs.speak || this.prefs.mode === 'off')
      return
    const url = this.begin(id)
    if (!url) return
    const version = this.version
    try {
      this.prepare()
      const ctx = this.context
      if (!ctx) return this.finish(version, 'unavailable')
      const request = (this.request = new AbortController())
      const response = await fetch(url, { signal: request.signal })
      if (!response.ok) throw Error('Missing identification clip')
      const data = await response.arrayBuffer()
      if (version !== this.version) return
      const buffer = await ctx.decodeAudioData(data)
      if (version !== this.version) return
      if (ctx.state !== 'running') return this.finish(version, 'unavailable')
      const source = (this.source = ctx.createBufferSource())
      source.buffer = buffer
      source.playbackRate.value = rates[this.prefs.speed]
      source.connect(ctx.destination)
      source.onended = () => this.finish(version, 'done')
      source.start()
      this.publish('playing')
    } catch {
      this.finish(version, 'unavailable')
    }
  }
  read(id: string, following: readonly string[] = []) {
    if (!this.prefs.narration) return
    const url = this.begin(id)
    if (!url) return
    const version = this.version
    try {
      const audio = (this.audio = new Audio(url))
      audio.preservesPitch = true
      audio.defaultPlaybackRate = rates[this.prefs.speed]
      audio.playbackRate = rates[this.prefs.speed]
      let index = 0
      audio.onended = () => {
        if (version !== this.version) return
        if (index === following.length) return this.finish(version, 'done')
        const next = clipPath(following[index++], this.prefs.units)
        if (!next) return this.finish(version, 'unavailable')
        // Keep the same gesture-authorized media element for the entire reading.
        audio.src = this.base + next
        audio.playbackRate = rates[this.prefs.speed]
        this.resume()
      }
      audio.onerror = () => this.finish(version, 'unavailable')
      audio.onplaying = () => {
        if (version === this.version && !audio.paused) this.publish('playing')
      }
      audio.onpause = () => {
        if (version === this.version && audio.paused && !audio.ended)
          this.publish('paused')
      }
      this.resume()
    } catch {
      this.finish(version, 'unavailable')
    }
  }
  resume() {
    const audio = this.audio
    if (!audio) return
    const version = this.version
    this.publish('loading')
    void audio.play().catch(() => this.finish(version, 'unavailable'))
  }
  pause() {
    if (!this.audio) return
    this.audio.pause()
    this.publish('paused')
  }
  dispose() {
    this.stop()
    void this.context?.close()
    this.context = undefined
    this.listeners.clear()
  }
}

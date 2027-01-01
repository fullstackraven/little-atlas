import config from '../content/configuration.json' with { type: 'json' }
import { toolIds, type Tool } from './globe/overlays.ts'
import { styleFor, type StyleId } from './globe/styles.ts'
import type { Units } from './units'
export type Mode = 'always' | 'tap' | 'off'
export const defaults = {
  hideCraftWelcome: false,
  discoverRows: config.discoverRows as 1 | 2,
  units: config.units as Units,
  overlay: 'none' as Tool,
  showOverlays: true,
  mode: 'tap' as Mode,
  narration: true,
  speed: config.speed as 'slow' | 'normal' | 'fast',
  speak: true,
  compass: true,
  liveCompass: null as boolean | null,
  style: config.style as StyleId,
  outlines: false,
  auto: false,
  reduced: null as boolean | null,
}
export type Preferences = typeof defaults
export const key = 'little-atlas.v3'
export function read(): Preferences {
  const prefs = { ...defaults }
  try {
    const data = JSON.parse(
      localStorage.getItem(key) ??
        localStorage.getItem('little-atlas.v2') ??
        localStorage.getItem('little-atlas.v1') ??
        '{}',
    )
    if (['slow', 'normal', 'fast'].includes(data?.speed))
      prefs.speed = data.speed
    if (data?.discoverRows === 1 || data?.discoverRows === 2)
      prefs.discoverRows = data.discoverRows
    if (data?.units === 'metric' || data?.units === 'us')
      prefs.units = data.units
    if (data?.showOverlays === false) prefs.showOverlays = false
    else if (toolIds.includes(data?.overlay)) prefs.overlay = data.overlay
    if (data?.style !== undefined) prefs.style = styleFor(data.style).id
    else if (typeof data?.terrain === 'boolean')
      prefs.style = data.terrain ? 'physical' : 'basic'
    if (['always', 'tap', 'off'].includes(data?.mode)) prefs.mode = data.mode
    else if (typeof data?.labels === 'boolean')
      prefs.mode = data.labels ? 'always' : 'off'
    for (const k of [
      'hideCraftWelcome',
      'narration',
      'speak',
      'compass',
      'liveCompass',
      'outlines',
      'auto',
      'reduced',
    ] as const) {
      if (typeof data?.[k] === 'boolean') prefs[k] = data[k]
    }
  } catch {
    /* Private browsing or corrupt data */
  }
  return prefs
}
export function save(prefs: Preferences) {
  try {
    localStorage.setItem(key, JSON.stringify(prefs))
  } catch {
    /* Session only */
  }
}

// Every previous release saved preferences on mount, even without a visit
// to Settings. A first visit now waits for acknowledgement before mounting.
export function knownReader() {
  try {
    return [key, 'little-atlas.v2', 'little-atlas.v1'].some(
      (k) => localStorage.getItem(k) != null,
    )
  } catch {
    return false
  }
}

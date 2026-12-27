export type Mode = 'always' | 'tap' | 'off'
export const defaults = {
  mode: 'tap' as Mode,
  speak: true,
  compass: true,
  terrain: false,
  outlines: false,
  auto: false,
  reduced: null as boolean | null,
}
export type Preferences = typeof defaults
export const key = 'little-atlas.v2'
export function read(): Preferences {
  const prefs = { ...defaults }
  try {
    const data = JSON.parse(
      localStorage.getItem(key) ??
        localStorage.getItem('little-atlas.v1') ??
        '{}',
    )
    if (['always', 'tap', 'off'].includes(data?.mode)) prefs.mode = data.mode
    else if (typeof data?.labels === 'boolean')
      prefs.mode = data.labels ? 'always' : 'off'
    for (const k of [
      'speak',
      'compass',
      'terrain',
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

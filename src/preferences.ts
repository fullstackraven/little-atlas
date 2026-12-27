export const defaults = {
  labels: true,
  compass: false,
  terrain: false,
  outlines: false,
  auto: false,
  reduced: null as boolean | null,
}
export type Preferences = typeof defaults
export const key = 'little-atlas.v1'
export function read(): Preferences {
  const prefs = { ...defaults }
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}')
    for (const k of Object.keys(defaults) as (keyof Preferences)[]) {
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
    /* Keep session settings */
  }
}

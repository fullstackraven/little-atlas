import type { Vector3 } from 'three'
import type { Preferences } from '../preferences'

// Order shared with scripts/regions.py and the automatic label anchors.
export const names = [
  'Africa',
  'Europe',
  'Asia',
  'North America',
  'South America',
  'Australia',
  'Antarctica',
  'Atlantic Ocean',
  'Indian Ocean',
  'Pacific Ocean',
  'Southern Ocean',
  'Arctic Ocean',
  'North Pole',
  'South Pole',
] as const
export function identify(data: DataView, lat: number, lon: number) {
  if (Math.abs(lat) >= 86) return lat > 0 ? 12 : 13
  const eastFromSeam = (((lon + 180) % 360) + 360) % 360
  const x = Math.floor((eastFromSeam * 4096) / 360)
  const y = Math.floor(((90 - lat) * 2048) / 180)
  let lo = data.getUint32(y * 4, true),
    hi = data.getUint32(y * 4 + 4, true)
  // The 2049 row offsets include the end of the last row.
  const run = (i: number) => data.getUint16(2049 * 4 + i * 2, true)
  while (lo + 1 < hi) {
    const mid = (lo + hi) >>> 1
    if (run(mid) >> 4 <= x) lo = mid
    else hi = mid
  }
  return run(lo) & 15
}
export type Revealed = Map<number, Vector3>
export function select(
  previous: Revealed,
  id: number,
  point: Vector3,
  { mode, speak }: Preferences,
  name: string = names[id],
) {
  const next: Revealed = mode === 'tap' ? new Map(previous) : new Map()
  const removing = next.delete(id)
  if (mode === 'tap' && !removing) next.set(id, point)
  return {
    next,
    announce: speak && mode !== 'off' && !removing ? name : null,
  }
}

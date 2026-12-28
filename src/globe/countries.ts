import catalog from './countries.json' with { type: 'json' }
import { identify, type Revealed } from './regions.ts'
import type { StyleId } from './styles.ts'

export { catalog }
// Polygons are split at the date line by Natural Earth. Only run the
// even-odd test (including holes) on rings whose polygon contains the tap.
export function countryAt(data: DataView, lat: number, lon: number) {
  const x = (((((lon + 180) % 360) + 360) % 360) - 180) * 10000,
    y = lat * 10000
  for (let start = 0; start < data.byteLength;) {
    const end = data.getUint32(start, true)
    if (end <= start || end > data.byteLength) return
    if (
      x >= data.getFloat32(start + 8, true) * 10000 &&
      x <= data.getFloat32(start + 16, true) * 10000 &&
      y >= data.getFloat32(start + 12, true) * 10000 &&
      y <= data.getFloat32(start + 20, true) * 10000
    ) {
      let inside = false
      for (let cursor = start + 24; cursor < end;) {
        const count = data.getUint32(cursor, true)
        cursor += 4
        const limit = cursor + count * 8
        let ax = data.getInt32(limit - 8, true),
          ay = data.getInt32(limit - 4, true)
        for (; cursor < limit; cursor += 8) {
          const bx = data.getInt32(cursor, true),
            by = data.getInt32(cursor + 4, true)
          if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay))
            inside = !inside
          ax = bx
          ay = by
        }
      }
      if (inside) return data.getUint32(start + 4, true)
    }
    start = end
  }
}
export function featureAt(
  style: StyleId,
  regions: DataView | undefined,
  polygons: DataView | undefined,
  lat: number,
  lon: number,
) {
  return style === 'countries'
    ? polygons && countryAt(polygons, lat, lon)
    : regions && identify(regions, lat, lon)
}
export function selections() {
  return { world: new Map() as Revealed, countries: new Map() as Revealed }
}
export const groupFor = (style: StyleId) =>
  style === 'countries' ? 'countries' : 'world'

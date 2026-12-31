import type { Entry } from './knowledge.ts'
import { places } from './destinations.ts'
import type { Trip } from './topics.ts'
import { concepts } from './concepts.ts'

export type Context =
  'Continent' | 'Ocean' | 'Geographic pole' | 'land' | 'halves' | 'discovery'
export const guideHome: Trip = {
  style: 'basic',
  overlay: 'none',
  lat: 12,
  lon: -13,
  zoom: 1,
}
export const discovery: Trip = { ...guideHome, context: 'discovery' }
export function isTemporary(trip?: Trip) {
  return !!(
    trip?.year ||
    trip?.context ||
    trip?.mode ||
    trip?.interior ||
    trip?.compass
  )
}
export function includesEntry(context: Context, entry: Entry) {
  return context === 'land'
    ? entry.category === 'Continent' || entry.category === 'Ocean'
    : context === entry.category
}
export function featureTrip(entry: Entry): Trip {
  const { lat, lon, zoom, style } = entry
  const context = entry.category
  if (
    context !== 'Continent' &&
    context !== 'Ocean' &&
    context !== 'Geographic pole'
  )
    throw new Error('Unknown world category: ' + context)
  return {
    ...guideHome,
    lat,
    lon,
    zoom,
    style,
    context,
    focus: entry,
  }
}
export function terrainExample(id: string): Trip {
  const destination = places.find((place) => place.id === id)!
  return {
    ...destination,
    destination,
    context: 'land',
    overlay: 'none',
    style: 'physical',
  }
}
export const hemispheres = (
  [
    ['Northern Hemisphere', 'northSouth', 1, 24, -12],
    ['Southern Hemisphere', 'northSouth', -1, -24, -12],
    ['Eastern Hemisphere', 'eastWest', 1, 6, 28],
    ['Western Hemisphere', 'eastWest', -1, 6, -28],
  ] as const
).map(([title, overlay, sign, lat, lon], i) => ({
  title,
  text: concepts[title],
  sign,
  id: 'hemisphere.' + title.split(' ')[0].toLowerCase(),
  trip: {
    ...guideHome,
    context: 'halves',
    overlay,
    lat,
    lon,
    hemisphere: i,
  } satisfies Trip,
}))

// Projection and tap resolution use the same registry index even after filtering.
const markers = places.map((place, index) => ({ place, index }))
export function markersFor(selected: readonly string[]) {
  return markers.filter(({ place }) => selected.includes(place.category))
}

// Resolve overlap in CSS pixels, independent of device density and zoom.
// A precise hit wins unless the visible centers genuinely overlap.
export function markerHits(
  points: { index: number; x: number; y: number }[],
  x: number,
  y: number,
) {
  const hits = points
    .map((p) => ({ index: p.index, d: Math.hypot(x - p.x, y - p.y) }))
    .filter((p) => p.d <= 22)
    .sort((a, b) => a.d - b.d)
  return hits.filter((p) => p.d - hits[0].d < 8).map((p) => places[p.index])
}

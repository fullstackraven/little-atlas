import records from '../../content/learn/lessons.json' with { type: 'json' }
import {
  guideHome,
  featureTrip,
  hemispheres,
  terrainExample,
  type Context,
} from './context.ts'
import { introduction, chapters } from './homePlanet.ts'
import { models, type Mode } from './science.ts'
import { inside, layers, modelNote } from './geology.ts'
import type { Destination } from './destinations.ts'
import type { Overlay } from '../globe/overlays.ts'
import { concepts, type Concept } from './concepts.ts'
import { world, countries, type Entry, type Target } from './knowledge.ts'
export type Trip = Target & {
  context?: Context
  focus?: Entry
  hemisphere?: number
  mode?: Mode
  interior?: boolean
  destination?: Destination
  name?: string
  year?: boolean
  compass?: boolean
  overlay?: Overlay
}
export type Section = {
  title: string
  text: string
  spokenText?: string
  trip?: Trip
  entry?: Entry
}
export type Topic = {
  id: string
  title: string
  summary: string
  intro: string
  related?: string[]
  sections: Section[]
  trip: Trip
}
const guide = (overlay: Overlay): Trip => ({
  overlay,
  lat: overlay === 'axis' ? 24 : 6,
  lon: overlay === 'eastWest' ? 0 : -12,
  zoom: 1,
  style: 'basic',
})
const feature = (entry: Entry): Section => ({
  entry,
  title: entry.name,
  text: entry.intro,
  trip: world.includes(entry) ? featureTrip(entry) : entry,
})
const home: Trip = { lat: 12, lon: -13, zoom: 1, style: 'basic' }
const terrain: Trip = { ...guideHome, context: 'land', style: 'physical' }
export { compassOverview } from './science.ts'

export const trips: Record<string, Trip> = {
  planet: home,
  inside,
  ...models,
  continents: { ...guideHome, context: 'Continent' },
  oceans: { ...guideHome, context: 'Ocean', lon: -155 },
  directions: { ...home, compass: true, overlay: 'none' },
  poles: { ...guideHome, context: 'Geographic pole', lat: 62, lon: 0 },
  halves: hemispheres[0].trip,
  countries: { ...home, style: 'countries' },
  land: terrain,
  motion: { ...guideHome, year: true, lat: 0, lon: 0 },
  maps: guide('grid'),
}
type Item =
  | { feature: string }
  | { hemisphere: string }
  | { layer: string }
  | { concept: string; destination?: string; overlay?: string }
  | { title: string; text: string; spokenText?: string; modelNote?: boolean }
function section(s: Item): Section {
  if ('feature' in s)
    return feature([...world, ...countries].find((e) => e.id === s.feature)!)
  if ('hemisphere' in s) return hemispheres.find((h) => h.id === s.hemisphere)!
  if ('layer' in s) {
    const l = layers.find((l) => l.name === s.layer)!
    return { title: l.name, text: l.intro + ' ' + l.facts[0] }
  }
  if ('concept' in s)
    return {
      title: s.concept,
      text: concepts[s.concept as Concept],
      trip: s.destination
        ? terrainExample(s.destination)
        : s.overlay
          ? guide(s.overlay as Overlay)
          : undefined,
    }
  const suffix = s.modelNote ? ' ' + modelNote : ''
  return {
    title: s.title,
    text: s.text + suffix,
    spokenText: s.spokenText ? s.spokenText + suffix : undefined,
  }
}
export const topics: Topic[] = records.map((r) => ({
  id: r.id,
  title: r.title,
  summary: r.summary,
  trip: trips[r.id],
  related: r.related,
  intro:
    r.id === 'planet'
      ? introduction.join('\n')
      : (r.introConcept ? concepts[r.introConcept as Concept] + ' ' : '') +
        r.intro,
  sections: r.id === 'planet' ? chapters : r.sections!.map(section),
}))
export const lessons = topics.filter((t) => t.trip.mode)

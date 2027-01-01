import content from '../../content/learn/models.json' with { type: 'json' }
import { estimate, measure } from '../units.ts'
import plates from './plates.json' with { type: 'json' }
import type { Trip } from './topics.ts'
export type Mode = 'volcano' | 'plates' | 'field' | 'solar'
export const models: Record<Mode, Trip> = {
  plates: {
    mode: 'plates',
    lat: 8,
    lon: -66,
    style: 'physical',
    zoom: 1,
    overlay: 'none',
  },
  field: {
    mode: 'field',
    lat: 8,
    lon: -15,
    style: 'basic',
    zoom: 1,
    overlay: 'none',
  },
  volcano: {
    mode: 'volcano',
    lat: 15,
    lon: -24.35,
    style: 'basic',
    zoom: 1,
    overlay: 'none',
  },
  solar: {
    mode: 'solar',
    lat: 46,
    lon: 0,
    style: 'basic',
    zoom: 1,
    overlay: 'none',
  },
}
export const actions = {
  plates: 'Explore tectonic plates',
  field: 'Explore Earth’s magnetic field',
  volcano: 'Explore Earth’s Volcanoes',
  solar: 'Explore our solar system',
}
export type Reading = {
  name: string
  intro: string
  facts: string[]
  detail?: string
  destination?: string
}
function feature(name: string, intro: string, ...facts: string[]): Reading {
  return { name, intro, facts }
}
export const magnetic: Reading[] = content.field
export const bodies: Reading[] = content.solar.map(
  ({ kind, km, period, ...entry }, i) => ({
    ...entry,
    detail:
      (i >= 1 && i <= 8 ? 'Planet ' + i + ' of 8 · ' : '') +
      kind +
      ' · About ' +
      (km >= 100000 ? estimate('km', km, 1000) : measure('km', km)) +
      ' across.' +
      (period ? ' One orbit takes about ' + period + '.' : ''),
  }),
)
const notes: Record<string, string> = content.notes
const regions: Record<string, string> = content.regions
const links: Record<string, string> = content.links
export const plateReadings = plates.map((p) => {
  const near = plates.find((n) => n.code === p.near)!
  const way = [
    'north',
    'northeast',
    'east',
    'southeast',
    'south',
    'southwest',
    'west',
    'northwest',
  ][Math.round(p.bearing / 45) % 8]
  return {
    ...feature(
      p.name + ' Plate',
      notes[p.code] ??
        'Look near ' +
          regions[p.code] +
          ' for this small piece of Earth’s moving shell.',
      'At our sample point, this plate moves roughly ' +
        way +
        ' compared with the ' +
        near.name +
        ' Plate.',
      'Here the model gives a speed of about ' +
        measure('rate', p.speed) +
        '. The speed and direction can change across a plate.',
    ),
    destination: links[p.code],
  }
})
export const { volcanoOverview, eruptionText, compassOverview } = content
export const readings = {
  volcano: content.volcano as Reading[],
  solar: bodies,
  field: magnetic,
  plates: plateReadings,
}
export { plates }

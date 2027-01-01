import highlightsData from '../../content/learn/highlights.json' with { type: 'json' }
import sources from '../../content/learn/sources.json' with { type: 'json' }
import records from '../../content/learn/world.json' with { type: 'json' }
import { names } from '../globe/regions.ts'
import { catalog } from '../globe/countries.ts'
import type { StyleId } from '../globe/styles.ts'
import metadata from './metadata.json' with { type: 'json' }

export type Target = { lat: number; lon: number; zoom: number; style?: StyleId }
export type Entry = Target & {
  id: string
  name: string
  category: string
  intro: string
  facts: string[]
  sources: string[]
  flag?: number
  region?: string
}
export { sources }
export const world: Entry[] = records.map(
  ({ id, lat, lon, zoom, intro, facts }, i) => ({
    id,
    name: names[i],
    category: i < 7 ? 'Continent' : i < 12 ? 'Ocean' : 'Geographic pole',
    lat,
    lon,
    zoom,
    intro,
    facts,
    style: 'basic',
    sources: [
      i < 7 ? 'Continents' : i < 12 ? 'Ocean' : 'Earth',
      'Encyclopaedia Britannica · Places',
    ],
  }),
)

const highlights: Record<string, string> = highlightsData
const centers = [
  'PSX',
  'MSR',
  'NRU',
  'CHE',
  'SGS',
  'ESB',
  'WSB',
  'SOL',
  'CYN',
  'SHN',
  'GRL',
  'ALD',
]
export const countries: Entry[] = catalog.map(({ code, name, lat, lon }) => {
  const { flag, capital, region } = metadata[code as keyof typeof metadata]
  const role = centers.includes(code)
    ? 'Government center'
    : capital.includes(' and ') || capital.includes(',')
      ? 'Capital cities'
      : 'Capital'
  return {
    id: code,
    name,
    lat,
    lon,
    zoom: 5,
    category: 'Country or territory',
    style: 'countries',
    region,
    flag,
    intro: highlights[code] ?? '',
    facts: [
      ...(capital ? [role + ' · ' + capital] : []),
      'Region · ' + region,
      ...(['ISR', 'PSX', 'SOL', 'CYN', 'KOS', 'SAH', 'TWN'].includes(code)
        ? [
            'Maps and governments can disagree about borders or political status here.',
          ]
        : []),
    ],
    sources: [
      'Natural Earth',
      'World Countries · ODbL 1.0',
      'Flag Icons · MIT',
      ...(highlights[code] ? ['Encyclopaedia Britannica · Places'] : []),
    ],
  }
})
export const entryFor = (political: boolean, id: number) =>
  (political ? countries : world)[id]

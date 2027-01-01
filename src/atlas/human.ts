import records from '../../content/discover/profiles.json' with { type: 'json' }
import type { Entry } from './knowledge.ts'

export const humanCategory = 'Cities of the World'
type Reference = {
  title: string
  publisher: string
  url: string
  claims: string
  year: number
}
type City = {
  kind: 'city'
  country: string
  cityCode: number
  population: number
  rank: 1 | 2
  capital: boolean
  year: 2025
  definition: 'Degree of Urbanisation'
}
type Station = { kind: 'station'; summer: number; winter: number }
export type Profile = (City | Station) & {
  continent: string
  history: string
  life: string
  references: Reference[]
}
type RecordWithProfile = Entry & { profile: Profile }

export function sizeText(p: Profile) {
  if (p.kind === 'station')
    return `Up to ${p.summer.toLocaleString('en-US')} people in summer and ${p.winter} in winter. How many people stay depends on the research planned for each season.`
  return `About ${(p.population / 1e6).toFixed(1)} million people. In ${p.year}, this was the ${p.rank === 1 ? 'largest' : 'second largest'} city in ${p.continent} by population.`
}
export function definition(p: Profile) {
  return p.kind === 'station'
    ? 'Year-round research station.'
    : `${p.capital ? 'National capital' : 'Not a national capital'} in ${p.year}. The United Nations estimate counts people in the connected, densely settled area, even across town borders.`
}

export const humanPlaces: RecordWithProfile[] = records.places.map(
  ({ profile: raw, region, ...entry }) => {
    const profile = raw as Profile
    const references =
      profile.kind === 'city'
        ? [...records.cityReferences, ...profile.references]
        : profile.references
    return {
      ...entry,
      profile: { ...profile, references },
      category: humanCategory,
      region:
        (profile.kind === 'city' ? profile.country : region) +
        ' · ' +
        profile.continent,
      zoom: 12,
      style: 'physical',
      sources: references.map((r) => r.url),
    }
  },
)

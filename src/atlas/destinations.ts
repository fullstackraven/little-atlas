import natural from '../../content/discover/natural.json' with { type: 'json' }
import { humanPlaces, type Profile } from './human.ts'
import { world, type Entry } from './knowledge.ts'
import photos from './photos.json' with { type: 'json' }
export type Photograph = {
  file: string
  fit?: string
  alt: string
  caption: string
  location: string
  credit: string
  source: string
  title: string
  license: string
  licenseUrl: string
}
export type Destination = Entry & {
  gallery: Photograph[]
  postcard?: string
  profile?: Profile
}

const entries: Entry[] = natural.map(({ postcard, ...record }) => {
  if (record.id === 'antarctica')
    return { ...world[6], category: record.category, region: record.region }
  return {
    ...record,
    ...(postcard ? { postcard: 'postcards/' + record.id + '.svg' } : {}),
  } as Entry
})
export const places: Destination[] = [
  ...entries,
  ...humanPlaces.map((e) => ({
    ...e,
    postcard: 'postcards/' + e.id + '.svg',
  })),
].map((entry) => ({
  ...entry,
  gallery: photos[entry.id as keyof typeof photos],
}))

export const categories = [...new Set(places.map((p) => p.category))]

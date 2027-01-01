// Draft-07 schemas keyed by repository path. No browser dependency.
import { maxZoom } from '../src/globe/zoom.ts'
import { styles } from '../src/globe/styles.ts'
import { overlayIds } from '../src/globe/overlays.ts'
const object = (properties, optional = []) => ({
  type: 'object',
  properties,
  required: Object.keys(properties).filter((k) => !optional.includes(k)),
  additionalProperties: false,
})
const list = (items, minItems = 1) => ({ type: 'array', items, minItems })
const dictionary = (values, propertyNames) => ({
  type: 'object',
  minProperties: 1,
  propertyNames,
  additionalProperties: values,
})
const text = {
  type: 'string',
  pattern: '^(?![\\s\\S]*(?:<|javascript:))(?=[\\s\\S]*\\S)',
}
const id = { type: 'string', pattern: '^[a-z][a-z0-9-]*$' }
const url = { type: 'string', format: 'uri', pattern: '^https://[^/\\s@]+/' }
const style = { enum: styles.map((s) => s.id) }
const positive = { type: 'integer', minimum: 1 }
const geo = {
  id,
  lat: { type: 'number', minimum: -90, maximum: 90 },
  lon: { type: 'number', minimum: -180, maximum: 180 },
  intro: text,
  facts: list(text, 2),
}
const zoom = { type: 'number', minimum: 1, maximum: maxZoom }
const category = {
  enum: [
    'Mountains',
    'Rivers',
    'Lakes',
    'Deserts',
    'Natural wonders',
    'Remote places',
    'Forests',
  ],
}
const reference = object({
  publisher: text,
  title: text,
  year: positive,
  url,
  claims: text,
})
const profile = {
  continent: text,
  history: text,
  life: text,
  references: list(reference),
}
const city = object({
  ...profile,
  kind: { const: 'city' },
  country: text,
  cityCode: positive,
  population: positive,
  rank: { enum: [1, 2] },
  capital: { type: 'boolean' },
  year: { const: 2025 },
  definition: { const: 'Degree of Urbanisation' },
})
const station = object({
  ...profile,
  kind: { const: 'station' },
  continent: { const: 'Antarctica' },
  summer: positive,
  winter: positive,
})
const photo = object(
  {
    file: {
      type: 'string',
      pattern: '^(photography/(field/)?[a-z0-9-]+\\.webp|nemo\\.svg)$',
    },
    location: text,
    caption: text,
    alt: text,
    credit: text,
    source: url,
    title: text,
    license: text,
    licenseUrl: { anyOf: [url, { const: '' }] },
    fit: { const: 'contain' },
  },
  ['fit'],
)
const section = {
  oneOf: [
    object({ feature: text }),
    object({ layer: text }),
    object({ hemisphere: text }),
    object({ concept: text, overlay: { enum: overlayIds } }, ['overlay']),
    object({ concept: text, destination: id }),
    object(
      { title: text, text, spokenText: text, modelNote: { const: true } },
      ['spokenText', 'modelNote'],
    ),
  ],
}
const lesson = { id, title: text, summary: text }
const reading = { name: text, intro: text, facts: list(text) }
const plateCode = { pattern: '^[A-Z0-9]+$' }
export const schemas = {
  'content/configuration.json': object({
    units: { enum: ['us', 'metric'] },
    style,
    discoverRows: { enum: [1, 2] },
    speed: { enum: ['normal', 'slow', 'fast'] },
  }),
  'content/discover/natural.json': list({
    oneOf: [
      object({ id: { const: 'antarctica' }, category, region: text }),
      object(
        {
          ...geo,
          id: { ...id, not: { const: 'antarctica' } },
          name: text,
          category,
          region: text,
          zoom,
          style,
          sources: list(url),
          postcard: { const: true },
        },
        ['postcard'],
      ),
    ],
  }),
  'content/discover/profiles.json': object({
    cityReferences: list(reference),
    places: list({
      oneOf: [
        object({ ...geo, name: text, profile: city }),
        object({ ...geo, name: text, region: text, profile: station }),
      ],
    }),
  }),
  'src/atlas/photos.json': dictionary(list(photo), id),
  'content/learn/models.json': object({
    field: list(object(reading)),
    volcano: list(object(reading)),
    solar: list(
      object({
        ...reading,
        kind: text,
        km: positive,
        period: { anyOf: [text, { const: '' }] },
      }),
    ),
    notes: dictionary(text, plateCode),
    regions: dictionary(text, plateCode),
    links: dictionary(id, plateCode),
    volcanoOverview: text,
    eruptionText: text,
    compassOverview: text,
  }),
  'content/learn/world.json': list(object({ ...geo, zoom })),
  'content/learn/sources.json': dictionary(url, text),
  'content/learn/highlights.json': dictionary(text, { pattern: '^[A-Z]{3}$' }),
  'content/learn/concepts.json': dictionary(text, text),
  'content/learn/layers.json': list(
    object({
      name: text,
      intro: text,
      size: text,
      heat: text,
      facts: list(text, 2),
      sources: list(text),
    }),
  ),
  'content/learn/narration.json': object({
    welcome: list(text),
    invitation: text,
    facts: text,
    year: list(text),
  }),
  'content/learn/earth.json': object({
    introduction: list(text),
    facts: { ...list({ ...list(text, 2), maxItems: 2 }, 6), maxItems: 6 },
    challenge: text,
    chapters: list(
      object({ id, title: text, text, links: list(id), aside: text }, [
        'links',
        'aside',
      ]),
    ),
  }),
  'content/learn/lessons.json': list({
    oneOf: [
      object({ ...lesson, id: { const: 'planet' } }),
      object(
        {
          ...lesson,
          id: { ...id, not: { const: 'planet' } },
          intro: text,
          introConcept: text,
          related: list(id),
          sections: list(section),
        },
        ['introConcept', 'related'],
      ),
    ],
  }),
}

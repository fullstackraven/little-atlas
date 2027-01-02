import {photography} from './photography.mjs'
import Ajv from 'ajv'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { schemas } from '../schemas/content.mjs'
import { names } from '../src/globe/regions.ts'
const ajv = new Ajv({ ownProperties: true })
const files = {}
for (const [path, schema] of Object.entries(schemas)) {
  const raw = readFileSync(path, 'utf8')
  const data = JSON.parse(raw)
  if (!ajv.validate(schema, data))
    throw Error(path + ' ' + ajv.errorsText(ajv.errors))
  const plain = JSON.stringify(data).replace(
    /\[\[(km|m|C|area|rate|speed):-?\d+(?:\.\d+)?(?::-?\d+(?:\.\d+)?)?(?:~[1-9]\d*)?\]\]/g,
    '',
  )
  assert.doesNotMatch(
    plain,
    /\[\[[a-z]+:|(?:javascript|vbscript|data):|__proto__/i,
    path + ' contains an invalid marker or unsafe text',
  )
  files[path] = data
}
const learn = (name) => files['content/learn/' + name + '.json']
const ids = (records) => records.map((r) => r.id)
const photos = files['src/atlas/photos.json']
photography(photos)
const destinations = [
  ...files['content/discover/natural.json'],
  ...files['content/discover/profiles.json'].places,
]
assert.deepEqual(
  ids(destinations).sort(),
  Object.keys(photos).sort(),
  'Each destination needs a unique ID and matching gallery',
)
for (const d of destinations) {
  const assets = ['locators/' + d.id + '.webp']
  if (d.postcard || d.profile) assets.push('postcards/' + d.id + '.svg')
  for (const p of photos[d.id]) {
    assert.ok(
      p.licenseUrl ||
        (p.file === 'nemo.svg' && p.license === 'Original illustration'),
      p.file + ' missing license URL',
    )
    assets.push(p.file)
  }
  for (const path of assets)
    assert.ok(existsSync('public/' + path), 'Missing ' + path)
}
assert.deepEqual(
  ids(learn('world')),
  names.map((n) => n.toLowerCase().replaceAll(' ', '-')),
)
const layers = learn('layers')
assert.deepEqual(
  layers.map((l) => l.name),
  ['Crust', 'Mantle', 'Outer Core', 'Inner Core'],
)
for (const l of layers)
  for (const s of l.sources) assert.ok(Object.hasOwn(learn('sources'), s), s)
// Feature indices are shared with hit testing and the narrator.
const models = learn('models')
assert.deepEqual(
  models.field.map((r) => r.name),
  [
    'Magnetic field',
    'Magnetic north pole',
    'Magnetic south pole',
    'Solar wind',
    'Magnetosphere',
    'Auroras',
  ],
)
assert.deepEqual(
  models.solar.map((r) => r.name),
  [
    'Sun',
    'Mercury',
    'Venus',
    'Earth',
    'Mars',
    'Jupiter',
    'Saturn',
    'Uranus',
    'Neptune',
    'Pluto',
    'Moon',
  ],
)
assert.deepEqual(
  models.volcano.map((r) => r.name),
  [
    'Magma chamber',
    'Main vent',
    'Side vent',
    'Crater',
    'Lava flow',
    'Ash cloud',
    'Volcanic rock layers',
    'Earth’s crust',
  ],
)
const plates = JSON.parse(readFileSync('src/atlas/plates.json', 'utf8'))
const codes = plates.map((p) => p.code)
assert.deepEqual(
  [...Object.keys(models.notes), ...Object.keys(models.regions)].sort(),
  codes.sort(),
)
for (const [code, destination] of Object.entries(models.links)) {
  assert.ok(codes.includes(code), code)
  assert.ok(Object.hasOwn(photos, destination), destination)
}
for (const file of [
  'earth-limb.jpg',
  'blue-marble.jpg',
  'styles/basic-preview.webp',
])
  assert.ok(existsSync('public/' + file), file)
const chapters = learn('earth').chapters
assert.deepEqual(
  ids(chapters).sort(),
  'space size water air movement moon layers change shield life time home'
    .split(' ')
    .sort(),
)
const lessons = learn('lessons')
const { world, countries } = await import('../src/atlas/knowledge.ts')
const { hemispheres } = await import('../src/atlas/context.ts')
for (const entry of [...world, ...countries]) {
  for (const source of entry.sources)
    assert.ok(Object.hasOwn(learn('sources'), source), source)
}
for (const h of hemispheres) assert.ok(h.text, h.title)
for (const code of Object.keys(learn('highlights')))
  assert.ok(ids(countries).includes(code), code)
for (const item of [...lessons, ...chapters]) {
  for (const link of item.related ?? item.links ?? [])
    assert.ok(ids(lessons).includes(link), 'Unknown lesson ' + link)
  if (item.introConcept)
    assert.ok(
      Object.hasOwn(learn('concepts'), item.introConcept),
      item.introConcept,
    )
  for (const s of item.sections ?? []) {
    if (s.feature)
      assert.ok(ids([...world, ...countries]).includes(s.feature), s.feature)
    if (s.hemisphere)
      assert.ok(ids(hemispheres).includes(s.hemisphere), s.hemisphere)
    if (s.layer)
      assert.ok(
        layers.some((l) => l.name === s.layer),
        s.layer,
      )
    if (s.concept)
      assert.ok(Object.hasOwn(learn('concepts'), s.concept), s.concept)
    if (s.destination)
      assert.ok(Object.hasOwn(photos, s.destination), s.destination)
  }
}
const { trips } = await import('../src/atlas/topics.ts')
assert.deepEqual(
  ids(lessons).sort(),
  Object.keys(trips).sort(),
  'Each lesson needs a unique registered trip',
)
console.log(
  'Validated',
  lessons.length,
  'lessons and',
  destinations.length,
  'destinations',
)

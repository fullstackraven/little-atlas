import { createHash } from 'node:crypto'
import { entries, clips, config } from '../scripts/narration/catalog.mjs'
import { modelId } from '../src/narration/ids.ts'
import {
  maxZoom,
  dragRate,
  cameraDepth,
  surfaceDirection,
} from '../src/globe/zoom.ts'
import { Narrator, clipPath } from '../src/globe/speech.ts'
import { styles, styleFor, preview, resolveStyle } from '../src/globe/styles.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  Mesh,
  BufferGeometry,
  Float32BufferAttribute,
  Quaternion,
  OrthographicCamera,
  Raycaster,
  SphereGeometry,
  Vector3,
} from 'three'
import {
  coordinates,
  position,
  isTap,
  visible,
  pick,
} from '../src/globe/math.ts'
import { read, save, key, defaults } from '../src/preferences.ts'
import { readFileSync } from 'node:fs'
import { identify, names, select } from '../src/globe/regions.ts'
import { frame } from '../src/globe/framing.ts'

test('geographic axes and round trips', () => {
  assert.deepEqual(position(0, 0).toArray(), [0, 0, 1])
  for (const lat of [-90, -70, -11, 0, 40, 88, 90]) {
    for (const lon of [-180, -110, -10, 0, 45, 179, 180]) {
      const result = coordinates(position(lat, lon))
      assert.ok(
        Math.abs(lat - result.lat) < 1e-8 && Math.abs(lon - result.lon) < 1e-8,
      )
    }
  }
})
test('rotated globe picks and visibility use local coordinates', () => {
  const m = new Mesh(new SphereGeometry())
  m.rotation.y = Math.PI / 2
  m.scale.setScalar(2)
  const camera = new OrthographicCamera(-3, 3, 3, -3, 0.1, 100)
  camera.position.set(0, 0, 7)
  const p = pick(
    60,
    60,
    { left: 10, top: 10, width: 100, height: 100 },
    camera,
    m,
  )
  assert.ok(p.distanceTo(new Vector3(-1, 0, 0)) < 1e-5)
  assert.ok(visible(p, m, camera))
  assert.ok(!visible(p.negate(), m, camera))
  assert.ok(
    !pick(10, 10, { left: 10, top: 10, width: 100, height: 100 }, camera, m),
  )
})
test('tap excludes pinch, long press and drag', () => {
  assert.ok(isTap(3, false, 110))
  assert.ok(!isTap(8, false, 150))
  assert.ok(!isTap(0, true, 95))
  assert.ok(!isTap(0, false, 600))
})
test('independent layers persist and malformed preferences recover', () => {
  const storage = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
    },
  })
  for (const invalid of [
    undefined,
    'null',
    '{',
    '{"labels":"yes","auto":1,"discoverRows":3,"hideCraftWelcome":"true"}',
  ]) {
    storage.set(key, invalid)
    assert.deepEqual(read(), defaults)
  }
  for (const { id: style } of styles)
    for (const outlines of [true, false]) {
      const prefs = {
        ...defaults,
        style,
        outlines,
        discoverRows: 2,
        hideCraftWelcome: true,
      }
      save(prefs)
      assert.deepEqual(read(), prefs)
    }
})

const bytes = readFileSync(new URL('../public/regions.bin', import.meta.url))
const map = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
test('land polygons, major islands and shared continental divides', () => {
  for (const [name, points] of Object.entries({
    'North America': [
      [45, -103],
      [70, -40],
      [21, -78],
      [9.3, -80],
      [19.6, -155.5],
      [60, -150],
    ],
    'South America': [
      [-14, -57],
      [8.7, -78.3],
      [-34, -65],
      [-0.5, -90.4],
    ],
    Europe: [
      [51, 18],
      [65, -18],
      [55, 56],
      [52, -1],
      [41.6, 28],
    ],
    Asia: [
      [55, 64],
      [39, 32],
      [27, 85],
      [35, 139],
      [30, 34],
      [65, 178],
      [0, 114],
    ],
    Africa: [
      [6, 20],
      [30, 31],
      [-19, 47],
      [11, 43],
      [-30, 25],
    ],
    Australia: [
      [-25, 134],
      [-44, 170],
      [-6, 145],
    ],
    Antarctica: [
      [-80, 30],
      [-84, -25],
    ],
  }))
    for (const [lat, lon] of points)
      assert.equal(names[identify(map, lat, lon)], name, lat + ',' + lon)
})
test('basins wrap at the antimeridian and polar caps override land or sea', () => {
  for (const [lat, lon, name] of [
    [0, -179, 'Pacific Ocean'],
    [0, 179, 'Pacific Ocean'],
    [0, 180, 'Pacific Ocean'],
    [0, -180, 'Pacific Ocean'],
    [-20, 80, 'Indian Ocean'],
    [-50, 25, 'Indian Ocean'],
    [-50, 10, 'Atlantic Ocean'],
    [71, -8, 'Atlantic Ocean'],
    [0, -30, 'Atlantic Ocean'],
    [79, 10, 'Arctic Ocean'],
    [-61, 10, 'Southern Ocean'],
    [86, 120, 'North Pole'],
    [-89, 0, 'South Pole'],
  ])
    assert.equal(names[identify(map, lat, lon)], name, lat + ',' + lon)
})
test('tap reveals independently and deselection, muted and off modes suppress speech', () => {
  const point = position(6, 20)
  const first = select(new Map(), 0, point, defaults)
  assert.equal(first.announce, 'Africa')
  const second = select(first.next, 1, position(51, 18), {
    ...defaults,
    speak: false,
  })
  assert.equal(second.announce, null)
  assert.equal(second.next.size, 2)
  assert.equal(second.next.get(0), point)
  const removed = select(second.next, 0, point, defaults)
  assert.deepEqual([...removed.next.keys()], [1])
  assert.equal(removed.announce, null)
  const off = select(second.next, 1, point, { ...defaults, mode: 'off' })
  assert.equal(off.announce, null)
  assert.equal(off.next.size, 0)
})
test('v1 migration respects hidden labels and existing layer preferences', () => {
  const legacy = 'little-atlas.v1'
  for (const labels of [false, true]) {
    const store = new Map([
      [legacy, JSON.stringify({ labels, compass: false, terrain: true })],
    ])
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k) => store.get(k),
        setItem: (k, v) => store.set(k, v),
      },
    })
    const migrated = read()
    assert.equal(migrated.mode, labels ? 'always' : 'off')
    assert.equal(migrated.compass, false)
    assert.equal(migrated.style, 'physical')
    save({ ...migrated, mode: 'tap', speak: false })
    assert.equal(read().mode, 'tap')
    assert.equal(read().speak, false)
    assert.equal('labels' in read(), false)
  }
})
test('default sphere fits across portrait and landscape sizes and zoom crosses the viewport', () => {
  for (const [w, h] of [
    [390, 844],
    [375, 667],
    [844, 390],
    [768, 1024],
    [1280, 820],
  ]) {
    const { r, x, y } = frame(w, h, 0, 0)
    assert.ok(r + Math.abs(x) <= w / 2 && r + Math.abs(y) <= h / 2)
    assert.ok(maxZoom * r > h / 2 + Math.abs(y))
  }
})

test('regional zoom preserves the pinch anchor, slows angular movement and stays in the frustum', () => {
  const { r } = frame(1000, 820, 0, 0)
  assert.equal(maxZoom, 12)
  assert.ok(dragRate(r * maxZoom, maxZoom) < dragRate(r, 1) / 12)
  const anchor = surfaceDirection(72, -45, r)
  const q = new Quaternion().setFromUnitVectors(
    anchor,
    surfaceDirection(72, -45, r * maxZoom),
  )
  const moved = anchor
    .clone()
    .applyQuaternion(q)
    .multiplyScalar(r * maxZoom)
  assert.ok(Math.abs(moved.x - 72) < 1e-8 && Math.abs(moved.y + 45) < 1e-8)
  const mesh = new Mesh(new SphereGeometry(1, 256, 160))
  const camera = new OrthographicCamera(
    -500,
    500,
    410,
    -410,
    1,
    cameraDepth * 2,
  )
  camera.position.z = cameraDepth
  mesh.scale.setScalar(r * maxZoom)
  mesh.quaternion.setFromUnitVectors(position(44, -85), new Vector3(0, 0, 1))
  assert.ok(
    cameraDepth - r * maxZoom > camera.near &&
      cameraDepth + r * maxZoom < camera.far,
  )
  const p = pick(
    500,
    410,
    { left: 0, top: 0, width: 1000, height: 820 },
    camera,
    mesh,
  )
  const { lat, lon } = coordinates(p)
  assert.equal(names[identify(map, lat, lon)], 'North America')
  assert.ok(Math.abs(lat - 44) < 0.001 && Math.abs(lon + 85) < 0.001)
})
test('all spoken features and readings resolve with one voice and only necessary variants', () => {
  assert.equal(config.voice, 'af_heart')
  for (const [id, entry] of Object.entries(entries)) {
    for (const units of ['us', 'metric']) {
      const hash = Array.isArray(entry) ? entry[units === 'us' ? 0 : 1] : entry
      assert.ok(clips[hash] && !/\[\[|·|°|%|\d/.test(clips[hash]), id)
      assert.equal(clipPath(id, units), 'narration/' + hash + '.mp3')
    }
    if (Array.isArray(entry)) assert.notEqual(entry[0], entry[1])
  }
  for (const e of [...world, ...countries])
    for (const suffix of ['', '.read'])
      assert.ok(entries['geo.' + e.id + suffix])
  for (const t of topics) assert.ok(entries['learn.' + t.id])
  for (const p of places) assert.ok(entries['discover.' + p.id])
  for (const [mode, features] of Object.entries({
    ...readings,
    layer: layers,
  })) {
    features.forEach((_, i) => {
      const id = modelId(mode, i, plates[i]?.code)
      assert.ok(entries[id] && entries[id + '.read'])
    })
  }
  assert.equal(entries['geo.AUS'], entries['geo.australia'])
  const [us, metric] = entries['solar.earth.read']
  assert.match(clips[us], /seven thousand nine hundred eighteen miles/)
  assert.match(
    clips[metric],
    /twelve thousand seven hundred forty-two kilometers/,
  )
  assert.match(clips[entries['layer.crust.read'][0]], /degrees Fahrenheit/)
  assert.match(clips[entries['layer.crust.read'][1]], /degrees Celsius/)
})
test('the narration master and speed persist without resetting a muted tap preference', () => {
  const storage = new Map([[key, '{"speak":false}']])
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
    },
  })
  assert.deepEqual(read(), { ...defaults, speak: false })
  save({ ...read(), speed: 'slow', narration: false })
  assert.deepEqual(read(), {
    ...defaults,
    speed: 'slow',
    narration: false,
    speak: false,
  })
})
test('one transport interrupts stale loads, handles missing files and keeps playback controls synchronized', async (t) => {
  let audio, finish
  const events = []
  class Media {
    constructor(url) {
      audio = this
      this.url = url
    }
    async play() {
      this.paused = false
      this.onplaying()
    }
    pause() {
      this.paused = true
      this.onpause?.()
    }
    removeAttribute() {}
    load() {}
  }
  class Context {
    state = 'running'
    decodeAudioData(bytes) {
      return bytes
    }
    createBufferSource() {
      return {
        playbackRate: {},
        connect() {},
        start() {
          events.push('start')
        },
        stop() {
          events.push('stop')
        },
        disconnect() {},
      }
    }
    close() {}
  }
  for (const [name, value] of Object.entries({
    Audio: Media,
    AudioContext: Context,
    fetch: async (url) => {
      if (url === clipPath('geo.africa', 'us'))
        return new Promise((r) => {
          finish = r
        })
      return new Response('', {
        status: url === clipPath('geo.asia', 'us') ? 404 : 200,
      })
    },
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    t.after(() => {
      if (old) Object.defineProperty(globalThis, name, old)
      else delete globalThis[name]
    })
  }
  const n = new Narrator()
  const statuses = []
  const off = n.subscribe(() => statuses.push(n.snapshot().status))
  const first = n.identify('geo.africa')
  await n.identify('geo.CAN')
  finish(new Response(''))
  await first
  assert.deepEqual(events, ['start'])
  n.read('learn.planet', planetReading.slice(1))
  const player = audio
  for (const id of planetReading.slice(1)) {
    audio.onended()
    assert.equal(audio, player)
    assert.equal(audio.src, clipPath(id, defaults.units))
    assert.equal(n.snapshot().id, 'learn.planet')
  }
  assert.deepEqual(events, ['start', 'stop'])
  const stale = audio.onended
  n.pause()
  assert.equal(n.snapshot().status, 'paused')
  n.resume()
  assert.equal(n.snapshot().status, 'playing')
  n.configure({ ...defaults, speed: 'fast' })
  assert.ok(audio.playbackRate > 1 && audio.preservesPitch)
  n.read('preview')
  stale()
  assert.equal(n.snapshot().id, 'preview')
  audio.onended()
  assert.equal(n.snapshot().status, 'done')
  n.read('preview')
  const interrupted = audio
  await n.identify('geo.asia')
  assert.ok(interrupted.paused)
  assert.equal(n.snapshot().status, 'unavailable')
  n.read('does-not-exist')
  assert.equal(n.snapshot().status, 'unavailable')
  n.configure({ ...defaults, speak: false, units: 'metric' })
  await n.identify('geo.CAN')
  assert.deepEqual(events, ['start', 'stop'])
  n.read('solar.earth.read')
  assert.equal(audio.url, clipPath('solar.earth.read', 'metric'))
  n.configure({ ...defaults, narration: false })
  assert.equal(n.snapshot().status, 'idle')
  assert.equal(n.snapshot().enabled, false)
  assert.ok(audio.paused)
  n.read('preview')
  assert.equal(n.snapshot().status, 'idle')
  assert.ok(statuses.includes('loading'))
  off()
  n.dispose()
})
test('registry has six distinct working styles, previews and no placeholders', () => {
  assert.deepEqual(
    styles.map((s) => s.id),
    ['basic', 'physical', 'countries', 'clay', 'geometric', 'night'],
  )
  assert.equal(new Set(styles.map((s) => s.shader)).size, 6)
  const previews = new Set()
  for (const style of styles) {
    assert.equal(styleFor(style.id), style)
    if (style.texture)
      assert.ok(
        readFileSync(
          new URL('../public/styles/' + style.texture, import.meta.url),
        ).length > 0,
      )
    previews.add(
      readFileSync(
        new URL('../public/' + preview(style.id), import.meta.url),
      ).toString('base64'),
    )
  }
  assert.equal(previews.size, 6)
  assert.equal(styleFor('unknown').id, 'basic')
})

test('v2 upgrade removes the terrain flag and preserves overlays', () => {
  for (const terrain of [true, false]) {
    const old = {
      terrain,
      compass: false,
      mode: 'off',
      outlines: true,
      speak: false,
      reduced: true,
      auto: true,
    }
    const storage = new Map([['little-atlas.v2', JSON.stringify(old)]])
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k) => storage.get(k),
        setItem: (k, v) => storage.set(k, v),
      },
    })
    const next = read()
    assert.equal(next.style, terrain ? 'physical' : 'basic')
    assert.ok(!('terrain' in next))
    for (const key of [
      'mode',
      'compass',
      'outlines',
      'speak',
      'reduced',
      'auto',
    ])
      assert.equal(next[key], old[key])
    assert.equal(next.liveCompass, null)
    save({ ...next, liveCompass: terrain, style: 'removed' })
    assert.equal(read().liveCompass, terrain)
    assert.equal(read().style, 'basic')
  }
})

test('only a ready current selection can replace the globe, stale resources are released', async () => {
  const disposed = []
  const release = (asset) => disposed.push(asset)
  const ok = async (style) => style.id
  const failure = async () => {
    throw new Error('offline')
  }
  assert.deepEqual(await resolveStyle('night', ok, () => true, release), {
    status: 'ready',
    asset: 'night',
  })
  assert.equal(
    (await resolveStyle('clay', ok, () => false, release)).status,
    'stale',
  )
  assert.equal(
    (await resolveStyle('countries', failure, () => true, release)).status,
    'failed',
  )
  assert.equal(
    (await resolveStyle('night', failure, () => false, release)).status,
    'stale',
  )
  assert.deepEqual(disposed, ['clay'])
})

import {
  catalog,
  countryAt,
  featureAt,
  groupFor,
  selections,
} from '../src/globe/countries.ts'
const borders = new DataView(readFileSync('public/styles/polygons.bin').buffer)

test('country polygons include islands, enclaves, exclaves and both sides of the date line', () => {
  assert.equal(new Set(catalog.map((c) => c.code)).size, catalog.length)
  for (const [i, c] of catalog.entries())
    assert.equal(countryAt(borders, c.lat, c.lon), i, c.name)
  for (const [lat, lon, expected] of [
    [40, -100, 'USA'],
    [64, -150, 'USA'],
    [21.3, -157.85, 'USA'],
    [-16.8, -179.95, 'FJI'],
    [-16.8, 180.05, 'FJI'],
    [-17.8, 177.9, 'FJI'],
    [-29.4, 27.5, 'LSO'],
    [54.7, 20.5, 'RUS'],
    [43.94, 12.45, 'SMR'],
    [0, -30, undefined],
    [89, 0, undefined],
    [-90, 0, undefined],
  ]) {
    assert.equal(
      catalog[countryAt(borders, lat, lon)]?.code,
      expected,
      lat + ',' + lon,
    )
  }
})
test('style filters taps and keeps independent selections across switches', () => {
  const banks = selections()
  const point = position(48, 2)
  for (const { id } of styles) {
    if (id === 'countries') continue
    assert.equal(names[featureAt(id, map, borders, 48, 2)], 'Europe')
    assert.equal(names[featureAt(id, map, borders, 0, -30)], 'Atlantic Ocean')
    assert.equal(names[featureAt(id, map, borders, 89, 0)], 'North Pole')
  }
  banks[groupFor('basic')].set(1, point)
  assert.equal(featureAt('countries', map, borders, 0, -30), undefined)
  for (const [lat, lon, name] of [
    [55, -105, 'Canada'],
    [40, -100, 'United States'],
  ]) {
    const id = featureAt('countries', map, borders, lat, lon)
    const result = select(
      banks.countries,
      id,
      position(lat, lon),
      defaults,
      catalog[id].name,
    )
    assert.equal(result.announce, name)
    banks.countries = result.next
  }
  assert.equal(banks[groupFor('clay')].get(1), point)
  assert.equal(banks[groupFor('countries')].size, 2)
  const id = countryAt(borders, 55, -105)
  const removed = select(banks.countries, id, point, defaults, 'Canada')
  assert.equal(removed.next.size, 1)
  assert.equal(removed.announce, null)
  const off = select(
    banks.countries,
    id,
    point,
    { ...defaults, mode: 'off' },
    'Canada',
  )
  assert.equal(off.next.size, 0)
  assert.equal(off.announce, null)
})
test('sculpted surfaces fit regional camera depth and retain geographic directions', () => {
  const data = readFileSync('public/styles/facets.bin')
  const mesh = new Int16Array(data.buffer, data.byteOffset, data.byteLength / 2)
  assert.ok(mesh.length / 9 < 2500)
  const radius = frame(1366, 1024, 0, 0).r * maxZoom
  for (let i = 0; i < mesh.length; i += 3) {
    const p = new Vector3().fromArray(mesh, i).divideScalar(28000)
    assert.ok(p.length() >= 0.9999 && p.length() * radius < cameraDepth - 1)
    const { lat, lon } = coordinates(p)
    assert.ok(position(lat, lon).distanceTo(p.normalize()) < 1e-8)
  }
})

test('replacing the sphere with the angular mesh preserves the zoomed center pick', () => {
  const camera = new OrthographicCamera(
    -500,
    500,
    410,
    -410,
    1,
    2 * cameraDepth,
  )
  camera.position.z = cameraDepth
  const mesh = new Mesh(new SphereGeometry(1, 256, 160))
  mesh.quaternion.setFromUnitVectors(position(46, 9), new Vector3(0, 0, 1))
  mesh.scale.setScalar(266 * maxZoom)
  const center = () =>
    pick(
      500,
      410,
      { left: 0, top: 0, width: 1000, height: 820 },
      camera,
      mesh,
    ).normalize()
  const before = center()
  const bytes = readFileSync('public/styles/facets.bin')
  const xyz = Float32Array.from(
    new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2),
    (v) => v / 28000,
  )
  mesh.geometry = new BufferGeometry().setAttribute(
    'position',
    new Float32BufferAttribute(xyz, 3),
  )
  assert.ok(before.distanceTo(center()) < 1e-6)
})

import { world, countries, sources, entryFor } from '../src/atlas/knowledge.ts'
import { concepts } from '../src/atlas/concepts.ts'
import { topics, lessons } from '../src/atlas/topics.ts'
import { markersFor, isTemporary } from '../src/atlas/context.ts'
import { categories, places } from '../src/atlas/destinations.ts'
import { route } from '../src/atlas/routes.ts'
import { Flight, orientation } from '../src/globe/travel.ts'
import { overlayIds, effectiveOverlay, toolIds } from '../src/globe/overlays.ts'

test('world and country catalog IDs map back to the existing hit-test indexes', () => {
  assert.deepEqual(
    world.map((e) => e.name),
    [...names],
  )
  assert.equal(Object.keys(concepts).length, 30)
  assert.equal(countries.length, catalog.length)
  assert.equal(countries.filter((e) => e.intro).length, 26)
  for (const [group, entries] of [
    [false, world],
    [true, countries],
  ]) {
    assert.equal(new Set(entries.map((e) => e.id)).size, entries.length)
    entries.forEach((e, i) => {
      assert.equal(entryFor(group, i), e)
      if (group) {
        assert.equal(e.id, catalog[i].code)
        assert.ok(
          e.region &&
            e.facts.length &&
            (e.flag >= 0 || ['SOL', 'CYN'].includes(e.id)),
        )
      } else assert.ok(e.intro && e.facts.length >= 2)
    })
  }
  assert.ok(
    countries
      .find((e) => e.id === 'JPN')
      .facts.some((s) => s.includes('Tokyo')),
  )
})
import Ajv from 'ajv'
import { schemas } from '../schemas/content.mjs'
import natural from '../content/discover/natural.json' with { type: 'json' }
test('editorial records accept plain text and bounded destinations only', () => {
  const ajv = new Ajv()
  const validate = ajv.compile(schemas['content/discover/natural.json'])
  const place = natural.find((p) => p.postcard)
  assert.ok(validate([place]))
  for (const change of [
    { lat: 91 },
    { lon: -181 },
    { style: 'unknown' },
    { category: 'unknown' },
    { component: 'Panel' },
    { intro: '<script>alert(0)</script>' },
    { sources: ['javascript:alert(0)'] },
  ]) {
    assert.equal(validate([{ ...place, ...change }]), false)
  }
  const lesson = ajv.compile(schemas['content/learn/lessons.json'])
  assert.equal(
    lesson([
      {
        id: 'maps',
        title: 'Maps',
        intro: 'Maps',
        summary: 'Maps',
        sections: [{ concept: 'Longitude', overlay: 'unregistered' }],
      },
    ]),
    false,
  )
})
test('all topic and place routes resolve, with valid targets and sources', () => {
  assert.ok(topics.length >= 15)
  assert.ok(places.length >= 113)
  assert.equal(new Set(places.map((p) => p.name)).size, places.length)
  const counts = {
    Mountains: 15,
    Rivers: 15,
    Lakes: 14,
    Deserts: 12,
    'Natural wonders': 16,
    'Remote places': 14,
    Forests: 14,
    'Cities of the World': 13,
  }
  assert.equal(markersFor(categories).length, places.length)
  for (const [category, count] of Object.entries(counts)) {
    const markers = markersFor([category])
    assert.ok(markers.length >= count)
    assert.equal(
      markers.length,
      places.filter((p) => p.category === category).length,
    )
    for (const { place, index } of markers) {
      assert.equal(place.category, category)
      assert.equal(markerHits([{ index, x: 0, y: 0 }], 0, 0)[0], place)
    }
  }
  for (const [tab, entries] of [
    ['Learn', topics],
    ['Discover', places],
  ]) {
    assert.equal(new Set(entries.map((e) => e.id)).size, entries.length)
    entries.forEach(({ id }) =>
      assert.deepEqual(route('#' + tab + '/' + id), { page: tab, id }),
    )
  }
  for (const entry of [...world, ...countries, ...places]) {
    assert.ok(
      entry.sources.length > 0 &&
        entry.sources.every((s) => s in sources || s.startsWith('https://')),
    )
  }
  for (const place of places)
    assert.ok(place.intro && place.facts.length >= 2 && place.region)
  for (const target of [
    ...places,
    ...countries,
    ...world,
    ...topics.flatMap((t) => [
      t.trip,
      ...t.sections.map((s) => s.trip).filter(Boolean),
    ]),
  ]) {
    assert.ok(Math.abs(target.lat) <= 90 && Math.abs(target.lon) <= 180)
    assert.ok(target.zoom >= 1 && target.zoom <= maxZoom)
    assert.equal(styleFor(target.style).id, target.style)
    if (target.overlay) assert.ok(overlayIds.includes(target.overlay))
    assert.ok(
      position(target.lat, target.lon)
        .applyQuaternion(orientation(target))
        .distanceTo(new Vector3(0, 0, 1)) < 1e-7,
    )
  }
})
test('travel is interruptible and reduced motion goes directly to the correct region', () => {
  const q = new Quaternion()
  const f = new Flight(q, 1, places[0])
  const z = f.step(q, 0.3, false)
  assert.ok(z > 1 && z < maxZoom)
  f.cancel()
  const manual = q.clone()
  assert.equal(f.step(q, 0.2, false), undefined)
  assert.ok(q.equals(manual))
  const immediate = new Flight(q, z, places[0])
  assert.equal(immediate.step(q, 0.016, true), places[0].zoom)
  assert.ok(immediate.done)
  assert.ok(q.angleTo(orientation(places[0])) < 1e-6)
})
test('temporary learning overlays leave stored preferences unchanged', () => {
  const prefs = { ...defaults, overlay: 'axis', style: 'night', mode: 'off' }
  save(prefs)
  const lesson = topics.find((t) => t.id === 'maps')
  assert.equal(effectiveOverlay(read().overlay, lesson.trip), 'grid')
  assert.equal(effectiveOverlay(read().overlay), 'axis')
  assert.deepEqual(read(), prefs)
})
test('local atlas illustrations and locator insets ship with the offline shell', () => {
  for (const asset of [
    'flat',
    'flags',
    ...places.map((e) => 'locators/' + e.id),
  ]) {
    const bytes = readFileSync(
      new URL('../public/' + asset + '.webp', import.meta.url),
    )
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  }
})

test('only a completed flight reports arrival, once even with reduced motion', () => {
  const q = new Quaternion()
  const arrivals = []
  const visit = (place) =>
    new Flight(q, 1, place, () => arrivals.push(place.id))
  const cancelled = visit(places[0])
  cancelled.step(q, 0.4, false)
  cancelled.cancel()
  cancelled.step(q, 1, true)
  const next = visit(places[1])
  next.step(q, 1, false)
  assert.deepEqual(arrivals, [])
  next.step(q, 0.06, false)
  next.step(q, 1, false)
  assert.ok(q.angleTo(orientation(places[1])) < 1e-6)
  visit(places[2]).step(q, 0, true)
  assert.deepEqual(arrivals, [places[1].id, places[2].id])
})

test('each destination has local gallery media with captions and credit records', () => {
  const images = new Map()
  for (const place of places) {
    if (place.postcard) {
      assert.equal(place.postcard, 'postcards/' + place.id + '.svg')
      assert.match(readFileSync('public/' + place.postcard, 'utf8'), /^<svg /)
      assert.ok(
        place.sources.every((url) => new URL(url).protocol === 'https:'),
      )
      assert.ok(
        place.facts.every((f) => f.trim()) && new Set(place.facts).size >= 2,
      )
    }
    assert.ok(place.gallery.length >= 1, place.id)
    for (const photo of place.gallery) {
      for (const key of [
        'title',
        'alt',
        'caption',
        'location',
        'credit',
        'license',
      ])
        assert.ok(photo[key].trim(), photo.file)
      if (photo.file === 'nemo.svg') {
        assert.equal(place.id, 'nemo')
        assert.match(readFileSync('public/' + photo.file, 'utf8'), /Point Nemo/)
        assert.match(photo.caption, /Diagram/)
        assert.equal(new URL(photo.source).hostname, 'oceanservice.noaa.gov')
        continue
      }
      assert.match(photo.file, /^photography\/(field\/)?[a-z0-9-]+\.webp$/)
      const bytes = readFileSync('public/' + photo.file)
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
      const hash = createHash('sha256').update(bytes).digest('hex')
      if (images.has(hash)) assert.equal(images.get(hash), photo.file)
      images.set(hash, photo.file)
      if (photo.file.startsWith('photography/field/'))
        assert.ok(
          photo.file.endsWith(
            '-' +
              (photo.file.includes('/studio-') ? hash : hash.slice(0, 10)) +
              '.webp',
          ),
        )
      assert.equal(new URL(photo.source).protocol, 'https:')
      assert.equal(new URL(photo.licenseUrl).protocol, 'https:')
    }
  }
})

import { inside, layers, modelNote } from '../src/atlas/geology.ts'
import {
  anchor,
  core,
  metal,
  rock,
  opening,
  probe,
  exposed,
  toggleLayer,
} from '../src/globe/section.ts'
import { controls } from '../src/globe/controls.ts'
test('Inside Our Earth uses a temporary Basic model and four sourced readings', () => {
  const topic = topics.find((t) => t.id === 'inside')
  assert.equal(topic.trip, inside)
  assert.equal(inside.style, 'basic')
  assert.equal(effectiveOverlay('axis', inside), 'none')
  assert.equal(effectiveOverlay('axis'), 'axis')
  assert.doesNotMatch(modelNote, /thicker/)
  assert.deepEqual(
    layers.map((l) => l.name),
    ['Crust', 'Mantle', 'Outer Core', 'Inner Core'],
  )
  for (const l of layers) {
    assert.ok(l.sources.every((key) => key in sources))
    assert.ok(
      l.facts.length === 2 &&
        l.heat.includes('[[C:') &&
        l.size.includes('[[km:'),
    )
    assert.ok(topic.sections.some((s) => s.text.includes(l.intro)))
  }
})
test('opening exposes both cut faces and correctly sized core, with selection and occlusion', () => {
  assert.equal(core * 6371, 1221.5)
  assert.equal(Math.round((1 - metal) * 6371), 2891)
  assert.ok(rock > 0.95 && rock < 1)
  for (let index = 0; index < 4; index++) {
    const sample = anchor(index)
    for (const side of [-1, 1]) {
      const eye = position(12, -30 * side)
      const p = sample.point.clone()
      p.x *= side
      const z = p.dot(eye)
      const front = p
        .clone()
        .addScaledVector(eye, Math.sqrt(1 - p.lengthSq() + z * z) - z)
      const hit = probe(front, eye)
      assert.equal(hit.index, index)
      assert.ok(hit.point.distanceTo(p) < 1e-6)
      assert.ok(exposed(hit, eye, opening))
      assert.ok(!exposed(hit, eye.clone().negate(), opening))
      assert.equal(toggleLayer(toggleLayer(undefined, hit), hit), undefined)
      assert.equal(toggleLayer(anchor((index + 1) % 4), hit), hit)
    }
  }
  assert.equal(probe(new Vector3(0, 0, -1), new Vector3(0, 0, -1)), undefined)
})
test('repeated model visits restore the exact prior rotation, zoom and guide without replaying it', (t) => {
  globalThis.document = new EventTarget()
  t.after(() => delete globalThis.document)
  const mesh = new Mesh()
  const el = new EventTarget()
  const input = controls(
    el,
    mesh,
    new OrthographicCamera(),
    () => {},
    () => {},
    () => {},
  )
  const step = () => input.step(0.04, true, false)
  input.visit(places[0])
  step()
  input.command('ArrowLeft')
  input.command('-')
  const zoom = step(),
    rotation = mesh.quaternion.clone()
  for (let i = 0; i < 3; i++) {
    input.visit(inside)
    assert.equal(step(), 1)
    for (let k = 0; k < 10; k++) input.command('+')
    assert.equal(step(), 2.6)
    input.command('ArrowRight')
    input.command('Home')
    assert.equal(step(), 1)
    assert.ok(mesh.quaternion.angleTo(orientation(inside)) < 1e-6)
    input.visit(places[0], () => assert.fail('stale arrival'))
    assert.equal(step(), zoom)
    assert.ok(mesh.quaternion.equals(rotation))
  }
  input.dispose()
  const wheel = Object.assign(new Event('wheel'), { deltaY: 100 })
  el.dispatchEvent(wheel)
  assert.equal(step(), zoom)
})

import { plates, readings, models } from '../src/atlas/science.ts'
import {
  expandPlates,
  plateAt,
  pole,
  fieldPoint,
  orbit,
  paths,
  radii,
} from '../src/globe/scienceMath.ts'
test('specialized lessons resolve related readings, trips and discoveries', () => {
  for (const t of lessons) {
    assert.equal(
      topics.find((other) => other.id === t.id),
      t,
    )
    assert.equal(t.trip, models[t.id])
    assert.equal(effectiveOverlay('axis', t.trip), 'none')
    for (const key of t.related ?? [])
      assert.ok(topics.some((other) => other.id === key))
    for (const entry of readings[t.id]) {
      assert.ok(entry.name && entry.intro && entry.facts.length)
      assert.ok(!JSON.stringify(entry).includes('undefined'))
      if (entry.destination)
        assert.ok(places.some((p) => p.id === entry.destination))
    }
  }
})
test('PB2002 plate raster, date line, polar caps and motion anchors agree', () => {
  const bytes = readFileSync('public/plates.bin')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const map = expandPlates(view)
  assert.throws(() => expandPlates(new DataView(new ArrayBuffer(0))))
  assert.equal(new Set(map).size, 52)
  for (const [lat, lon, code] of [
    [0, -179, 'PA'],
    [0, 179, 'PA'],
    [-90, 0, 'AN'],
    [90, 0, 'NA'],
    [0, -100, 'NZ'],
    [-20, -60, 'SA'],
    [20, 78, 'IN'],
    [53, 8, 'EU'],
    [46, -128, 'JF'],
  ]) {
    assert.equal(plates[plateAt(map, lat, lon)].code, code)
  }
  plates.forEach((p, i) => {
    assert.equal(plateAt(map, p.lat, p.lon), i)
    assert.ok(
      p.near !== p.code && plates.some((other) => other.code === p.near),
    )
    assert.ok(p.bearing >= 0 && p.bearing < 360 && p.speed > 0)
  })
})
test('tilted dipole traces closed hemisphere pairs in three dimensions', () => {
  assert.ok(Math.abs(coordinates(pole).lat - 80.85) < 1e-6)
  for (const r of [1.33, 1.88]) {
    const north = fieldPoint(r, 45, 0),
      south = fieldPoint(r, 45, 1)
    assert.ok(
      Math.abs(north.length() - 1) < 1e-6 &&
        Math.abs(south.length() - 1) < 1e-6,
    )
    assert.ok(north.y > 0 && south.y < 0 && north.z > 0)
    assert.ok(Math.abs(fieldPoint(r, 45, 0.5).length() - r) < 1e-6)
  }
  assert.equal(readings.field.length, 6)
})
test('compressed solar paths keep planet order, relative speeds and Moon association', () => {
  assert.deepEqual(
    readings.solar.map((e) => e.name),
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
  assert.match(readings.solar[9].detail, /Dwarf planet/)
  assert.equal(radii.length, 11)
  let speed = Infinity
  for (let i = 1; i <= 9; i++) {
    assert.ok(paths[i] > paths[i - 1])
    const angle = orbit(i, 0).angleTo(orbit(i, 1))
    assert.ok(angle > 0 && angle < speed)
    speed = angle
  }
  for (const t of [0, 2, 9])
    assert.ok(orbit(10, t).distanceTo(orbit(3, t)) < 0.1)
})
test('nested model switches restore the original regional camera and keep its trip', (t) => {
  globalThis.document = new EventTarget()
  t.after(() => delete globalThis.document)
  const mesh = new Mesh()
  const input = controls(
    new EventTarget(),
    mesh,
    new OrthographicCamera(),
    () => {},
    () => {},
    () => {},
  )
  const step = () => input.step(0.04, true, false)
  input.visit(places[4])
  step()
  input.command('ArrowRight')
  const zoom = step(),
    q = mesh.quaternion.clone()
  for (const trip of [
    inside,
    topics.find((topic) => topic.id === 'directions').trip,
    models.plates,
    models.field,
    models.volcano,
    models.solar,
  ]) {
    input.visit(trip)
    assert.equal(step(), 1)
    assert.ok(mesh.quaternion.angleTo(orientation(trip)) < 1e-6)
    input.aim(25, 80, 2)
    assert.equal(step(), 2)
  }
  // Skip while the initial geographic flight is still moving.
  input.visit(models.volcano)
  input.step(0.02, false, false)
  input.aim(models.volcano.lat, models.volcano.lon, 1)
  assert.equal(input.step(0.02, false, false), 1)
  assert.ok(mesh.quaternion.angleTo(orientation(models.volcano)) < 1e-6)
  for (let i = 0; i < 10; i++) input.command('+')
  assert.equal(step(), 6)
  input.command('Home')
  assert.equal(step(), 1)
  input.visit(places[4], () => assert.fail('unexpected replay'))
  assert.equal(step(), zoom)
  assert.ok(mesh.quaternion.equals(q))
  input.dispose()
})

import { formatText, measure } from '../src/units.ts'
import { fadeOpacity } from '../src/viewport.ts'
import { closedLine, tailPoint, streamPoint } from '../src/globe/scienceMath.ts'
import {
  duration,
  journey,
  journeyTime,
  playing,
  worlds,
} from '../src/globe/journey.ts'

test('unit defaults and persistence preserve the other settings', () => {
  const stored = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => stored.get(k),
      setItem: (k, v) => stored.set(k, v),
    },
  })
  assert.equal(read().units, 'us')
  stored.set(key, JSON.stringify({ style: 'clay', units: 'invalid' }))
  assert.equal(read().units, 'us')
  save({ ...read(), units: 'metric' })
  assert.deepEqual(read(), { ...defaults, style: 'clay', units: 'metric' })
})
test('display and narration share full unit names, ranges and untouched angles', () => {
  const us = (kind, n, b) => formatText(measure(kind, n, b), 'us')
  assert.equal(us('km', 12742), '7,918 miles')
  assert.equal(us('m', 8849), '29,032 feet')
  assert.equal(us('C', -40, 100), '-40 to 212 degrees Fahrenheit')
  assert.equal(us('rate', 2.54), '1 inch a year')
  assert.equal(us('speed', 100), '62 miles per hour')
  assert.equal(us('area', 100), '39 square miles')
  assert.equal(formatText('90° north', 'us'), '90° north')
  assert.match(
    formatText(layers[0].heat, 'metric'),
    /200 to 400 degrees Celsius/,
  )
  const nemo = places.find((p) => p.id === 'nemo')
  const [imperial, metric] = entries['discover.nemo']
  assert.match(formatText(nemo.facts[0], 'us'), /1,670 miles/)
  assert.match(clips[imperial], /one thousand six hundred seventy miles/)
  assert.match(formatText(nemo.facts[0], 'metric'), /2,688 kilometers/)
  assert.match(
    clips[metric],
    /two thousand six hundred eighty-eight kilometers/,
  )
  assert.match(formatText(places[0].intro, 'us'), /29,032 feet/)
  assert.match(formatText(readings.solar[3].detail, 'us'), /7,918 miles/)
  const all = JSON.stringify([readings, topics, places, layers])
  for (const system of ['us', 'metric']) {
    const text = formatText(all, system)
    assert.doesNotMatch(text, /\[\[\w+:/)
    assert.doesNotMatch(
      text,
      system === 'us'
        ? /kilometers|centimeters|degrees Celsius|\bmeters\b/
        : /miles|inches|degrees Fahrenheit|\d feet/,
    )
  }
})
test('the paper fade is a single transparent-at-rest, non-blurring treatment', () => {
  assert.deepEqual(
    [-50, 0, 14, 47, 80, 120].map(fadeOpacity),
    [0, 0, 0, 0.5, 1, 1],
  )
  const css =
    readFileSync('src/style.css', 'utf8') +
    readFileSync('src/atlas/book.css', 'utf8')
  assert.equal(css.match(/linear-gradient\(/g).length, 1)
  assert.doesNotMatch(css, /backdrop-filter/)
  assert.match(css, /opacity: var\(--fade, 0\)/)
})
test('solar wind compresses the upwind dipole and flows down the tail', () => {
  for (const lon of [90, 270]) {
    for (const t of [0, 1])
      assert.ok(Math.abs(closedLine(2, lon, t, true).length() - 1) < 1e-6)
    assert.equal(closedLine(2, lon, 0.5, false).length(), 2)
    assert.ok(
      closedLine(2, lon, 0.5, true).x > closedLine(2, lon, 0.5, false).x,
    )
  }
  assert.ok(tailPoint(1, 36, 1).x > closedLine(2.33, 90, 0.5, true).x)
  for (let row = 0; row < 28; row++) {
    assert.ok(streamPoint(row, 0).x < 0 && streamPoint(row, 1).x > 4)
    for (let i = 0; i <= 50; i++)
      assert.ok(streamPoint(row, i / 50).length() > 1)
  }
})
test('solar maps exist and Earth reuses its atlas', () => {
  assert.equal(worlds[3], null)
  assert.equal(worlds.length, readings.solar.length)
  worlds.forEach((world, i) => {
    if (!world) return
    assert.equal(world, readings.solar[i].name.toLowerCase())
    const map = readFileSync('public/worlds/' + world + '.webp')
    assert.equal(map.toString('ascii', 8, 12), 'WEBP')
  })
})
test('journey holds the Earth and Moon before automatic playback and honors pause', () => {
  assert.equal(journeyTime(0, 0.02, false, true, false), duration)
  assert.equal(journeyTime(3, 0.02, true, false, false), duration)
  assert.equal(journeyTime(0.1, 0.02, true, false, true), 0)
  assert.equal(journey(0).earth, 1)
  assert.equal(journey(0).moon, 0)
  assert.deepEqual(journey(4.3), journey(5.5))
  assert.ok(journey(4.3).moon > 0.12 && !journey(4.3).reveal)
  assert.ok(journey(8).paths > 0)
  assert.equal(journey(duration).reveal, 1)
  assert.equal(playing(true, 9, false, false, false), false)
  assert.equal(playing(true, duration, false, false, false), true)
  for (const stop of [
    [false, false, false, false],
    [true, true, false, false],
    [true, false, true, false],
    [true, false, false, true],
  ]) {
    const [wanted, ...rest] = stop
    assert.equal(playing(wanted, duration, ...rest), false)
  }
})

import { SolarView, pickWorld, visibleWorlds } from '../src/globe/solarView.ts'
import { Vector2 } from 'three'

test('solar zoom holds its anchor through damping, pans in pixels and orbits around the region', () => {
  const view = new SolarView()
  view.frame(0, 70, 180)
  const q = orientation(models.solar)
  const mercury = orbit(1, 0).multiplyScalar(0.89).applyQuaternion(q)
  const region = new Vector2(mercury.x, mercury.y)
  const anchor = region.clone().multiplyScalar(180).add(view.center)
  view.zoomAt(anchor, 1, 10)
  view.step(0.25)
  assert.ok(
    view.offset.clone().addScaledVector(region, 3.25).distanceTo(region) < 1e-9,
  )
  view.step(1)
  view.pan(-region.x * 180, -region.y * 180, 10)
  view.step(1)
  assert.ok(view.offset.clone().addScaledVector(region, 10).length() < 1e-9)
  const turned = orientation({ lat: 43, lon: 22 })
  view.rotate(q, turned, 10)
  view.step(1)
  const rotated = orbit(1, 0).applyQuaternion(turned).multiplyScalar(8.9)
  assert.ok(view.offset.distanceTo(new Vector2(-rotated.x, -rotated.y)) < 1e-8)
  view.zoomAt(anchor, 10, 1)
  view.step(1)
  assert.equal(view.offset.length(), 0)
})

test('solar picking prioritizes front surfaces, visible names and the nearest small world', () => {
  const worlds = visibleWorlds([
    { i: 3, p: new Vector3(0, 0, 10), r: 10 },
    { i: 10, p: new Vector3(16, 0, 0), r: 3 },
    { i: 1, p: new Vector3(45, 0, 0), r: 6 },
    { i: 9, p: new Vector3(3, 0, -15), r: 4 },
  ])
  assert.deepEqual(
    worlds.map((b) => b.i),
    [3, 10, 1],
  )
  const labels = [{ i: 10, x: 19, y: 20, half: 24 }]
  assert.equal(pickWorld(worlds, labels, 9, 0), 3)
  assert.equal(pickWorld(worlds, labels, 12, 0), 10)
  assert.equal(pickWorld(worlds, labels, 36, 17), 10)
  assert.equal(pickWorld(worlds, labels, 37, 0), 1)
  assert.equal(pickWorld(worlds, labels, 67, 0), 1)
  assert.equal(pickWorld(worlds, labels, 86, 0), undefined)
})

test('only deliberate scene gestures minimize the card and reset restores the solar overview', (t) => {
  globalThis.document = new EventTarget()
  t.after(() => delete globalThis.document)
  const el = new EventTarget()
  el.setPointerCapture = () => {}
  el.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    width: 400,
    height: 800,
  })
  const event = (type, id, x, y) =>
    el.dispatchEvent(
      Object.assign(new Event(type), {
        button: 0,
        pointerId: id,
        clientX: x,
        clientY: y,
      }),
    )
  let selected = false
  const actions = []
  const input = controls(
    el,
    new Mesh(),
    new OrthographicCamera(),
    () => {},
    (reset) => actions.push(reset),
    () => {},
    () => () => assert.fail('unexpected tap'),
    () => selected,
  )
  const tick = () => input.step(0.04, true, false)
  input.visit(models.solar)
  input.solar.frame(0, 70, 180)
  tick()
  el.dispatchEvent(
    Object.assign(new Event('wheel'), {
      deltaY: 1,
      clientX: 200,
      clientY: 330,
    }),
  )
  event('pointerdown', 1, 180, 330)
  event('pointermove', 1, 183, 330)
  event('pointerdown', 2, 220, 330)
  event('pointermove', 2, 221, 330)
  assert.deepEqual(actions, [])
  event('pointermove', 2, 300, 330)
  event('pointermove', 1, 150, 330)
  event('pointerup', 2, 300, 330)
  event('pointerup', 1, 150, 330)
  assert.deepEqual(actions, [false])
  assert.ok(tick() > 3)
  assert.ok(input.solar.offset.x > 0)
  for (let i = 0; i < 22; i++) input.command('+')
  assert.equal(tick(), 24)
  input.command('Home')
  assert.equal(tick(), 1)
  assert.equal(input.solar.offset.length(), 0)
  assert.equal(actions.at(-1), true)
  selected = true
  for (let i = 0; i < 14; i++) input.command('+')
  assert.equal(tick(), 5)
  input.dispose()
})

import { Group, MeshBasicMaterial, DoubleSide } from 'three'
import {
  anchors as volcanoAnchors,
  buildVolcano,
  eruption,
  eruptionDuration,
  probeVolcano,
} from '../src/globe/volcanoModel.ts'
import {
  arrival,
  stages,
  crustFrame,
  turnVolcano,
  homeOffset,
  surfaceY,
  localToEarth,
} from '../src/globe/volcanoFlight.ts'
test('the planetary rim and local ground share one point through zoom and handoff', () => {
  const q = orientation(models.volcano)
  const up = new Vector3(0, 1, 0)
  assert.ok(
    up
      .clone()
      .applyQuaternion(localToEarth)
      .distanceTo(position(models.volcano.lat, models.volcano.lon)) < 1e-8,
  )
  let scale = 1
  for (let i = 0; i <= 100; i++) {
    const f = crustFrame((arrival * i) / 100, q)
    assert.ok(f.phase.scale >= scale)
    scale = f.phase.scale
    const n = up.clone().applyQuaternion(f.view)
    assert.ok(
      f.planet
        .addScaledVector(n, scale)
        .distanceTo(f.mountain.addScaledVector(n, surfaceY * f.unit)) < 1e-8,
    )
  }
  assert.ok(
    crustFrame(arrival - 0.0001, q).view.angleTo(q.multiply(homeOffset)) < 1e-6,
  )
})
test('volcano journey opens before approaching the crust and the demonstration follows the vent', () => {
  assert.equal(stages(0).open, 0)
  assert.equal(stages(2.5).open, 1)
  assert.ok(stages(4).scale > 1)
  assert.equal(stages(arrival).scale, 96)
  assert.equal(eruption(2).burst, 0)
  assert.ok(eruption(3.5).rise === 1 && eruption(3.5).burst > 0)
  assert.equal(eruption(4).flow, 0)
  assert.equal(eruption(eruptionDuration).flow, 1)
  assert.ok(entries['volcano.overview'] && entries['volcano.eruption'])
  assert.equal(readings.volcano.length, 8)
})
test('all eight volcano targets are visible in the home view with continuous crust at rotation limits', () => {
  const group = new Group(),
    mat = new MeshBasicMaterial({ side: DoubleSide })
  const parts = buildVolcano()
  parts.forEach((g, i) => {
    const m = new Mesh(g, mat)
    m.userData.part = i
    group.add(m)
  })
  group.children[5].position.y = 0.465
  group.children[5].scale.setScalar(0.85)
  group.quaternion.copy(orientation({ lat: 16, lon: -8 }))
  for (const radius of [145, 360]) {
    group.scale.setScalar(radius)
    group.updateMatrixWorld()
    volcanoAnchors.forEach((p, i) => {
      const { x, y } = group.localToWorld(p.clone())
      assert.equal(
        probeVolcano(group, x, y, 0)?.index,
        i,
        readings.volcano[i].name,
      )
      assert.equal(probeVolcano(group, x, y)?.index, i)
    })
  }
  group.scale.setScalar(180)
  for (const x of [-15, 15])
    for (const y of [-15, 15]) {
      const q = orientation(models.volcano)
      turnVolcano(q, x, y)
      group.quaternion.copy(q).multiply(homeOffset)
      group.updateMatrixWorld()
      for (const u of [-1.5, 0, 1.5])
        assert.equal(probeVolcano(group, 180 * u, -540, 0)?.index, 7)
    }
  assert.equal(probeVolcano(group, 600, 600), undefined)
  parts.forEach((g) => g.dispose())
  mat.dispose()
})

import {
  bearing,
  delta,
  sector,
  subscribeHeading,
  activateCompass,
  restoreCompass,
} from '../src/atlas/heading.ts'

test('compass uses north-referenced samples and follows the top of the screen', () => {
  const event = { absolute: false, alpha: 30 }
  assert.equal(bearing(event, 0), undefined)
  assert.equal(bearing({ ...event, absolute: true }, 0), 330)
  assert.equal(bearing({ ...event, absolute: true }, 90), 60)
  const apple = {
    ...event,
    webkitCompassHeading: 282,
    webkitCompassAccuracy: 6,
  }
  assert.equal(bearing(apple, 0), 282)
  assert.equal(bearing(apple, 90), 12)
  assert.equal(bearing(apple, -90), 192)
  assert.equal(bearing({ ...apple, webkitCompassAccuracy: -1 }, 0), null)
  assert.equal(bearing({ ...apple, webkitCompassAccuracy: 75 }, 0), null)
  assert.equal(delta(359, 1), 2)
  assert.equal(delta(1, 359), -2)
  for (let i = 0; i < 8; i++) assert.equal(sector(45 * i), i)
  assert.equal(sector(23, 0), 0)
  assert.equal(sector(26, 0), 1)
  assert.ok(entries['compass.overview'])
  assert.match(clips[entries['learn.directions']], /intercardinal/)
})

test('one compass subscription survives model handoff, suspends and respects denial', async (t) => {
  const win = (globalThis.window = Object.assign(new EventTarget(), {
    isSecureContext: true,
    screen: { orientation: { angle: 0 } },
    setTimeout,
    clearTimeout,
  }))
  const doc = (globalThis.document = new EventTarget())
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
  })
  const results = []
  const see = ({ status, angle }) =>
    results.push(status === 'live' ? angle : status)
  const unsupported = subscribeHeading(see)
  assert.equal(results.at(-1), 'unsupported')
  unsupported()
  await Promise.resolve()
  let prompts = 0
  win.DeviceOrientationEvent = {
    requestPermission: async () => {
      prompts++
      return 'granted'
    },
  }
  restoreCompass(true)
  const first = activateCompass()
  assert.equal(prompts, 1)
  const stop = subscribeHeading(see)
  await activateCompass()
  assert.equal(await first, true)
  assert.equal(results.at(-1), 'waiting')
  const emit = (angle) =>
    win.dispatchEvent(
      Object.assign(new Event('deviceorientation'), {
        webkitCompassHeading: angle,
      }),
    )
  emit(282)
  stop()
  await activateCompass()
  const exit = subscribeHeading(see)
  assert.equal(results.at(-1), 'waiting')
  emit(282)
  exit()
  const again = subscribeHeading(see)
  await Promise.resolve()
  assert.equal(results.at(-1), 282)
  doc.hidden = true
  doc.dispatchEvent(new Event('visibilitychange'))
  emit(180)
  assert.equal(results.at(-1), 'waiting')
  doc.hidden = false
  doc.dispatchEvent(new Event('visibilitychange'))
  emit(90)
  assert.equal(results.at(-1), 90)
  assert.equal(prompts, 1)
  win.dispatchEvent(new Event('pagehide'))
  win.dispatchEvent(new Event('pageshow'))
  assert.equal(results.at(-1), 'waiting')
  again()
  await Promise.resolve()

  // Fresh document with persisted refusal: only Settings can retry.
  const fresh = await import('../src/atlas/heading.ts?restart')
  fresh.restoreCompass(false)
  const done = fresh.subscribeHeading(see)
  await fresh.activateCompass()
  assert.equal(results.at(-1), 'denied')
  assert.equal(prompts, 1)
  win.DeviceOrientationEvent.requestPermission = async () => {
    prompts++
    return 'denied'
  }
  assert.equal(await fresh.activateCompass(true), false)
  await fresh.activateCompass()
  emit(180)
  assert.equal(prompts, 2)
  assert.equal(results.at(-1), 'denied')
  done()
  await Promise.resolve()
})

import {
  discovery,
  hemispheres,
  includesEntry,
  markerHits,
} from '../src/atlas/context.ts'

test('focused lessons filter the shared world and fly to the matching card', () => {
  for (const [id, count] of [
    ['continents', 7],
    ['oceans', 5],
    ['poles', 2],
  ]) {
    const lesson = topics.find((t) => t.id === id)
    const eligible = world.filter((e) => includesEntry(lesson.trip.context, e))
    assert.equal(eligible.length, count)
    assert.deepEqual(
      lesson.sections.filter((s) => s.trip).map((s) => s.trip.focus),
      eligible,
    )
    for (const { entry, trip } of lesson.sections.filter((s) => s.trip)) {
      assert.equal(trip.context, lesson.trip.context)
      assert.equal(trip.lat, entry.lat)
      assert.equal(trip.lon, entry.lon)
      assert.ok(entries['geo.' + entry.id + '.read'])
    }
  }
  const land = topics.find((t) => t.id === 'land')
  assert.equal(
    world.filter((e) => includesEntry(land.trip.context, e)).length,
    12,
  )
  for (const { title, trip } of land.sections.filter((s) => s.trip)) {
    assert.equal(trip.destination.category, title)
    assert.ok(places.includes(trip.destination))
  }
})

test('each hemisphere selects its geographic side and matching recording', () => {
  const halves = topics.find((t) => t.id === 'halves')
  assert.equal(halves.trip, hemispheres[0].trip)
  for (const [i, h] of hemispheres.entries()) {
    const section = halves.sections.find((s) => s.title === h.title)
    assert.equal(section.trip.hemisphere, i)
    const axis = i < 2 ? 'y' : 'x'
    assert.equal(h.trip.overlay, i < 2 ? 'northSouth' : 'eastWest')
    const center = position(h.trip.lat, h.trip.lon)
    assert.ok(center[axis] * h.sign > 0)
    assert.equal(h.sign, i % 2 ? -1 : 1)
    assert.ok(clips[entries[h.id]].includes(h.title))
  }
})

test('discovery resolves every catalog point and offers nearby alternatives', () => {
  const points = places.map(({ lat, lon }, index) => ({
    index,
    x: lon * 10,
    y: lat * 10,
  }))
  for (const p of points)
    assert.equal(markerHits(points, p.x, p.y)[0], places[p.index])
  assert.deepEqual(
    markerHits(
      [
        { index: 3, x: 4, y: 3 },
        { index: 1, x: 0, y: 0 },
      ],
      0,
      0,
    ),
    [places[1], places[3]],
  )
  assert.deepEqual(markerHits(points, 9000, 0), [])
})

test('interrupted or replaced learning flights cannot reopen cards after exit', (t) => {
  globalThis.document = new EventTarget()
  t.after(() => delete globalThis.document)
  const mesh = new Mesh()
  const noop = () => {}
  const control = controls(
    new EventTarget(),
    mesh,
    new OrthographicCamera(),
    noop,
    noop,
    noop,
  )
  const step = () => control.step(0.04, true, false)
  const target = topics.find((t) => t.id === 'land').sections[0].trip
  const previous = mesh.quaternion.clone()
  const stale = () => assert.fail('stale arrival')
  control.visit(target, stale)
  control.step(0.04, false, false)
  control.cancelVisit()
  step()
  control.visit(target, stale)
  control.visit(discovery)
  step()
  control.visit(target, stale)
  control.visit()
  assert.equal(step(), 1)
  assert.ok(mesh.quaternion.equals(previous))
  control.dispose()
})

test('Discovery flights bring visible markers closer without pullback or extra roll', () => {
  for (const place of places) {
    const q = orientation(place)
    q.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 1))
    const centered = q.clone()
    q.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 1.2))
    const flight = Flight.toMarker(q, 1, place)
    let zoom = 1
    let distance = Math.sin(1.2)
    while (!flight.done) {
      const next = flight.step(q, 0.04, false)
      const point = position(place.lat, place.lon).applyQuaternion(q)
      const offset = next * Math.hypot(point.x, point.y)
      assert.ok(next >= zoom && next <= maxZoom)
      assert.ok(offset <= distance + 1e-8)
      distance = offset
      zoom = next
    }
    assert.equal(zoom, place.zoom)
    assert.ok(q.angleTo(centered) < 1e-6)
    const close = Flight.toMarker(q, maxZoom, place)
    assert.equal(close.step(q, 0, true), maxZoom)
    assert.ok(q.angleTo(centered) < 1e-6)
  }
})

test('Discovery marker flights can be superseded, stopped, reset and exited', (t) => {
  globalThis.document = new EventTarget()
  t.after(() => delete globalThis.document)
  const mesh = new Mesh()
  const noop = () => {}
  const actions = []
  const el = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 800 }),
  })
  const control = controls(
    el,
    mesh,
    new OrthographicCamera(),
    noop,
    (reset) => actions.push(reset),
    noop,
  )
  t.after(() => control.dispose())
  const step = (reduced = true) => control.step(0.04, reduced, false)
  const previous = mesh.quaternion.clone()
  control.visit(discovery)
  step()
  control.focusMarker(places[0])
  step(false)
  const other = places[1]
  control.focusMarker(other)
  step()
  assert.ok(
    position(other.lat, other.lon).applyQuaternion(mesh.quaternion).z > 0.99999,
  )
  control.focusMarker(places[2])
  const zoom = step(false)
  const stopped = mesh.quaternion.clone()
  control.cancelVisit()
  assert.equal(step(), zoom)
  assert.ok(mesh.quaternion.equals(stopped))
  control.command('Home')
  assert.equal(step(), 1)
  assert.ok(mesh.quaternion.angleTo(orientation(discovery)) < 1e-6)
  control.focusMarker(other)
  step(false)
  control.visit()
  assert.equal(step(), 1)
  assert.ok(mesh.quaternion.equals(previous))

  // Flights and button taps leave the card open. A wheel gesture minimizes it.
  control.visit(discovery)
  step()
  control.command('north', true)
  assert.deepEqual(actions, [true])
  el.dispatchEvent(
    Object.assign(new Event('wheel'), {
      deltaY: 32,
      clientX: 200,
      clientY: 330,
    }),
  )
  assert.deepEqual(actions, [true, false])
})

import { localDay, rotation } from '../src/atlas/daily.ts'

test('each category has a full daily cycle independent of registry order', () => {
  for (const category of categories) {
    const members = places.filter((p) => p.category === category)
    const pick = rotation(category, places)
    const reversed = rotation(category, [...places].reverse())
    const seen = new Set()
    for (let day = 0; day < members.length; day++) {
      const { featured, remaining } = pick(day)
      assert.equal(featured, reversed(day).featured)
      assert.equal(featured, pick(day + members.length).featured)
      assert.deepEqual(
        remaining,
        members.filter((p) => p.id !== featured.id),
      )
      seen.add(featured)
    }
    assert.deepEqual(seen, new Set(members))
  }
})

test('daily features adapt to small and changing inventories', () => {
  const a = places[0],
    b = places.find((p) => p !== a && p.category === a.category)
  assert.equal(rotation(a.category, [])(0), undefined)
  const pair = rotation(a.category, [a, b])
  assert.deepEqual(
    new Set([pair(0).featured, pair(1).featured]),
    new Set([a, b]),
  )
  assert.deepEqual(rotation(a.category, [b])(5), {
    category: a.category,
    featured: b,
    remaining: [],
  })
})

test('local dates advance once across leap day, midnight, year and clock changes', () => {
  const before = process.env.TZ
  try {
    for (const zone of ['America/New_York', 'Pacific/Auckland']) {
      process.env.TZ = zone
      for (const [m, d] of [
        [1, 28],
        [1, 29],
        [2, 10],
        [3, 7],
        [8, 29],
        [10, 3],
        [11, 31],
      ]) {
        const day = localDay(new Date(2024, m, d))
        assert.equal(localDay(new Date(2024, m, d, 23, 59)), day)
        assert.equal(localDay(new Date(2024, m, d + 1)), day + 1)
      }
    }
  } finally {
    if (before === undefined) delete process.env.TZ
    else process.env.TZ = before
  }
})

import { humanCategory } from '../src/atlas/human.ts'
import { arrivalReading, destination } from '../src/narration/ids.ts'

test('human geography uses paired 2025 urban estimates and a seasonal station', () => {
  const profiles = markersFor([humanCategory]).map(({ place }) => place)
  assert.ok(
    profiles.some(
      (p) => p.id === 'mcmurdo-station' && p.profile.kind === 'station',
    ),
  )
  const groups = new Map()
  for (const place of profiles) {
    const p = place.profile
    assert.ok(place.gallery.length >= 1)
    assert.ok(place.facts.length >= 4 && p.history && p.life)
    assert.ok(
      p.references.every((r) => r.claims && r.title && r.publisher && r.year),
    )
    assert.equal(place.zoom, maxZoom)
    const full = entries[destination(place.id)],
      short = entries[arrivalReading(place.id)]
    assert.ok(full && short && full !== short)
    if (p.kind === 'station') {
      assert.equal(p.continent, 'Antarctica')
      assert.ok(!('rank' in p) && !('population' in p))
      if (place.id === 'mcmurdo-station')
        for (const pair of [short, full]) {
          assert.match(clips[pair[0]], /about zero degrees Fahrenheit/)
          assert.match(clips[pair[1]], /minus eighteen degrees Celsius/)
        }
    } else {
      assert.equal(p.year, 2025)
      assert.equal(p.definition, 'Degree of Urbanisation')
      assert.ok(Number.isInteger(p.population) && p.population > 0)
      assert.ok(clips[short].includes('million people'))
      if (!groups.has(p.continent)) groups.set(p.continent, [])
      groups.get(p.continent).push(p)
    }
  }
  assert.equal(groups.size, 6)
  for (const group of groups.values()) {
    assert.deepEqual(
      group.map((c) => c.rank),
      [1, 2],
    )
    assert.ok(group[0].population > group[1].population)
  }
})
test('combining filters retains registry indices and excludes hidden places', () => {
  const natural = categories.filter((c) => c !== humanCategory)
  assert.equal(
    markersFor(natural).length,
    places.filter((p) => !p.profile).length,
  )
  const combined = markersFor(['Rivers', humanCategory])
  assert.equal(
    combined.length,
    places.filter((p) => p.category === 'Rivers' || p.profile).length,
  )
  assert.ok(combined.every(({ index, place }) => places[index] === place))
  assert.deepEqual(markersFor([]), [])
})

import {
  Terrain,
  count,
  sea,
  floor,
  peak,
  section,
} from '../src/craft/terrain.ts'
test('Planetcraft has a closed shared mesh and reversible radial coastlines and peaks', () => {
  const t = new Terrain(new Float32Array(count))
  t.colors('#00ff00', '#ff0000')
  t.flush()
  assert.equal(t.points.length, count)
  const edges = new Map()
  const triangles = t.mesh.index.array
  assert.equal(triangles.length, 32768 * 3)
  const normal = new Vector3()
  for (let i = 0; i < triangles.length; i += 3) {
    const a = t.points[triangles[i]],
      b = t.points[triangles[i + 1]],
      c = t.points[triangles[i + 2]]
    assert.ok(normal.crossVectors(a, b).dot(c) > 0)
  }
  for (let i = 0; i < triangles.length; i++) {
    const a = triangles[i],
      b = triangles[i % 3 === 2 ? i - 2 : i + 1]
    const key = Math.min(a, b) * count + Math.max(a, b)
    edges.set(key, (edges.get(key) ?? 0) + 1)
  }
  assert.ok([...edges.values()].every((n) => n === 2))
  const [north, south, east, front, west] = t.points
  for (const p of [north, south, east]) t.stroke(p, p, 0.55, -0.065)
  assert.ok(t.heights[0] < sea && t.heights[1] < sea && t.heights[2] < sea)
  t.stroke(east, east, 0.15, 0.11)
  assert.ok(t.heights[2] > sea)
  assert.ok(t.points.some((p, i) => p.dot(east) > 0.97 && t.heights[i] < sea))
  t.stroke(front, west, 0.18, 0.8)
  assert.ok(
    t.points.every(
      (p, i) => p.y !== 0 || p.z < 0 || p.x > 0 || t.heights[i] > 0,
    ),
  )
  for (let i = 0; i < 50; i++) t.stroke(front, front, 0.2, 0.02)
  t.flush()
  const { position, color } = t.mesh.attributes
  assert.ok(position.getZ(3) > 1.13 && color.getY(3) > 0.9)
  t.stroke(front, front, 0.2, -0.06)
  t.flush()
  assert.ok(position.getZ(3) < 1.1 && color.getY(3) < 0.3)
  assert.ok(
    t.heights.every((h) => h >= Math.fround(floor) && h <= Math.fround(peak)),
  )
  assert.ok(
    t.heights.every(
      (h, i) => Math.abs(t.points[i].x * (1 + h) - position.getX(i)) < 1e-6,
    ),
  )
})

import { advanceCut, sweep } from '../src/craft/cutaway.ts'
test('Planetcraft reverses one cutaway sweep and rejoins the sculpted meridians', () => {
  const half = advanceCut(0, true, 0.36, false)
  assert.equal(half, 0.5)
  assert.equal(advanceCut(half, false, 0.36, false), 0)
  assert.equal(advanceCut(0, true, 0, true), 1)
  assert.equal(advanceCut(1, false, 0, true), 0)
  const terrain = new Terrain(
    Float32Array.from({ length: count }, (_, i) => 0.06 * Math.sin(i)),
  )
  const heights = terrain.heights.slice()
  const rock = section(terrain, false),
    water = section(terrain, true)
  const cut = sweep(terrain, rock, water)
  const original = [rock, water].map((g) => g.attributes.position.array.slice())
  for (const t of [0.25, 0.5, 0.8, 0.3, 1]) {
    cut.move(t)
    for (const [i, g] of [rock, water].entries()) {
      const pos = g.attributes.position
      for (let j = 0; j < pos.count; j++) {
        const point = new Vector3().fromBufferAttribute(pos, j)
        assert.ok(point.length() > 0.889 && point.length() < 1.061)
        assert.ok(
          Math.abs(
            cut.planes[j < pos.count / 2 ? 0 : 1].distanceToPoint(point),
          ) < 1e-6,
        )
      }
      if (t === 1)
        assert.ok(
          pos.array.every((v, k) => Math.abs(v - original[i][k]) < 1e-6),
        )
    }
  }
  assert.deepEqual(terrain.heights, heights)
})

import { frameFlight, frameStudio } from '../src/craft/framing.ts'
import { gestures } from '../src/craft/gestures.ts'

test('studio camera centers the planet in the guide and picks across the whole canvas', () => {
  for (const [width, height, guide] of [
    [390, 844, { left: 12, top: 72, width: 366, height: 465 }],
    [844, 390, { left: 44, top: 56, width: 392, height: 310 }],
  ]) {
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 30)
    camera.position.z = 8
    camera.updateMatrixWorld()
    const { x, y, span } = frameStudio(camera, width, height, guide)
    for (const zoom of [1, 2.5, 3.6]) {
      camera.zoom = zoom
      camera.updateProjectionMatrix()
      const p = new Vector3().project(camera)
      assert.ok(Math.abs(((p.x + 1) * width) / 2 - x) < 1e-6)
      assert.ok(Math.abs(((1 - p.y) * height) / 2 - y) < 1e-6)
      const ray = new Raycaster()
      ray.setFromCamera(
        new Vector2((2 * (x + 40)) / width - 1, 1 - (2 * (y - 18)) / height),
        camera,
      )
      assert.ok(Math.abs(ray.ray.origin.x - 40 / (span * 0.435 * zoom)) < 1e-6)
      assert.ok(Math.abs(ray.ray.origin.y - 18 / (span * 0.435 * zoom)) < 1e-6)
      if (zoom === 3.6) assert.ok(y - span * 0.435 * zoom < 0)
    }
  }
})
test('planet flights join the orbit and measured studio at the same pixel centers and radii in both directions', () => {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 30)
  const layout = frameStudio(camera, 390, 844, {
    left: 12,
    top: 72,
    width: 366,
    height: 465,
  })
  const orbit = new Vector3(-86, 121, 40)
  for (const zoom of [1, 2.5]) {
    for (const t of [0, 0.5, 1, 0.5, 0]) {
      frameFlight(camera, layout, zoom, orbit, 17, t)
      const center = new Vector3().project(camera)
      const edge = new Vector3(1, 0, 0).project(camera)
      assert.ok(
        Math.abs((center.x + 1) * 195 - (109 * (1 - t) + layout.x * t)) < 1e-6,
      )
      assert.ok(
        Math.abs((1 - center.y) * 422 - (301 * (1 - t) + layout.y * t)) < 1e-6,
      )
      assert.ok(
        Math.abs(
          (edge.x - center.x) * 195 -
            (17 * (1 - t) + layout.span * 0.435 * zoom * t),
        ) < 1e-6,
      )
    }
  }
})

test('Planetcraft groups a stroke for undo and switches to navigation until both fingers lift', (t) => {
  globalThis.document = new EventTarget()
  globalThis.window = new EventTarget()
  t.after(() => {
    delete globalThis.document
    delete globalThis.window
  })
  const canvas = Object.assign(new EventTarget(), {
    clientWidth: 400,
    clientHeight: 400,
    setPointerCapture() {},
  })
  const terrain = new Terrain(new Float32Array(count)),
    planet = new Mesh()
  let ratio = 1,
    moves = 0,
    taps = 0,
    outline
  const input = gestures(
    canvas,
    planet,
    terrain,
    (p) => new Vector3(p.x / 100, 0, 1).normalize(),
    (r) => (ratio *= r),
    () => {},
    () => {},
    undefined,
    () => moves++,
    (point, radius) => {
      outline = point && radius
    },
    undefined,
    () => taps++,
  )
  t.after(() => input.dispose())
  function send(type, x, pointerId = 1) {
    canvas.dispatchEvent(
      Object.assign(new Event('pointer' + type), {
        button: 0,
        pointerId,
        clientX: x,
        clientY: 0,
      }),
    )
  }
  send('down', 0)
  send('move', 1)
  send('up', 1)
  assert.equal(moves, 0)
  assert.equal(taps, 1)
  send('down', 0)
  send('down', 30, 2)
  send('up', 30, 2)
  send('up', 0)
  send('down', 0)
  send('cancel', 0)
  send('down', 0)
  send('move', 8)
  send('move', 15)
  send('up', 15)
  assert.equal(moves, 1)
  input.configure('Raise', 0.25)
  send('down', 0)
  assert.equal(outline, 0.25)
  send('move', 20)
  input.tick()
  send('up', 40)
  assert.equal(outline, undefined)
  assert.equal(moves, 1)
  assert.ok(terrain.heights.some(Boolean))
  input.undo()
  assert.ok(!terrain.heights.some(Boolean))
  // Reclassifying an already visible stroke must also roll it back.
  for (const cancel of [
    () => send('cancel', 20),
    () =>
      canvas.dispatchEvent(
        Object.assign(new Event('lostpointercapture'), { pointerId: 1 }),
      ),
    () => window.dispatchEvent(new Event('blur')),
    () => document.dispatchEvent(new Event('visibilitychange')),
    () => canvas.dispatchEvent(new Event('webglcontextlost')),
    () => input.configure('Lower', 0.25),
  ]) {
    input.configure('Raise', 0.25)
    send('down', 0)
    send('move', 20)
    input.tick()
    assert.ok(terrain.heights.some(Boolean))
    cancel()
    send('up', 20)
    assert.ok(!terrain.heights.some(Boolean))
  }
  input.configure('Raise', 0.25)
  send('down', 0)
  send('move', 10)
  input.tick()
  assert.ok(terrain.heights.some(Boolean))
  send('down', 30, 2)
  send('move', 50, 2)
  send('up', 50, 2)
  send('move', 30)
  input.tick()
  send('up', 30)
  assert.equal(ratio, 2)
  assert.equal(moves, 2)
  assert.equal(taps, 1)
  assert.equal(outline, undefined)
  assert.ok(planet.quaternion.y !== 0)
  assert.ok(!terrain.heights.some(Boolean))
})

import { fresh, valid, load, write } from '../src/craft/storage.ts'
import { orbitMeshes } from '../src/craft/orbitMesh.ts'
test('orbital relief preserves the saved coastline, snow and one independent mesh per world', () => {
  const model = orbitMeshes()
  const w = fresh()
  w.heights[0] = floor
  w.heights[1] = peak
  const before = w.heights.slice()
  const mesh = model.land(w)
  const position = mesh.attributes.position
  assert.equal(position.count, 1026)
  assert.equal(mesh.index.count, 2048 * 3)
  const v = (i) => new Vector3().fromBufferAttribute(position, i)
  const ids = [...Array(position.count).keys()]
  const north = ids.find((i) => v(i).y > 0.9 && v(i).x === 0 && v(i).z === 0)
  const south = ids.find((i) => v(i).y < -0.9 && v(i).x === 0 && v(i).z === 0)
  assert.ok(v(north).y < sea + 1)
  assert.ok(Math.abs(v(south).length() - (1 + peak)) < 1e-6)
  assert.equal(mesh.attributes.color.getX(south), 1)
  for (let i = 0; i < mesh.index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((n) => v(mesh.index.getX(i + n)))
    assert.ok(b.sub(a).cross(c.sub(a)).dot(a) > 0)
  }
  const close = model.land(w, true)
  assert.equal(close.index.count, 32768 * 3)
  assert.equal(model.closeWater().index.count, close.index.count)
  assert.equal(model.closeWater(), model.closeWater())
  model.land(fresh())
  assert.equal(close.attributes.position.getY(0), Math.fround(1 + floor))
  assert.ok(v(north).y < sea + 1)
  assert.deepEqual(w.heights, before)
})
import {
  MAX_SAVED_PLANETS,
  checkSave,
  migrate,
  SystemFull,
} from '../src/craft/storage.ts'
test('legacy Planetcraft migration keeps exact terrain and distinguishes edits from new worlds', () => {
  const old = {
    ...fresh(),
    name: 'Quark',
    stage: 6,
    preview: 'data:image/webp;base64,test',
  }
  delete old.id
  old.heights[24] = -0.04
  const draft = { ...structuredClone(old), stage: 4 }
  draft.heights[24] = 0.11
  const migrated = migrate(old, draft)
  assert.deepEqual(migrated.planets, [{ ...old, id: 'saved', revision: 1 }])
  assert.deepEqual(migrate(migrated.planets[0], draft), migrated)
  assert.equal(migrated.draft.id, migrated.planets[0].id)
  assert.notEqual(migrated.draft.heights[24], migrated.planets[0].heights[24])
  const next = migrate(old, { ...draft, created: old.created + 100 })
  assert.notEqual(next.draft.id, next.planets[0].id)
  assert.equal(next.draft.revision, undefined)
  assert.throws(() => migrate({ ...old, version: 2 }))
})
test('full systems accept edits but reject extra, duplicate, stale and deleted worlds', () => {
  const order = Array.from({ length: MAX_SAVED_PLANETS }, () => fresh().id)
  assert.equal(new Set(order).size, MAX_SAVED_PLANETS)
  const current = { ...fresh(), stage: 6, id: order[1], revision: 3 }
  const renamed = { ...current, name: 'Another name' }
  checkSave(order, renamed, current)
  assert.throws(() => checkSave(order, fresh()), SystemFull)
  assert.throws(
    () => checkSave(order, { ...fresh(), id: current.id }, current),
    /Duplicate/,
  )
  assert.throws(
    () => checkSave(order, { ...current, revision: 2 }, current),
    /changed/,
  )
  order.splice(1, 1)
  assert.throws(() => checkSave(order, renamed), /changed/)
  checkSave(order, fresh())
  assert.equal(order.indexOf(current.id), -1)
})
test('Editable world snapshots validate topology and reproduce displaced positions exactly', () => {
  const world = fresh()
  world.colors[0] = '#e772a9'
  world.name = 'Luna 🌎'
  const terrain = new Terrain(world.heights)
  terrain.stroke(terrain.points[0], terrain.points[2], 0.24, -0.44)
  terrain.stroke(terrain.points[3], terrain.points[3], 0.16, 0.13)
  const copy = structuredClone(world)
  assert.ok(valid(copy))
  const restored = new Terrain(copy.heights)
  assert.deepEqual(
    restored.mesh.attributes.position.array,
    terrain.mesh.attributes.position.array,
  )
  assert.ok(!valid({ ...copy, topology: 'future' }))
  assert.ok(!valid({ ...copy, heights: new Float32Array(15) }))
  copy.heights[1] = NaN
  assert.ok(!valid(copy))
})

test('Planetcraft retries a failed open even after a rejected draft checkpoint', async (t) => {
  let attempts = 0
  globalThis.indexedDB = {
    open() {
      throw new Error('open attempt ' + ++attempts)
    },
  }
  t.after(() => delete globalThis.indexedDB)
  await assert.rejects(write(fresh()), /open attempt 1/)
  await assert.rejects(load(), /open attempt 2/)
})

import { rotation as idleRotation } from '../src/craft/rotation.ts'
test('completed planet turns by elapsed time, sleeps through input and cancels delayed resumes', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let wakes = 0
  const spin = idleRotation(() => wakes++)
  assert.equal(spin.step(0), undefined)
  spin.enable(true)
  assert.equal(spin.step(10), 0)
  assert.ok(Math.abs(spin.step(1010) - (2 * Math.PI) / 90) < 1e-10)
  spin.interact(true)
  t.mock.timers.tick(4000)
  assert.equal(spin.step(5010), undefined)
  spin.interact(false)
  t.mock.timers.tick(2900)
  spin.interact(false)
  t.mock.timers.tick(2999)
  assert.equal(wakes, 0)
  assert.equal(spin.step(10909), undefined)
  t.mock.timers.tick(1)
  assert.equal(wakes, 1)
  assert.equal(spin.step(10910), 0)
  assert.ok(spin.step(10926) > 0)
  spin.interact(false)
  spin.enable(false)
  t.mock.timers.tick(5000)
  assert.equal(wakes, 1)
  assert.equal(spin.step(16000), undefined)
  spin.enable(true)
  assert.equal(spin.step(60000), 0)
})

import { knownReader } from '../src/preferences.ts'
import { audioResponse, verified } from '../scripts/media.mjs'
import { inventory } from '../scripts/inventory.mjs'
import { readdirSync, statSync } from 'node:fs'

test('launch recognises each preference generation independently of media storage', () => {
  const original = globalThis.localStorage
  try {
    const values = new Map()
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k) => values.get(k),
        setItem: (k, v) => values.set(k, v),
      },
    })
    assert.equal(knownReader(), false)
    for (const old of ['little-atlas.v1', 'little-atlas.v2', key]) {
      values.clear()
      values.set(old, '{}')
      assert.equal(knownReader(), true)
    }
    values.clear()
    save(read())
    assert.ok(knownReader())
    assert.deepEqual(read(), defaults)
  } finally {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: original,
    })
  }
})

test('complete files only, with inclusive, suffix and unsatisfiable audio ranges', async () => {
  const data = '0123456789'
  const asset = {
    bytes: 10,
    digest: createHash('sha256').update(data).digest('base64'),
  }
  assert.ok(await verified(new Response(data), asset))
  for (const r of [
    new Response(data, { status: 206 }),
    new Response('01'),
    new Response('012345678x'),
  ])
    assert.equal(await verified(r, asset), false)
  for (const [range, status, text, content] of [
    [null, 200, data, null],
    ['bytes=0-1', 206, '01', 'bytes 0-1/10'],
    ['bytes=8-', 206, '89', 'bytes 8-9/10'],
    ['bytes=-3', 206, '789', 'bytes 7-9/10'],
    ['bytes=7-55', 206, '789', 'bytes 7-9/10'],
    ['bytes=10-', 416, '', 'bytes */10'],
  ]) {
    const r = await audioResponse(new Response(data), range)
    assert.equal(r.status, status)
    assert.equal(await r.text(), text)
    assert.equal(r.headers.get('Content-Range'), content)
    assert.equal(r.headers.get('Content-Length'), String(text.length))
    assert.equal(r.headers.get('Accept-Ranges'), 'bytes')
    assert.equal(r.headers.get('Content-Type'), 'audio/mpeg')
  }
})

test('generated library covers all galleries and voice variants once, keeping only essential clips in the shell', async () => {
  const files = readdirSync('public', { recursive: true }).flatMap((url) => {
    const stat = statSync('public/' + url)
    return stat.isFile() ? [{ url, size: stat.size }] : []
  })
  const { manifest } = await inventory(files, 'public')
  for (const photo of ['blue-marble.jpg', 'earth-limb.jpg'])
    assert.ok(manifest.some((file) => file.url === photo && !file.deferred))
  const audio = manifest.filter((f) => f.url.endsWith('.mp3'))
  assert.equal(audio.length, new Set(Object.values(entries).flat()).size)
  assert.equal(audio.filter((f) => !f.deferred).length, 15)
  assert.ok(
    audio.some((f) => !f.deferred && f.url === clipPath('atlas.welcome', 'us')),
  )
  assert.ok(
    manifest
      .filter((f) => f.url.startsWith('photography/field/'))
      .every((f) => f.deferred),
  )
  await assert.rejects(
    inventory(
      files.filter((f) => f.url !== audio[0].url),
      'public',
    ),
    /Missing offline asset/,
  )
})

import { bookVisit } from '../src/atlas/routes.ts'
import { YearClock, calendar, events, tilt } from '../src/globe/year.ts'
import { chapters, planetReading } from '../src/atlas/homePlanet.ts'

test('only explicit book visits carry a return destination', () => {
  for (const p of ['Learn', 'Discover', 'Explore', 'Settings']) {
    assert.equal(bookVisit(p, false), false)
    assert.equal(bookVisit(p, true), p === 'Learn' || p === 'Discover')
  }
  assert.ok(isTemporary(topics.find((t) => t.id === 'motion').trip))
})
test('a fixed tilted axis points sunward in June, away in December and sideways at the equinoxes', () => {
  const north = new Vector3(-Math.sin(tilt), Math.cos(tilt), 0)
  const seasons = ['Spring', 'Summer', 'Autumn', 'Winter']
  for (const [i, e] of events.entries()) {
    const { x, z, north: n, south: s } = calendar(e.day)
    const light = new Vector3(-x, 0, -z)
    assert.ok(
      Math.abs(north.dot(light) - [0, Math.sin(tilt), 0, -Math.sin(tilt)][i]) <
        1e-10,
    )
    assert.equal(n, seasons[i])
    assert.equal(s, seasons[(i + 2) % 4])
    assert.equal(calendar(e.day - 1).north, seasons[(i + 3) % 4])
  }
  const start = calendar(0),
    end = calendar(365)
  assert.equal(end.date, 'December 31')
  assert.ok(Math.hypot(end.x - start.x, end.z - start.z) < 1e-9)
})
test('the annual clock separates spin, seeking, automatic playback and reduced motion', () => {
  const clock = new YearClock()
  clock.step(6, false)
  assert.equal(clock.day, 0)
  const spin = clock.spin
  clock.toggle()
  clock.step(30, false)
  assert.equal(clock.day, 182.5)
  assert.notEqual(clock.spin, spin)
  clock.seek(78.25)
  assert.equal(clock.day, 78.25)
  assert.equal(clock.playing, false)
  clock.seek(0)
  clock.toggle()
  clock.step(59, false)
  assert.equal(clock.playing, true)
  clock.step(1.01, false)
  assert.equal(clock.day, 365)
  assert.equal(clock.playing, false)
  clock.toggle()
  assert.equal(clock.day, 0)
  const still = new YearClock()
  assert.equal(still.step(0.01, true), false)
  assert.equal(still.elapsed, 6)
  assert.equal(still.spin, 0)
})
test('all twelve chapters and the challenge have narration with unit-specific facts and distances', () => {
  assert.equal(chapters.length, 12)
  assert.equal(planetReading.length, 15)
  for (const id of [...planetReading, 'motion.year']) {
    assert.ok(entries[id])
    assert.equal(
      Array.isArray(entries[id]),
      ['planet.size', 'planet.facts'].includes(id),
    )
  }
  for (const chapter of chapters)
    for (const id of chapter.links ?? [])
      assert.ok(topics.some((t) => t.id === id))
})

test('annual framing keeps the complete orbit and Earth within the viewport', () => {
  for (const [w, h] of [
    [390, 844],
    [320, 568],
    [768, 1024],
    [844, 390],
  ]) {
    const { x, y, r } = frame(w, h, 0, 0, true)
    assert.ok(Math.abs(x) + 0.98 * r < w / 2)
    assert.ok(Math.abs(y) + 0.78 * r < h / 2)
  }
  assert.ok(frame(390, 844, 0, 0, true).r >= 158 * 1.2)
})

import { exploreTool } from '../src/atlas/exploration.ts'
test('Explore tools resolve one existing lesson and one diagram or interactive model', () => {
  assert.equal(new Set(toolIds).size, 13)
  assert.equal(exploreTool('none').lesson, undefined)
  for (const id of toolIds.slice(1)) {
    const { lesson, overlay, trip } = exploreTool(id)
    assert.ok(lesson && topics.includes(lesson))
    if (overlayIds.includes(id)) {
      assert.equal(overlay, id)
      assert.equal(
        lesson.id,
        id === 'grid' ? 'maps' : id === 'axis' ? 'motion' : 'halves',
      )
      assert.equal(trip, undefined)
    } else {
      assert.equal(overlay, 'none')
      assert.equal(trip, lesson.trip)
      assert.ok(isTemporary(trip))
    }
  }
  assert.ok(exploreTool('directions').trip.compass)
  assert.ok(exploreTool('motion').trip.year)
})
test('Explore restores legacy diagrams and model choices, but never a disabled or unknown tool', () => {
  const prior = { units: 'metric', compass: false, hideCraftWelcome: true }
  let stored = JSON.stringify({ ...prior, overlay: 'northSouth' })
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => stored,
      setItem: (_, value) => {
        stored = value
      },
    },
  })
  assert.deepEqual(read(), { ...defaults, ...prior, overlay: 'northSouth' })
  save({ ...read(), overlay: 'motion' })
  assert.equal(read().overlay, 'motion')
  save({ ...read(), showOverlays: false })
  assert.deepEqual(read(), { ...defaults, ...prior, showOverlays: false })
  save({ ...read(), showOverlays: true })
  assert.equal(read().overlay, 'none')
  save({ ...read(), overlay: 'missing' })
  assert.equal(read().overlay, 'none')
})

import { verify, permitted } from '../scripts/narration/guard.mjs'
import { obsolete, contract, blob } from '../scripts/narration/management.mjs'
import { verifyPhoto } from '../scripts/photography.mjs'
test('administration catalog pins audio bytes and never retires shared variants', () => {
  const data = JSON.parse(readFileSync('scripts/narration/studio.json'))
  assert.deepEqual(data.config, {
    model: 'kokoro-v1.0.int8',
    voice: 'af_heart',
    language: 'en-us',
    speed: 0.96,
    revision: 1,
  })
  assert.equal(
    contract(data.files),
    readFileSync('scripts/narration/studio.json', 'utf8'),
  )
  const [us, metric] = entries['solar.earth.read']
  assert.deepEqual(obsolete({ old: [us, metric] }, { shared: metric }), [us])
  assert.equal(
    data.files[us].blob,
    blob(readFileSync('public/narration/' + us + '.mp3')),
  )
  assert.notEqual(blob(Buffer.from('invalid')), data.files[us].blob)
  assert.equal(data.owners['discover.everest'], 'discover:everest')
})
test('generation rejects stale heads, spoofed origins, executable and protected paths', () => {
  const repo = { id: 1513323737, full_name: 'fullstackraven/little-atlas' }
  const id = 'c'.repeat(64),
    head = 'a'.repeat(40),
    base = 'b'.repeat(40)
  const pr = {
    number: 4,
    user: { type: 'Bot', login: 'atlas[bot]' },
    state: 'open',
    head: { ref: 'studio/content/' + id, repo, sha: head },
    base: { ref: 'main', repo, sha: base },
    body: '<!-- studio:' + id + ' --> Base: ' + base,
  }
  const check = (x) => verify(x, '4', head, base, 'atlas[bot]')
  assert.equal(check(pr), pr.head.ref)
  for (const patch of [
    { user: { type: 'User', login: 'atlas[bot]' } },
    { body: '' },
    { head: { ...pr.head, sha: base } },
    { head: { ...pr.head, ref: 'main' } },
    { head: { ...pr.head, repo: { id: 1 } } },
    { state: 'closed' },
  ])
    assert.throws(() => check({ ...pr, ...patch }))
  for (const f of [
    'package.json',
    'content/configuration.json',
    'content/learn/../../code.js',
    '.github/workflows/pages.yml',
    'public/narration/a.mp3',
  ])
    assert.equal(permitted(f), false)
  assert.ok(permitted('content/discover/natural.json'))
  assert.throws(() =>
    verifyPhoto(
      'photography/field/studio-' + id + '.webp',
      Buffer.from('invalid'),
    ),
  )
})

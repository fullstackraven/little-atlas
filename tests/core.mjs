import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, OrthographicCamera, SphereGeometry, Vector3 } from 'three'
import {
  coordinates,
  position,
  isTap,
  visible,
  pick,
} from '../src/globe/math.ts'
import { read, save, key, defaults } from '../src/preferences.ts'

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
    value: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
    },
  })
  for (const invalid of [undefined, 'null', '{', '{"labels":"yes","auto":1}']) {
    storage.set(key, invalid)
    assert.deepEqual(read(), defaults)
  }
  for (const terrain of [true, false])
    for (const outlines of [true, false]) {
      const prefs = { ...defaults, terrain, outlines }
      save(prefs)
      assert.deepEqual(read(), prefs)
    }
})

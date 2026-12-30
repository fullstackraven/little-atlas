import {
  BufferGeometry,
  BufferAttribute,
  Color,
  MathUtils,
  Sphere,
  Vector3,
} from 'three'

// octa-6 v1. Face order and midpoint insertion order are part of the save format.
export const count = 16386,
  sea = -0.012,
  floor = -0.075,
  peak = 0.14
export function topology() {
  const points = [
    new Vector3(0, 1, 0),
    new Vector3(0, -1, 0),
    new Vector3(1, 0, 0),
    new Vector3(0, 0, 1),
    new Vector3(-1, 0, 0),
    new Vector3(0, 0, -1),
  ]
  const indices: number[] = []
  const cache = new Map<number, number>()
  function mid(a: number, b: number) {
    const key = Math.min(a, b) * count + Math.max(a, b)
    let i = cache.get(key)
    if (i === undefined) {
      i = points.push(points[a].clone().add(points[b]).normalize()) - 1
      cache.set(key, i)
    }
    return i
  }
  function face(a: number, b: number, c: number, n = 6) {
    if (!n) {
      indices.push(a, b, c)
      return
    }
    const ab = mid(a, b),
      bc = mid(b, c),
      ca = mid(c, a)
    face(a, ab, ca, n - 1)
    face(ab, b, bc, n - 1)
    face(ca, bc, c, n - 1)
    face(ab, bc, ca, n - 1)
  }
  // Leave the front-left quadrant last for the section draw range.
  for (const [a, b] of [
    [2, 3],
    [4, 5],
    [5, 2],
    [3, 4],
  ]) {
    face(0, b, a)
    face(1, a, b)
  }
  return { points, indices }
}
export class Terrain {
  readonly mesh = new BufferGeometry()
  readonly points: Vector3[]
  private position = new BufferAttribute(new Float32Array(count * 3), 3)
  private tint = new BufferAttribute(new Float32Array(count * 3), 3)
  private land = new Color()
  private mountain = new Color()
  private mix = new Color()
  private dirty = true
  readonly heights: Float32Array
  constructor(heights: Float32Array) {
    this.heights = heights
    const { points, indices } = topology()
    this.points = points
    this.mesh.setIndex(indices)
    this.mesh.setAttribute('position', this.position)
    this.mesh.setAttribute('color', this.tint)
    this.mesh.boundingSphere = new Sphere(new Vector3(), 1 + peak + 0.001)
    this.refresh()
  }
  colors(land: string, mountain: string) {
    this.land.set(land)
    this.mountain.set(mountain)
    this.refresh()
  }
  private vertex(i: number) {
    const p = this.points[i],
      h = this.heights[i],
      r = 1 + h
    this.position.setXYZ(i, r * p.x, r * p.y, r * p.z)
    const c = this.mix
      .copy(this.land)
      .lerp(this.mountain, MathUtils.smoothstep(h, 0.018, 0.09))
      .lerp(snow, MathUtils.smoothstep(h, 0.1, peak))
    this.tint.setXYZ(i, c.r, c.g, c.b)
    this.dirty = true
  }
  refresh() {
    for (let i = 0; i < count; i++) this.vertex(i)
  }
  flush() {
    if (!this.dirty) return
    this.position.needsUpdate = this.tint.needsUpdate = true
    this.mesh.computeVertexNormals()
    this.dirty = false
  }
  // Squared chord distance is monotonic in angular distance, including at poles.
  stroke(from: Vector3, to: Vector3, size: number, amount: number) {
    const steps = Math.max(1, Math.ceil(from.angleTo(to) / (size * 0.32)))
    const edge = Math.cos(size),
      center = new Vector3()
    for (let s = 1; s <= steps; s++) {
      center.lerpVectors(from, to, s / steps).normalize()
      for (let i = 0; i < count; i++) {
        const dot = center.dot(this.points[i])
        if (dot <= edge) continue
        const weight = (dot - edge) / (1 - edge)
        const h = this.heights[i]
        // Ease into the limits to avoid flat-topped mountains.
        const strength =
          amount > 0 ? 1 - Math.max(0, h) / peak : 1 - Math.min(0, h) / floor
        this.heights[i] = MathUtils.clamp(
          h + (weight * weight * amount * strength) / steps,
          floor,
          peak,
        )
        this.vertex(i)
      }
    }
  }
}
const snow = new Color('#fffdf6')

// Follow the two actual mesh edges of the open quadrant. Cap rock and water
// separately so a shoreline at the section plane also has the correct depth.
export function section(t: Terrain, water: boolean) {
  const pos: number[] = [],
    index: number[] = []
  for (const side of [-1, 1]) {
    const edge = t.points
      .map((p, i) => ({ p, i }))
      .filter(({ p }) =>
        side < 0 ? p.z === 0 && p.x <= 0 : p.x === 0 && p.z >= 0,
      )
      .sort((a, b) => a.p.y - b.p.y)
    edge.forEach(({ p, i }, j) => {
      const r = 1 + t.heights[i],
        base = water ? r : 0.89,
        top = water ? Math.max(r, 1 + sea) : r
      const k = pos.length / 3
      for (const d of [base, top]) pos.push(p.x * d, p.y * d, p.z * d)
      if (j) index.push(k - 2, k - 1, k, k, k - 1, k + 1)
    })
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

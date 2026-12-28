import { Vector2, Vector3, type Quaternion } from 'three'
import { radii } from './scienceMath.ts'

// At full zoom the Moon spans about one base globe radius. Focused
// worlds already fill most of the frame before magnification.
export const overviewLimit = Math.round(0.5 / radii[10])
export const focusLimit = 5

// Orthographic view translation in units of the unzoomed globe radius.
// Interpolating translation and scale together keeps the pivot stationary.
export class SolarView {
  private focused: () => boolean
  constructor(focused = () => false) {
    this.focused = focused
  }
  private goal = new Vector2()
  offset = new Vector2()
  center = new Vector2()
  radius = 1
  frame(x: number, y: number, r: number) {
    this.center.set(x, y)
    this.radius = r
  }
  private bound(zoom: number) {
    // Allow a deliberate pan even at overview scale, keeping a focused
    // body (including ringed Saturn, radius 0.37) within reach.
    this.goal.clampLength(0, (this.focused() ? 0.35 : 1.07) * zoom)
  }
  zoomAt(point: Vector2, from: number, to: number) {
    const anchor = point.clone().sub(this.center).divideScalar(this.radius)
    this.goal
      .sub(anchor)
      .multiplyScalar(to / from)
      .add(anchor)
    if (to === 1 && from > to) this.reset()
    else this.bound(to)
  }
  pan(dx: number, dy: number, zoom: number) {
    this.goal.x += dx / this.radius
    this.goal.y += dy / this.radius
    this.bound(zoom)
  }
  // Turn around the point under the view center on the orbital plane.
  // Near edge-on the plane intersection is ill-conditioned, so use a
  // bounded depth rather than swinging the view through a distant pivot.
  rotate(before: Quaternion, after: Quaternion, zoom: number) {
    if (this.focused() || !this.goal.lengthSq()) return
    const normal = new Vector3(0, 1, 0).applyQuaternion(before)
    const { x, y } = this.goal
    const z =
      (-(normal.x * x + normal.y * y) * normal.z) /
      Math.max(0.04, normal.z ** 2)
    const depth = Math.sqrt(Math.max(0, (1.07 * zoom) ** 2 - x * x - y * y))
    const next = new Vector3(x, y, Math.max(-depth, Math.min(depth, z)))
      .applyQuaternion(before.clone().invert())
      .applyQuaternion(after)
    this.goal.set(next.x, next.y)
    this.bound(zoom)
  }
  reset(immediate = false) {
    this.goal.set(0, 0)
    if (immediate) this.offset.copy(this.goal)
  }
  step(t: number) {
    this.offset.lerp(this.goal, t)
    if (this.offset.distanceToSquared(this.goal) > 1e-8) return true
    this.offset.copy(this.goal)
    return false
  }
}

type Spot = { i: number; p: Vector3; r: number }
export type Tag = { i: number; x: number; y: number; half: number }
export function visibleWorlds(spots: Spot[]) {
  return spots.filter(
    (a) =>
      !spots.some(
        (b) =>
          b.p.z > a.p.z &&
          Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y) + a.r <= b.r,
      ),
  )
}
export function pickWorld(spots: Spot[], labels: Tag[], x: number, y: number) {
  let direct: number | undefined,
    front = -Infinity,
    nearest: number | undefined,
    best = Infinity
  for (const { i, p, r } of spots) {
    const d = Math.hypot(x - p.x, y - p.y)
    if (d <= r) {
      const z = p.z + Math.sqrt(r * r - d * d)
      if (z > front) {
        front = z
        direct = i
      }
    } else if (d <= Math.max(24, r + 6) && d < best) {
      nearest = i
      best = d
    }
  }
  return (
    direct ??
    labels.find((a) => Math.abs(x - a.x) <= a.half && Math.abs(y - a.y) <= 12)
      ?.i ??
    nearest
  )
}

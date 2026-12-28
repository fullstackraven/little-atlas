import { Vector3 } from 'three'
// Preliminary Reference Earth Model (PREM), boundary depths in kilometers.
const radius = 6371
export const core = (radius - 5149.5) / radius
export const metal = (radius - 2891) / radius
export const rock = 0.966 // enlarged crust
export const opening = Math.PI * 0.27
export type Sample = { index: number; point: Vector3 }
export function toggleLayer(previous: Sample | undefined, next: Sample) {
  return previous?.index === next.index ? undefined : next
}
// Trace from the front of the unit sphere into the open sector, in model space.
// The first wall or solid inner ball blocks everything behind it.
export function probe(
  front: Vector3,
  eye: Vector3,
  angle = opening,
): Sample | undefined {
  const slope = Math.tan(angle)
  if (Math.abs(front.x) > front.z * slope || !angle) return
  let distance = Infinity
  for (const sign of [-1, 1]) {
    const rate = slope * eye.z - sign * eye.x
    if (rate > 0)
      distance = Math.min(distance, (slope * front.z - sign * front.x) / rate)
  }
  const mid = front.dot(eye)
  const discriminant = core * core - (front.lengthSq() - mid * mid)
  if (discriminant >= 0) {
    const near = mid - Math.sqrt(discriminant)
    if (near < distance)
      return { index: 3, point: front.clone().addScaledVector(eye, -near) }
  }
  if (!Number.isFinite(distance)) return
  const point = front.clone().addScaledVector(eye, -distance)
  const r = point.length()
  if (r > 1.0001) return
  return { index: r >= rock - 0.012 ? 0 : r >= metal ? 1 : 2, point }
}
export function exposed(sample: Sample, eye: Vector3, angle: number) {
  const p = sample.point
  const z = p.dot(eye)
  const front = p
    .clone()
    .addScaledVector(eye, Math.sqrt(Math.max(0, 1 - p.lengthSq() + z * z)) - z)
  const hit = probe(front, eye, angle)
  return !!hit && hit.point.distanceTo(p) < 0.002
}
export function anchor(index: number): Sample {
  const r = [0.98, 0.755, 0.365][index]
  return {
    index,
    point:
      index === 3
        ? new Vector3(0, 0, core)
        : new Vector3(Math.sin(opening) * r, 0, Math.cos(opening) * r),
  }
}

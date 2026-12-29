import { Euler, Quaternion, Vector3 } from 'three'
import { position, rad } from './math.ts'
import { maxZoom } from './zoom.ts'
import type { Target } from '../atlas/knowledge.ts'

// Geographic north is up on arrival. Three's quaternion interpolation
// chooses the shorter arc, even when the date line is between the views.
export function orientation({ lat, lon }: Target) {
  return new Quaternion().setFromEuler(new Euler(lat * rad, -lon * rad, 0))
}
export class Flight {
  private markerAngle?: number
  private elapsed = 0
  private start: Quaternion
  private end: Quaternion
  private from: number
  private to: number
  private arrive?: () => void
  done = false
  constructor(
    q: Quaternion,
    zoom: number,
    target: Target,
    arrive?: () => void,
  ) {
    this.arrive = arrive
    this.start = q.clone()
    this.end = orientation(target)
    this.from = zoom
    this.to = Math.max(1, Math.min(maxZoom, target.zoom))
  }
  // A visible marker only needs the shortest turn to center, preserving roll.
  static toMarker(q: Quaternion, zoom: number, target: Target) {
    const flight = new Flight(q, zoom, target)
    const point = position(target.lat, target.lon).applyQuaternion(q)
    const forward = new Vector3(0, 0, 1)
    flight.markerAngle = point.angleTo(forward)
    flight.end.setFromUnitVectors(point, forward).multiply(q)
    flight.to = Math.max(zoom, flight.to)
    return flight
  }
  cancel() {
    this.done = true
  }
  step(q: Quaternion, dt: number, reduced: boolean) {
    if (this.done) return
    this.elapsed += dt
    const t = reduced ? 1 : Math.min(1, this.elapsed / 1.05)
    const ease = t * t * (3 - 2 * t)
    this.done = t === 1
    const z = this.from ** (1 - ease) * this.to ** ease
    const angle = this.markerAngle
    let turn = ease
    if (angle && angle < Math.PI / 2) {
      // Orthographic screen offset scales with zoom * sin(angle). Ease that
      // offset to zero so magnification never pushes a marker off screen.
      const remaining = Math.asin(
        (Math.sin(angle) * (1 - ease) * this.from) / z,
      )
      turn = 1 - remaining / angle
    }
    q.slerpQuaternions(this.start, this.end, turn)
    if (angle !== undefined) return z
    if (this.done) this.arrive?.()
    // Pull back during long journeys before moving toward the destination.
    return Math.max(1, z ** (1 - 0.55 * Math.sin(Math.PI * t) ** 2))
  }
}

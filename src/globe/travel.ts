import { Euler, Quaternion } from 'three'
import { rad } from './math.ts'
import { maxZoom } from './zoom.ts'
import type { Target } from '../atlas/knowledge.ts'

// Geographic north is up on arrival. Three's quaternion interpolation
// chooses the shorter arc, even when the date line is between the views.
export function orientation({ lat, lon }: Target) {
  return new Quaternion().setFromEuler(new Euler(lat * rad, -lon * rad, 0))
}
export class Flight {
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
  cancel() {
    this.done = true
  }
  step(q: Quaternion, dt: number, reduced: boolean) {
    if (this.done) return
    this.elapsed += dt
    const t = reduced ? 1 : Math.min(1, this.elapsed / 1.05)
    const ease = t * t * (3 - 2 * t)
    this.done = t === 1
    q.slerpQuaternions(this.start, this.end, ease)
    if (this.done) this.arrive?.()
    // Pull back during long journeys before moving toward the destination.
    const z = this.from ** (1 - ease) * this.to ** ease
    return Math.max(1, z ** (1 - 0.55 * Math.sin(Math.PI * t) ** 2))
  }
}

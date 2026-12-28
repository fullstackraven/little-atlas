import { Euler, Quaternion, Vector3, MathUtils } from 'three'
import { models } from '../atlas/science.ts'
import { orientation } from './travel.ts'
import { rad } from './math.ts'
import { ease } from './journey.ts'

// The two cut faces meet along local Y. Point that axis through Fogo
// instead of moving a geographic pole into the volcanic landscape.
export const arrival = 9.8
export const earthRadii = 96 // local summit-to-foothill radii per Earth radius
export const surfaceY = -0.19
export const edge = 0.54
const destination = orientation(models.volcano)
const tilt = (pitch: number, yaw: number) =>
  new Quaternion().setFromEuler(new Euler(pitch * rad, yaw * rad, 0))
export const localToEarth = destination.clone().invert().multiply(tilt(90, 0))
export const homeOffset = destination.clone().invert().multiply(tilt(16, 8))
const inverseOffset = homeOffset.clone().invert()

export function turnVolcano(q: Quaternion, x: number, y: number) {
  const view = new Euler().setFromQuaternion(q.clone().multiply(homeOffset))
  view.x = MathUtils.clamp(view.x + y, 3 * rad, 26 * rad)
  view.y = MathUtils.clamp(view.y + x, -37 * rad, 37 * rad)
  view.z = 0
  q.setFromEuler(view).multiply(inverseOffset)
}

export function stages(seconds: number) {
  const approach = ease((seconds - 2.55) / (arrival - 2.55))
  return {
    open: ease((seconds - 1.2) / 1.16),
    aim: ease((seconds - 0.85) / 1.65),
    center: ease((seconds - 2.42) / 2.6),
    approach,
    scale: earthRadii ** approach,
    detail: ease((seconds - 5.35) / 1.65),
    settle: ease((seconds - 7.85) / 1.95),
  }
}

// Express both centers relative to the target, in units of the initial
// frame radius. No large world-space vertex positions are needed.
export function crustFrame(seconds: number, q: Quaternion) {
  const phase = stages(seconds)
  const view = q.clone().multiply(localToEarth)
  const angle = tilt(
    13 - 11 * phase.center + 14 * phase.settle,
    21 - 13 * phase.center,
  )
  view.slerp(angle, phase.aim)
  if (seconds >= arrival) view.copy(q).multiply(homeOffset)
  const normal = new Vector3(0, 1, 0).applyQuaternion(view)
  const unit = phase.scale / earthRadii
  const mountain = normal.clone().multiplyScalar(1 - phase.center)
  const anchor = mountain.clone().addScaledVector(normal, surfaceY * unit)
  const planet = anchor.clone().addScaledVector(normal, -phase.scale)
  return { phase, unit, view, mountain, planet, anchor }
}

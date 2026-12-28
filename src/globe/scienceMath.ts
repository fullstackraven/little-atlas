import { Vector3 } from 'three'
import { position, rad } from './math.ts'
export const width = 4096,
  height = 2048
export function expandPlates(bytes: DataView) {
  const map = new Uint8Array(width * height)
  let y = 0,
    start = 0
  for (let offset = 0; offset < bytes.byteLength; offset += 3) {
    const end = bytes.getUint16(offset, true)
    if (end <= start || end > width || y >= height)
      throw Error('Invalid plate map')
    map.fill(bytes.getUint8(offset + 2), y * width + start, y * width + end)
    start = end
    if (end === width) {
      start = 0
      y++
    }
  }
  if (y !== height || start) throw Error('Incomplete plate map')
  return map
}
export function plateAt(map: Uint8Array, lat: number, lon: number) {
  const x = Math.floor(((lon + 180) * width) / 360) % width
  const y = Math.min(height - 1, Math.floor(((90 - lat) * height) / 180))
  return map[y * width + x] - 1
}
export const pole = position(80.85, -72.76)
// A centered dipole in its own frame, with colatitude measured from +Y.
export function fieldPoint(shell: number, longitude: number, t: number) {
  const start = Math.asin(Math.sqrt(1 / shell))
  const angle = start + t * (Math.PI - 2 * start)
  return position(90 - angle / rad, longitude).multiplyScalar(
    shell * Math.sin(angle) ** 2,
  )
}
export const radii = [
  0.162, 0.036, 0.052, 0.054, 0.043, 0.111, 0.096, 0.076, 0.074, 0.029, 0.021,
]
export const paths = [
  0, 0.243, 0.331, 0.43, 0.524, 0.636, 0.748, 0.861, 0.966, 1.065,
]
const phase = [0, 4, 164, 245, 54, 135, 326, 207, 71, 173]
export function orbit(i: number, time: number): Vector3 {
  if (i === 10)
    return orbit(3, time).add(
      new Vector3(0.085, 0.034, 0.015).applyAxisAngle(
        new Vector3(0, 1, 0),
        -time * 0.76,
      ),
    )
  const a = phase[i] * rad - (time * 0.47) / Math.max(1, i)
  return new Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(paths[i])
}

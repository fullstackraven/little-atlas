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

// Coordinates in the dipole frame. Wind flows along +X. Only the
// part beyond the surface is stretched, keeping both footpoints fixed.
export function closedLine(
  shell: number,
  lon: number,
  t: number,
  wind: boolean,
) {
  const p = fieldPoint(shell, lon, t)
  if (wind) {
    const altitude = Math.max(0, p.length() - 1)
    p.x += (altitude * (p.x < 0 ? 0.32 : 0.78) * Math.abs(p.x)) / shell
  }
  return p
}
export function tailPoint(sign: number, azimuth: number, t: number) {
  const a = azimuth * rad
  const start = position(sign * 74, azimuth)
  const h = 1 - (1 - t) ** 5
  return new Vector3(
    start.x * (1 - h) + 4.25 * t ** 1.6,
    sign *
      (Math.abs(start.y) + h * (0.81 + 0.26 * Math.sin(a)) - 0.63 * t ** 1.7),
    start.z + Math.cos(a) * h * 0.64,
  )
}
export function streamPoint(row: number, t: number, out = new Vector3()) {
  const side = row % 2 ? 1 : -1
  const x = -3.1 + 7.6 * t
  const h = (row % 9) / 9
  const approach = Math.max(0, Math.min(1, (x + 3.05) / 3.15))
  const bend = approach * approach * (3 - 2 * approach)
  const d = 0.12 + h * 1.96
  const y = d + (2.22 + h * 0.42 - d) * bend - 0.24 * t
  const angle = ((row % 5) - 2) * 0.36
  return out.set(x, side * y * Math.cos(angle), y * Math.sin(angle))
}

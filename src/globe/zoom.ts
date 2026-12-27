import { Vector3 } from 'three'

export const maxZoom = 12
export const cameraDepth = 100000
export const dragRate = (radius: number, zoom: number) =>
  (1 + 0.12 / zoom) / radius

// Offset from the projected center in CSS pixels, Y up. The front hemisphere
// is the positive square root in the existing orthographic scene.
export function surfaceDirection(x: number, y: number, radius: number) {
  const u = x / radius,
    v = y / radius
  return new Vector3(
    u,
    v,
    Math.sqrt(Math.max(0, 1 - u * u - v * v)),
  ).normalize()
}

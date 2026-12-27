import { names } from './regions'
import { position } from './math'
const points: [number, number][] = [
  [6, 20],
  [51, 18],
  [45, 89],
  [45, -103],
  [-14, -57],
  [-25, 134],
  [-78, 50],
  [7, -34],
  [-18, 71],
  [0, -155],
  [-60, 5],
  [78, 90],
  [90, 0],
  [-90, 0],
]
export const labels = points.map(([lat, lon], id) => ({
  name: names[id],
  point: position(lat, lon),
}))

import { position } from './math'
const points: [string, number, number][] = [
  ['Africa', 6, 20],
  ['Europe', 51, 18],
  ['Asia', 45, 89],
  ['North America', 45, -103],
  ['South America', -14, -57],
  ['Australia', -25, 134],
  ['Antarctica', -78, 50],
  ['Atlantic Ocean', 7, -34],
  ['Indian Ocean', -18, 71],
  ['Pacific Ocean', 0, -155],
  ['Southern Ocean', -60, 5],
  ['Arctic Ocean', 78, 90],
  ['North Pole', 90, 0],
  ['South Pole', -90, 0],
]
export const labels = points.map(([name, lat, lon]) => ({
  name,
  point: position(lat, lon),
}))

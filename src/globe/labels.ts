import { names } from './regions'
import { position } from './math'
import { catalog } from './countries'

// Split long names at the space nearest the middle, once per label.
function caption(name: string) {
  const words = name.split(' ')
  let split = 1
  for (let i = 2; i < words.length; i++) {
    if (
      Math.abs(words.slice(0, i).join(' ').length - name.length / 2) <
      Math.abs(words.slice(0, split).join(' ').length - name.length / 2)
    )
      split = i
  }
  const lines =
    words.length === 1
      ? [name]
      : [words.slice(0, split).join(' '), words.slice(split).join(' ')]
  return {
    name,
    text: lines.join('\n'),
    width: Math.max(...lines.map((l) => l.length)) * 0.43,
  }
}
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
  ...caption(names[id]),
  point: position(lat, lon),
}))

export const countryLabels = catalog.map(({ code, name, lat, lon }) => ({
  code,
  ...caption(name),
  point: position(lat, lon),
}))

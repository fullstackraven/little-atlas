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
import { world } from '../atlas/knowledge'
export const labels = world.map(({ name, lat, lon }) => ({
  ...caption(name),
  point: position(lat, lon),
}))

export const countryLabels = catalog.map(({ code, name, lat, lon }) => ({
  code,
  ...caption(name),
  point: position(lat, lon),
}))

import type { Mode } from '../atlas/science.ts'
export const geography = (id: string) => 'geo.' + id
export const lesson = (id: string) => 'learn.' + id
export const destination = (id: string) => 'discover.' + id
export const arrivalReading = (id: string) => destination(id) + '.arrival'
export const passage = (id: string) => id + '.read'
const modelIds = {
  volcano: [
    'chamber',
    'main',
    'side',
    'crater',
    'lava',
    'ash',
    'layers',
    'crust',
  ],
  layer: ['crust', 'mantle', 'outer-core', 'inner-core'],
  solar: [
    'sun',
    'mercury',
    'venus',
    'earth',
    'mars',
    'jupiter',
    'saturn',
    'uranus',
    'neptune',
    'pluto',
    'moon',
  ],
  field: ['field', 'north', 'south', 'wind', 'magnetosphere', 'auroras'],
}
export function modelId(
  mode: Mode | 'layer',
  index: number,
  plateCode?: string,
) {
  const key = mode === 'plates' ? plateCode : modelIds[mode][index]
  if (!key) throw Error('No narration id for ' + mode + ' ' + index)
  return mode + '.' + key
}

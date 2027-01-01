import descriptions from '../../content/learn/layers.json' with { type: 'json' }
import type { Trip } from './topics.ts'
import type { Entry } from './knowledge.ts'

export const inside: Trip = {
  interior: true,
  lat: 12,
  lon: -30,
  zoom: 1,
  style: 'basic',
  overlay: 'none',
}
export const modelNote = 'The colors are clues, not a view from a camera.'
type Layer = Pick<Entry, 'name' | 'intro' | 'facts' | 'sources'> & {
  size: string
  heat: string
  color: string
}
const colors = ['#98613c', '#df6433', '#ffac27', '#ffe788']
export const layers: Layer[] = descriptions.map((d, i) => ({
  ...d,
  color: colors[i],
}))

import { measure } from '../units.ts'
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
export const modelNote =
  'The crust is drawn thicker so you can see it. The colors are clues, not a view from a camera.'
type Layer = Pick<Entry, 'name' | 'intro' | 'facts' | 'sources'> & {
  size: string
  heat: string
  color: string
}
export const layers: Layer[] = [
  {
    name: 'Crust',
    color: '#98613c',
    intro:
      'We live on a thin shell of solid rock. It forms the mountains, valleys and ocean floor.',
    size: `About ${measure('km', 5, 10)} thick under oceans and usually ${measure('km', 30, 70)} under continents.`,
    heat: `It varies with depth. Near the bottom it can be around ${measure('C', 200, 400)}.`,
    facts: [
      'Think of an apple. The crust is like the thin skin around it.',
      'The crust and the stiff top of the mantle make a shell called the lithosphere. It is split into huge moving plates.',
    ],
    sources: ['Crust'],
  },
  {
    name: 'Mantle',
    color: '#df6433',
    intro:
      'The mantle is hot rock. Most of it is solid, yet it can slowly change shape and flow over millions of years.',
    size: `About ${measure('km', 2900)} thick.`,
    heat: `Roughly ${measure('C', 1000, 3700)} from top to bottom.`,
    facts: [
      'The mantle fills about 84% of Earth’s volume.',
      'Slow movement here helps move the plates above. In some places a little rock melts to form magma.',
    ],
    sources: ['Mantle'],
  },
  {
    name: 'Outer Core',
    color: '#ffac27',
    intro:
      'A sea of liquid metal surrounds the inner core. It is mostly iron with some nickel.',
    size: `About ${measure('km', 2260)} thick.`,
    heat: `Roughly ${measure('C', 4500, 5500)}.`,
    facts: [
      'This moving metal carries electric currents that help make Earth’s magnetic field.',
      'The field shields us from many tiny charged particles that stream from the Sun.',
    ],
    sources: ['Core', 'Earth', 'Earth layer depths · PREM'],
  },
  {
    name: 'Inner Core',
    color: '#ffe788',
    intro:
      'At Earth’s center sits a solid ball made mostly of iron. It is very hot, but enormous pressure squeezes the iron so tightly that it stays solid.',
    size: `About ${measure('km', 1220)} from center to edge, or ${measure('km', 2440)} across.`,
    heat: `Roughly ${measure('C', 5000, 6000)}.`,
    facts: [
      'That is about as hot as the visible surface of the Sun.',
      'Waves from earthquakes travel through the inner core at different speeds in different directions.',
    ],
    sources: ['Core', 'Earth', 'Earth layer depths · PREM'],
  },
]

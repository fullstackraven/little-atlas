import {
  guideHome,
  featureTrip,
  hemispheres,
  terrainExample,
  type Context,
} from './context.ts'
import { estimate } from '../units.ts'
import { lessons, type Mode } from './science.ts'
import { inside, layers, modelNote } from './geology.ts'
import type { Destination } from './destinations.ts'
import type { Overlay } from '../globe/overlays.ts'
import { concepts, type Concept } from './concepts.ts'
import { world, countries, type Entry, type Target } from './knowledge.ts'
export type Trip = Target & {
  context?: Context
  focus?: Entry
  hemisphere?: number
  mode?: Mode
  interior?: boolean
  destination?: Destination
  name?: string
  compass?: boolean
  overlay?: Overlay
}
export type Section = {
  title: string
  text: string
  trip?: Trip
  entry?: Entry
}
export type Topic = {
  id: string
  title: string
  summary: string
  intro: string
  related?: string[]
  sections: Section[]
  trip: Trip
}
const guides: Partial<Record<Concept, Overlay>> = {
  Equator: 'equator',
  'Prime Meridian': 'grid',
  Latitude: 'grid',
  Longitude: 'grid',
  'Earth’s axis': 'axis',
  'Earth’s rotation': 'axis',
}
const guide = (overlay: Overlay): Trip => ({
  overlay,
  lat: overlay === 'axis' ? 24 : 6,
  lon: overlay === 'eastWest' ? 0 : -12,
  zoom: 1,
  style: 'basic',
})
const idea = (title: Concept, trip?: Trip) => ({
  title,
  text: concepts[title],
  trip: trip ?? (guides[title] ? guide(guides[title]) : undefined),
})
const feature = (entry: Entry): Section => ({
  entry,
  title: entry.name,
  text: entry.intro,
  trip: world.includes(entry) ? featureTrip(entry) : entry,
})
const example = (code: string) => feature(countries.find((e) => e.id === code)!)
const home: Trip = { lat: 12, lon: -13, zoom: 1, style: 'basic' }
const terrain: Trip = { ...guideHome, context: 'land', style: 'physical' }
export const compassOverview =
  'Hold your device flat. The little triangle marks the way you face. Turn slowly to find north. Spinning the globe won’t turn the compass.'
export const topics: Topic[] = [
  {
    id: 'planet',
    title: 'Our Planet Earth',
    summary: 'Meet our blue home in space.',
    intro: concepts.Earth,
    trip: home,
    sections: [
      {
        title: 'How big is our home?',
        text:
          'Earth is the fifth largest of eight planets. A trip around its middle would be about ' +
          estimate('km', 40000, 1000) +
          '. That is about 950 marathons in a row.',
      },
      {
        title: 'Blue, green and brown',
        text: 'Turn the globe. Blue shows water. Greens and browns show land, from low plains to high mountains. Can you turn Earth until you see mostly water?',
      },
      {
        title: 'A blanket of air',
        text: 'We live at the bottom of an ocean of air called the atmosphere. It holds the oxygen we breathe. Clouds form in it, too.',
      },
    ],
  },
  {
    id: 'inside',
    title: 'Inside Our Earth',
    summary: 'Discover what lies beneath our feet.',
    intro:
      'Imagine traveling down through Earth’s four main layers. As you go deeper, the weight of the rock above you grows. Pressure and temperature generally rise.',
    trip: inside,
    sections: [
      ...layers.map((layer) => ({
        title: layer.name,
        text: layer.intro + ' ' + layer.facts[0],
      })),
      {
        title: 'How can rock move?',
        text: 'The crust and the stiff rock just beneath it form huge pieces called plates. Hot rock deeper in the mantle can bend and creep. As it moves, it helps shift the plates above it.',
      },
      {
        title: 'How do we know?',
        text: 'No one has visited the core. Earthquakes send out vibrations called seismic waves. Some waves cannot pass through liquid. Scientists track where waves arrive and use clues from rocks and experiments to work out what is inside.',
      },
      {
        title: 'Try the model',
        text:
          'Turn Earth and tap the cut faces to meet each layer. ' + modelNote,
      },
    ],
  },
  ...lessons,
  {
    id: 'continents',
    title: 'The Continents',
    summary: 'Visit seven great lands.',
    intro:
      'A continent is one of Earth’s great areas of land. A single continent can hold many countries, languages and landscapes. This atlas groups the land into seven continents.',
    trip: { ...guideHome, context: 'Continent' },
    sections: world.slice(0, 7).map(feature),
  },
  {
    id: 'oceans',
    title: 'The Oceans',
    summary: 'Five names for one connected ocean.',
    intro:
      concepts.Oceans +
      ' A whale can swim from one ocean to another without crossing land.',
    trip: { ...guideHome, context: 'Ocean', lon: -155 },
    sections: world.slice(7, 12).map(feature),
  },
  {
    id: 'directions',
    title: 'Finding Your Way',
    summary: 'Follow the points of a compass.',
    intro:
      'A compass helps us find our way. Hold your device flat and slowly turn around. Watch how the red point keeps pointing north. The little triangle shows which way you face.',
    trip: { ...home, compass: true, overlay: 'none' },
    sections: [
      {
        title: 'Four main directions',
        text: 'North, east, south and west are the cardinal directions. Face north. East is on your right, west is on your left and south is behind you.',
      },
      {
        title: 'In between',
        text: 'Halfway from north to east is northeast. Keep turning right to find southeast, southwest and northwest. These are called intercardinal directions.',
      },
      {
        title: 'Two kinds of north',
        text: 'Earth has a magnetic field. A compass needle lines up with it and points toward magnetic north. This can differ from geographic north, the direction of the North Pole on a globe. Nearby magnets and metal can change a compass reading.',
      },
    ],
  },
  {
    id: 'poles',
    title: 'The Poles',
    summary: 'Find land and sea beneath the ice.',
    intro:
      'The ends of Earth’s spin axis are called poles. Stand at the North Pole and every step away takes you south. At the South Pole every step takes you north.',
    trip: { ...guideHome, context: 'Geographic pole', lat: 62, lon: 0 },
    sections: [
      ...world.slice(12).map(feature),
      {
        title: 'Try it with a flashlight',
        text: 'Shine a light straight down on paper. Now tip it sideways. The same light covers a bigger patch. Sunlight spreads out like that near the poles, so each patch gets less heat.',
      },
    ],
  },
  {
    id: 'halves',
    title: 'Half a World',
    summary: 'Divide the globe with invisible lines.',
    intro:
      'A hemisphere is half a ball. We can divide Earth into halves in different ways. The lines are guides we imagine, so you would never trip over one.',
    trip: hemispheres[0].trip,
    sections: [
      idea('Equator'),
      ...hemispheres,
      idea('Prime Meridian'),
      idea('International Date Line'),
    ],
  },
  {
    id: 'countries',
    title: 'Countries of the World',
    summary: 'Look for borders, flags and capitals.',
    intro:
      'A continent is a great area of land. A country is a place with its own government. One continent can hold many countries. Some countries stretch across two continents.',
    trip: { ...home, style: 'countries' },
    sections: [
      {
        title: 'Lines between neighbors',
        text: 'Borders show where one country meets another. Some follow rivers or mountains. Some borders are disputed, so maps can differ.',
      },
      {
        title: 'A place to make decisions',
        text: 'A capital is a city where national leaders work. Some countries share this work between cities. A capital need not be the largest city.',
      },
      {
        title: 'Many ways to belong',
        text: 'Flags are symbols for places. People in the same country may speak different languages and share many different traditions. In Countries, tap a place and open its information button to see its flag.',
      },
      ...['CAN', 'PER', 'KEN', 'JPN', 'NZL'].map(example),
    ],
  },
  {
    id: 'land',
    title: 'Land and Water',
    summary: 'Trace a river from peaks to plains.',
    intro:
      'Elevation tells how high a place is compared with sea level. Water flows from higher places toward lower ones. Follow the slopes on Physical Earth.',
    trip: terrain,
    sections: [
      idea('Mountains', terrainExample('everest')),
      idea('Valleys'),
      idea('Rivers', terrainExample('nile')),
      idea('Lakes', terrainExample('great-lakes')),
      idea('Islands'),
      idea('Peninsulas'),
      idea('Deserts'),
      idea('Plains'),
      idea('Plateaus'),
      idea('Forests'),
      idea('Glaciers'),
    ],
  },
  {
    id: 'motion',
    title: 'Earth in Motion',
    summary: 'One spin makes a day. One trip makes a year.',
    intro:
      'Earth makes two journeys at once. Think of a spinning top moving around a big circle. It spins as it follows the path. The drawing shows the motion, with the sizes and distances changed to fit.',
    trip: guide('axis'),
    sections: [
      idea('Earth’s rotation'),
      idea('Day and night'),
      idea('Earth’s orbit'),
      idea('Earth’s axis'),
      {
        title: 'A changing year',
        text: 'As Earth travels, its axis keeps pointing almost the same way. The half tilted toward the Sun has longer days and more direct light. This tilt gives us seasons.',
      },
    ],
  },
  {
    id: 'maps',
    title: 'Understanding Maps',
    summary: 'Compare a round globe with a flat map.',
    intro:
      'A map shows a place from above. A globe keeps Earth’s round shape. A flat map can show the whole world at once.',
    trip: guide('grid'),
    sections: [
      {
        title: 'Try flattening an orange peel',
        text: 'A curved peel tears or stretches when you press it flat. A flat world map has to change something too. On this map, land near the poles looks wider than it does on a globe.',
      },
      {
        title: 'Look for a key',
        text: 'A map key explains the symbols. On our little map a blue line means a river, a triangle means a mountain and a dot means a town.',
      },
      idea('Latitude'),
      idea('Longitude'),
      idea('Prime Meridian'),
    ],
  },
]

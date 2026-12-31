import { measure } from '../units.ts'

export const introduction = [
  'Earth is our home in the vastness of space. It is a world of enormous oceans, towering mountains, beautiful forests and millions of different kinds of living things.',
  'Of all the planets we have discovered, Earth is the only one we know for certain has life.',
  'There is so much to discover about our remarkable little planet.',
]
export const diameter = measure('km', 12742)
export const around = measure('km', 40075)
export const facts = [
  ['From the Sun', 'Third planet'],
  ['Mean diameter', 'About ' + diameter],
  ['One day', 'About 24 hours'],
  ['One year', 'About 365¼ days'],
  ['Natural moons', 'One'],
  ['Age', 'About 4.54 billion years'],
]
export const chapters = [
  {
    id: 'space',
    title: 'Our home in space',
    text: 'Earth is the third planet from the Sun. It travels through space alongside seven other planets in our solar system.\nEarth is a rocky planet, just like Mercury, Venus and Mars. But our home has something very special. Enormous oceans of liquid water are home to living things, from tiny plankton to blue whales.',
    links: ['solar'],
  },
  {
    id: 'size',
    title: 'How big is our home?',
    text:
      'Earth is the fifth-largest planet in our solar system. A journey around its middle, along the equator, would take you about ' +
      around +
      '. That’s more than three times the distance straight through!\nA line through Earth’s center measures about ' +
      diameter +
      ' on average. Earth looks like a perfect ball, but it’s a little wider around the middle than from pole to pole.',
  },
  {
    id: 'water',
    title: 'A planet of land and water',
    text: 'Water covers about 71% of Earth’s surface. The remaining 29% is land. We divide the land into seven continents and the great connected ocean into five named oceans.\nAcross Earth you’ll find mountains, valleys, deserts, forests, rivers, lakes and frozen landscapes.',
    aside:
      'The Pacific Ocean covers more of Earth’s surface than all its land combined.',
    links: ['continents', 'oceans', 'land'],
  },
  {
    id: 'air',
    title: 'A blanket of air',
    text: 'Earth is surrounded by a blanket of gases called the atmosphere. It contains the oxygen we breathe, helps keep our planet warm and protects us from much of the Sun’s harmful radiation.\nClouds, rain, snow and most of our weather happen in its lowest layer. From space, the atmosphere looks like a thin blue line around our planet.',
  },
  {
    id: 'movement',
    title: 'A world that is always moving',
    text: 'Earth never stands still, even when you sit perfectly still. It spins around an imaginary line called its axis. In about 24 hours, your part of the world turns through a day and a night.\nAt the same time, Earth travels around the Sun. One trip takes about 365¼ days. Earth’s tilted axis changes how much sunlight reaches each half of the planet as it travels. That gives us seasons.',
    links: ['motion'],
  },
  {
    id: 'moon',
    title: 'Our companion, the Moon',
    text: 'Earth has one natural moon. It travels around our planet about once every 27 days. The Moon shines because it reflects sunlight.\nIts gravity helps create the rising and falling of our ocean tides. The Moon is the only world beyond Earth that humans have walked on.',
  },
  {
    id: 'layers',
    title: 'What’s beneath our feet?',
    text: 'We live on a thin outer layer called the crust. Beneath it lies the thick mantle. Deeper still, the outer core is liquid metal. The inner core is mostly solid iron, squeezed by enormous pressure even in the incredible heat.\nNobody has traveled to Earth’s center. Scientists study how waves from earthquakes travel through our planet to find out what’s inside.',
    links: ['inside'],
  },
  {
    id: 'change',
    title: 'A planet that changes',
    text: 'Earth’s outer shell is broken into enormous pieces called tectonic plates. They move very slowly. Their movements can build mountains, cause earthquakes and help form volcanoes.\nWind, water and ice wear away rocks and carve new landscapes. An earthquake can change the ground in seconds. A river can take millions of years to carve a deep canyon.',
    links: ['plates', 'volcano'],
  },
  {
    id: 'shield',
    title: 'Earth’s invisible shield',
    text: 'Moving liquid metal deep inside our planet creates most of Earth’s magnetic field. This invisible field reaches far into space. It helps steer charged particles from the Sun away from Earth.\nSome particles follow the field toward the poles. When they bump into gases high in the atmosphere, the gases glow. These dancing lights are called auroras.',
    links: ['field'],
  },
  {
    id: 'life',
    title: 'A world full of life',
    text: 'From the deepest oceans to the highest mountains, living things have found amazing ways to survive. Trees reach up for sunlight. Tiny corals build great reefs.\nEarth has liquid water, sunlight, an atmosphere and temperatures that allow many forms of life to exist. Millions of kinds of plants, animals, fungi and other living things share this home.',
  },
  {
    id: 'time',
    title: 'An incredibly old planet',
    text: 'Earth formed about 4.54 billion years ago. For much of its history there were no trees, dinosaurs or people. The earliest life was very small and simple. Over enormous stretches of time, continents moved, oceans changed and life grew more diverse.',
    aside:
      'If Earth’s entire history were one day, modern humans would appear in roughly the final six seconds. That tiny slice of time represents about 300,000 years!',
  },
  {
    id: 'home',
    title: 'One little planet, our only home',
    text: 'Earth seems enormous when we stand on its surface. From far away in space, it’s just one little world. Every ocean, mountain, forest, animal and person we know shares this same home.\nThere is still so much to learn about our remarkable planet. And your adventure is only beginning.',
  },
]
export const challenge =
  'Can you turn Earth until you see mostly ocean? Now find a place where you can see several continents at once. Can you find the continent where you live?'
export const planetReading = [
  'learn.planet',
  'planet.facts',
  ...chapters.map((c) => 'planet.' + c.id),
  'planet.challenge',
]

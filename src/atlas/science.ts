import { estimate, measure } from '../units.ts'
import plates from './plates.json' with { type: 'json' }
import type { Trip, Topic } from './topics.ts'
export type Mode = 'volcano' | 'plates' | 'field' | 'solar'
export const models: Record<Mode, Trip> = {
  plates: {
    mode: 'plates',
    lat: 8,
    lon: -66,
    style: 'physical',
    zoom: 1,
    overlay: 'none',
  },
  field: {
    mode: 'field',
    lat: 8,
    lon: -15,
    style: 'basic',
    zoom: 1,
    overlay: 'none',
  },
  volcano: {
    mode: 'volcano',
    lat: 15,
    lon: -24.35,
    style: 'basic',
    zoom: 1,
    overlay: 'none',
  },
  solar: {
    mode: 'solar',
    lat: 46,
    lon: 0,
    style: 'basic',
    zoom: 1,
    overlay: 'none',
  },
}
export const actions = {
  plates: 'Explore tectonic plates',
  field: 'Explore Earth’s magnetic field',
  volcano: 'Explore Earth’s Volcanoes',
  solar: 'Explore our solar system',
}
export const lessons: Topic[] = [
  {
    id: 'plates',
    title: 'Tectonic Plates',
    summary: 'Our moving planet.',
    trip: models.plates,
    intro:
      'Earth’s hard shell is cracked into moving pieces called plates. Each includes the crust and the stiff top of the mantle. Many move about ' +
      measure('rate', 5) +
      '.',
    sections: [
      {
        title: 'A moving puzzle',
        text: 'A continent is a great area of land. A plate can carry both land and ocean floor. Look for the edge of the South America Plate far out in the Atlantic.',
      },
      {
        title: 'Together · convergent',
        text: 'When India pressed into Eurasia, rock crumpled upward into the Himalayas. Along the Andes, one plate dives under another. That can help make volcanoes.',
      },
      {
        title: 'Apart · divergent',
        text: 'Where plates pull apart, hot rock rises. Some melts, then cools to form new ocean floor. In Iceland you can see a spreading ridge above the waves.',
      },
      {
        title: 'Side by side · transform',
        text: 'Plates can slide past each other. Their edges sometimes stick, then slip suddenly. The shaking we feel is an earthquake.',
      },
    ],
  },
  {
    id: 'field',
    title: 'Earth’s Magnetic Field',
    summary: 'Earth’s invisible shield.',
    trip: models.field,
    intro:
      'Deep inside Earth, liquid metal moves in the outer core. It carries electric currents that help create a magnetic field all around us.',
    sections: [
      {
        title: 'A tiny magnet',
        text: 'A compass needle is a little magnet. It turns to line up with the local magnetic field. The direction can differ from true north.',
      },
      {
        title: 'Two kinds of poles',
        text: 'Earth spins around a line through its geographic poles. The magnetic poles are in different places and slowly wander. The globe’s compass shows geographic north.',
      },
      {
        title: 'Wind from a star',
        text: 'The Sun sends tiny charged particles into space. This solar wind pushes on Earth’s magnetic shield, squeezing one side and stretching the other into a long tail.',
      },
      {
        title: 'Lights in the sky',
        text: 'Some energetic particles reach our upper atmosphere. They bump into gases that give off light. These dancing lights are auroras.',
      },
    ],
    related: ['inside', 'directions', 'poles'],
  },
  {
    id: 'volcano',
    title: 'Earth’s Volcanoes',
    summary: 'Discover the incredible forces beneath Earth’s surface.',
    trip: models.volcano,
    related: ['inside', 'plates'],
    intro:
      'A volcano is an opening in Earth’s crust where melted rock, gases and bits of rock can escape. The mountain that can grow around the opening is also called a volcano.',
    sections: [
      {
        title: 'Rock that melts',
        text: 'Most of the mantle is solid. In some places, a little of that hot rock melts. Rock in the crust can melt too. We call the melted rock underground magma.',
      },
      {
        title: 'Bubbles on the move',
        text: 'Magma can rise through cracks because it is often lighter than the rock around it. As pressure drops, gas bubbles can grow. Trapped gas can help push magma out in an eruption.',
      },
      {
        title: 'Building new land',
        text: 'Magma that reaches the surface is called lava. Some lava pours out quietly. Other eruptions blast ash into the air. Over time, layers of rock can build mountains. Under the ocean, a volcano can grow tall enough to become an island.',
      },
      {
        title: 'Where do volcanoes grow?',
        text: 'Many form where tectonic plates pull apart or one plate dives beneath another. Some grow over unusually hot places called hotspots, far from plate edges. The Hawaiian Islands grew this way.',
      },
    ],
  },
  {
    id: 'solar',
    title: 'Our Solar System',
    summary: 'Our little corner of the universe.',
    trip: models.solar,
    intro:
      'The Sun is our star. Earth is one of eight planets traveling around it. The Sun’s gravity pulls on each moving planet, bending its path into an orbit.',
    sections: [
      {
        title: 'A day and a year',
        text: 'Spin like a top. That is rotation. Now walk around a chair. That is like an orbit. Earth turns once in about a day and goes around the Sun in a year.',
      },
      {
        title: 'Four rocky worlds',
        text: 'Mercury, Venus, Earth and Mars have solid, rocky surfaces. They travel closest to the Sun.',
      },
      {
        title: 'Four giant worlds',
        text: 'Jupiter and Saturn are gas giants, mostly hydrogen and helium. Uranus and Neptune are ice giants. Deep inside, they hold hot, dense mixtures rich in water, methane and ammonia.',
      },
      {
        title: 'More to find',
        text: 'Moons orbit planets. Rocky asteroids and icy comets also circle the Sun. Pluto is a dwarf planet. Even our Sun is just one star among billions in our galaxy, one of many galaxies in the universe.',
      },
    ],
  },
]
export type Reading = {
  name: string
  intro: string
  facts: string[]
  detail?: string
  destination?: string
}
function feature(name: string, intro: string, ...facts: string[]): Reading {
  return { name, intro, facts }
}
export const magnetic = [
  feature(
    'Magnetic field',
    'Moving liquid metal deep inside Earth helps create this invisible field.',
    'The curved lines are a drawing in space. A compass needle follows the field nearby.',
  ),
  feature(
    'Magnetic north pole',
    'Near the northern magnetic pole, the field points down into Earth.',
    'Our marker shows the north end of a simple tilted magnet model. The real magnetic pole wanders and differs from this point.',
  ),
  feature(
    'Magnetic south pole',
    'Near the southern magnetic pole, the field points up out of Earth.',
    'This model places the two magnetic poles exactly opposite each other. The real magnetic poles are not exactly opposite.',
  ),
  feature(
    'Solar wind',
    'The Sun constantly sends out tiny charged particles. The golden trails show their paths. Some particles can slip inside the shield.',
    'The field steers many particles away. It lets sunlight through.',
  ),
  feature(
    'Magnetosphere',
    'This huge region around Earth is shaped by our magnetic field and the solar wind.',
    'The wind squashes the sunny side and stretches a tail far behind Earth. The tail reaches much farther than this model can show.',
  ),
  feature(
    'Auroras',
    'Energetic particles can follow the field into the upper atmosphere. Gases glow when particles bump into them.',
    'The shimmering curtains show where these lights often appear. Oxygen can glow green or red.',
  ),
]
function body(
  name: string,
  kind: string,
  km: number,
  period: string,
  intro: string,
  a: string,
  b: string,
): Reading {
  return {
    ...feature(name, intro, a, b),
    detail:
      kind +
      ' · About ' +
      (km >= 100000 ? estimate('km', km, 1000) : measure('km', km)) +
      ' across.' +
      (period ? ' One orbit takes about ' + period + '.' : ''),
  }
}
export const bodies = [
  body(
    'Sun',
    'Star',
    1400000,
    '',
    'Our star gives us light and warmth.',
    'Deep inside, hydrogen joins to make helium, releasing energy.',
    'Its light takes about eight minutes to reach Earth.',
  ),
  body(
    'Mercury',
    'Rocky planet',
    4880,
    '88 Earth days',
    'The smallest planet races closest to the Sun.',
    'Space rocks left many round craters.',
    'Nights can be freezing cold.',
  ),
  body(
    'Venus',
    'Rocky planet',
    12100,
    '225 Earth days',
    'A thick blanket of gas traps heat on Venus.',
    'It is hotter than Mercury.',
    'One slow spin takes longer than a trip around the Sun.',
  ),
  body(
    'Earth',
    'Rocky planet',
    12742,
    '365¼ days',
    'Our home has oceans of liquid water.',
    'Water covers most of its surface.',
    'Earth has one natural moon.',
  ),
  body(
    'Mars',
    'Rocky planet',
    6780,
    '687 Earth days',
    'Rusty minerals give Mars its red color.',
    'Ice caps sit near the poles.',
    'Two small moons circle Mars.',
  ),
  body(
    'Jupiter',
    'Gas giant',
    140000,
    '12 Earth years',
    'Jupiter is the largest planet.',
    'Its Great Red Spot is a huge storm.',
    'A day lasts only about ten hours.',
  ),
  body(
    'Saturn',
    'Gas giant',
    120500,
    '29½ Earth years',
    'Bright rings circle Saturn.',
    'The rings are mostly pieces of ice.',
    'Its moon Titan has lakes of liquid methane and ethane.',
  ),
  body(
    'Uranus',
    'Ice giant',
    51100,
    '84 Earth years',
    'Uranus spins almost on its side.',
    'Methane in its air absorbs red light.',
    'It has faint rings too.',
  ),
  body(
    'Neptune',
    'Ice giant',
    49500,
    '165 Earth years',
    'Neptune is the most distant major planet.',
    'Powerful winds blow through its clouds.',
    'Its large moon Triton travels opposite to Neptune’s spin.',
  ),
  body(
    'Pluto',
    'Dwarf planet',
    2380,
    '248 Earth years',
    'Pluto is a small world of ice and rock.',
    'A bright area looks like a heart.',
    'Its oval path sometimes brings it closer to the Sun than Neptune.',
  ),
  body(
    'Moon',
    'Earth’s natural satellite',
    3480,
    '27 days around Earth',
    'Our nearest neighbor shines by reflecting sunlight.',
    'The Moon spins once during each orbit around Earth.',
    'Its dark patches are ancient plains of cooled lava.',
  ),
]
for (let i = 1; i <= 8; i++)
  bodies[i].detail = 'Planet ' + i + ' of 8 · ' + bodies[i].detail
const notes: Record<string, string> = {
  AF: 'Much of Africa and part of the Atlantic ride together. The East African Rift marks a slow split from the Somalia Plate.',
  AN: 'Antarctica and the ocean floor around it travel together. New seafloor grows along much of the edge.',
  SO: 'Eastern Africa and part of the Indian Ocean are slowly separating from the rest of Africa.',
  IN: 'India pushes into Eurasia. Rock folds and thickens, lifting the Himalayas.',
  AU: 'Australia and nearby ocean floor move north. This model separates India and Australia.',
  EU: 'Much of Europe and Asia rides on this plate. Its spreading edge with North America crosses Iceland.',
  NA: 'North America and part of the Atlantic share a plate. Its edge crosses Iceland.',
  SA: 'South America rides with part of the Atlantic floor. The Nazca Plate dives beneath its western edge.',
  NZ: 'This Pacific seafloor dives under South America. That helps build the Andes and feed volcanoes.',
  PA: 'The biggest plate lies mostly under the Pacific Ocean. Its edges include deep trenches and volcanic island chains.',
  CA: 'Much of the Caribbean Sea sits here. The eastern edge curves along a chain of volcanic islands.',
  CO: 'This plate dives under Central America. Volcanoes rise above the sinking plate.',
  AR: 'The Arabian Peninsula moves away from Africa. The Red Sea grows wider between them.',
  PS: 'This ocean plate lies east of the Philippines. Deep trenches mark parts of its edge.',
  JF: 'Off the Pacific Northwest, new seafloor forms at a ridge and older seafloor sinks under North America.',
  SC: 'This plate lies between southern South America and Antarctica. Long stretches of its edges slide past neighboring plates.',
}
const regions: Record<string, string> = {
  SU: 'Southeast Asia',
  TI: 'Timor',
  KE: 'the Kermadec Islands',
  TO: 'Tonga',
  NI: 'Tonga',
  WL: 'New Guinea',
  MO: 'western New Guinea',
  SB: 'New Britain',
  SS: 'the Solomon Sea',
  NB: 'the Bismarck Sea',
  NH: 'Vanuatu',
  OK: 'the Sea of Okhotsk',
  AP: 'the central Andes',
  ND: 'the northern Andes',
  ON: 'southern Japan',
  AM: 'northeast Asia',
  CL: 'the western Pacific',
  MA: 'the Mariana Trench',
  FT: 'Futuna',
  SL: 'the Antarctic Peninsula',
  AS: 'Greece',
  AT: 'Türkiye',
  YA: 'southern China',
  BU: 'Myanmar',
  RI: 'western Mexico',
  BH: 'western New Guinea',
  MS: 'Indonesia',
  BS: 'the Banda Sea',
  MN: 'Manus Island',
  CR: 'Fiji',
  BR: 'Fiji',
  EA: 'Easter Island',
  JZ: 'the southeast Pacific',
  GP: 'the Galápagos Islands',
  SW: 'the South Sandwich Islands',
  PM: 'Panama',
}
const links: Record<string, string> = {
  NA: 'iceland',
  EU: 'iceland',
  NZ: 'andes',
  SA: 'andes',
  IN: 'everest',
  MA: 'trench',
}
export const plateReadings = plates.map((p) => {
  const near = plates.find((n) => n.code === p.near)!
  const way = [
    'north',
    'northeast',
    'east',
    'southeast',
    'south',
    'southwest',
    'west',
    'northwest',
  ][Math.round(p.bearing / 45) % 8]
  return {
    ...feature(
      p.name + ' Plate',
      notes[p.code] ??
        'Look near ' +
          regions[p.code] +
          ' for this small piece of Earth’s moving shell.',
      'At our sample point, this plate moves roughly ' +
        way +
        ' compared with the ' +
        near.name +
        ' Plate.',
      'Here the model gives a speed of about ' +
        measure('rate', p.speed) +
        '. The speed and direction can change across a plate.',
    ),
    destination: links[p.code],
  }
})
export const volcanoOverview =
  'Look inside a layered mountain called a stratovolcano. Tap a part to explore. This model is simplified and not to scale.'
export const eruptionText =
  'Watch magma rise. Gas and ash escape. Lava runs downhill. This is one way a volcano can erupt.'
export const readings = {
  volcano: [
    feature(
      'Magma chamber',
      'Magma can gather here in the crust before it rises.',
      'We show one pocket. Real storage regions can be a network of cracks filled with melted rock and solid crystals.',
    ),
    feature(
      'Main vent',
      'Magma and gas travel up a passage called a conduit. The opening at the top is a vent.',
      'The passage may bend as it follows cracks in the rock.',
    ),
    feature(
      'Side vent',
      'Sometimes magma takes a different path and escapes through the side of the mountain.',
      'A smaller cone can grow around this opening.',
    ),
    feature(
      'Crater',
      'Look for a bowl near the top of the mountain. This hollow is called a crater.',
      'Eruptions can blast rock away and leave a crater around a vent.',
    ),
    feature(
      'Lava flow',
      'Melted rock underground is magma. When it reaches the surface, we call it lava.',
      'Lava flows downhill. As it cools, it turns into solid rock.',
    ),
    feature(
      'Ash cloud',
      'Some eruptions send gases and tiny pieces of rock and volcanic glass into the sky.',
      'Volcanic ash comes from shattered material. Wood ash comes from burning wood.',
    ),
    feature(
      'Volcanic rock layers',
      'Each stripe tells part of the mountain’s story. One eruption might leave lava that hardens. Another might leave ash.',
      'Many eruptions can build a tall mountain, layer by layer.',
    ),
    feature(
      'Earth’s crust',
      'This rocky shell lies beneath our feet. Cracks in it can give magma a path to the surface.',
      'Magma forms when some rock in the mantle or crust melts. It does not come from Earth’s core.',
    ),
  ],

  solar: bodies,
  field: magnetic,
  plates: plateReadings,
}
export { plates }

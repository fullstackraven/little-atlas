import { names } from '../globe/regions.ts'
import { catalog } from '../globe/countries.ts'
import type { StyleId } from '../globe/styles.ts'
import metadata from './metadata.json' with { type: 'json' }

export type Target = { lat: number; lon: number; zoom: number; style?: StyleId }
export type Entry = Target & {
  id: string
  name: string
  category: string
  intro: string
  facts: string[]
  sources: string[]
  flag?: number
  region?: string
}
export const sources = {
  'Volcano formation · British Geological Survey':
    'https://www.bgs.ac.uk/discovering-geology/earth-hazards/volcanoes/how-volcanoes-form-2/',
  'Volcano types · British Geological Survey':
    'https://www.bgs.ac.uk/discovering-geology/earth-hazards/volcanoes/how-volcanoes-form/',
  'Eruption styles · British Geological Survey':
    'https://www.bgs.ac.uk/discovering-geology/earth-hazards/volcanoes/eruption-styles/',
  'Volcanic ash · British Geological Survey':
    'https://www.bgs.ac.uk/discovering-geology/earth-hazards/volcanoes/volcanic-hazards/',

  'Plate boundaries · Peter Bird, Hugo Ahlenius / Nordpil (PB2002)':
    'https://github.com/fraxen/tectonicplates',
  'Plate database license · ODC-By 1.0':
    'https://opendatacommons.org/licenses/by/1-0/',
  'Plate tectonics · National Geographic':
    'https://education.nationalgeographic.org/resource/plate-tectonics/',
  'Magnetosphere · NOAA':
    'https://www.swpc.noaa.gov/phenomena/earths-magnetosphere',
  'Geomagnetic poles · NOAA WMM2025':
    'https://www.ncei.noaa.gov/products/wandering-geomagnetic-poles',
  'Auroras · NASA': 'https://spaceplace.nasa.gov/aurora/en/',
  'Solar system · NASA': 'https://science.nasa.gov/solar-system/facts/',
  'Planet facts · NASA': 'https://science.nasa.gov/solar-system/planets/',
  'Moon · NASA': 'https://science.nasa.gov/moon/facts/',
  'Sun · NASA': 'https://science.nasa.gov/sun/facts/',
  'Pluto · NASA': 'https://science.nasa.gov/dwarf-planets/pluto/facts/',
  'Earth layer depths · PREM':
    'https://github.com/obspy/obspy/blob/master/obspy/taup/data/prem.nd',
  Crust: 'https://education.nationalgeographic.org/resource/crust/',
  Mantle: 'https://education.nationalgeographic.org/resource/mantle/',
  Core: 'https://education.nationalgeographic.org/resource/core/',
  Earth: 'https://science.nasa.gov/earth/facts/',
  Continents: 'https://education.nationalgeographic.org/resource/Continent/',
  Ocean: 'https://oceanservice.noaa.gov/facts/howmanyoceans.html',
  'Map symbols': 'https://education.nationalgeographic.org/resource/map/',
  Landforms: 'https://education.nationalgeographic.org/resource/plateau/',
  Glaciers: 'https://education.nationalgeographic.org/resource/glacier/',
  Antarctica: 'https://www.bas.ac.uk/about/antarctica/geography/',
  Coordinates: 'https://oceanservice.noaa.gov/facts/latitude.html',
  'Date line':
    'https://oceanservice.noaa.gov/facts/international-date-line.html',
  'National Geographic Education': 'https://education.nationalgeographic.org/',
  'Natural Earth': 'https://www.naturalearthdata.com/',
  'World Countries · ODbL 1.0': 'https://github.com/mledoze/countries',
  'Flag Icons · MIT': 'https://github.com/lipis/flag-icons',
  'Encyclopaedia Britannica · Places': 'https://www.britannica.com/place/',
  'UNESCO World Heritage': 'https://whc.unesco.org/en/list/',
  'National Park Service':
    'https://www.nps.gov/grca/learn/nature/geologicformations.htm',
  'Ocean depths': 'https://oceanservice.noaa.gov/facts/oceandepth.html',
}
export const world: Entry[] = (
  [
    [
      6,
      20,
      1.25,
      'Africa is the second largest continent. It stretches across the Equator from the Mediterranean Sea to the meeting of two oceans.',
      'The Sahara is the largest hot desert on Earth.',
      'Near the Equator, rain feeds the thick forests of the Congo Basin.',
    ],
    [
      51,
      18,
      2,
      'Europe is the second smallest continent. It shares a huge stretch of land with Asia.',
      'The Alps rise above green valleys in the south.',
      'In the north, glaciers carved deep valleys that the sea filled. We call these fjords.',
    ],
    [
      45,
      89,
      1.1,
      'Asia is the largest continent. Its lands reach from the icy Arctic to tropical islands.',
      'Mount Everest rises higher above sea level than any other mountain.',
      'The Gobi Desert can be freezing cold in winter.',
    ],
    [
      45,
      -103,
      1.18,
      'North America is the third largest continent. It stretches from Arctic islands to the narrow land of Central America.',
      'The Rocky Mountains form a long chain in the west.',
      'Five huge freshwater lakes sit near the border of Canada and the United States.',
    ],
    [
      -14,
      -57,
      1.35,
      'South America is the fourth largest continent. It lies between the Atlantic and Pacific oceans.',
      'The Andes run along its western edge.',
      'Warm rain helps the Amazon rainforest grow. Just across the Andes is the dry Atacama Desert.',
    ],
    [
      -25,
      134,
      1.75,
      'Australia is the smallest continent in our seven-continent atlas. Oceania is a wider region that includes Australia and many Pacific islands.',
      'Dry deserts cover much of the middle.',
      'A long chain of coral reefs grows off the northeast coast.',
    ],
    [
      -78,
      50,
      1.55,
      'Antarctica is the fifth largest continent. It is a land of ice surrounded by the Southern Ocean.',
      'Very little snow falls in the middle. It is a cold desert.',
      'A thick ice sheet hides mountains and valleys.',
    ],
    [
      7,
      -34,
      1.22,
      'The Atlantic is the second largest ocean. It lies between the Americas on one side and Europe and Africa on the other.',
      'A long mountain chain runs under the water.',
      'In Iceland, parts of this ridge rise above the waves.',
    ],
    [
      -18,
      71,
      1.18,
      'The Indian Ocean is the third largest. Africa, Asia and Australia wrap around it.',
      'Seasonal winds called monsoons change direction and help move the water.',
      'The Maldives are islands built on coral reefs.',
    ],
    [
      0,
      -155,
      1,
      'The Pacific is the largest ocean. It stretches from Asia and Australia to the Americas.',
      'The deepest known place in the ocean is in the Mariana Trench.',
      'Many volcanoes line the edges of the Pacific.',
    ],
    [
      -60,
      5,
      1.2,
      'The Southern Ocean is the fourth largest. It circles Antarctica, south of Africa, Australia and South America.',
      'A strong current flows all the way around Antarctica.',
      'Tiny animals called krill feed penguins and whales.',
    ],
    [
      78,
      90,
      1.65,
      'The Arctic is the smallest ocean. North America, Europe and Asia nearly surround it.',
      'Sea ice spreads in winter and shrinks in summer.',
      'Polar bears use the ice as a place to hunt.',
    ],
    [
      90,
      0,
      2,
      'The north end of Earth’s spin line, or axis, meets the surface at 90° north. The Arctic here is an ocean covered by moving ice.',
      'Sunlight arrives at a low angle and spreads out, so the poles stay cold.',
      'A compass follows Earth’s magnetic field. Magnetic north moves and is different from the geographic North Pole.',
    ],
    [
      -90,
      0,
      2,
      'The south end of Earth’s axis meets Antarctica at 90° south. Under the ice is land, unlike the ocean at the North Pole.',
      'Low sunlight and a long dark winter keep this high, icy place cold.',
      'The geographic pole marks where Earth spins. The magnetic pole moves as Earth’s magnetic field changes.',
    ],
  ] as [number, number, number, string, string, string][]
).map(([lat, lon, zoom, intro, ...facts], i) => ({
  id: names[i].toLowerCase().replaceAll(' ', '-'),
  name: names[i],
  category: i < 7 ? 'Continent' : i < 12 ? 'Ocean' : 'Geographic pole',
  lat,
  lon,
  zoom,
  intro,
  facts,
  style: 'basic',
  sources: [
    i < 7 ? 'Continents' : i < 12 ? 'Ocean' : 'Earth',
    'Encyclopaedia Britannica · Places',
  ],
}))

const highlights: Record<string, string> = {
  CAN: 'Canada stretches from the Atlantic to the Pacific and north to the Arctic Ocean.',
  USA: 'Alaska lies northwest of Canada. Hawaii is a group of islands in the Pacific.',
  MEX: 'Mexico has a long, narrow arm of land called the Baja California Peninsula.',
  BRA: 'Brazil covers almost half of South America. The Amazon River meets the Atlantic here.',
  PER: 'Travel east across Peru and you can cross a dry coast, tall Andes and rainforest.',
  CHL: 'Chile is a long, thin strip between the Andes and the Pacific.',
  ARG: 'Argentina stretches from warm northern forests to the windswept plains of Patagonia.',
  EGY: 'The Nile spreads into many branches near the Mediterranean Sea. From above they look like a fan.',
  KEN: 'The Equator crosses Kenya, yet ice can form high on Mount Kenya.',
  MDG: 'Madagascar is the world’s fourth largest island. A wide channel separates it from mainland Africa.',
  TZA: 'Mount Kilimanjaro, Africa’s highest mountain, rises in Tanzania.',
  ZAF: 'South Africa surrounds a whole other country called Lesotho.',
  NOR: 'Long fingers of the sea called fjords reach far into Norway’s coast.',
  ITA: 'Italy’s long peninsula looks like a boot pointing toward the island of Sicily.',
  FRA: 'The Pyrenees form a high mountain border between France and Spain.',
  ESP: 'Spain and Portugal share the Iberian Peninsula.',
  GBR: 'The United Kingdom includes England, Scotland, Wales and Northern Ireland.',
  RUS: 'Russia stretches across northern Asia and eastern Europe.',
  CHN: 'The Yangtze flows east across China to the sea near Shanghai.',
  IND: 'The Himalayas rise in the north. Farther south, land reaches into the Indian Ocean.',
  NPL: 'Nepal lies between India and China. The crest of Mount Everest is on its border with China.',
  BGD: 'Several huge rivers meet here. They carry tiny pieces of rock that help build new land.',
  JPN: 'Japan is a chain of islands. Mount Fuji is a volcano on the largest island, Honshu.',
  IDN: 'Indonesia stretches across thousands of islands on both sides of the Equator.',
  AUS: 'Australia is both a country and the name of a continent. The island of Tasmania is part of the country.',
  NZL: 'Two large islands and many smaller ones make up New Zealand in the South Pacific.',
}
const centers = [
  'PSX',
  'MSR',
  'NRU',
  'CHE',
  'SGS',
  'ESB',
  'WSB',
  'SOL',
  'CYN',
  'SHN',
  'GRL',
  'ALD',
]
export const countries: Entry[] = catalog.map(({ code, name, lat, lon }) => {
  const { flag, capital, region } = metadata[code as keyof typeof metadata]
  const role = centers.includes(code)
    ? 'Government center'
    : capital.includes(' and ') || capital.includes(',')
      ? 'Capital cities'
      : 'Capital'
  return {
    id: code,
    name,
    lat,
    lon,
    zoom: 5,
    category: 'Country or territory',
    style: 'countries',
    region,
    flag,
    intro: highlights[code] ?? '',
    facts: [
      ...(capital ? [role + ' · ' + capital] : []),
      'Region · ' + region,
      ...(['ISR', 'PSX', 'SOL', 'CYN', 'KOS', 'SAH', 'TWN'].includes(code)
        ? [
            'Maps and governments can disagree about borders or political status here.',
          ]
        : []),
    ],
    sources: [
      'Natural Earth',
      'World Countries · ODbL 1.0',
      'Flag Icons · MIT',
      ...(highlights[code] ? ['Encyclopaedia Britannica · Places'] : []),
    ],
  }
})
export const entryFor = (political: boolean, id: number) =>
  (political ? countries : world)[id]

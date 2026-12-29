import { measure } from '../units.ts'
import type { Entry } from './knowledge.ts'

export const humanCategory = 'Cities of the World'
type Reference = {
  title: string
  publisher: string
  url: string
  claims: string
  year: number
}
type City = {
  kind: 'city'
  country: string
  cityCode: number
  population: number
  rank: 1 | 2
  capital: boolean
  year: 2025
  definition: 'Degree of Urbanisation'
}
type Station = { kind: 'station'; summer: number; winter: number }
export type Profile = (City | Station) & {
  continent: string
  history: string
  life: string
  references: Reference[]
}
type RecordWithProfile = Entry & { profile: Profile }

export function sizeText(p: Profile) {
  if (p.kind === 'station')
    return `Up to ${p.summer.toLocaleString('en-US')} people in summer and ${p.winter} in winter. How many people stay depends on the research planned for each season.`
  return `About ${(p.population / 1e6).toFixed(1)} million people. In ${p.year}, this was the ${p.rank === 1 ? 'largest' : 'second largest'} city in ${p.continent} by population.`
}
export function definition(p: Profile) {
  return p.kind === 'station'
    ? 'Year-round research station.'
    : `${p.capital ? 'National capital' : 'Not a national capital'} in ${p.year}. The United Nations estimate counts people in the connected, densely settled area, even across town borders.`
}
const wup: Reference = {
  publisher: 'UN DESA, Population Division',
  title: 'World Urbanization Prospects 2025 · F21',
  year: 2025,
  url: 'https://population.un.org/wup/assets/Download/Cities/WUP2025-F21-DEGURBA-Cities_Pop.xlsx',
  claims:
    'City population, capital status and population-weighted center. Ranks calculated by population.',
}
function ref(
  title: string,
  publisher: string,
  url: string,
  claims: string,
): Reference {
  return { title, publisher, url, claims, year: 2026 }
}
function article(
  name: string,
  path: string,
  claims = 'Location, history and everyday life',
) {
  return ref(
    name,
    'Encyclopaedia Britannica',
    'https://www.britannica.com/place/' + path,
    claims,
  )
}
function heritage(name: string, id: number) {
  return ref(
    name,
    'UNESCO',
    'https://whc.unesco.org/en/list/' + id + '/',
    'Landmarks and history',
  )
}
const regionSource = ref(
  'M49 geographic regions',
  'UN Statistics Division',
  'https://unstats.un.org/unsd/methodology/m49/overview/',
  'Country grouping. North America includes Central America and the Caribbean. Türkiye is in Asia and Russia is in Europe.',
)
type Story = {
  id: string
  name: string
  lat: number
  lon: number
  intro: string
  history: string
  life: string
  facts: string[]
  references: Reference[]
}
function human(
  story: Story,
  identity: (City | Station) & { continent: string },
): RecordWithProfile {
  const { history, life, references, ...entry } = story
  const refs =
    identity.kind === 'city' ? [wup, regionSource, ...references] : references
  return {
    ...entry,
    profile: { ...identity, history, life, references: refs },
    category: humanCategory,
    region:
      (identity.kind === 'city' ? identity.country : 'Ross Island') +
      ' · ' +
      identity.continent,
    zoom: 12,
    style: 'physical',
    sources: refs.map((r) => r.url),
  }
}
export const humanPlaces: RecordWithProfile[] = [
  human(
    {
      id: 'mexico-city',
      name: 'Mexico City',
      lat: 19.44482,
      lon: -99.10494,
      intro:
        'Imagine looking down from the mountains into a wide bowl filled with streets. Much of this valley once held a lake. Today, you can still float along canals in the south of Mexico City. A trip by boat offers a clue to how people once moved between islands here.',
      history:
        'The Mexica, also called Aztecs, built their capital, Tenochtitlan, on islands. Spanish colonists later built over the city and drained much of the lake.',
      life: 'Spanish is one of the languages you’ll hear here. In Xochimilco, boaters guide colorful boats called trajineras along narrow waterways.',
      facts: [
        'The valley sits high above sea level.',
        'People built artificial islands in Xochimilco to grow food.',
        'Wells draw water from underground layers called aquifers.',
        'The Palace of Fine Arts has a dome that shines orange and gold.',
      ],
      references: [
        ref(
          'Tenochtitlan',
          'Encyclopaedia Britannica',
          'https://www.britannica.com/topic/Tenochtitlan',
          'Islands in Lake Texcoco',
        ),

        article('Mexico City', 'Mexico-City'),
        article('Mexico', 'Mexico/Languages', 'Language context'),
        ref(
          'Mexico City',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/Mexico_City',
          'Local transport and landmarks',
        ),
        heritage('Historic Centre of Mexico City and Xochimilco', 412),
        article(
          'Mexico City history',
          'Mexico-City/History',
          'Settlement and development',
        ),
      ],
    },
    {
      kind: 'city',
      continent: 'North America',
      country: 'Mexico',
      cityCode: 5439,
      population: 17734212,
      rank: 1,
      capital: true,
      year: 2025,
      definition: 'Degree of Urbanisation',
    },
  ),
  human(
    {
      id: 'new-york',
      name: 'New York City',
      lat: 40.73786,
      lon: -73.93269,
      intro:
        'Follow the Hudson River to the ocean and look for a harbor filled with islands. Some of New York City stands on those islands. Imagine planning a trip from Brooklyn to Manhattan. Would you cross above the water on a bridge or ride a train through a tunnel underneath it?',
      history:
        'The harbor helped New York grow as a port. Ships brought goods and families from around the world to its shores.',
      life: 'English is one of many languages spoken here. In Times Square, bright signs rise high above people walking along the streets.',
      facts: [
        'The city has five parts called boroughs.',
        'Brooklyn and Queens share the western end of Long Island.',
        'France gave the Statue of Liberty to the United States.',
        'Cables help hold up the roadway of the Brooklyn Bridge.',
      ],
      references: [
        ref(
          'Brooklyn Bridge',
          'NYC Department of Transportation',
          'https://www.nyc.gov/html/dot/html/infrastructure/brooklyn-bridge.shtml',
          'Crossing the East River',
        ),
        ref(
          'Brooklyn Bridge',
          'Encyclopaedia Britannica',
          'https://www.britannica.com/topic/Brooklyn-Bridge',
          'Cables and bridge deck',
        ),
        ref(
          'Language use',
          'US Census Bureau',
          'https://www.census.gov/topics/population/language-use/about.html',
          'English and other home languages',
        ),

        article('New York City', 'New-York-City'),
        article('United States', 'United-States/Languages', 'Language context'),
        ref(
          'New York City',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/New_York_City',
          'Local transport and landmarks',
        ),
        heritage('Statue of Liberty', 307),
      ],
    },
    {
      kind: 'city',
      continent: 'North America',
      country: 'United States',
      cityCode: 8354,
      population: 13920148,
      rank: 2,
      capital: false,
      year: 2025,
      definition: 'Degree of Urbanisation',
    },
  ),
  human(
    {
      id: 'sao-paulo',
      name: 'São Paulo',
      lat: -23.57674,
      lon: -46.59986,
      intro:
        'From a rooftop in São Paulo, towers seem to stretch all the way to the horizon. The city sits on a plateau, a broad area of high ground inland from the Atlantic Ocean. Follow the route toward the coast and you’ll find Santos, a port that helped the city grow.',
      history:
        'Jesuit teachers started a small settlement here in 1554. Later, coffee growing brought new jobs and drew people from many countries.',
      life: 'Portuguese is widely spoken. Families with roots in places including Italy and Japan helped shape the city’s neighborhoods.',
      facts: [
        'São Paulo is the capital of a state with the same name.',
        'Coffee beans traveled to Santos to be shipped overseas.',
        'Two pointed towers frame the front of Sé Cathedral.',
        'Look for the X-shaped support on the Octávio Frias de Oliveira Bridge.',
      ],
      references: [
        ref(
          'Santos',
          'Encyclopaedia Britannica',
          'https://www.britannica.com/place/Santos',
          'Coffee exports',
        ),

        article('São Paulo', 'Sao-Paulo-Brazil'),
        article('Brazil', 'Brazil/Language', 'Language context'),
        ref(
          'São Paulo',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/São_Paulo',
          'Local transport and landmarks',
        ),
      ],
    },
    {
      kind: 'city',
      continent: 'South America',
      country: 'Brazil',
      cityCode: 7303,
      population: 18949790,
      rank: 1,
      capital: false,
      year: 2025,
      definition: 'Degree of Urbanisation',
    },
  ),
  human(
    {
      id: 'buenos-aires',
      name: 'Buenos Aires',
      lat: -34.65079,
      lon: -58.51282,
      intro:
        'Is that the sea beyond the buildings? Buenos Aires looks out across the wide Río de la Plata. Here, river water meets the Atlantic Ocean in a great opening called an estuary. Ships can bring goods close to the city, and the waterfront tells a story about how the city grew.',
      history:
        'Spanish settlers made two attempts to establish a town here in the sixteenth century. Trade through the port helped it grow.',
      life: 'Many people speak Spanish. A nickname for residents is porteños, meaning people of the port. Walk along Caminito in La Boca to see brightly painted walls.',
      facts: [
        'The Paraná and Uruguay rivers feed the estuary.',
        'Uruguay lies across the water.',
        'A tall, narrow monument called the Obelisk stands on July Ninth Avenue.',
        'The docks of Puerto Madero are lined with buildings beside the water.',
      ],
      references: [
        ref(
          'R\u00edo de la Plata',
          'Encyclopaedia Britannica',
          'https://www.britannica.com/place/Rio-de-la-Plata',
          'Rivers and the estuary',
        ),

        article('Buenos Aires', 'Buenos-Aires'),
        article('Argentina', 'Argentina/Languages', 'Language context'),
        ref(
          'Buenos Aires',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/Buenos_Aires',
          'Local transport and landmarks',
        ),
        article(
          'Buenos Aires history',
          'Buenos-Aires/History',
          'Settlement and development',
        ),
      ],
    },
    {
      kind: 'city',
      continent: 'South America',
      country: 'Argentina',
      cityCode: 4459,
      population: 14017736,
      rank: 2,
      capital: true,
      year: 2025,
      definition: 'Degree of Urbanisation',
    },
  ),
  human(
    {
      id: 'moscow',
      name: 'Moscow',
      lat: 55.75037,
      lon: 37.63835,
      intro:
        'Look for a winding blue line through Moscow. It’s the Moskva River. Beside a bend stands a fortress called the Kremlin, with walls, towers and buildings inside. Follow the streets away from the old center and you’ll see a pattern like the spokes and rings of a giant wheel.',
      history:
        'A written record mentions Moscow in 1147. The Kremlin became a center of government.',
      life: 'Russian is widely spoken here. People cross the city by underground train, and audiences gather at the Bolshoi Theatre for dance and music.',
      facts: [
        'The Moskva flows into the Oka, which feeds the Volga.',
        'Red Square lies just outside the Kremlin walls.',
        'Saint Basil’s Cathedral has colorful domes with different patterns.',
        'A row of tall columns stands across the front of the Bolshoi Theatre.',
      ],
      references: [
        ref(
          'Bolshoi Theatre',
          'Encyclopaedia Britannica',
          'https://www.britannica.com/topic/Bolshoi-Theatre',
          'Opera and ballet',
        ),

        article('Moscow', 'Moscow'),
        article('Russia', 'Russia/Languages', 'Language context'),
        ref(
          'Moscow',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/Moscow',
          'Local transport and landmarks',
        ),
        heritage('Kremlin and Red Square', 545),
      ],
    },
    {
      kind: 'city',
      continent: 'Europe',
      country: 'Russia',
      cityCode: 2485,
      population: 14524753,
      rank: 1,
      capital: true,
      year: 2025,
      definition: 'Degree of Urbanisation',
    },
  ),
  human(
    {
      id: 'london',
      name: 'London',
      lat: 51.50893,
      lon: -0.12699,
      intro:
        'The River Thames makes a long curve through London. Imagine standing on a bridge and watching boats pass below. The river runs out toward the North Sea, and the sea sends a tide back up the river. The water level can change even on a day without rain.',
      history:
        'The Romans built a settlement called Londinium here. Much later, William the Conqueror had a stone tower built beside the river to guard the city.',
      life: 'In this city of many languages, English is widely spoken. Commuters can cross the river on bridges or ride underground trains.',
      facts: [
        'London spreads across both banks of the Thames.',
        'The Tower of London began as a fortress.',
        'The London Eye is a giant wheel with cabins for passengers.',
        'Westminster Bridge leads to the Palace of Westminster, where Parliament meets.',
      ],
      references: [
        ref(
          'Language in England and Wales',
          'Office for National Statistics',
          'https://www.ons.gov.uk/peoplepopulationandcommunity/culturalidentity/language/bulletins/languageenglandandwales/census2021',
          'Languages in London',
        ),
        ref(
          'The Palace of Westminster',
          'UK Parliament',
          'https://www.parliament.uk/about/living-heritage/building/palace/',
          'Home of Parliament',
        ),
        ref(
          'London Eye',
          'Encyclopaedia Britannica',
          'https://www.britannica.com/topic/London-Eye',
          'Passenger capsules',
        ),
        article(
          'London transport',
          'London/Transportation',
          'Tunnels and bridges',
        ),
        article('London', 'London'),
        article(
          'United Kingdom',
          'United-Kingdom/Languages',
          'Language context',
        ),
        ref(
          'London',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/London',
          'Local transport and landmarks',
        ),
        heritage('Tower of London', 488),
        article(
          'London history',
          'London/History',
          'Settlement and development',
        ),
      ],
    },
    {
      kind: 'city',
      continent: 'Europe',
      country: 'United Kingdom',
      cityCode: 5938,
      population: 10416420,
      rank: 2,
      capital: true,
      year: 2025,
      definition: 'Degree of Urbanisation',
    },
  ),
  human(
    {
      id: 'cairo',
      name: 'Cairo',
      lat: 30.06461,
      lon: 31.26071,
      intro:
        'Trace the Nile River north through Egypt until it begins to spread out like a fan. Cairo stands near the beginning of this fan, called a delta. In a dry landscape, the river brings water from far away. Bridges link busy neighborhoods on both sides of the water.',
      history:
        'Cairo grew around a historic center founded over a thousand years ago. Generations of builders added mosques, schools and public fountains.',
      life: 'Arabic is widely spoken. A bazaar is a place where many traders sell things. Cairo’s old markets have narrow passages between shops.',
      facts: [
        'The Nile splits into two main branches north of Cairo.',
        'The famous pyramids are at nearby Giza, west of the Nile.',
        'The Mosque of Ibn Tulun has a large open courtyard.',
        'Cairo is a center for making films in Arabic.',
      ],
      references: [
        ref(
          'Giza',
          'Encyclopaedia Britannica',
          'https://www.britannica.com/place/Giza-Egypt',
          'Relationship to Cairo and the Nile',
        ),

        article('Cairo', 'Cairo'),
        article('Egypt', 'Egypt/Languages', 'Language context'),
        ref(
          'Cairo',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/Cairo',
          'Local transport and landmarks',
        ),
        heritage('Historic Cairo', 89),
      ],
    },
    {
      kind: 'city',
      continent: 'Africa',
      country: 'Egypt',
      cityCode: 4435,
      population: 25566102,
      rank: 1,
      capital: true,
      year: 2025,
      definition: 'Degree of Urbanisation',
    },
  ),
  human(
    {
      id: 'lagos',
      name: 'Lagos',
      lat: 6.56845,
      lon: 3.31028,
      intro:
        'Imagine a city built across islands and the mainland. In Lagos, bridges carry people over a lagoon, a stretch of water sheltered from the open sea. Strips of sand help separate it from the Atlantic Ocean. A map of Lagos shows why crossing water is part of so many journeys.',
      history:
        'Lagos grew as a port. It was Nigeria’s national capital until the government moved the capital to Abuja in 1991.',
      life: 'People speak several languages here, including Yoruba and English. Markets such as Tejuosho bring many shops together in one place.',
      facts: [
        'Lagos Island sits inside Lagos Lagoon.',
        'Sand carried by water can build long ridges called sandbars.',
        'Tinubu Square is a gathering space on Lagos Island.',
        'The National Theatre has a broad curved roof.',
      ],
      references: [
        ref(
          'Tinubu Square',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/Tinubu_Square',
          'Location on Lagos Island',
        ),

        article('Lagos', 'Lagos-Nigeria'),
        article('Nigeria', 'Nigeria/Languages', 'Language context'),
        ref(
          'Lagos',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/Lagos',
          'Local transport and landmarks',
        ),
      ],
    },
    {
      kind: 'city',
      continent: 'Africa',
      country: 'Nigeria',
      cityCode: 1265,
      population: 12791699,
      rank: 2,
      capital: false,
      year: 2025,
      definition: 'Degree of Urbanisation',
    },
  ),
  human(
    {
      id: 'jakarta',
      name: 'Jakarta',
      lat: -6.32754,
      lon: 106.82482,
      intro:
        'What happens when a river reaches a busy coastal city? In Jakarta, the Ciliwung River flows across low ground toward Jakarta Bay. During the rainy season, water can spread into the streets. Finding ways to move water safely through all those neighborhoods is an important job for the city.',
      history:
        'The Dutch East India Company built a trading center called Batavia here. Old buildings in Kota Tua still tell part of that story.',
      life: 'Indonesian is a shared language among people with many home languages. In the old town, the former city hall now welcomes museum visitors.',
      facts: [
        'Jakarta sits on the northwest coast of Java.',
        'Jakarta Bay opens into the Java Sea.',
        'Kota Tua means Old City.',
        'Traffic travels around a fountain at the Hotel Indonesia roundabout.',
      ],
      references: [
        article('Jakarta', 'Jakarta'),
        article('Indonesia', 'Indonesia/Languages', 'Language context'),
        ref(
          'Jakarta',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/Jakarta',
          'Local transport and landmarks',
        ),
        article(
          'Jakarta history',
          'Jakarta/History',
          'Settlement and development',
        ),
      ],
    },
    {
      kind: 'city',
      continent: 'Asia',
      country: 'Indonesia',
      cityCode: 5590,
      population: 41913860,
      rank: 1,
      capital: true,
      year: 2025,
      definition: 'Degree of Urbanisation',
    },
  ),
  human(
    {
      id: 'dhaka',
      name: 'Dhaka',
      lat: 23.75173,
      lon: 90.57921,
      intro:
        'Find the many rivers that wind across Bangladesh on their way toward the sea. Dhaka grew beside one of them, the Buriganga. Boats could bring goods right to the city. Think about a piece of cloth made here. How might it travel from a workshop to someone far away?',
      history:
        'Dhaka became a capital of Bengal under Mughal rulers in the seventeenth century. Weavers became known for making a very fine cloth called muslin.',
      life: 'Bengali, also called Bangla, is widely spoken. Today many people work in the clothing industry, making garments for customers around the world.',
      facts: [
        'Dhaka grew on the north side of the Buriganga River.',
        'Jute is a plant fiber processed here to make useful materials.',
        'Ahsan Manzil is a pink palace in Old Dhaka.',
        'Huge geometric openings let light into the National Parliament House.',
      ],
      references: [
        ref(
          'National Assembly Building of Bangladesh',
          'ArchDaily',
          'https://www.archdaily.com/83071/ad-classics-national-assembly-building-of-bangladesh-louis-kahn',
          'Geometry and daylight',
        ),

        article('Dhaka', 'Dhaka'),
        article('Bangladesh', 'Bangladesh/Languages', 'Language context'),
        ref(
          'Dhaka',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/Dhaka',
          'Local transport and landmarks',
        ),
      ],
    },
    {
      kind: 'city',
      continent: 'Asia',
      country: 'Bangladesh',
      cityCode: 6249,
      population: 36585479,
      rank: 2,
      capital: true,
      year: 2025,
      definition: 'Degree of Urbanisation',
    },
  ),
  human(
    {
      id: 'sydney',
      name: 'Sydney',
      lat: -33.85899,
      lon: 151.07897,
      intro:
        'From above, Sydney Harbour looks like a branching tree made of water. Bays reach between low hills, and neighborhoods line the shores. Look for two different shapes beside the harbor. An arch of steel curves over the water, and a cluster of white roofs looks almost like sails.',
      history:
        'Aboriginal people lived around the harbor long before British ships arrived. A British settlement began at Sydney Cove in 1788.',
      life: 'English is one of many languages heard in Sydney. People can travel by ferry across the harbor or cross the Harbour Bridge.',
      facts: [
        'Sydney is the capital of New South Wales.',
        'Port Jackson is another name for Sydney Harbour.',
        'The Opera House has groups of interlocking roof shells.',
        'At Bondi Beach, waves roll in from the Pacific Ocean.',
      ],
      references: [
        ref(
          'Aboriginal history and the Gadigal people',
          'City of Sydney',
          'https://www.cityofsydney.nsw.gov.au/history/aboriginal-histories',
          'Aboriginal communities around Sydney Harbour',
        ),

        article('Sydney', 'Sydney-New-South-Wales'),
        article('Australia', 'Australia/Languages', 'Language context'),
        ref(
          'Sydney',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/Sydney',
          'Local transport and landmarks',
        ),
        heritage('Sydney Opera House', 166),
        article(
          'Sydney history',
          'Sydney-New-South-Wales/History',
          'Settlement and development',
        ),
      ],
    },
    {
      kind: 'city',
      continent: 'Oceania',
      country: 'Australia',
      cityCode: 2139,
      population: 4150917,
      rank: 1,
      capital: false,
      year: 2025,
      definition: 'Degree of Urbanisation',
    },
  ),
  human(
    {
      id: 'melbourne',
      name: 'Melbourne',
      lat: -37.83093,
      lon: 145.05858,
      intro:
        'A tram rolls along tracks in the street. A train pulls into Flinders Street Station. Close by, the Yarra River winds past the city center on its way to Port Phillip Bay. Melbourne grew beside this river, and today tracks and bridges help people move between its many neighborhoods.',
      history:
        'Gold discoveries in the 1850s drew newcomers to the region. As Melbourne grew, builders put up grand public buildings.',
      life: 'English is widely spoken in Melbourne. Electric trams share streets with other traffic, and crowds gather to watch sports at the Melbourne Cricket Ground.',
      facts: [
        'Melbourne is the capital of Victoria.',
        'The city lies near the head of a sheltered bay.',
        'The Royal Exhibition Building hosted international exhibitions in the nineteenth century.',
        'Carlton Gardens surrounds the building, with paths leading toward its dome.',
      ],
      references: [
        ref(
          'Gold rushes',
          'National Museum of Australia',
          'https://www.nma.gov.au/defining-moments/resources/gold-rushes',
          'Victorian gold discoveries',
        ),

        article('Melbourne', 'Melbourne'),
        article('Australia', 'Australia/Languages', 'Language context'),
        ref(
          'Melbourne',
          'Wikipedia',
          'https://en.wikipedia.org/wiki/Melbourne',
          'Local transport and landmarks',
        ),
        heritage('Royal Exhibition Building and Carlton Gardens', 1131),
      ],
    },
    {
      kind: 'city',
      continent: 'Oceania',
      country: 'Australia',
      cityCode: 1634,
      population: 3639893,
      rank: 2,
      capital: false,
      year: 2025,
      definition: 'Degree of Urbanisation',
    },
  ),
  human(
    {
      id: 'mcmurdo-station',
      name: 'McMurdo Station',
      lat: -77.8482,
      lon: 166.6685,
      intro:
        'What would it be like to work where the sun can stay up all night? Antarctica has no ordinary cities or permanent native population. Instead, teams take turns living at research stations. At McMurdo, scientists and support crews work together all year to study ice, rocks, oceans, living things and climate.',
      history:
        'Built on volcanic rock on Hut Point Peninsula, the station was established in December 1955 and opened in 1956. It is Antarctica’s largest research station.',
      life: 'The United States Antarctic Program runs the station. Ships and planes deliver food and equipment. People sleep in dormitories and work in heated buildings. The Antarctic Treaty system supports peaceful science and protects the environment. Running a station gives no country ownership of Antarctica.',
      facts: [
        `The average temperature over a year is about ${measure('C', -18)}.`,
        'Nearby Mount Erebus is an active volcano.',
        'Long summer days give way to weeks without sunrise in winter.',
        'Penguins and seals visit the area. People give wildlife space.',
        'Scientists study glaciers and examine sea life in a saltwater aquarium.',
      ],
      references: [
        ref(
          'Antarctica',
          'National Geographic Education',
          'https://education.nationalgeographic.org/resource/antarctica/',
          'No native human population',
        ),
        ref(
          'McMurdo Station',
          'United States Antarctic Program',
          'https://www.usap.gov/VideoClipsandMaps/mcmwebcam.cfm',
          'Scientific fields and logistics',
        ),

        ref(
          'NSF McMurdo Station',
          'National Science Foundation',
          'https://www.nsf.gov/od/opp/ail/mcmurdo-station',
          'Location, history, operations, weather, wildlife and occupancy',
        ),
        ref(
          'Participant Guide, chapter 6',
          'US Antarctic Program',
          'https://www.usap.gov/USAPgov/travelAndDeployment/documents/ParticipantGuide-Chapter6.pdf',
          'Station life and supplies',
        ),
        ref(
          'The Antarctic Treaty',
          'Antarctic Treaty Secretariat',
          'https://www.ats.aq/e/antarctictreaty.html',
          'Science and sovereignty',
        ),
        ref(
          'Environmental Protocol',
          'Antarctic Treaty Secretariat',
          'https://www.ats.aq/e/protocol.html',
          'Environmental protection',
        ),
        article('Mount Erebus', 'Mount-Erebus', 'Active volcano'),
        ref(
          'Sunlight hours in Antarctica',
          'Australian Antarctic Program',
          'https://www.antarctica.gov.au/about-antarctica/weather-and-climate/weather/sunlight-hours/',
          'Seasonal daylight',
        ),
      ],
    },
    { kind: 'station', summer: 1100, winter: 200, continent: 'Antarctica' },
  ),
]

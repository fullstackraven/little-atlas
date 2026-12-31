import {
  introduction,
  chapters,
  challenge,
  diameter,
} from '../../src/atlas/homePlanet.ts'
import { definition, sizeText } from '../../src/atlas/human.ts'
import { hemispheres } from '../../src/atlas/context.ts'
import {
  geography,
  lesson,
  destination,
  arrivalReading,
  passage,
  modelId,
} from '../../src/narration/ids.ts'
import { createHash } from 'node:crypto'
import { world, countries } from '../../src/atlas/knowledge.ts'
import { layers } from '../../src/atlas/geology.ts'
import {
  readings,
  plates,
  volcanoOverview,
  eruptionText,
} from '../../src/atlas/science.ts'
import { topics, compassOverview } from '../../src/atlas/topics.ts'
import { places } from '../../src/atlas/destinations.ts'
import { formatText } from '../../src/units.ts'

export const config = {
  model: 'kokoro-v1.0.int8',
  voice: 'af_heart',
  language: 'en-us',
  speed: 0.96,
  revision: 1,
}
const small =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  )
const tens =
  'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
function words(n) {
  if (n < 20) return small[n]
  if (n < 100)
    return tens[Math.floor(n / 10)] + (n % 10 ? '-' + small[n % 10] : '')
  for (const [size, name] of [
    [1000000, 'million'],
    [1000, 'thousand'],
    [100, 'hundred'],
  ])
    if (n >= size)
      return (
        words(Math.floor(n / size)) +
        ' ' +
        name +
        (n % size ? ' ' + words(n % size) : '')
      )
}
export function spoken(line) {
  return line
    .replace(/-(?=\d+ degrees (Celsius|Fahrenheit))/, 'minus ')
    .replaceAll('%', ' percent')
    .replaceAll('·', ',')
    .replaceAll(' ,', ',')
    .replaceAll('°', ' degrees')
    .replaceAll('¼', ' and a quarter')
    .replaceAll('½', ' and a half')
    .replaceAll('’', "'")
    .replaceAll('—', ', ')
    .replaceAll('–', ' to ')
    .replaceAll('&', 'and')
    .replace(/[0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?/g, (value) => {
      const [integer, fraction] = value.replaceAll(',', '').split('.')
      return (
        words(Number(integer)) +
        (fraction
          ? ' point ' + [...fraction].map((d) => small[d]).join(' ')
          : '')
      )
    })
    .replace(/([^.!?])$/, '$1.')
    .replaceAll('Washington D.C.', 'Washington, Dee See.')
}
const destinationNames = {
  'São Paulo': 'sˌaʊ pˈaʊloʊ',
  'Buenos Aires': 'bwˌeɪnoʊs ˈaɪɹiːz',
  'McMurdo Station': 'məkˈmɜːɹdoʊ stˈeɪʃən',
  Dhaka: 'dˈɑːkə',
  Jakarta: 'dʒəkˈɑːɹtə',
  Lagos: 'lˈeɪɡɔːs',
  Xochimilco: 'sˌoʊtʃimˈilkoʊ',
  Tenochtitlan: 'tɛnˌoʊtʃtitlˈɑːn',
  Thames: 'tˈɛmz',
  Kilimanjaro: 'kˌɪlɪməndʒˈɑːɹoʊ',
  Aoraki: 'ɑːɔːɹˈɑːki',
  Zhangjiajie: 'dʒɑːŋ dʒjɑː dʒjɛ',
  Iguazú: 'iːɡwɑːzˈuː',
  'Kati Thanda': 'kˈɑːti tˈɑːndə',
  'Rapa Nui': 'ɹˈɑːpə nˈuːi',
  Białowieża: 'bjɑːwɔːvˈjɛʒɑː',
  Türkiye: 'tˈʊɹkiɛ',
  Pamukkale: 'pɑːmʊkkˈɑːleɪ',
  'Ha Long': 'hɑː lɔːŋ',
  Socotra: 'səkˈoʊtɹə',
  Sundarbans: 'sʌndˈɑːɹbənz',
  Kerguelen: 'kəɹɡˈeɪlən',
  Aṉangu: 'ˈɑːnəŋuː',
  'Lake Eyre': 'leɪk ɛɹ',
  Waitomo: 'wˈaɪtɔːmoʊ',
}
const pronunciation = {
  stratovolcano: 'stɹˌætoʊvɑːlkˈeɪnoʊ',
  conduit: 'kˈɑːnduːɪt',
  'São Tomé and Príncipe': 'saʊ toʊmˈeɪ ænd pɹˈɪnsɪpə',
  Kiribati: 'kˌɪɹɪbˈæs',
  Niue: 'niːˈuːeɪ',
  Curaçao: 'kjʊɹəsˈaʊ',
  Anguilla: 'æŋɡwˈɪlə',
  Maoke: 'mɑːˈoʊkeɪ',
  Åland: 'ˈoʊlɑːnd',
  "Niuafo'ou": 'nˌiːuːəfoʊˈoʊ',
  'Juan de Fuca': 'wˈɑːn də fˈuːkə',
}
export const hints = {}
export const entries = {},
  clips = {}
function register(id, lines) {
  if (id in entries) throw Error('Duplicate ' + id)
  const variants = {}
  for (const unit of ['us', 'metric']) {
    const text = lines
      .filter(Boolean)
      .map((l) => spoken(formatText(l, unit)))
      .join(id === 'atlas.welcome' ? '\n' : ' ')

    const guidance = Object.entries(
      id.startsWith('discover.')
        ? { ...pronunciation, ...destinationNames }
        : pronunciation,
    ).filter(([word]) => text.includes(word))
    const key = createHash('sha256')
      .update(JSON.stringify([config, text, ...guidance]))
      .digest('hex')
      .slice(0, 20)
    if (guidance.length) hints[key] = Object.fromEntries(guidance)
    clips[key] = text
    variants[unit] = key
  }
  entries[id] =
    variants.us === variants.metric
      ? variants.us
      : [variants.us, variants.metric]
}
register('atlas.welcome', [
  'Welcome to Little Atlas!',
  'Our world is full of wonderful things, just waiting to be discovered.',
  'Spin the Earth, climb the tallest mountains, dive into the deepest oceans and travel among the planets.',
  'You can even imagine and create a little world of your very own.',
  'There’s so much to discover. Where will your curiosity take you?',
  'Let’s explore!',
])
register('planetcraft.welcome', [
  'Welcome to Planetcraft! Every great world begins with a little imagination.',
  'First, you’ll build your planet, layer by layer, from its tiny inner core all the way to its surface.',
  'Then, use your fingers to raise mountains, carve valleys and create beautiful oceans.',
  'When your world is ready, give it a special name and make it yours.',
  'What kind of planet will you create? Let’s find out!',
])
register('preview', [
  'Hello, little explorer! There’s a whole world waiting for us to discover. Where shall we go today?',
])
for (const h of hemispheres) register(h.id, [h.title, h.text])
register('compass.overview', [compassOverview])
// Preserve the spoken model descriptions after moving visual scale notes to About.
register('volcano.overview', [
  volcanoOverview + ' This model is simplified and not to scale.',
])
register('volcano.eruption', [eruptionText])
const descriptions = []
function pair(id, e, lines) {
  register(id, [e.name])
  descriptions.push(() => register(passage(id), [e.name, ...lines]))
}
for (const e of [...world, ...countries])
  pair(geography(e.id), e, [e.intro, ...e.facts])
layers.forEach((e, i) =>
  pair(modelId('layer', i), e, [
    e.intro,
    e.size,
    'Estimated temperature. ' + e.heat,
    ...e.facts,
  ]),
)
for (const [mode, list] of Object.entries(readings))
  list.forEach((e, i) =>
    pair(modelId(mode, i, plates[i]?.code), e, [e.intro, e.detail, ...e.facts]),
  )
for (const describe of descriptions) describe()
for (const e of places) {
  const prefix = [e.name.replace(' / ', ', ').replace('–', ', '), e.region]
  const p = e.profile
  if (p) {
    prefix.push(sizeText(p))
    register(arrivalReading(e.id), [...prefix, e.intro, ...e.facts.slice(0, 2)])
    prefix.push(definition(p))
  }
  register(destination(e.id), [
    ...prefix,
    e.intro,
    ...(p ? [p.history, p.life] : []),
    ...e.facts,
  ])
}
register('learn.planet', [
  'Welcome to our amazing planet Earth!',
  'Have you ever wondered how big our world really is? Or why we have seasons, and what might be hiding deep beneath your feet?',
  ...introduction,
  'Come along as we discover what makes our little planet so extraordinary.',
])
register('planet.facts', [
  'Meet your home planet. Earth is the third planet from the Sun. Its average diameter is about ' +
    diameter +
    '. A day lasts about 24 hours. A year lasts about 365¼ days. We have one natural moon. Earth is about 4.54 billion years old.',
])
for (const c of chapters)
  register('planet.' + c.id, [c.title, ...c.text.split('\n'), c.aside])
register('planet.challenge', ['Little Atlas challenge', challenge])
register('motion.year', [
  'Did you know that Earth is always moving?',
  'Our planet spins around an imaginary line called its axis. Each day, our spin brings different parts of Earth into sunlight and then into night.',
  'But look closely. Earth’s axis is tilted a little, by about 23.4 degrees.',
  'As Earth travels around the Sun, its axis keeps pointing in almost the same direction. Sometimes the northern half of Earth leans toward the Sun, and sometimes the southern half does.',
  'This changes how directly sunlight reaches each half of Earth and how long its days are. These changes help create our seasons.',
  'Move the slider to take Earth on a journey around the Sun. Can you discover when summer begins in the Northern Hemisphere? What season is beginning in the Southern Hemisphere at the same time?',
  'One complete journey around the Sun is one whole year!',
])
for (const t of topics.filter((t) => t.id !== 'planet'))
  register(lesson(t.id), [
    t.title,
    t.id === 'motion'
      ? t.intro +
        ' The drawing shows the motion, with the sizes and distances changed to fit.'
      : t.intro,
    ...t.sections.flatMap((s) => [
      s.title,
      s.spokenText ?? s.text,
      ...(s.entry?.facts ?? []),
    ]),
  ])

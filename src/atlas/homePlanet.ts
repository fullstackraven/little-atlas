import earth from '../../content/learn/earth.json' with { type: 'json' }

export const { introduction, chapters, challenge, facts } = earth
export const planetReading = [
  'learn.planet',
  'planet.facts',
  ...chapters.map((c) => 'planet.' + c.id),
  'planet.challenge',
]

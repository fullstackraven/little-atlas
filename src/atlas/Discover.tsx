import { Text } from './Measure'
import { ChevronRight } from 'lucide-react'
import { places } from './destinations'
import { Visit, Back, type BookProps } from './Book'
import { Listen } from './Reading'
import { Postcard } from './Postcard'
import type { Entry } from './knowledge'

export function Discover({ id, open, visit }: BookProps) {
  const place = places.find((p) => p.id === id)
  const tile = (p: Entry, hero = false) => (
    <button
      key={p.id}
      className={hero ? 'tile feature' : 'tile'}
      onClick={() => open(p.id)}
    >
      <Postcard place={p} />
      <span>
        <b>{p.name}</b>
        <small>{p.region}</small>
      </span>
      <ChevronRight size={20} />
    </button>
  )
  if (!place)
    return (
      <section className="library destinations">
        <h1>Discover our world.</h1>
        <p>Where will your curiosity take you today?</p>
        {tile(places[0], true)}
        {[...new Set(places.map((p) => p.category))].map((cat) => (
          <section key={cat}>
            <h2>{cat}</h2>
            <div className="gallery">
              {places
                .slice(1)
                .filter((p) => p.category === cat)
                .map((p) => tile(p))}
            </div>
          </section>
        ))}
      </section>
    )
  return (
    <section className="reader">
      <Back name="Discover" open={open} />
      <Postcard place={place} />
      <div className="copy">
        <div className="eyebrow">{place.region}</div>
        <h1 tabIndex={-1}>{place.name}</h1>
        <p>
          <Text>{place.intro}</Text>
        </p>
        <div className="actions">
          <Visit trip={{ ...place, destination: place }} visit={visit}>
            Visit this place
          </Visit>
          <Listen
            lines={[place.name, place.region!, place.intro, ...place.facts]}
          />
        </div>
        {place.facts.map((f) => (
          <div className="chapter" key={f}>
            <Text>{f}</Text>
          </div>
        ))}
        <p>
          <small>
            The globe shows the region. A pin marks one spot when labels are on.
          </small>
        </p>
      </div>
    </section>
  )
}

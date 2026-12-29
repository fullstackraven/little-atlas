import { useLayoutEffect, useRef } from 'react'
import { discovery } from './context'
import { destination } from '../narration/ids'
import { Text } from './Measure'
import { ChevronRight, Telescope } from 'lucide-react'
import { categories, places, type Destination } from './destinations'
import { Visit, Back, type BookProps } from './Book'
import { Listen } from './Reading'
import { Postcard } from './Postcard'

export function Discover({ id, open, visit }: BookProps) {
  const offsets = useRef(new Map<string, number>())
  const library = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    library.current
      ?.querySelectorAll<HTMLElement>('.gallery')
      .forEach((row) => {
        row.scrollLeft = offsets.current.get(row.dataset.category!) ?? 0
      })
  }, [id])
  const place = places.find((p) => p.id === id)
  const tile = (p: Destination, hero = false) => (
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
      <section ref={library} className="library destinations">
        <h1>Discover our world.</h1>
        <p>Where will your curiosity take you today?</p>
        <button className="discover-entry" onClick={() => visit(discovery)}>
          <Telescope size={29} />
          <span>
            <b>Discovery Mode</b>Spin Earth and discover amazing places around
            the world.
          </span>
          <ChevronRight />
        </button>
        {categories.map((cat) => (
          <section key={cat}>
            <h2>{cat}</h2>
            {cat === places[0].category && tile(places[0], true)}
            <div
              className="gallery"
              data-category={cat}
              onScroll={(e) =>
                offsets.current.set(cat, e.currentTarget.scrollLeft)
              }
            >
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
          <Listen id={destination(place.id)} />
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

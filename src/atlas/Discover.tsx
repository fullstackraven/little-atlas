import { Gallery } from './Arrival'
import { sizeText, definition } from './human'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { localDay, rotation } from './daily'
import { discovery } from './context'
import { destination } from '../narration/ids'
import { Text } from './Measure'
import { ChevronRight, Telescope } from 'lucide-react'
import { categories, places, type Destination } from './destinations'
import { Visit, Back, type BookProps } from './Book'
import { Listen } from './Reading'
import { Postcard } from './Postcard'

type Rows = 1 | 2
type Props = BookProps & { rows: Rows; setRows: (rows: Rows) => void }
const rotations = categories.map((category) => rotation(category, places))

function LayoutSelector({ rows, setRows }: Pick<Props, 'rows' | 'setRows'>) {
  return (
    <div className="discover-layout" role="group" aria-label="Carousel layout">
      {([1, 2] as const).map((count) => (
        <button
          key={count}
          aria-label={
            count === 1 ? 'Single-row carousel' : 'Double-row carousel'
          }
          aria-pressed={rows === count}
          onClick={() => setRows(count)}
        >
          <svg
            width="29"
            height="20"
            viewBox="0 0 24 20"
            aria-hidden="true"
            fill="currentColor"
          >
            {Array.from({ length: count * 3 }, (_, i) => (
              <rect
                key={i}
                x={(i % 3) * 8 + 1}
                y={count === 1 ? 4 : i < 3 ? 1 : 11}
                width="6"
                height={count === 1 ? 12 : 8}
                rx="1.5"
              />
            ))}
          </svg>
        </button>
      ))}
    </div>
  )
}

function DestinationCard({
  place,
  featured = false,
  open,
}: {
  place: Destination
  featured?: boolean
  open: BookProps['open']
}) {
  return (
    <button
      className={featured ? 'tile feature' : 'tile'}
      onClick={() => open(place.id)}
    >
      <Postcard place={place} featured={featured} />
      <span>
        {featured && <span className="today">Today’s Feature</span>}
        <b>{place.name}</b>
        <small>{place.region}</small>
      </span>
      <ChevronRight size={20} />
    </button>
  )
}

function Library({
  open,
  visit,
  rows,
  setRows,
  offsets,
}: Props & { offsets: Map<string, number> }) {
  const [day, setDay] = useState(localDay)
  const sections = useMemo(() => rotations.map((select) => select(day)), [day])
  const library = useRef<HTMLElement>(null)
  const scrolling = useRef(-Infinity)
  useEffect(() => {
    let timer: number
    function refresh() {
      window.clearTimeout(timer)
      if (document.hidden) return
      const now = new Date()
      if (
        performance.now() - scrolling.current < 300 ||
        library.current?.querySelector('.gallery:active')
      ) {
        timer = window.setTimeout(refresh, 400)
        return
      }
      setDay(localDay(now))
      const next = new Date(now)
      next.setHours(24, 0, 0, 0)
      timer = window.setTimeout(refresh, next.getTime() - now.getTime())
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [])
  useLayoutEffect(() => {
    library.current
      ?.querySelectorAll<HTMLElement>('.gallery')
      .forEach((row) => {
        row.scrollLeft = offsets.get(rows + row.dataset.category!) ?? 0
      })
  }, [rows, offsets])

  return (
    <section ref={library} className="library destinations">
      <h1>Discover our world.</h1>
      <p>Where will your curiosity take you today?</p>
      <button className="discover-entry" onClick={() => visit(discovery)}>
        <Telescope size={29} />
        <span>
          <b>Discovery Mode</b>Spin Earth and discover amazing places around the
          world.
        </span>
        <ChevronRight />
      </button>
      <div className="browse-places">
        Browse places
        <LayoutSelector rows={rows} setRows={setRows} />
      </div>
      {sections.map((section) => {
        if (!section) return null
        const { category, featured, remaining } = section
        const feature = (
          <DestinationCard
            key={featured.id}
            place={featured}
            featured
            open={open}
          />
        )
        return (
          <section key={category}>
            <h2>{category}</h2>
            {rows === 1 && feature}
            {(rows === 2 || remaining.length > 0) && (
              <div
                className="gallery"
                key={rows}
                data-rows={rows}
                data-category={category}
                onScroll={(e) => {
                  scrolling.current = performance.now()
                  offsets.set(rows + category, e.currentTarget.scrollLeft)
                }}
              >
                {rows === 2 && feature}
                {remaining.map((place) => (
                  <DestinationCard key={place.id} place={place} open={open} />
                ))}
              </div>
            )}
          </section>
        )
      })}
    </section>
  )
}

export function Discover(props: Props) {
  const { id, open, visit } = props
  const [offsets] = useState(() => new Map<string, number>())
  const place = places.find((p) => p.id === id)
  if (!place) return <Library {...props} offsets={offsets} />
  const profile = place.profile
  return (
    <section className="reader">
      <Back name="Discover" open={open} />
      {profile ? (
        <Gallery photos={place.gallery} />
      ) : (
        <Postcard place={place} />
      )}
      <div className="copy">
        <div className="eyebrow">{place.region}</div>
        <h1 tabIndex={-1}>{place.name}</h1>
        {profile && (
          <div className="profile">
            <b>{sizeText(profile)}</b>
            {definition(profile)}
            <small>
              {Math.abs(place.lat).toFixed(2)}° {place.lat < 0 ? 'S' : 'N'} ·{' '}
              {Math.abs(place.lon).toFixed(2)}° {place.lon < 0 ? 'W' : 'E'}
            </small>
          </div>
        )}
        <p>
          <Text>{place.intro}</Text>
        </p>
        <div className="actions">
          <Visit trip={{ ...place, destination: place }} visit={visit}>
            Visit this place
          </Visit>
          <Listen id={destination(place.id)} />
        </div>
        {profile && (
          <>
            <h2>How it began</h2>
            <p>{profile.history}</p>
            <h2>Everyday life</h2>
            <p>{profile.life}</p>
            <h2>Did you know?</h2>
          </>
        )}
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
        {profile && (
          <details className="references">
            <summary>Sources and photo credits</summary>
            {profile.references.map((r) => (
              <div key={r.url}>
                <a href={r.url} target="_blank" rel="noreferrer">
                  {r.title} · {r.publisher} ({r.year})
                </a>
                {r.claims}
              </div>
            ))}
            <small>
              Years indicate the data edition or reference year. Photos resized
              to WebP under their original licenses.
            </small>
            {place.gallery.map((p) => (
              <div key={p.file}>
                <a href={p.source} target="_blank" rel="noreferrer">
                  {p.title} · {p.credit}
                </a>
                <a href={p.licenseUrl} target="_blank" rel="noreferrer">
                  {p.license}
                </a>
              </div>
            ))}
          </details>
        )}
      </div>
    </section>
  )
}

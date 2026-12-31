import { sizeText } from './human'
import { destination, arrivalReading } from '../narration/ids'
import { Text } from './Measure'
import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import type { Destination, Photograph } from './destinations'
import { Listen } from './Reading'
import './arrival.css'

function Slide({ photo, first }: { photo: Photograph; first: boolean }) {
  const [missing, set] = useState(false)
  return (
    <div className="slide">
      {missing ? (
        <span role="status">Photo unavailable. Try again when online.</span>
      ) : (
        <img
          src={import.meta.env.BASE_URL + photo.file}
          alt={photo.alt}
          data-fit={photo.fit}
          loading={first ? 'eager' : 'lazy'}
          onError={() => set(true)}
        />
      )}
    </div>
  )
}

export function Gallery({ photos }: { photos: Photograph[] }) {
  const strip = useRef<HTMLDivElement>(null)
  const [index, set] = useState(0)
  const photo = photos[index]
  function move(step: number) {
    const row = strip.current!
    row.scrollTo({
      left: row.clientWidth * ((index + step + photos.length) % photos.length),
    })
  }
  return (
    <figure className="destination-gallery" aria-label="Destination gallery">
      <div
        className="slides"
        ref={strip}
        onScroll={({ currentTarget: r }) =>
          set(
            Math.max(
              0,
              Math.min(
                photos.length - 1,
                Math.round(r.scrollLeft / r.clientWidth),
              ),
            ),
          )
        }
      >
        {photos.map((p, i) => (
          <Slide key={p.file} photo={p} first={!i} />
        ))}
      </div>
      <figcaption aria-live="polite">
        {photos.length > 1 && (
          <button aria-label="Previous photograph" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
        )}
        <div>
          {photo.caption}
          {photos.length > 1 && (
            <div
              className="dots"
              aria-label={`Photo ${index + 1} of ${photos.length}`}
              role="img"
            >
              {photos.map((p, i) => (
                <i key={p.file} data-current={i === index} />
              ))}
            </div>
          )}
        </div>
        {photos.length > 1 && (
          <button aria-label="Next photograph" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        )}
      </figcaption>
    </figure>
  )
}

export function Arrival({
  place,
  collapsed,
  close,
  exit = close,
}: {
  place: Destination
  collapsed?: boolean
  exit?: () => void
  close: () => void
}) {
  const dismiss = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    dismiss.current?.focus({ preventScroll: true })
  }, [])
  return (
    <aside
      className="arrival"
      inert={collapsed}
      aria-labelledby="arrival-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') exit()
      }}
    >
      <div className="welcome">
        You’ve arrived
        <button ref={dismiss} aria-label="Close destination" onClick={exit}>
          <X />
        </button>
      </div>
      <div className="arrival-body" tabIndex={0}>
        <Gallery photos={place.gallery} />
        <h2 id="arrival-title">{place.name}</h2>
        <div className="location">{place.region}</div>
        {place.profile && (
          <p>
            <b>{sizeText(place.profile)}</b>
          </p>
        )}
        <Listen
          id={place.profile ? arrivalReading(place.id) : destination(place.id)}
        />
        <p>
          <Text>{place.intro}</Text>
        </p>
        <ul>
          {place.facts.slice(0, place.profile ? 2 : undefined).map((f) => (
            <li key={f}>
              <Text>{f}</Text>
            </li>
          ))}
        </ul>
        <button className="continue" onClick={close}>
          Continue exploring <ChevronRight size={19} />
        </button>
      </div>
    </aside>
  )
}

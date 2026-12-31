import { HomePlanet } from './EarthLesson'
import { introduction, planetReading } from './homePlanet'
import { lesson } from '../narration/ids'
import { Text } from './Measure'
import {
  Sparkles,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Earth,
} from 'lucide-react'
import { useEffect, useState, Fragment, useRef, useLayoutEffect } from 'react'
import { actions } from './science'
import { topics, type Trip } from './topics'
import { Art, Sunlight } from './Art'
import { LiveCompass } from './LiveCompass'
import { Flag, Listen } from './Reading'

export type BookProps = {
  id?: string
  open: (id?: string) => void
  visit: (trip: Trip) => void
}
export function Visit({
  trip,
  visit,
  children = 'Explore on Earth',
}: {
  trip: Trip
  visit: BookProps['visit']
  children?: string
}) {
  return (
    <button className="visit" onClick={() => visit(trip)}>
      <Earth size={20} />
      {children}
      <ArrowUpRight size={17} />
    </button>
  )
}
export function Back({
  name,
  open,
}: Pick<BookProps, 'open'> & { name: string }) {
  return (
    <button
      className="back"
      aria-label={'Back to ' + name}
      onClick={() => open()}
    >
      <ChevronLeft size={19} />
      {name}
    </button>
  )
}
export function Learn({
  id,
  open,
  visit,
  craft,
}: BookProps & { craft: () => void }) {
  const [preview, show] = useState<{ name: string; preview?: string }>()
  useEffect(() => {
    if (id) return
    let mounted = true
    function refresh() {
      import('../craft/storage')
        .then((m) => m.load())
        .then(({ planets }) => {
          const saved = planets.reduce<(typeof planets)[number] | undefined>(
            (latest, w) =>
              !latest || w.modified > latest.modified ? w : latest,
            undefined,
          )
          if (mounted && !saved) show(undefined)
          if (mounted && saved)
            show({ name: saved.name, preview: saved.preview })
        })
        .catch(() => {})
    }
    refresh()
    window.addEventListener('planet-saved', refresh)
    return () => {
      mounted = false
      window.removeEventListener('planet-saved', refresh)
    }
  }, [id])
  const groups: Record<string, string> = {
    continents: 'Exploring our world',
    inside: 'How Earth works',
    solar: 'Beyond our planet',
  }
  const row = useRef<HTMLDivElement>(null)
  const offset = useRef(0)
  useLayoutEffect(() => {
    if (row.current) row.current.scrollLeft = offset.current
  }, [id])
  const world = topics.filter(
    (t) => !t.trip.interior && !t.trip.mode && t.id !== 'planet',
  )
  const models = topics.filter((t) => t.trip.interior || t.trip.mode)
  function tile(t: (typeof topics)[number]) {
    return (
      <button key={t.id} className={'tile ' + t.id} onClick={() => open(t.id)}>
        <Art id={t.id} />
        <span>
          <b>{t.title}</b>
          <small>{t.summary}</small>
        </span>
        <ChevronRight size={21} />
      </button>
    )
  }
  const topic = topics.find((t) => t.id === id)
  if (!topic)
    return (
      <section className="library">
        <h1>Let’s learn.</h1>
        <p>Big ideas about our incredible little planet.</p>
        <div className="shelf">
          {tile(topics[0])}
          <h2 id="world-lessons">{groups.continents}</h2>
          <div
            className="gallery world-lessons"
            role="group"
            aria-labelledby="world-lessons"
            data-rows="2"
            ref={row}
            onScroll={(e) => {
              offset.current = e.currentTarget.scrollLeft
            }}
          >
            {world.map(tile)}
          </div>
          {models.map((t) => (
            <Fragment key={t.id}>
              {groups[t.id] && <h2>{groups[t.id]}</h2>}
              {tile(t)}
            </Fragment>
          ))}
          <button className="craft-entry" onClick={craft}>
            <span>
              <small>
                <Sparkles size={17} /> Imagine &amp; create
              </small>
              <b>Planetcraft</b>
              {preview?.name ?? 'Imagine it. Shape it. Make it yours.'}
            </span>
            {preview?.preview?.startsWith('data:image/') ? (
              <img src={preview.preview} alt="" />
            ) : (
              <svg viewBox="0 0 160 160" aria-hidden="true">
                <defs>
                  <radialGradient id="shell" cx=".3" cy=".2" r=".8">
                    <stop stopColor="#aceed2" />
                    <stop offset=".56" stopColor="#40b6ad" />
                    <stop offset="1" stopColor="#275572" />
                  </radialGradient>
                </defs>
                <circle cx="80" cy="80" r="69" fill="url(#shell)" />
                {['#453673', '#d76591', '#ff9950', '#ffe48b'].map((fill, i) => (
                  <path
                    key={fill}
                    transform={
                      'translate(80 80) scale(' + (1 - i * 0.235) + ')'
                    }
                    d="M0 -69 A69 69 0 0 1 60 34 L0 9 L-38 30 Q-55 -28 0 -69"
                    fill={fill}
                  />
                ))}
                <circle cx="80" cy="80" r="15" fill="#ffe48b" />
                <path
                  fill="#f4d17a"
                  d="M22 4l4 13 13 4-13 4-4 13-4-13-13-4 13-4zM139 121l3 10 10 3-10 3-3 10-3-10-10-3 10-3z"
                />
              </svg>
            )}
          </button>
        </div>
      </section>
    )
  return (
    <section className="reader">
      <Back name="Learn" open={open} />
      {topic.trip.compass ? <LiveCompass /> : <Art id={topic.id} />}
      <div className="copy">
        <h1 tabIndex={-1}>{topic.title}</h1>
        {topic.id === 'planet' ? (
          introduction.map((line) => <p key={line}>{line}</p>)
        ) : (
          <p>
            <Text>{topic.intro}</Text>
          </p>
        )}
        <div className="actions">
          <Listen
            id={lesson(topic.id)}
            following={
              topic.id === 'planet' ? planetReading.slice(1) : undefined
            }
          />
          <Visit visit={visit} trip={topic.trip}>
            {topic.trip.mode
              ? actions[topic.trip.mode]
              : topic.trip.interior
                ? 'Explore inside Earth'
                : undefined}
          </Visit>
        </div>
        {topic.id === 'planet' ? (
          <HomePlanet open={open} explore={() => visit(topic.trip)} />
        ) : (
          topic.sections.map((s) => (
            <div className="chapter" key={s.title}>
              {s.entry && <Flag entry={s.entry} />}
              <h2>{s.title}</h2>
              <p>
                <Text>{s.text}</Text>
              </p>
              {s.title === 'Day and night' && <Sunlight />}
              {s.entry?.facts.map((f) => (
                <p className="fact" key={f}>
                  <Text>{f}</Text>
                </p>
              ))}
              {s.trip && <Visit trip={s.trip} visit={visit} />}
            </div>
          ))
        )}
        {topic.related && (
          <div className="chapter">
            <h2>Explore these ideas</h2>
            {topic.related.map((key) => (
              <button className="back" key={key} onClick={() => open(key)}>
                {topics.find((t) => t.id === key)?.title}
                <ChevronRight size={18} />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

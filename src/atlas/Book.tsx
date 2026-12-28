import { Text } from './Measure'
import { ArrowUpRight, ChevronLeft, ChevronRight, Earth } from 'lucide-react'
import { Fragment } from 'react'
import { actions } from './science'
import { topics, type Trip } from './topics'
import { Art, CompassRose, Sunlight } from './Art'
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
export function Learn({ id, open, visit }: BookProps) {
  const groups: Record<string, string> = {
    continents: 'Exploring our world',
    inside: 'How Earth works',
    solar: 'Beyond our planet',
  }
  const ordered = [
    topics[0],
    ...topics.filter(
      (t) => !t.trip.interior && !t.trip.mode && t.id !== 'planet',
    ),
    ...topics.filter((t) => t.trip.interior || t.trip.mode),
  ]
  const topic = topics.find((t) => t.id === id)
  if (!topic)
    return (
      <section className="library">
        <h1>Let’s learn.</h1>
        <p>Big ideas about our incredible little planet.</p>
        <div className="shelf">
          {ordered.map((t) => (
            <Fragment key={t.id}>
              {groups[t.id] && <h2>{groups[t.id]}</h2>}
              <button className={'tile ' + t.id} onClick={() => open(t.id)}>
                <Art id={t.id} />
                <span>
                  <b>{t.title}</b>
                  <small>{t.summary}</small>
                </span>
                <ChevronRight size={21} />
              </button>
            </Fragment>
          ))}
        </div>
      </section>
    )
  return (
    <section className="reader">
      <Back name="Learn" open={open} />
      <Art id={topic.id} />
      <div className="copy">
        <h1 tabIndex={-1}>{topic.title}</h1>
        <p>
          <Text>{topic.intro}</Text>
        </p>
        <div className="actions">
          <Listen
            lines={[
              topic.title,
              topic.intro,
              ...topic.sections.flatMap((s) => [
                s.title,
                s.text,
                ...(s.entry?.facts ?? []),
              ]),
            ]}
          />
          <Visit visit={visit} trip={topic.trip}>
            {topic.trip.mode
              ? actions[topic.trip.mode]
              : topic.trip.interior
                ? 'Explore inside Earth'
                : undefined}
          </Visit>
        </div>
        {topic.id === 'directions' && <CompassRose />}
        {topic.sections.map((s) => (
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
        ))}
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

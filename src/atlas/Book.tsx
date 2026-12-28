import { ArrowUpRight, ChevronLeft, ChevronRight, Earth } from 'lucide-react'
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
  const topic = topics.find((t) => t.id === id)
  if (!topic)
    return (
      <section className="library">
        <h1>Let’s learn.</h1>
        <p>Big ideas about our incredible little planet.</p>
        <div className="shelf">
          {topics.map((t) => (
            <button key={t.id} className="tile" onClick={() => open(t.id)}>
              <Art id={t.id} />
              <span>
                <b>{t.title}</b>
                <small>{t.summary}</small>
              </span>
              <ChevronRight size={21} />
            </button>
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
        <p>{topic.intro}</p>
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
            {topic.trip.interior ? 'Explore inside Earth' : undefined}
          </Visit>
        </div>
        {topic.id === 'directions' && <CompassRose />}
        {topic.sections.map((s) => (
          <div className="chapter" key={s.title}>
            {s.entry && <Flag entry={s.entry} />}
            <h2>{s.title}</h2>
            <p>{s.text}</p>
            {s.title === 'Day and night' && <Sunlight />}
            {s.entry?.facts.map((f) => (
              <p className="fact" key={f}>
                {f}
              </p>
            ))}
            {s.trip && <Visit trip={s.trip} visit={visit} />}
          </div>
        ))}
      </div>
    </section>
  )
}

import { X } from 'lucide-react'
import { hemispheres, type Context } from './context'
import { Listen } from './Reading'
import type { Trip } from './topics'
import { ModelCard, type CardState } from './ModelCard'
import { categories, type Destination } from './destinations'
import './guide.css'

const titles: Record<Context, string> = {
  Continent: 'The Continents',
  Ocean: 'The Oceans',
  'Geographic pole': 'The Poles',
  land: 'Land and Water',
  halves: 'Half a World',
  discovery: 'Discovery Mode',
}
export function Guide({
  trip,
  exit,
  change,
  started,
  nearby,
  card,
  selectedCategories,
  filter,
  reading,
  choose,
}: {
  trip: Trip
  exit: () => void
  change: (trip: Trip) => void
  started: boolean
  nearby: Destination[]
  card: CardState
  selectedCategories: readonly string[]
  filter: (selectedCategories: readonly string[]) => void
  reading: boolean
  choose: (p: Destination) => void
}) {
  if (!trip.context) return null
  const discovery = trip.context === 'discovery'
  if (discovery && !reading)
    return (
      <ModelCard
        title={titles.discovery}
        card={card}
        exit={exit}
        exitLabel="Exit Discovery"
      >
        <div className="discovery-body">
          {nearby.length > 0 && (
            <div className="nearby">
              {nearby.map((p) => (
                <button key={p.id} onClick={() => choose(p)}>
                  {p.name}
                </button>
              ))}
            </div>
          )}
          <div
            className="discovery-filter"
            role="group"
            aria-label="Destination categories"
          >
            {categories.map((c) => (
              <label key={c}>
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(c)}
                  onChange={(e) =>
                    filter(
                      e.target.checked
                        ? [...selectedCategories, c]
                        : selectedCategories.filter((x) => x !== c),
                    )
                  }
                />
                {c}
              </label>
            ))}
          </div>
          <div className="marker-key">
            <span>Natural geography</span>
            <span>Cities and research stations</span>
          </div>
          <small>Spin Earth and tap a glowing dot to discover a place.</small>
        </div>
      </ModelCard>
    )
  const half =
    trip.hemisphere === undefined ? undefined : hemispheres[trip.hemisphere]
  return (
    <aside className="strata lesson-guide" aria-label={titles[trip.context]}>
      <div className="strata-head">
        {half ? (
          <select
            aria-label="Choose a hemisphere"
            value={trip.hemisphere}
            onChange={(e) => change(hemispheres[Number(e.target.value)].trip)}
          >
            {hemispheres.map((h, i) => (
              <option key={h.id} value={i}>
                {h.title}
              </option>
            ))}
          </select>
        ) : (
          <strong>{titles[trip.context]}</strong>
        )}
        <button onClick={exit}>
          <X size={16} />
          {discovery ? 'Exit Discovery' : 'Exit guide'}
        </button>
      </div>
      {half ? (
        <div className="layer-copy">
          <Listen key={half.id} id={half.id} />
          {half.text}
        </div>
      ) : (
        !discovery &&
        !started && (
          <small>
            {trip.context === 'land'
              ? 'Greens and browns show land. Blue shows water. Tap a continent or ocean.'
              : 'Spin Earth and tap a label to learn more.'}
          </small>
        )
      )}
    </aside>
  )
}

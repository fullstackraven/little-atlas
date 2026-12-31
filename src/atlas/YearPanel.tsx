import { useSyncExternalStore } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { ModelCard, type CardState } from './ModelCard'
import { Listen } from './Reading'
import { calendar, events, type YearClock } from '../globe/year'
import './year.css'

export function YearPanel({
  clock,
  card,
  reduced,
  exit,
}: {
  clock: YearClock
  card: CardState
  reduced: boolean
  exit: () => void
}) {
  useSyncExternalStore(clock.subscribe, clock.snapshot)
  if (clock.elapsed < 6)
    return (
      <div className="journey-controls">
        <button onClick={exit}>Exit model</button>
      </div>
    )
  const { date, north, south } = calendar(clock.day)
  const event = !clock.playing && events.find((e) => e.day === clock.day)
  const Action = clock.playing ? Pause : clock.day >= 365 ? RotateCcw : Play
  return (
    <ModelCard title="A year around the Sun" card={card} exit={exit}>
      <div className="annual">
        <div className="annual-line">
          <button
            aria-label={
              clock.playing
                ? 'Pause year'
                : clock.day >= 365
                  ? 'Replay year'
                  : 'Play year'
            }
            onClick={() => clock.toggle()}
          >
            <Action size={18} />
          </button>
          <strong>{date}</strong>
          <small>Not to scale</small>
          <Listen id="motion.year" section="A year around the Sun" />
        </div>
        <div className="year-track">
          <small>Jan</small>
          <input
            aria-label="Day of the year"
            aria-valuetext={date}
            type="range"
            min="0"
            max="365"
            step="0.25"
            value={clock.day}
            onPointerDown={() => clock.seek(clock.day)}
            onChange={(e) => clock.seek(e.target.valueAsNumber)}
          />
          <small>Dec</small>
        </div>
        <div className="annual-events">
          {events.map((e) => (
            <button
              key={e.day}
              aria-label={e.label}
              aria-pressed={Math.floor(clock.day) === e.day}
              onClick={() => clock.seek(e.day, !reduced)}
            >
              {e.label.slice(0, 3)}
              <br />
              {e.label.split(' ')[1]}
            </button>
          ))}
        </div>
        <div className="annual-seasons">
          <span>
            Northern Hemisphere<b>{north}</b>
          </span>
          <span>
            Southern Hemisphere<b>{south}</b>
          </span>
        </div>
        <p>
          {event
            ? event.label.endsWith('equinox')
              ? 'At an equinox, neither half leans toward the Sun. Day and night are nearly equal in length.'
              : 'At a solstice, one half has its longest day and the other its shortest. Which half leans toward the Sun?'
            : 'Earth keeps its tilt. The half leaning toward the Sun gets longer days and more direct sunlight. Near the equator, seasons can feel different.'}
        </p>
      </div>
    </ModelCard>
  )
}

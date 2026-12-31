import { useSyncExternalStore } from 'react'
import {
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Flower2,
  Sun,
  Leaf,
} from 'lucide-react'
import { ModelCard, type CardState } from './ModelCard'
import { Listen } from './Reading'
import { calendar, type YearClock } from '../globe/year'
import './year.css'

const icons = { Winter: Snowflake, Spring: Flower2, Summer: Sun, Autumn: Leaf }

function Season({
  hemisphere,
  season,
}: {
  hemisphere: string
  season: keyof typeof icons
}) {
  const Icon = icons[season]
  return (
    <div className={'season season-' + season.toLowerCase()}>
      {hemisphere} Hemisphere
      <b>
        <Icon size={20} aria-hidden="true" />
        {season}
      </b>
    </div>
  )
}

export function YearPanel({
  clock,
  card,
  exit,
}: {
  clock: YearClock
  card: CardState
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
          <Listen id="motion.year" section="A year around the Sun" />
        </div>
        <div className="annual-seasons">
          <Season hemisphere="Northern" season={north} />
          <Season hemisphere="Southern" season={south} />
        </div>
        <div className="year-track">
          <input
            aria-label="Day of the year"
            aria-valuetext={date}
            type="range"
            min="0"
            max="365"
            step="0.25"
            value={clock.day}
            style={{
              backgroundSize: (100 * clock.day) / 365 + '% 6px, 100% 6px',
            }}
            onPointerDown={() => clock.seek(clock.day)}
            onChange={(e) => clock.seek(e.target.valueAsNumber)}
          />
          <div aria-hidden="true">
            {['Jan', 'Apr', 'Jul', 'Oct', 'Dec'].map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>
        </div>
      </div>
    </ModelCard>
  )
}

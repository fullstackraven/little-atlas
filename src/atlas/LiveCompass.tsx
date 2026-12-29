import { useEffect, useRef, useState, type RefObject } from 'react'
import { RotateCcw, RotateCw } from 'lucide-react'
import { Art, CompassRose } from './Art'
import {
  enableCompass,
  points,
  sector,
  subscribeHeading,
  wrap,
  type Reading,
} from './heading'
import { ModelCard, type CardState } from './ModelCard'
import { Listen } from './Reading'
import { compassOverview } from './topics'
import './compass.css'

const hints = {
  enable: 'Allow orientation access to see which way you face.',
  waiting: 'Looking for a compass…',
  unavailable: 'No compass signal. Try turning the practice compass.',
  denied: 'Compass access is off. You can still practice.',
  unreliable: 'Hold your device flat, away from magnets and metal.',
  live: '',
}
const abbreviations = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

// Only the readout subscribes to changing angles. Neither the book, the
// card nor the WebGL scene needs to render for every sensor sample.
function Heading({
  rose,
  status,
  onStatus,
  practice,
}: {
  rose: RefObject<SVGGElement | null>
  status: Reading['status']
  onStatus: (status: Reading['status']) => void
  practice: number
}) {
  const [display, set] = useState({ degree: 0, index: 0 })
  const live = status === 'live'
  useEffect(() => {
    if (!live)
      rose.current?.setAttribute('transform', 'rotate(' + -practice + ')')
  }, [practice, live, rose])
  useEffect(
    () =>
      subscribeHeading(({ angle, status }) => {
        onStatus(status)
        if (status !== 'live') return
        rose.current?.setAttribute('transform', 'rotate(' + -angle + ')')
        const degree = wrap(Math.round(angle))
        set((old) =>
          old.degree === degree
            ? old
            : { degree, index: sector(degree, old.index) },
        )
      }),
    [rose, onStatus],
  )
  const { degree, index } = live
    ? display
    : { degree: wrap(practice), index: sector(practice) }
  return (
    <div className="bearing">
      <strong>
        {!live && <span>Demo · </span>}
        {degree}° {abbreviations[index]}
      </strong>
      <div>
        {live ? 'You’re facing ' : 'Practice heading · '}
        {points[index]}
        {live ? '!' : ''}
      </div>
    </div>
  )
}

export function LiveCompass({
  model,
}: {
  model?: { card: CardState; exit: () => void }
}) {
  const rose = useRef<SVGGElement>(null)
  const [status, setStatus] = useState<Reading['status']>('waiting')
  const [practice, turn] = useState(0)
  const heading = (
    <Heading {...{ rose, status, practice }} onStatus={setStatus} />
  )
  const controls = status !== 'live' && (
    <div className="compass-options">
      <div>{hints[status]}</div>
      <div>
        <button aria-label="Turn demo left" onClick={() => turn((a) => a - 45)}>
          <RotateCcw size={19} />
        </button>
        {status === 'enable' ? (
          <button className="enable" onClick={enableCompass}>
            Enable Compass
          </button>
        ) : (
          <b>Try a turn</b>
        )}
        <button
          aria-label="Turn demo right"
          onClick={() => turn((a) => a + 45)}
        >
          <RotateCw size={19} />
        </button>
      </div>
    </div>
  )
  if (!model)
    return (
      <>
        <Art id="directions" rose={rose} />
        {heading}
        {controls}
      </>
    )
  return (
    <>
      <div className="earth-compass">
        <svg viewBox="-110 -110 220 220" aria-label="Compass rose" role="img">
          <CompassRose overlay rose={rose} />
        </svg>
        {heading}
      </div>
      <ModelCard {...model} title="Finding Your Way">
        <div className="layer-copy compass-copy">
          {controls}
          <Listen id="compass.overview" />
          {compassOverview}
        </div>
      </ModelCard>
    </>
  )
}

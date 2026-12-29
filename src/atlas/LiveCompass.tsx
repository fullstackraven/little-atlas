import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { Art, CompassRose } from './Art'
import { points, sector, subscribeHeading, wrap, type Reading } from './heading'
import { ModelCard, type CardState } from './ModelCard'
import { Listen } from './Reading'
import { compassOverview } from './topics'
import './compass.css'

export const CompassSettings = createContext<() => void>(() => {})
const abbreviations = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

function Heading({ rose }: { rose: RefObject<SVGGElement | null> }) {
  const openSettings = useContext(CompassSettings)
  const [display, set] = useState<{
    status: Reading['status']
    degree?: number
    index?: number
  }>({ status: 'waiting' })
  useEffect(
    () =>
      subscribeHeading(({ angle, status }) => {
        if (status !== 'live') {
          rose.current?.removeAttribute('transform')
          set({ status })
          return
        }
        rose.current?.setAttribute('transform', 'rotate(' + -angle + ')')
        const degree = wrap(Math.round(angle))
        set((old) =>
          old.degree === degree
            ? old
            : { status, degree, index: sector(degree, old.index) },
        )
      }),
    [rose],
  )
  const { degree, index, status } = display
  return (
    <div className="bearing">
      {index !== undefined ? (
        <>
          <strong>
            {degree}° {abbreviations[index]}
          </strong>
          <div>You’re facing {points[index]}!</div>
        </>
      ) : status === 'waiting' ? (
        'Finding north…'
      ) : (
        <button onClick={openSettings}>
          {status === 'unreliable' ? 'Weak signal' : 'Live compass unavailable'}{' '}
          · <u>Settings</u>
        </button>
      )}
    </div>
  )
}

export function LiveCompass({
  model,
}: {
  model?: { card: CardState; exit: () => void }
}) {
  const rose = useRef<SVGGElement>(null)
  if (!model)
    return (
      <>
        <Art id="directions" rose={rose} />
        <Heading rose={rose} />
      </>
    )
  return (
    <>
      <div className="earth-compass">
        <svg viewBox="-110 -110 220 220" aria-label="Compass rose" role="img">
          <CompassRose overlay rose={rose} />
        </svg>
        <Heading rose={rose} />
      </div>
      <ModelCard {...model} title="Finding Your Way">
        <div className="layer-copy compass-copy">
          <Listen id="compass.overview" />
          {compassOverview}
        </div>
      </ModelCard>
    </>
  )
}

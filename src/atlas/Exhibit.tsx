import { modelId, passage } from '../narration/ids'
import { Text } from './Measure'
import { useEffect, useRef, useState } from 'react'
import { X, ChevronRight } from 'lucide-react'
import type { Vector3 } from 'three'
import { plates, readings, lessons, type Mode } from './science'
import { Listen, voice } from './Reading'
import type { Preferences } from '../preferences'
import './exhibit.css'

const options = {
  plates: ['Edges', 'Names', 'Arrows'],
  field: ['Field lines', 'Solar wind', 'Auroras'],
  solar: ['Paths', 'Names', 'Play'],
}
const notes = {
  plates: 'Tap a plate. Arrows compare neighbors at one spot.',
  field:
    'Invisible field and wind. The tail points away from the Sun. Not to scale.',
  solar:
    'Sizes, distances and speeds are not to scale. Positions are examples.',
}
type Hit = (x: number, y: number, p?: Vector3) => number | undefined
export function useExhibit(
  mode: Mode | undefined,
  active: boolean,
  prefs: Preferences,
  exit: () => void,
) {
  const [selected, select] = useState<number>()
  const [flags, set] = useState([true, true, false])
  const [leaving, leave] = useState(false)
  const aim = useRef<(lat: number, lon: number, zoom: number) => void>(null)
  const hit = useRef<Hit>(null)
  const labels = useRef<HTMLDivElement>(null)
  const [arrived, setArrived] = useState(false)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    hit.current = null
    select(undefined)
    leave(false)
    setReady(false)
    setArrived(false)
    set([true, true, true])
  }, [mode])
  useEffect(() => {
    if (!active) {
      select(undefined)
      if (mode === 'solar') setArrived(true)
    }
  }, [active, mode])
  useEffect(() => {
    if (mode === 'solar' && prefs.reduced) set((old) => [old[0], old[1], false])
  }, [mode, prefs.reduced])
  const entry =
    mode && selected !== undefined ? readings[mode][selected] : undefined
  useEffect(() => {
    if (!mode || !entry || !active || selected === undefined) return
    if (prefs.speak && prefs.mode !== 'off') {
      void voice.identify(modelId(mode, selected, plates[selected]?.code))
    }
    return () => voice.stop()
  }, [mode, selected, entry, active, prefs.mode, prefs.speak])
  const reduced = !!prefs.reduced
  function choose(i?: number) {
    if (leaving) return
    if (i !== undefined) voice.prepare()
    select(i)
    if (mode === 'solar') {
      if (i !== undefined || selected !== undefined)
        aim.current?.(i === undefined ? 46 : i === 6 ? 23 : 6, 0, 1)
      setArrived(true)
    }
  }
  return {
    mode,
    selected,
    aim,
    choose,
    flags,
    set,
    entry,
    labels,
    hit,
    active,
    arrived,
    setArrived,
    ready,
    setReady,
    leaving,
    reduced,
    exit,
    labelsOn: prefs.mode !== 'off',
    finish: () => {
      if (mode === 'solar' && active && ready && !reduced && !leaving) {
        choose()
        leave(true)
      } else exit()
    },
  }
}
export type Exhibit = ReturnType<typeof useExhibit>
export function ExhibitLabels({ state: s }: { state: Exhibit }) {
  if (!s.mode) return null
  return (
    <div ref={s.labels} className="science-tags">
      {readings[s.mode].map((e) => (
        <span key={e.name} hidden>
          <b>{e.name}</b>
          <i>➜</i>
        </span>
      ))}
    </div>
  )
}
export function ExhibitPanel({
  state: s,
  discover,
}: {
  state: Exhibit
  discover: (slug: string) => void
}) {
  const m = s.mode
  if (!m) return null
  const entry = s.entry
  const list = readings[m]
  return (
    <aside
      className="strata exhibit"
      aria-label={lessons.find((t) => t.id === m)?.title}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (entry) s.choose()
          else s.finish()
        }
      }}
    >
      <div className="strata-head">
        <strong>{entry?.name ?? lessons.find((t) => t.id === m)?.title}</strong>
        <button onClick={s.finish}>
          {m === 'solar' ? 'Return to Earth' : 'Exit model'}
        </button>
        {entry && (
          <button
            aria-label={
              m === 'solar' ? 'Back to overview' : 'Close information'
            }
            onClick={() => s.choose()}
          >
            <X size={20} />
          </button>
        )}
      </div>
      {entry ? (
        <div className="layer-copy" tabIndex={0} key={entry.name}>
          <Listen
            id={passage(modelId(m, s.selected!, plates[s.selected!]?.code))}
          />
          <p>
            <Text>{entry.intro}</Text>
          </p>
          {entry.detail && (
            <p>
              <b>
                <Text>{entry.detail}</Text>
              </b>
            </p>
          )}
          {entry.facts.map((f) => (
            <p key={f}>
              <Text>{f}</Text>
            </p>
          ))}
          {entry.destination && (
            <button
              className="listen"
              onClick={() => discover(entry.destination!)}
            >
              Open in Discover <ChevronRight size={16} />
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="switches">
            {options[m].map((label, i) => {
              const blocked = i === 1 && m !== 'field' && !s.labelsOn
              if (blocked) return null
              const motion = m === 'solar' && i === 2
              if (motion && !s.arrived && !s.leaving)
                return (
                  <button key={label} onClick={() => s.setArrived(true)}>
                    Skip
                  </button>
                )
              return (
                <button
                  key={label}
                  aria-pressed={s.flags[i]}
                  onClick={() =>
                    s.set((f) => f.map((v, k) => (k === i ? !v : v)))
                  }
                >
                  {motion
                    ? s.flags[i]
                      ? 'Pause'
                      : 'Play'
                    : (s.flags[i] ? '✓ ' : '') + label}
                </button>
              )
            })}
          </div>
          <div className="science-note">
            <small>{notes[m]}</small>
            <select
              value=""
              aria-label="Choose a feature"
              onChange={(e) => {
                const i = Number(e.target.value)
                if (m === 'plates') {
                  const p = plates[i]
                  s.aim.current?.(p.lat, p.lon, i < 11 ? 1.3 : 3)
                }
                if (m === 'field') {
                  if (i === 1 || i === 2)
                    s.aim.current?.(i === 1 ? 54 : -54, i === 1 ? -72 : 108, 1)
                  else s.aim.current?.(8, -15, 1)
                  s.set((old) =>
                    old.map((v, j) => v || j === [0, -1, -1, 1, 0, 2][i]),
                  )
                }
                s.choose(i)
              }}
            >
              <option value="" disabled>
                {m === 'solar'
                  ? 'Find a world'
                  : m === 'field'
                    ? 'Find a feature'
                    : 'Find a plate'}
              </option>
              {list.map((e, i) => (
                <option value={i} key={e.name}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
    </aside>
  )
}

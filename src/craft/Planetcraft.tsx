import { useKeyboard } from './useKeyboard'
import { voice } from '../atlas/Reading'
import { layers } from '../atlas/geology'
import { modelId } from '../narration/ids'
import { Welcome } from './Welcome'
import {
  type Dispatch,
  type SetStateAction,
  useRef,
  useState,
  useLayoutEffect,
  useEffect,
} from 'react'
import {
  fresh,
  load,
  write,
  beginWorld,
  discardDraft,
  MAX_SAVED_PLANETS,
  SystemFull,
  type Collection,
  type World,
} from './storage'
import { System } from './System'
import { Quaternion, Vector2, Vector3 } from 'three'
import type { Tool } from './gestures'
import {
  Mountain,
  Waves,
  Hand,
  Undo2,
  Check,
  Sparkles,
  X,
  Pencil,
  Info,
  ChevronDown,
} from 'lucide-react'
import { studio, type Flight } from './scene'
import './craft.css'
const palette = [
  '#ffcf54',
  '#f68539',
  '#e44d46',
  '#e772a9',
  '#9162cb',
  '#488bdf',
  '#60bf84',
  '#fff2cf',
]
const surface = [
  '#91bf65',
  '#3ab9ad',
  '#518fda',
  '#b29061',
  '#edca82',
  '#976ac7',
  '#ed92b1',
  '#8c98a8',
]
const storageUnavailable = 'Storage is unavailable. Changes may be lost.'
const draftError = 'Draft could not be saved on this device.'
const guidance = {
  Raise: 'Lift the land to create hills and mountains.',
  Lower: 'Carve valleys and make room for oceans.',
  Rotate: 'Turn your world to explore another side.',
}
const stages = ['Inner core', 'Outer core', 'Mantle', 'Crust']
const hints = [
  'Choose the heart of your planet.',
  'Wrap a new layer around the heart.',
  'Add the thickest layer.',
  'Choose your surface colors.',
]
export default function Planetcraft({
  reduced,
  hideWelcome,
  toggleWelcome,
}: {
  reduced: boolean
  hideWelcome: boolean
  toggleWelcome: () => void
}) {
  // The checkbox changes the next visit, never the open page.
  const [welcome, showWelcome] = useState(!hideWelcome)
  const [data, change] = useState<Collection>()
  const [active, open] = useState<World>()
  const [flight, travel] = useState<Flight>()
  const [manageInitially, manage] = useState(false)
  const [error, warn] = useState('')
  const [memory] = useState(() => ({
    rotation: new Quaternion().setFromAxisAngle(
      new Vector3(1, 0, 0),
      Math.PI / 3,
    ),
    zoom: 1,
    time: 0,
    count: 0,
    offset: new Vector2(),
  }))
  function enter(collection: Collection) {
    const { planets, draft } = collection
    warn('')
    change(collection)
    if (draft || planets.length) showWelcome(false)
    if (draft && !draft.revision && planets.length >= MAX_SAVED_PLANETS)
      open(undefined)
    else
      open(draft ?? (planets.length > 1 ? undefined : (planets[0] ?? fresh())))
  }
  useEffect(() => {
    load()
      .then(enter)
      .catch(() => warn(storageUnavailable))
  }, [])
  if (!data)
    return (
      <section className="craft">
        <button onClick={() => history.back()}>Close Planetcraft</button>
        {error && (
          <div className="craft-panel">
            <p role="alert">Your worlds couldn’t be opened.</p>
            <button
              className="primary"
              onClick={() =>
                load()
                  .then(enter)
                  .catch(() => warn(storageUnavailable))
              }
            >
              Try again
            </button>
          </div>
        )}
      </section>
    )
  if (welcome)
    return (
      <Welcome
        hiddenNextTime={hideWelcome}
        toggle={toggleWelcome}
        begin={() => showWelcome(false)}
      />
    )
  function system(id?: string, full = false) {
    manage(full)
    if (id && !full && !reduced) {
      travel({
        id,
        inward: false,
        finish: () => {
          open(undefined)
          travel(undefined)
        },
      })
      return
    }
    open(undefined)
  }
  function visit(w: World) {
    warn('')
    open(w)
  }
  async function start() {
    try {
      const next = await beginWorld()
      enter(next)
      if (!next.draft) system(undefined, true)
    } catch {
      warn('Couldn’t start a new world. Please try again.')
    }
  }
  const orbits = (!active || flight) && (
    <System
      {...{
        data,
        memory,
        reduced,
        flight,
        start,
        change,
        error,
        manageInitially,
      }}
      visit={(w) => {
        if (data.draft || flight) return
        if (!reduced)
          travel({ id: w.id, inward: true, finish: () => travel(undefined) })
        manage(false)
        visit(w)
      }}
    />
  )
  async function makeRoom() {
    const next = await load()
    change(next)
    system(undefined, true)
  }
  function saved(w: World) {
    if (!data) return
    const planets = data.planets.some((p) => p.id === w.id)
      ? data.planets.map((p) => (p.id === w.id ? w : p))
      : [...data.planets, w]
    change({ ...data, planets, draft: undefined })
    open(w)
  }
  function discarded(next: Collection, id: string) {
    change(next)
    const previous = next.planets.find((w) => w.id === id)
    if (previous) visit(previous)
    else enter(next)
  }
  return (
    <>
      {orbits}
      {active && (
        <Editor
          flight={flight}
          key={active.id}
          initial={active}
          reduced={reduced}
          error={error}
          warn={warn}
          {...{ system, start, saved, discarded, makeRoom }}
          full={data.planets.length >= MAX_SAVED_PLANETS}
        />
      )}
    </>
  )
}
function Editor({
  flight,
  initial,
  reduced,
  error,
  warn,
  system,
  start,
  saved,
  discarded,
  makeRoom,
  full,
}: {
  flight?: Flight
  makeRoom: () => Promise<void>
  initial: World
  reduced: boolean
  error: string
  warn: Dispatch<SetStateAction<string>>
  system: (id: string, manage?: boolean) => void
  start: () => void
  saved: (w: World) => void
  discarded: (next: Collection, id: string) => void
  full: boolean
}) {
  const [world, set] = useState(() => structuredClone(initial))
  const [busy, wait] = useState(false)
  const [failed, fail] = useState(false)
  const [lost, signal] = useState(false)
  const [inside, look] = useState(false)
  const label = useRef<HTMLSpanElement>(null)
  const [collapsed, collapse] = useState(false)
  const minimize = useRef<HTMLButtonElement>(null)
  const restore = useRef<HTMLButtonElement>(null)
  function toggleCard(hidden: boolean) {
    collapse(hidden)
    requestAnimationFrame(() =>
      (hidden ? restore : minimize).current?.focus({ preventScroll: true }),
    )
  }
  const { stage, colors, heights, name } = world
  const latest = useRef(world)
  const pending = useRef(false)
  const revision = useRef(0)
  const committing = useRef(false)
  function checkpoint() {
    if (!pending.current || committing.current || latest.current.stage === 6)
      return
    const id = ++revision.current
    pending.current = false
    void write(latest.current).then(
      () => {
        if (id === revision.current)
          warn((message) =>
            message === draftError || message === storageUnavailable
              ? ''
              : message,
          )
      },
      () => {
        if (id !== revision.current) return
        pending.current = true
        warn(draftError)
      },
    )
  }
  function edit(change: Partial<World>, delay = false) {
    if (committing.current) return
    const next = { ...latest.current, ...change, preview: undefined }
    latest.current = next
    set(next)
    pending.current = true
    if (!delay) checkpoint()
  }
  function go(next: number) {
    if (latest.current.stage !== stage || next < 0 || next > 5) return
    view.current?.input.stop()
    collapse(false)
    look(false)
    edit({ stage: next })
  }
  useEffect(() => {
    function flush() {
      view.current?.input.stop()
      checkpoint()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', flush)
    return () => {
      flush()
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', flush)
    }
  }, [])
  useEffect(() => {
    const timer = setTimeout(checkpoint, 400)
    return () => clearTimeout(timer)
  }, [name])
  async function save() {
    if (committing.current || latest.current.stage !== 5) return
    root.current?.querySelector<HTMLInputElement>('.planet-name input')?.blur()
    committing.current = true
    revision.current++
    wait(true)
    pending.current = false
    const complete = {
      ...latest.current,
      stage: 6,
      name: latest.current.name.trim() || 'My Planet',
      preview: view.current?.preview(),
    }
    try {
      const record = await write(complete)
      saved(record)
      latest.current = {
        ...complete,
        revision: record.revision,
        modified: record.modified,
      }
      set(latest.current)
      pending.current = false
      warn('')
      window.dispatchEvent(new Event('planet-saved'))
    } catch (error) {
      pending.current = true
      if (error instanceof SystemFull) {
        try {
          await write(latest.current)
          pending.current = false
          await makeRoom()
          return
        } catch {
          pending.current = true
        }
      }
      warn('Could not save. Check device storage and try again.')
    } finally {
      committing.current = false
      wait(false)
    }
  }
  async function discard() {
    if (
      committing.current ||
      !confirm('Discard your unfinished changes? Saved worlds will stay safe.')
    )
      return
    committing.current = true
    revision.current++
    wait(true)
    pending.current = false
    view.current?.input.stop()
    try {
      const next = await discardDraft(world)
      discarded(next, world.id)
      if (world.revision) {
        const previous = next.planets.find((p) => p.id === world.id)
        if (previous) {
          latest.current = structuredClone(previous)
          set(latest.current)
          remember(false)
        }
      }
      warn('')
    } catch {
      pending.current = true
      warn('Could not restore your planet.')
    } finally {
      committing.current = false
      wait(false)
    }
  }
  const [tool, choose] = useState<Tool>('Raise')
  const [size, brush] = useState(0.25)
  const [undo, remember] = useState(false)
  const guide = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const root = useRef<HTMLElement>(null)
  const view = useRef<ReturnType<typeof studio> | null>(null)
  useKeyboard(root, stage === 5, view)
  const [channel, pick] = useState(3)
  const index = stage === 3 ? channel : stage
  useLayoutEffect(() => {
    const el = canvas.current!
    let v: ReturnType<typeof studio>
    try {
      v = studio(
        el,
        guide.current!,
        heights,
        (canUndo) => {
          remember(canUndo)
          pending.current = true
          checkpoint()
        },
        () => collapse(true),
        label.current!,
        (index) => {
          label.current!.textContent = layers[index].name
          void voice.identify(modelId('layer', index))
        },
      )
    } catch {
      fail(true)
      return
    }
    const pause = () => {
        collapse(false)
        signal(true)
      },
      resume = () => signal(false)
    el.addEventListener('webglcontextlost', pause)
    el.addEventListener('webglcontextrestored', resume)
    view.current = v
    return () => {
      el.removeEventListener('webglcontextlost', pause)
      el.removeEventListener('webglcontextrestored', resume)
      view.current = null
      v.dispose()
    }
  }, [heights])
  useLayoutEffect(() => {
    view.current?.reveal(inside)
    if (inside) return () => voice.stop()
  }, [inside, heights])
  useLayoutEffect(
    () => view.current?.input.configure(stage === 4 ? tool : 'Rotate', size),
    [stage, tool, size, heights],
  )
  useLayoutEffect(
    () => view.current?.update(stage, colors, reduced),
    [stage, colors, reduced, heights],
  )
  useLayoutEffect(() => {
    if (!flight) return
    if (failed) {
      flight.finish()
      return
    }
    return view.current?.travel(flight)
  }, [flight, failed])
  if (failed)
    return (
      <section className="craft">
        <button onClick={() => history.back()}>Close Planetcraft</button>
        <p>This device needs WebGL 2 to draw a planet.</p>
      </section>
    )
  return (
    <section
      className="craft studio"
      data-stage={stage}
      inert={!!flight}
      data-flight={flight && (flight.inward ? 'in' : 'out')}
      data-reduced={reduced}
      ref={root}
      aria-label="Planetcraft"
    >
      <div className="craft-top">
        <button aria-label="Close Planetcraft" onClick={() => history.back()}>
          <X />
        </button>
        {stage >= 5 ? (
          <div className="world-title" aria-live="polite">
            <small>
              {stage === 5 ? 'A world of your own' : 'My little world'}
            </small>
            <h1>{stage === 5 ? 'You made a planet!' : name}</h1>
          </div>
        ) : (
          <>
            <Sparkles />
            Planetcraft
          </>
        )}
        {stage === 6 && (
          <button
            className="system-link"
            aria-label="My solar system"
            disabled={lost}
            onClick={() => {
              view.current?.input.stop()
              look(false)
              system(world.id)
            }}
          >
            <svg
              viewBox="0 0 32 32"
              width="28"
              height="28"
              aria-hidden="true"
              fill="currentColor"
            >
              <circle cx="16" cy="16" r="4" />
              <g
                transform="rotate(-33 16 16)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <ellipse cx="16" cy="16" rx="15" ry="8" />
                <circle cx="26" cy="10" r="2.6" fill="currentColor" />
              </g>
            </svg>
          </button>
        )}
        {stage < 6 && (
          <button className="discard" disabled={busy} onClick={discard}>
            Discard
          </button>
        )}
      </div>
      <div className="craft-frame" ref={guide} aria-hidden="true" />
      <div className="craft-scene">
        <canvas
          inert={busy || lost}
          tabIndex={0}
          ref={canvas}
          aria-label="Your planet. Arrow keys rotate, plus and minus zoom. With Raise or Lower, press space to shape the center."
        />
      </div>
      <span ref={label} hidden className="pin rock-label" aria-live="polite" />
      <div className="craft-panel" inert={stage === 6 && collapsed && !lost}>
        {lost && <p role="status">Restoring your planet…</p>}
        {error && <p role="alert">{error}</p>}
        {stage === 6 ? (
          <>
            <div className="panel-caption">
              <div>
                <h2>Your world, your way.</h2>
                <p>A little planet, made by you.</p>
              </div>
              <button
                ref={minimize}
                aria-label="Minimize information"
                onClick={() => toggleCard(true)}
              >
                <ChevronDown />
              </button>
            </div>
            <div className="world-actions">
              <button className="primary" onClick={() => go(4)}>
                <Mountain size={26} />
                Keep shaping
              </button>
              <button aria-pressed={inside} onClick={() => look(!inside)}>
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 32 32"
                  aria-hidden="true"
                >
                  <circle cx="16" cy="16" r="15" fill={colors[3]} />
                  {[2, 1, 0].map((layer, i) => (
                    <circle
                      key={layer}
                      cx="16"
                      cy="16"
                      r={12 - i * 4}
                      fill={colors[layer]}
                    />
                  ))}
                  <path
                    d="M16 1A15 15 0 0 1 31 16H16Z"
                    fill={colors[3]}
                    stroke="white"
                  />
                </svg>
                {inside ? 'Back outside' : 'Look inside'}
              </button>
            </div>
            <button
              className="new-world"
              onClick={full ? () => system(world.id, true) : start}
            >
              <Sparkles size={18} />
              {full ? 'System full · Manage worlds' : 'Craft a new planet'}
            </button>
          </>
        ) : stage === 5 ? (
          <>
            <div className="panel-caption">
              <div>
                <h2>Every world needs a name.</h2>
                <p>What will you call yours?</p>
              </div>
            </div>
            <label className="planet-name">
              <input
                autoComplete="off"
                aria-label="Name your planet"
                placeholder="Name your planet"
                maxLength={40}
                value={name}
                disabled={busy}
                onChange={(e) => edit({ name: e.target.value }, true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing)
                    e.currentTarget.blur()
                }}
              />
              <Pencil size={19} aria-hidden="true" />
            </label>
            <button className="primary" disabled={busy || lost} onClick={save}>
              <Sparkles size={20} />
              Save my planet
            </button>
            <button disabled={busy} onClick={() => go(4)}>
              Keep shaping
            </button>
          </>
        ) : (
          <>
            {stage === 4 ? (
              <>
                <div className="panel-caption">
                  <div>
                    <small>The surface</small>
                    <h2>Shape your world</h2>
                  </div>
                  <button
                    className="craft-undo"
                    aria-label="Undo"
                    disabled={!undo}
                    onClick={() => view.current?.input.undo()}
                  >
                    <Undo2 size={21} />
                  </button>
                </div>
                <div className="craft-tools">
                  {(
                    [
                      ['Raise', Mountain],
                      ['Lower', Waves],
                      ['Rotate', Hand],
                    ] as const
                  ).map(([label, Icon]) => (
                    <button
                      key={label}
                      onClick={() => choose(label)}
                      aria-pressed={tool === label}
                    >
                      <Icon size={23} />
                      {label}
                      {tool === label && <Check aria-hidden="true" size={15} />}
                    </button>
                  ))}
                </div>
                <p className="tool-hint" aria-live="polite">
                  {guidance[tool]}
                </p>
                <label className="brush-size">
                  Brush size
                  <span aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <input
                    type="range"
                    min=".11"
                    max=".62"
                    step=".01"
                    value={size}
                    style={{
                      backgroundSize:
                        ((size - 0.11) / 0.51) * 100 + '% 6px,100% 6px',
                    }}
                    onChange={(e) => brush(+e.target.value)}
                  />
                </label>
              </>
            ) : (
              <>
                <h2 aria-live="polite">{stages[stage]}</h2>
                <p>{hints[stage]}</p>
                {stage === 3 && (
                  <div className="craft-row">
                    {['Land', 'Water', 'Mountains'].map((label, i) => (
                      <button
                        key={label}
                        aria-pressed={channel === i + 3}
                        onClick={() => pick(i + 3)}
                      >
                        <i style={{ background: colors[i + 3] }} />
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="swatches">
                  {(stage === 3 ? surface : palette).map((color, i) => (
                    <button
                      key={color}
                      aria-label={
                        (stage === 3
                          ? [
                              'Leaf',
                              'Turquoise',
                              'Blue',
                              'Brown',
                              'Sand',
                              'Purple',
                              'Pink',
                              'Slate',
                            ]
                          : [
                              'Gold',
                              'Orange',
                              'Red',
                              'Pink',
                              'Purple',
                              'Blue',
                              'Green',
                              'Cream',
                            ])[i]
                      }
                      aria-pressed={colors[index] === color}
                      onClick={() =>
                        edit({
                          colors: latest.current.colors.map((c, j) =>
                            j === index ? color : c,
                          ),
                        })
                      }
                    >
                      <i style={{ background: color }}>
                        {colors[index] === color && <Check />}
                      </i>
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="craft-row">
              {stage > 0 && <button onClick={() => go(stage - 1)}>Back</button>}
              {stage <= 4 && (
                <button className="primary" onClick={() => go(stage + 1)}>
                  {stage === 4 ? (
                    <>
                      <Check size={20} />
                      My planet is ready
                    </>
                  ) : (
                    'Next'
                  )}
                </button>
              )}
            </div>
          </>
        )}
      </div>
      {stage === 6 && (
        <button
          className="round model-info"
          ref={restore}
          inert={!collapsed || lost}
          aria-label={'Show information about ' + name}
          onClick={() => toggleCard(false)}
        >
          <Info size={24} />
        </button>
      )}
    </section>
  )
}

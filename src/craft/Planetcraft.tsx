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
import { fresh, load, write, type World } from './storage'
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
import { studio } from './scene'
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
  const [initial, ready] = useState<Awaited<ReturnType<typeof load>>>()
  const [error, warn] = useState('')
  useEffect(() => {
    load()
      .then((data) => {
        ready(data)
        if (data.damaged) warn('Some planet data could not be read.')
      })
      .catch(() => {
        ready({ world: fresh(), damaged: false, empty: true })
        warn(storageUnavailable)
      })
  }, [])
  if (!initial)
    return (
      <section className="craft">
        <button onClick={() => history.back()}>Close Planetcraft</button>
      </section>
    )
  if (initial.empty && welcome)
    return (
      <Welcome
        hiddenNextTime={hideWelcome}
        toggle={toggleWelcome}
        begin={() => showWelcome(false)}
      />
    )
  return (
    <Editor reduced={reduced} initial={initial} error={error} warn={warn} />
  )
}
function Editor({
  initial,
  reduced,
  error,
  warn,
}: {
  initial: Awaited<ReturnType<typeof load>>
  reduced: boolean
  error: string
  warn: Dispatch<SetStateAction<string>>
}) {
  const [world, set] = useState(initial.world)
  const [saved, store] = useState(initial.saved)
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
      await write(complete)
      store(structuredClone(complete))
      latest.current = complete
      set(complete)
      pending.current = false
      warn('')
      window.dispatchEvent(new Event('planet-saved'))
    } catch {
      pending.current = true
      warn('Could not save. Check device storage and try again.')
    } finally {
      committing.current = false
      wait(false)
    }
  }
  async function discard() {
    if (
      committing.current ||
      !saved ||
      !confirm('Discard this draft and return to ' + saved.name + '?')
    )
      return
    committing.current = true
    revision.current++
    wait(true)
    pending.current = false
    view.current?.input.stop()
    try {
      await write()
      latest.current = structuredClone(saved)
      set(latest.current)
      remember(false)
      warn('')
    } catch {
      pending.current = true
      warn('Could not restore your planet.')
    } finally {
      committing.current = false
      wait(false)
    }
  }
  function start() {
    if (
      !confirm(
        'Start a new planet? Your current one stays safe until you save.',
      )
    )
      return
    collapse(false)
    look(false)
    remember(false)
    choose('Raise')
    pick(3)
    edit(fresh())
  }
  const [tool, choose] = useState<Tool>('Raise')
  const [size, brush] = useState(0.25)
  const [undo, remember] = useState(false)
  const guide = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const root = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const viewport = window.visualViewport
    const el = root.current
    if (stage !== 5 || !viewport || !el) return
    // Safari can shrink and pan the visual viewport without resizing the layout.
    function fit() {
      if (!el || !viewport || viewport.scale !== 1) return
      el.style.top = viewport.offsetTop + 'px'
      el.style.height = viewport.height + 'px'
    }
    fit()
    viewport.addEventListener('resize', fit)
    viewport.addEventListener('scroll', fit)
    return () => {
      viewport.removeEventListener('resize', fit)
      viewport.removeEventListener('scroll', fit)
      el.style.removeProperty('top')
      el.style.removeProperty('height')
    }
  }, [stage])
  const view = useRef<ReturnType<typeof studio> | null>(null)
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
        {saved && stage < 6 && (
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
            <button className="new-world" onClick={start}>
              <Sparkles size={18} />
              Craft a new planet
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

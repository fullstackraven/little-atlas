import { useKeyboard } from './useKeyboard'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDown, Info, Pencil, Sparkles, Trash2, X } from 'lucide-react'
import type { Flight } from './scene'
import { OrbitScene, type View } from './OrbitScene'
import {
  MAX_SAVED_PLANETS,
  removePlanet,
  renameSystem,
  type Collection,
  type World,
} from './storage'

export function System({
  data,
  memory,
  flight,
  reduced,
  start,
  visit,
  change,
  error,
  manageInitially,
}: {
  data: Collection
  memory: View
  flight?: Flight
  reduced: boolean
  start: () => void
  visit: (w: World) => void
  change: (c: Collection) => void
  error: string
  manageInitially: boolean
}) {
  const { planets, draft, name } = data
  const count = planets.length
  const full = count >= MAX_SAVED_PLANETS
  const [paused, pause] = useState(manageInitially)
  const [hidden, hide] = useState(false)
  const minimize = useCallback(() => hide(true), [])
  const guide = useRef<HTMLDivElement>(null)
  const labels = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLButtonElement>(null)
  const info = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  useKeyboard(dialog, paused)
  const [remove, confirmRemoval] = useState<World>()
  const [busy, wait] = useState(false)
  const [message, warn] = useState('')
  const [title, edit] = useState(name)
  const keep = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (manageInitially) dialog.current?.showModal()
  }, [manageInitially])
  useEffect(() => {
    if (remove) keep.current?.focus()
    else if (dialog.current?.open) heading.current?.focus()
  }, [remove])
  function toggle(value: boolean) {
    hide(value)
    requestAnimationFrame(() =>
      (value ? info : panel).current?.focus({ preventScroll: true }),
    )
  }
  async function save() {
    if (busy) return
    wait(true)
    try {
      if (remove) {
        const next = await removePlanet(remove)
        // Keep unchanged geometry mounted as the remaining orbits compact.
        next.planets = next.planets.map(
          (w) =>
            planets.find((p) => p.id === w.id && p.revision === w.revision) ??
            w,
        )
        change(next)
        window.dispatchEvent(new Event('planet-saved'))
        confirmRemoval(undefined)
      } else {
        const saved = await renameSystem(title)
        change({ ...data, name: saved })
        edit(saved)
        dialog.current?.close()
      }
      warn('')
    } catch {
      warn(
        remove
          ? 'This world couldn’t be removed. Please reopen Planetcraft and try again.'
          : 'Couldn’t save this name. Please try again.',
      )
    } finally {
      wait(false)
    }
  }
  function close() {
    if (remove) confirmRemoval(undefined)
    else dialog.current?.close()
    warn('')
  }
  return (
    <section
      className="craft studio personal"
      inert={!!flight}
      data-flight={flight && (flight.inward ? 'in' : 'out')}
      data-reduced={reduced}
      aria-label="My solar system"
    >
      <div className="craft-top">
        <button aria-label="Close Planetcraft" onClick={() => history.back()}>
          <X />
        </button>
        <div className="world-title">
          <small>My little universe</small>
          <h1>{name || 'My solar system'}</h1>
        </div>
      </div>
      <div ref={guide} className="craft-frame" aria-hidden="true" />
      <div className="craft-scene">
        <OrbitScene
          {...{
            paused,
            planets,
            reduced,
            guide,
            labels,
            memory,
            flight,
            minimize,
            visit,
          }}
        />
        <div ref={labels} className="science-tags" aria-hidden="true">
          {planets.map((w) => (
            <span hidden key={w.id}>
              <b>{w.name}</b>
              <i hidden />
            </span>
          ))}
        </div>
      </div>
      <div className="craft-panel" inert={hidden}>
        <div className="panel-caption">
          <div>
            <h2>
              {count
                ? 'A universe of your own.'
                : 'Every world begins with an idea.'}
            </h2>
            <p>
              {count
                ? (count === 1
                    ? 'One little world'
                    : count + ' little worlds') + ', made by you.'
                : 'Create your first planet and give it a place among the stars.'}
            </p>
          </div>
          <button
            ref={panel}
            aria-label="Minimize information"
            onClick={() => toggle(true)}
          >
            <ChevronDown />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {full ? (
          <p>
            Your solar system is full. Manage worlds to make room for another.
          </p>
        ) : (
          <button className="primary" onClick={start}>
            <Sparkles size={19} />
            {draft
              ? 'Continue crafting'
              : count
                ? 'Craft a new planet'
                : 'Craft your first planet'}
          </button>
        )}
        <button
          onClick={() => {
            pause(true)
            edit(name)
            dialog.current?.showModal()
          }}
        >
          Manage worlds
        </button>
      </div>
      <button
        className="round model-info"
        ref={info}
        inert={!hidden}
        aria-label="Show solar system information"
        onClick={() => toggle(false)}
      >
        <Info />
      </button>
      <dialog
        onClose={() => pause(false)}
        className="craft-panel manage-worlds"
        ref={dialog}
        aria-labelledby="manage-heading"
        onCancel={(e) => {
          e.preventDefault()
          if (!busy) close()
        }}
      >
        <div className="panel-caption">
          <h2 ref={heading} tabIndex={-1} id="manage-heading">
            {remove ? 'Say goodbye to ' + remove.name + '?' : 'Manage worlds'}
          </h2>
          {!remove && (
            <button
              disabled={busy}
              onClick={close}
              aria-label="Close Manage worlds"
            >
              <X />
            </button>
          )}
        </div>
        {remove ? (
          <>
            <p>
              This permanently removes {remove.name} from your solar system.
            </p>
            <button
              ref={keep}
              className="primary"
              disabled={busy}
              onClick={close}
            >
              Keep planet
            </button>
            <button className="remove" disabled={busy} onClick={save}>
              Remove planet
            </button>
          </>
        ) : (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void save()
              }}
            >
              <label className="planet-name">
                <input
                  maxLength={40}
                  value={title}
                  onChange={(e) => edit(e.target.value)}
                  autoComplete="off"
                  aria-label="Solar system name"
                  placeholder="My solar system"
                />
                <Pencil size={17} />
              </label>
              <button className="primary" disabled={busy || title === name}>
                Save name
              </button>
            </form>
            <p>
              {count} of {MAX_SAVED_PLANETS} worlds
            </p>
            {full && (
              <p>
                Your solar system is full. Remove a world to make room for
                another.
              </p>
            )}
            {planets.map((w) => (
              <div className="world-entry" key={w.id}>
                <button
                  disabled={busy || !!draft}
                  onClick={() => {
                    dialog.current?.close()
                    pause(false)
                    visit(w)
                  }}
                >
                  {w.preview ? (
                    <img src={w.preview} alt="" />
                  ) : (
                    <i style={{ background: w.colors[3] }} />
                  )}
                  <span>{w.name}</span>
                </button>
                <button
                  className="remove"
                  aria-label={'Remove ' + w.name}
                  disabled={busy || draft?.id === w.id}
                  onClick={() => confirmRemoval(w)}
                >
                  <Trash2 size={19} />
                </button>
              </div>
            ))}
          </>
        )}
        {message && <p role="alert">{message}</p>}
      </dialog>
    </section>
  )
}

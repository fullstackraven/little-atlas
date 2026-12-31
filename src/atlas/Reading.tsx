import { Text } from './Measure'
import { geography, passage } from '../narration/ids'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Volume2, Pause, Play, RotateCcw, Square, X } from 'lucide-react'
import { Narrator } from '../globe/speech'
import type { Entry } from './knowledge'
export const voice = new Narrator(import.meta.env.BASE_URL)
export function Listen({
  id,
  label: idleLabel,
  section,
  following,
}: {
  id: string
  label?: string
  section?: string
  following?: readonly string[]
}) {
  const snapshot = useSyncExternalStore(voice.subscribe, voice.snapshot)
  const state = snapshot.id === id ? snapshot.status : 'idle'
  useEffect(() => () => voice.stop(id), [id])
  const action = {
    playing: [Pause, 'Pause'],
    paused: [Play, 'Continue'],
    done: [RotateCcw, 'Read again'],
    loading: [Volume2, 'Loading…'],
    idle: [
      Volume2,
      id === 'preview' ? 'Preview narrator' : (idleLabel ?? 'Read aloud'),
    ],
    unavailable: [RotateCcw, 'Try again'],
  } as const
  const [Icon, label] = action[state]
  return (
    <span className="reader-controls">
      <button
        className={section ? 'listen section-listen' : 'listen'}
        aria-label={
          section
            ? (snapshot.enabled ? label : 'Narration off') + ' · ' + section
            : undefined
        }
        disabled={!snapshot.enabled || state === 'loading'}
        onClick={() => {
          if (state === 'playing') voice.pause()
          else if (state === 'paused') voice.resume()
          else voice.read(id, following)
        }}
      >
        <Icon size={18} />
        {!section && (snapshot.enabled ? label : 'Narration off')}
      </button>
      {['playing', 'loading', 'paused'].includes(state) && (
        <button
          className="listen stop-voice"
          aria-label="Stop narration"
          onClick={() => voice.stop(id)}
        >
          <Square size={16} />
        </button>
      )}
      {state === 'unavailable' && (
        <small role="status">This reading isn’t available right now.</small>
      )}
    </span>
  )
}
export function Flag({ entry }: { entry: Entry }) {
  const index = entry.flag
  if (index === undefined || index < 0) return null
  return (
    <span
      role="img"
      aria-label={'Flag for ' + entry.name}
      className="flag"
      style={{
        backgroundPosition:
          ((index % 16) * 100) / 15 +
          '% ' +
          (Math.floor(index / 16) * 100) / 15 +
          '%',
      }}
    />
  )
}
export function InfoCard({
  entry,
  close,
}: {
  entry: Entry
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="infoCard"
      aria-labelledby="title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div>
        <button
          className="close"
          aria-label="Close information"
          onClick={close}
        >
          <X />
        </button>
        <Flag entry={entry} />
        <strong>{entry.category}</strong>
        <h2 id="title">{entry.name}</h2>
        {entry.intro && (
          <p>
            <Text>{entry.intro}</Text>
          </p>
        )}
        <ul>
          {entry.facts.map((f) => (
            <li key={f}>
              <Text>{f}</Text>
            </li>
          ))}
        </ul>
        <Listen id={passage(geography(entry.id))} />
      </div>
    </dialog>
  )
}

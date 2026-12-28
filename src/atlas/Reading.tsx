import { Text, UnitContext } from './Measure'
import { formatText } from '../units'
import { useContext, useEffect, useRef, useState } from 'react'
import { Volume2, Square, X } from 'lucide-react'
import { Narrator } from '../globe/speech'
import type { Entry } from './knowledge'
export const voice = new Narrator()
export function Listen({ lines }: { lines: string[] }) {
  const units = useContext(UnitContext)
  const [state, set] = useState<'play' | 'stop' | 'missing'>('play')
  useEffect(() => () => voice.stop(), [])
  return (
    <>
      <button
        className="listen"
        onClick={() => {
          if (state === 'stop') {
            voice.stop()
            set('play')
            return
          }
          set('stop')
          voice.read(
            lines.filter(Boolean).map((line) => formatText(line, units)),
            (ok) => set(ok ? 'play' : 'missing'),
          )
        }}
      >
        {state === 'stop' ? <Square size={17} /> : <Volume2 size={19} />}
        {state === 'stop' ? 'Stop reading' : 'Read aloud'}
      </button>
      {state === 'missing' && (
        <small role="status">
          No local English voice is available. You can still read along.
        </small>
      )}
    </>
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
        <Listen lines={[entry.name, entry.intro, ...entry.facts]} />
      </div>
    </dialog>
  )
}

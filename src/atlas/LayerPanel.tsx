import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { anchor, type Sample } from '../globe/section'
import { layers, modelNote } from './geology'
import { Listen } from './Reading'
import './layers.css'

export function LayerPanel({
  sample,
  select,
  close,
  exit,
}: {
  sample?: Sample
  select: (hit: Sample) => void
  close: () => void
  exit: () => void
}) {
  const layer = sample && layers[sample.index]
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (layer) body.current?.focus({ preventScroll: true })
  }, [layer])
  return (
    <aside
      className="strata"
      aria-label="Earth’s Interior"
      onKeyDown={(e) => {
        if (e.key === 'Escape') (layer ? close : exit)()
      }}
    >
      <div className="strata-head">
        <strong>{layer?.name ?? 'Earth’s Interior'}</strong>
        <button onClick={exit}>Exit model</button>
        {layer && (
          <button aria-label="Close layer" onClick={close}>
            <X size={20} />
          </button>
        )}
      </div>
      {layer ? (
        <div className="layer-copy" ref={body} tabIndex={0} key={layer.name}>
          <Listen
            lines={[
              layer.name,
              layer.intro,
              layer.size.replaceAll('km', 'kilometers').replaceAll('–', ' to '),
              'Estimated temperature. ' +
                layer.heat
                  .replace('°C', 'degrees Celsius')
                  .replace('–', ' to '),
              ...layer.facts,
            ]}
          />
          <p>{layer.intro}</p>
          <p>
            <b>{layer.size}</b>
          </p>
          <p>Estimated temperature · {layer.heat}</p>
          {layer.facts.map((f) => (
            <p key={f}>{f}</p>
          ))}
        </div>
      ) : (
        <>
          <div className="layer-key">
            {layers.map((l, i) => (
              <button key={l.name} onClick={() => select(anchor(i))}>
                <i style={{ background: l.color }} />
                {l.name}
              </button>
            ))}
          </div>
          <small>{modelNote}</small>
        </>
      )}
    </aside>
  )
}

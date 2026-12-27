import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Earth,
  BookOpen,
  Telescope,
  Settings,
  ChevronLeft,
  ChevronRight,
  Compass,
  Layers,
  Tag,
  X,
  Mountain,
  Hand,
  Check,
  Info,
  Map as MapIcon,
} from 'lucide-react'
import { Globe } from './globe/Globe'
import { read, save, type Preferences } from './preferences'
import './style.css'

const tabs = [
  ['Explore', Earth],
  ['Learn', BookOpen],
  ['Discover', Telescope],
] as const
type Page = (typeof tabs)[number][0] | 'Settings' | 'About'
type Toggle = (key: keyof Preferences) => void
type Options = { prefs: Preferences; toggle: Toggle }
const settings = [
  ['labels', 'Show labels'],
  ['compass', 'Show compass'],
  ['terrain', 'Physical Terrain'],
  ['outlines', 'Continent Outlines'],
  ['auto', 'Automatic globe rotation'],
  ['reduced', 'Reduced motion'],
] as const

function Switch({
  label,
  on,
  press,
  detail,
  icon: Icon,
}: {
  label: string
  on: boolean
  press: () => void
  detail?: string
  icon?: typeof Earth
}) {
  return (
    <button role="switch" aria-checked={on} className="row" onClick={press}>
      {Icon && <Icon />}
      <span>
        {label}
        {detail && <small>{detail}</small>}
      </span>
      <i>{on && <Check size={14} />}</i>
    </button>
  )
}
function Panel({
  prefs,
  toggle,
  title,
  description,
}: Options & { title: string; description: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <section className="panel">
      <div className="summary">
        <div className="badge">
          <Earth />
        </div>
        <div>
          <strong>YOU’RE EXPLORING</strong>
          <h1>{title}</h1>
        </div>
        <p>{description}</p>
      </div>
      <div className="actions">
        {(
          [
            ['labels', Tag, 'Labels'],
            ['compass', Compass, 'Compass'],
          ] as const
        ).map(([key, Icon, label]) => (
          <button
            key={key}
            aria-pressed={prefs[key]}
            onClick={() => toggle(key)}
          >
            <Icon />
            {label}
            {prefs[key] && <Check className="check" />}
          </button>
        ))}
        <button
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
        >
          <Layers />
          Layers
          {(prefs.outlines || prefs.terrain) && <Check className="check" />}
        </button>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="layers"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="sheet">
          <div className="heading">
            <Layers />
            <h2 id="layers">Layers</h2>
            <button
              aria-label="Close layers"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <Switch
            icon={Mountain}
            label="Physical Terrain"
            detail="Mountains, hills, plains and elevation."
            on={prefs.terrain}
            press={() => toggle('terrain')}
          />
          <Switch
            icon={MapIcon}
            label="Continent Outlines"
            detail="Show the boundaries of the seven continents."
            on={prefs.outlines}
            press={() => toggle('outlines')}
          />
        </div>
      </dialog>
    </section>
  )
}
function Secondary({
  page,
  go,
  prefs,
  toggle,
}: Options & { page: Page; go: (p: Page) => void }) {
  if (page === 'Learn' || page === 'Discover') {
    const learn = page === 'Learn',
      Icon = learn ? BookOpen : Telescope
    return (
      <article className="intro">
        <Icon size={68} />
        <h1>{page}</h1>
        <p>
          {learn
            ? 'Soon you’ll explore the stories of Earth’s continents and oceans.'
            : 'Soon you’ll follow clues to find amazing places on the globe.'}
        </p>
      </article>
    )
  }
  return (
    <article className="settings">
      <div className="heading">
        <button
          aria-label="Back"
          onClick={() => go(page === 'About' ? 'Settings' : 'Explore')}
        >
          <ChevronLeft />
        </button>
        <h1>{page === 'About' ? 'About Little Atlas' : page}</h1>
      </div>
      {page === 'Settings' ? (
        <>
          {['Exploration', 'Accessibility'].map((section, i) => (
            <section key={section}>
              <h3>{section}</h3>
              {settings.slice(i ? 5 : 0, i ? 6 : 5).map(([key, label]) => (
                <Switch
                  key={key}
                  label={label}
                  detail={
                    key === 'reduced'
                      ? 'Stops momentum and automatic rotation.'
                      : undefined
                  }
                  on={!!prefs[key]}
                  press={() => toggle(key)}
                />
              ))}
            </section>
          ))}
          <h3>General</h3>
          <button className="row" onClick={() => go('About')}>
            <Info />
            <span>About Little Atlas</span>
            <ChevronRight />
          </button>
        </>
      ) : (
        <>
          <p>
            Little Atlas is a classroom globe for curious explorers. Turn Earth,
            zoom in and see how land and water fit together.
          </p>
          <h3>Our maps</h3>
          <p>
            Made with public-domain Natural Earth land shapes, Natural Earth II
            and cross-blended hypsometric relief at 1:50 million. Terrain colors
            and shadows are enhanced to help you see mountains and valleys.
          </p>
          <p>
            Continental boundaries are approximate. We follow the Urals, Ural
            River, Caspian Sea, Greater Caucasus and Turkish Straits, and the
            Suez and Panama canals.
          </p>
          <h3>Privacy</h3>
          <p>
            Preferences stay on this device. Little Atlas collects no personal
            information.
          </p>
        </>
      )}
    </article>
  )
}
function App() {
  const [page, go] = useState<Page>('Explore'),
    [saved, set] = useState(read)
  const [system, update] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => update(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  useEffect(() => save(saved), [saved])
  const prefs = { ...saved, reduced: saved.reduced ?? system }
  const toggle: Toggle = (k) => set({ ...saved, [k]: !prefs[k] })
  return (
    <>
      <main className={page === 'Explore' ? 'explore' : ''}>
        <header>
          <img width="58" alt="" src="./mark.svg" />
          <div>
            little atlas<span>.</span>
            <small>A whole world to discover.</small>
          </div>
          {page !== 'Settings' && page !== 'About' && (
            <button
              className="round"
              aria-label="Settings"
              onClick={() => go('Settings')}
            >
              <Settings />
            </button>
          )}
        </header>
        {page === 'Explore' ? (
          <>
            <Globe prefs={prefs} />
            <div className="hint">
              <Hand size={17} />
              <span className="desktop">
                Drag to explore　•　Scroll to zoom
              </span>
              <span className="mobile">Swipe to explore　•　Pinch to zoom</span>
            </div>
            <Panel
              {...{ prefs, toggle }}
              title="Planet Earth"
              description="Seven continents. Five oceans. One incredible planet."
            />
          </>
        ) : (
          <Secondary {...{ page, go, prefs, toggle }} />
        )}
      </main>
      <nav aria-label="Main">
        {tabs.map(([label, Icon]) => (
          <button
            key={label}
            aria-current={page === label ? 'page' : undefined}
            onClick={() => go(label)}
          >
            <Icon />
            {label}
          </button>
        ))}
      </nav>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)

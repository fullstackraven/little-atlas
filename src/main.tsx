import { UnitContext } from './atlas/Measure'
import { useViewport } from './viewport'
import { lessons } from './atlas/science'
import { inside } from './atlas/geology'
import { places } from './atlas/destinations'
import {
  overlays,
  overlayIds,
  effectiveOverlay,
  type Overlay,
} from './globe/overlays'
import { Discover } from './atlas/Discover'
import { Learn } from './atlas/Book'
import { voice } from './atlas/Reading'
import type { Trip } from './atlas/topics'
import { route, type Page } from './atlas/routes'
import { useLayoutEffect, useState, useEffect, useCallback } from 'react'
import { createRoot } from 'react-dom/client'
import {
  X,
  Earth,
  BookOpen,
  Telescope,
  Settings,
  ChevronLeft,
  ChevronRight,
  Hand,
  Check,
  Info,
} from 'lucide-react'
import { Globe } from './globe/Globe'
import { read, save, type Mode, type Preferences } from './preferences'
import './style.css'
import './atlas/book.css'
import { sources } from './atlas/knowledge'

const tabs = [
  ['Explore', Earth],
  ['Learn', BookOpen],
  ['Discover', Telescope],
] as const

type Toggle = (
  key: Exclude<keyof Preferences, 'units' | 'mode' | 'style' | 'overlay'>,
) => void
type Options = { prefs: Preferences; toggle: Toggle }
const settings = [
  ['speak', 'Speak geographic names'],
  ['compass', 'Show compass'],
  ['outlines', 'Continent Outlines'],
  ['auto', 'Automatic globe rotation'],
  ['reduced', 'Reduced motion'],
] as const

function Switch({
  label,
  on,
  press,
  detail,
}: {
  label: string
  on: boolean
  press: () => void
  detail?: string
}) {
  return (
    <button role="switch" aria-checked={on} className="row" onClick={press}>
      <span>
        {label}
        {detail && <small>{detail}</small>}
      </span>
      <i>{on && <Check size={14} />}</i>
    </button>
  )
}
const modes = [
  ['always', 'Always visible', 'Automatically display geographic names.'],
  [
    'tap',
    'Tap to reveal',
    'Tap countries in Countries style, or continents, oceans and poles in other styles.',
  ],
  ['off', 'Off', 'Explore Earth without geographic labels.'],
] as const
function Welcome() {
  return (
    <>
      <div className="hint">
        <Hand size={17} />
        <span className="desktop">Drag to explore　•　Scroll to zoom</span>
        <span className="mobile">Swipe to explore　•　Pinch to zoom</span>
      </div>
      <section className="panel summary">
        <div className="badge">
          <Earth />
        </div>
        <div>
          <strong>YOU’RE EXPLORING</strong>
          <h1>Planet Earth</h1>
        </div>
        <p>Seven continents. Five oceans. One incredible planet.</p>
      </section>
    </>
  )
}
function Secondary({
  page,
  enter,
  go,
  prefs,
  toggle,
  choose,
  units,
  overlay,
}: Options & {
  enter: (trip: Trip) => void
  overlay: (key: Overlay) => void
  units: (key: Preferences['units']) => void
  choose: (mode: Mode) => void
  page: Page
  go: (p: Page) => void
}) {
  return (
    <article className="settings">
      <div className="heading">
        <button
          aria-label="Back"
          onClick={() =>
            history.state?.parent !== undefined
              ? history.back()
              : go(page === 'About' ? 'Settings' : 'Explore')
          }
        >
          <ChevronLeft />
        </button>
        <h1>{page === 'About' ? 'About Little Atlas' : page}</h1>
      </div>
      {page === 'Settings' ? (
        <>
          <fieldset>
            <legend>Geographic labels</legend>
            {modes.map(([mode, title, hint]) => (
              <label key={mode} className="row">
                <span>
                  {title}
                  <small>{hint}</small>
                </span>
                <input
                  type="radio"
                  name="labels"
                  checked={prefs.mode === mode}
                  onChange={() => choose(mode)}
                />
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Measurement units</legend>
            {(['us', 'metric'] as const).map((key) => (
              <label className="row" key={key}>
                <span>
                  {key === 'us' ? 'US customary' : 'Metric'}
                  <small>
                    {key === 'us'
                      ? 'Feet, miles and Fahrenheit'
                      : 'Meters, kilometers and Celsius'}
                  </small>
                </span>
                <input
                  type="radio"
                  name="units"
                  checked={prefs.units === key}
                  onChange={() => units(key)}
                />
              </label>
            ))}
          </fieldset>
          {['Exploration', 'Accessibility'].map((section, i) => (
            <section key={section}>
              <h3>{section}</h3>
              {settings.slice(i ? 4 : 0, i ? 5 : 4).map(([key, label]) => (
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
          <fieldset>
            <legend>Educational overlays</legend>
            {overlayIds.map((key) => (
              <label key={key} className="row">
                <span>{overlays[key]}</span>
                <input
                  type="radio"
                  name="overlay"
                  checked={prefs.overlay === key}
                  onChange={() => overlay(key)}
                />
              </label>
            ))}
            <button className="row" onClick={() => enter(inside)}>
              <Earth />
              <span>Earth’s Interior</span>
              <ChevronRight />
            </button>
            {lessons.map((l) => (
              <button key={l.id} className="row" onClick={() => enter(l.trip)}>
                <Earth />
                <span>{l.title}</span>
                <ChevronRight />
              </button>
            ))}
          </fieldset>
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
            Lakes and rivers use Natural Earth data at 1:10 million. Rivers
            appear wider so you can follow their paths. Lake Eyre’s pale blue
            shows where water sometimes collects.
          </p>
          <p>
            Continental boundaries are approximate. We follow the Urals, Ural
            River, Caspian Sea, Greater Caucasus and Turkish Straits, and the
            Suez and Panama canals.
          </p>
          <p>
            Countries follows Natural Earth’s map of who governs each area. Some
            borders are disputed. Clay and Geometric Earth exaggerate heights
            using NOAA elevation data.
          </p>
          <p>
            Earth After Dark uses NASA Earth Observatory’s 2016 Black Marble
            lights. A bright place doesn't always mean more people live there.
          </p>
          <h3>Geographic names</h3>
          <p>
            An AI-generated voice reads the continent, ocean and pole names. You
            can turn it off in Settings.
          </p>
          <h3>Educational sources</h3>
          <p>
            Country names and reading use local English voices when available.
            Regional flags may represent a governing country. Some places have
            no capital.
          </p>
          {Object.entries(sources).map(([title, url]) => (
            <p key={title}>
              <a href={url} rel="noreferrer" target="_blank">
                {title}
              </a>
            </p>
          ))}
          <details>
            <summary>Photography credits</summary>
            <p>
              From Wikimedia Commons. Photos are resized and converted to WebP.
              Framing varies by screen. Each adaptation keeps its original
              license.
            </p>
            {places.map((place) => (
              <div key={place.id}>
                <h4>{place.name}</h4>
                {place.gallery.map((photo) => (
                  <p key={photo.file} style={{ overflowWrap: 'anywhere' }}>
                    <a target="_blank" rel="noreferrer" href={photo.source}>
                      {photo.title}
                    </a>{' '}
                    · {photo.location} · {photo.credit} ·{' '}
                    <a href={photo.licenseUrl} target="_blank" rel="noreferrer">
                      {photo.license}
                    </a>
                  </p>
                ))}
              </div>
            ))}
          </details>
          <details>
            <summary>Destination references</summary>
            {places.map((place) => (
              <p key={place.id}>
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={
                    place.sources[0].startsWith('https://')
                      ? place.sources[0]
                      : sources.Antarctica
                  }
                >
                  {place.name}
                </a>
              </p>
            ))}
          </details>
          <p>
            Country data adapted from World Countries by Mohammed Le Doze and
            contributors.{' '}
            <a href="./metadata-license.txt">Open Database License</a>. Flag
            artwork by Panayiotis Lipiridis and contributors.{' '}
            <a href="./flags-license.txt">MIT license</a>.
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
  const [{ page, id }, show] = useState(() => route(location.hash))
  const [previous, travel] = useState<Trip>()
  const [model, showModel] = useState<Trip>()
  const trip = model ?? previous
  const go = (next: Page, slug?: string) => {
    const path = '#' + next + (slug ? '/' + slug : '')
    if (path === location.hash) return
    history.replaceState({ ...history.state, y: scrollY }, '')
    history.pushState({ parent: location.hash }, '', path)
    show(route(path))
  }
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual'
    const change = () => show(route(location.hash))
    window.addEventListener('popstate', change)
    return () => window.removeEventListener('popstate', change)
  }, [])
  useLayoutEffect(() => {
    voice.stop()
    document.title = (page === 'Explore' ? '' : page + ' · ') + 'Little Atlas'
    if (id)
      document
        .querySelector<HTMLElement>('.reader h1')
        ?.focus({ preventScroll: true })
    window.scrollTo(0, history.state?.y ?? 0)
  }, [page, id])
  function open(slug?: string) {
    if (!slug && history.state?.parent === '#' + page) history.back()
    else go(page, slug)
  }
  function visit(destination: Trip) {
    const special = destination.interior || destination.mode
    showModel(special ? destination : undefined)
    if (!special) travel({ ...destination })
    setIntro(false)
    go('Explore')
  }
  const [saved, set] = useState(read)
  const [intro, setIntro] = useState(true)
  const navigate = useCallback((reset: boolean) => {
    setIntro(reset)
    if (reset) travel(undefined)
  }, [])
  const explore = page === 'Explore'
  useViewport(explore, page + id)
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
  const prefs = {
    ...saved,
    auto: !model && saved.auto,
    outlines: !model && saved.outlines,
    overlay: effectiveOverlay(saved.overlay, trip),
    style: trip?.style ?? saved.style,
    compass: trip?.compass ?? saved.compass,
    reduced: saved.reduced ?? system,
  }
  const toggle: Toggle = (k) => {
    if (k === 'compass' && trip?.compass) travel(undefined)
    set({ ...saved, [k]: !saved[k] })
  }
  return (
    <UnitContext.Provider value={saved.units}>
      <main
        className={
          explore
            ? 'explore'
            : page === 'Learn' || page === 'Discover'
              ? 'book'
              : ''
        }
        data-reduced={prefs.reduced}
      >
        <Globe
          discover={(slug) => go('Discover', slug)}
          exit={() => showModel(undefined)}
          trip={trip}
          prefs={prefs}
          active={explore}
          navigate={navigate}
          choose={(style) => {
            travel(undefined)
            set((previous) => ({ ...previous, style }))
          }}
        />
        {explore && trip && !model && (
          <button className="travel" onClick={() => travel(undefined)}>
            <X size={18} /> {trip.overlay ? 'End guide' : 'End visit'}
          </button>
        )}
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
        {explore ? (
          <div className="invitation" aria-hidden={!intro || !!model}>
            <Welcome />
          </div>
        ) : page === 'Learn' ? (
          <Learn key={id} {...{ id, open, visit }} />
        ) : page === 'Discover' ? (
          <Discover key={id} {...{ id, open, visit }} />
        ) : (
          <Secondary
            {...{ page, go, toggle }}
            enter={visit}
            prefs={{ ...saved, reduced: prefs.reduced }}
            overlay={(key) => {
              showModel(undefined)
              travel(undefined)
              set({ ...saved, overlay: key })
            }}
            units={(units) => set({ ...saved, units })}
            choose={(mode) => set({ ...saved, mode })}
          />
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
    </UnitContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)

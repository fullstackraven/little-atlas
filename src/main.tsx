import { Launch } from './Welcome'
import { isTemporary } from './atlas/context'
import { CompassSettings } from './atlas/LiveCompass'
import {
  activateCompass,
  compassStatus,
  restoreCompass,
  subscribeHeading,
} from './atlas/heading'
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
import { voice, Listen } from './atlas/Reading'
import type { Trip } from './atlas/topics'
import { bookVisit, route, type Page } from './atlas/routes'
import {
  lazy,
  Suspense,
  useLayoutEffect,
  useState,
  useEffect,
  useCallback,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  X,
  Earth,
  BookOpen,
  Telescope,
  Sparkles,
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

const sourceLinks = new Map(Object.entries(sources))
const Planetcraft = lazy(() => import('./craft/Planetcraft'))
const tabs = [
  ['Explore', Earth],
  ['Learn', BookOpen],
  ['Discover', Telescope],
] as const

type Toggle = (
  key: Exclude<
    keyof Preferences,
    'liveCompass' | 'speed' | 'units' | 'mode' | 'style' | 'overlay'
  >,
) => void
type Options = { prefs: Preferences; toggle: Toggle }
const settings = [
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
        <p>7 continents. 5 oceans. 1 amazing planet.</p>
      </section>
    </>
  )
}
function CompassAccess({
  retry,
  preferred,
}: {
  retry: () => void
  preferred: boolean | null
}) {
  const [status, show] = useState(compassStatus)
  const [checking, check] = useState(
    preferred === true || location.hash === '#Settings/compass',
  )
  useEffect(() => {
    if (!checking) return
    // A single sample checks availability without tracking turns in Settings.
    return subscribeHeading(({ status }) => {
      show(status)
      if (status !== 'waiting') check(false)
    })
  }, [checking])
  const detail = {
    waiting: checking ? 'Finding north…' : 'Check for a live compass signal.',
    required: 'Orientation permission required.',
    denied:
      'Access denied. Your browser may require a change in device settings.',
    unsupported: 'Live compass is not supported here.',
    unavailable:
      'No compass signal. Check device support and browser permissions.',
    unreliable: 'Weak signal. Hold your device flat, away from metal.',
    live: 'Live signal detected.',
  }[status]
  return (
    <div className="row" id="compass-access">
      <span>
        Compass Access<small role="status">{detail}</small>
      </span>
      {status !== 'unsupported' && status !== 'live' && !checking && (
        <button
          className="listen"
          onClick={() => {
            retry()
            check(true)
          }}
        >
          {status === 'required'
            ? 'Allow'
            : status === 'waiting'
              ? 'Check'
              : 'Retry'}
        </button>
      )}
    </div>
  )
}

function Secondary({
  page,
  enter,
  retry,
  go,
  prefs,
  toggle,
  choose,
  units,
  speed,
  overlay,
}: Options & {
  retry: () => void
  enter: (trip: Trip) => void
  overlay: (key: Overlay) => void
  speed: (value: Preferences['speed']) => void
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
          <fieldset>
            <legend>Narration</legend>
            <Switch
              label="Narration"
              on={prefs.narration}
              press={() => toggle('narration')}
            />
            <Switch
              label="Speak tapped features"
              on={prefs.speak}
              press={() => toggle('speak')}
            />
            <label className="row">
              <span>Narration speed</span>
              <select
                value={prefs.speed}
                onChange={(e) => speed(e.target.value as Preferences['speed'])}
              >
                <option value="slow">Slow</option>
                <option value="normal">Normal</option>
                <option value="fast">Fast</option>
              </select>
            </label>
            <Listen id="preview" />
          </fieldset>
          {['Exploration', 'Accessibility'].map((section, i) => (
            <section key={section}>
              <h3>{section}</h3>
              {settings.slice(i ? 3 : 0, i ? 4 : 3).map(([key, label]) => (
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
              {i === 0 && (
                <CompassAccess preferred={prefs.liveCompass} retry={retry} />
              )}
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
          <p>
            Little Atlas uses simplified illustrations and models to help young
            explorers understand our world. Sizes, distances and motion may be
            adjusted for clarity.
          </p>
          <details>
            <summary>Photography &amp; Illustrations</summary>
            <h4>Our Planet Earth</h4>
            <p>
              <a
                href="https://images.nasa.gov/details/iss022e062672"
                target="_blank"
                rel="noreferrer"
              >
                Endeavour above Earth’s horizon
              </a>{' '}
              · NASA, Expedition 22 crew
            </p>
            <p>
              <a
                href="https://images.nasa.gov/details/as17-148-22727"
                target="_blank"
                rel="noreferrer"
              >
                The Blue Marble
              </a>{' '}
              · NASA, Apollo 17 crew, 1972
            </p>
            <p>
              Educational use under the{' '}
              <a
                href="https://www.nasa.gov/nasa-brand-center/images-and-media/"
                target="_blank"
                rel="noreferrer"
              >
                NASA imagery guidelines
              </a>
              . NASA does not endorse Little Atlas.
            </p>
            <h4>Illustrations</h4>
            <p>
              Little Atlas created the lesson diagrams, postcards and Solar
              System illustrations. Locator globes use Natural Earth maps.
            </p>
            <h4>Landscapes and places</h4>
            <p>
              Photos from Wikimedia Commons are resized and converted to WebP.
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
                    {photo.licenseUrl ? (
                      <a
                        href={photo.licenseUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {photo.license}
                      </a>
                    ) : (
                      photo.license
                    )}
                  </p>
                ))}
              </div>
            ))}
          </details>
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
          <h3>Narration</h3>
          <p>
            Little Atlas uses one AI-generated voice, Heart from Kokoro. Choose
            your speed or turn narration off in Settings. Play a reading online
            first to save its audio on this device.
          </p>
          <h3>Educational sources</h3>
          <p>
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
                {place.sources.slice(1).map((url) => (
                  <span key={url}>
                    {' '}
                    ·{' '}
                    {url.startsWith('https://') ? (
                      <a href={url} target="_blank" rel="noreferrer">
                        {new URL(url).hostname.replace(/^www\./, '')}
                      </a>
                    ) : (
                      <a
                        href={sourceLinks.get(url)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {url}
                      </a>
                    )}
                  </span>
                ))}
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
function AppProviders({
  units,
  settings,
  children,
}: {
  units: Preferences['units']
  settings: () => void
  children: React.ReactNode
}) {
  return (
    <UnitContext.Provider value={units}>
      <CompassSettings.Provider value={settings}>
        {children}
      </CompassSettings.Provider>
    </UnitContext.Provider>
  )
}
function App() {
  const [{ page, id }, show] = useState(() => route(location.hash))
  const [craft, setCraft] = useState(!!history.state?.craft)
  function createPlanet() {
    voice.stop()
    history.pushState({ ...history.state, craft: true, y: scrollY }, '')
    setCraft(true)
  }
  const [previous, travel] = useState<Trip>()
  const [model, showModel] = useState<Trip>()
  const trip = model ?? previous
  // The previous history entry holds the book route and reading position.
  // Keep the visit flag local so Forward or a reload cannot revive a model.
  const [returnToBook, setReturnToBook] = useState(false)
  const go = (next: Page, slug?: string, visiting = false) => {
    const path = '#' + next + (slug ? '/' + slug : '')
    if (path === location.hash) return
    history.replaceState({ ...history.state, y: scrollY }, '')
    history.pushState({ parent: location.hash }, '', path)
    setReturnToBook(bookVisit(page, visiting))
    show(route(path))
  }
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual'
    const change = () => {
      setCraft(!!history.state?.craft)
      show(route(location.hash))
    }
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
    if (page === 'Settings' && id === 'compass')
      document
        .getElementById('compass-access')
        ?.scrollIntoView({ block: 'center' })
  }, [page, id])
  const [saved, set] = useState(read)
  useLayoutEffect(() => restoreCompass(saved.liveCompass), [saved.liveCompass])
  function access(retry = false) {
    void activateCompass(retry).then((value) => {
      if (value !== undefined)
        set((old) =>
          old.liveCompass === value ? old : { ...old, liveCompass: value },
        )
    })
  }
  function open(slug?: string) {
    if (page === 'Learn' && slug === 'directions') access()
    if (!slug && history.state?.parent === '#' + page) history.back()
    else go(page, slug)
  }
  function visit(destination: Trip) {
    if (destination.compass) access()
    const special = isTemporary(destination)
    showModel(special ? destination : undefined)
    if (!special) travel({ ...destination })
    setIntro(false)
    go('Explore', undefined, true)
  }
  function exitVisit() {
    voice.stop()
    if (returnToBook) {
      history.back()
      return
    }
    if (model) showModel(undefined)
    else travel(undefined)
  }
  const [intro, setIntro] = useState(true)
  const navigate = useCallback((reset: boolean) => {
    setIntro(reset)
    if (reset) travel(undefined)
  }, [])
  const explore = page === 'Explore'
  useLayoutEffect(() => {
    if (!explore) {
      setReturnToBook(false)
      showModel(undefined)
      travel(undefined)
    }
  }, [explore])
  useViewport(explore || craft, page + id)
  const [system, update] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => update(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  useLayoutEffect(() => voice.configure(saved), [saved])
  useEffect(() => {
    const stop = () => voice.stop()
    const visibility = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', stop)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', stop)
      voice.dispose()
    }
  }, [])
  useEffect(() => save(saved), [saved])
  const prefs = {
    ...saved,
    mode: trip?.context ? ('always' as const) : saved.mode,
    auto: !model && saved.auto,
    outlines: !model && saved.outlines,
    overlay: effectiveOverlay(saved.overlay, trip),
    style: trip?.style ?? saved.style,
    compass: !trip?.compass && saved.compass,
    reduced: saved.reduced ?? system,
  }
  const toggle: Toggle = (k) => {
    set({ ...saved, [k]: !saved[k] })
  }
  return (
    <AppProviders
      units={saved.units}
      settings={() => go('Settings', 'compass')}
    >
      <main
        inert={craft}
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
          exit={exitVisit}
          switchGuide={showModel}
          trip={trip}
          prefs={prefs}
          active={explore}
          paused={craft}
          navigate={navigate}
          choose={(style) => {
            travel(undefined)
            set((previous) => ({ ...previous, style }))
          }}
        />
        {explore && (trip || returnToBook) && !model && (
          <button className="travel" onClick={exitVisit}>
            <X size={18} /> {trip?.overlay ? 'End guide' : 'End visit'}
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
          <Learn craft={createPlanet} {...{ id, open, visit }} />
        ) : page === 'Discover' ? (
          <Discover
            {...{ id, open, visit }}
            rows={saved.discoverRows}
            setRows={(discoverRows) => set({ ...saved, discoverRows })}
          />
        ) : (
          <Secondary
            {...{ page, go, toggle }}
            enter={visit}
            retry={() => access(true)}
            prefs={{ ...saved, reduced: prefs.reduced }}
            overlay={(key) => {
              showModel(undefined)
              travel(undefined)
              set({ ...saved, overlay: key })
            }}
            speed={(speed) => set({ ...saved, speed })}
            units={(units) => set({ ...saved, units })}
            choose={(mode) => set({ ...saved, mode })}
          />
        )}
      </main>
      {!craft && (
        <div className="dock">
          <nav aria-label="Main">
            {tabs.map(([label, Icon]) => (
              <button
                key={label}
                aria-current={page === label ? 'page' : undefined}
                onClick={() => {
                  if (label === page && explore) {
                    voice.stop()
                    setReturnToBook(false)
                    showModel(undefined)
                    travel(undefined)
                  } else go(label)
                }}
              >
                <Icon />
                {label}
              </button>
            ))}
          </nav>
          <button
            className="craft-launch"
            title="Planetcraft"
            aria-label="Planetcraft"
            onClick={createPlanet}
          >
            <Sparkles size={31} />
          </button>
        </div>
      )}
      {craft && (
        <Suspense
          fallback={
            <button className="round" onClick={() => history.back()}>
              <X />
            </button>
          }
        >
          <Planetcraft
            reduced={prefs.reduced}
            hideWelcome={saved.hideCraftWelcome}
            toggleWelcome={() => toggle('hideCraftWelcome')}
          />
        </Suspense>
      )}
    </AppProviders>
  )
}
createRoot(document.getElementById('root')!).render(
  <Launch>
    <App />
  </Launch>,
)

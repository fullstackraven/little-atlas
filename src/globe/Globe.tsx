import { humanCategory } from '../atlas/human'
import { LiveCompass } from '../atlas/LiveCompass'
import { geography, modelId } from '../narration/ids'
import { Cutaway, unfold } from './Cutaway'
import {
  ExhibitPanel,
  ExhibitLabels,
  useExhibit,
  type Exhibit,
} from '../atlas/Exhibit'
import { lazy } from 'react'
import { YearClock } from './year'
import { YearPanel } from '../atlas/YearPanel'
const YearScene = lazy(() => import('./YearScene'))
const ScienceScene = lazy(() => import('./ScienceScene'))
import { opening, probe, exposed, toggleLayer, type Sample } from './section'
import { LayerPanel } from '../atlas/LayerPanel'
import { layers } from '../atlas/geology'
import { Arrival } from '../atlas/Arrival'
import { Guide } from '../atlas/Guide'
import {
  hemispheres,
  includesEntry,
  markerHits,
  markersFor,
} from '../atlas/context'
import { categories, places, type Destination } from '../atlas/destinations'
import { overlayIds } from './overlays'
import { Appearance, polygons } from './appearance'
import { StylePicker } from './StylePicker'
import type { StyleId } from './styles'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import {
  RepeatWrapping,
  BufferGeometry,
  RedFormat,
  RGFormat,
  LinearFilter,
  Matrix3,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
} from 'three'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import { controls, northAngle } from './controls'
import { visible, coordinates, position } from './math'
import { labels, countryLabels } from './labels'
import { fragmentShader, vertexShader } from './paint'
import type { Preferences } from '../preferences'

import { cameraDepth } from './zoom'
import { AtlasLoader } from './AtlasLoader'
import { frame } from './framing'
import { featureAt, groupFor, selections } from './countries'

import { select, type Revealed } from './regions'
import { Info } from 'lucide-react'
import { InfoCard, voice as narrator } from '../atlas/Reading'
import { entryFor, world, type Entry } from '../atlas/knowledge'
import { Vector3, type Group } from 'three'

let regions: DataView | undefined
fetch(import.meta.env.BASE_URL + 'regions.bin')
  .then(async (response) => {
    if (response.ok) regions = new DataView(await response.arrayBuffer())
  })
  .catch(() => {
    /* Globe navigation still works if the dataset cannot be loaded. */
  })

import type { Trip } from '../atlas/topics'
const tag = (name: string, lat: number, lon: number) => ({
  name,
  point: position(lat, lon),
})
const belt = tag('Equator', 0, -16)
const guideLabels = {
  none: [],
  equator: [belt],
  northSouth: [belt, tag('North', 32, -12), tag('South', -32, -12)],
  eastWest: [
    tag('East', 0, 35),
    tag('West', 0, -35),
    tag('Prime Meridian', 20, 0),
    tag('180°', 20, 180),
  ],
  grid: [belt, tag('Prime Meridian', 35, 0)],
  axis: [tag('North Pole', 90, 0), tag('South Pole', -90, 0)],
}
const destinations = places.map((p) => position(p.lat, p.lon))
const noChoices: Destination[] = []
const emptySelection: Revealed = new Map()
function guidesFor(prefs: Preferences, trip?: Trip) {
  const guides = guideLabels[prefs.overlay]
  if (trip?.hemisphere === undefined) return guides
  const h = hemispheres[trip.hemisphere]
  return guides.filter(
    (g) =>
      !['North', 'South', 'East', 'West'].includes(g.name) ||
      h.title.startsWith(g.name),
  )
}
type Props = {
  switchGuide: (trip: Trip) => void
  discover: (slug: string) => void
  exit: () => void
  trip?: Trip
  prefs: Preferences
  active: boolean
  paused?: boolean
  navigate: (reset: boolean) => void
  choose: (id: StyleId) => void
}
type Engine = Omit<Props, 'switchGuide' | 'choose' | 'exit' | 'discover'> & {
  year?: YearClock
  yearLabels: RefObject<HTMLDivElement | null>
  exhibit: Exhibit
  sample?: Sample
  pickLayer: (sample: Sample) => void
  selectedCategories: readonly string[]
  discoveryCard: boolean
  arrive: (place: Destination | Entry) => void
  contextHit?: (x: number, y: number, p?: Vector3) => (() => void) | undefined
  failed: (previous: StyleId) => void
  selectedPoint?: Vector3
  selected?: number
  revealed: Revealed
  tap: (point: Vector3) => void
  host: RefObject<HTMLDivElement | null>
  input: RefObject<ReturnType<typeof controls> | null>
  status: (s: string) => void
}
function Earth({
  year,
  yearLabels,
  exhibit,
  trip,
  sample,
  pickLayer,
  discoveryCard,
  selectedCategories,
  arrive,
  contextHit,
  failed,
  prefs,
  host,
  input,
  status,
  active,
  navigate,
  tap,
  selected,
  selectedPoint,
  revealed,
}: Engine) {
  const { camera, gl, invalidate } = useThree()
  const size = useThree((state) => state.size)
  const framing = useMemo(() => {
    const style = getComputedStyle(document.documentElement)
    return frame(
      size.width,
      size.height,
      parseFloat(style.getPropertyValue('--top')) || 0,
      parseFloat(style.getPropertyValue('--safe')) || 0,
    )
  }, [size])
  useLayoutEffect(() => {
    const scene = host.current?.parentElement
    if (!scene || !trip?.compass) return
    scene.style.setProperty('--compass-x', framing.x + 'px')
    scene.style.setProperty('--compass-y', -framing.y + 'px')
    scene.style.setProperty('--compass-size', framing.r * 1.56 + 'px')
  }, [host, framing, trip])
  const lift = useRef(0)
  const cutaway = useRef<Group>(null)
  const progress = useRef(0)
  // Changing the guide must not recreate controls or lose the saved camera.
  const navigateRef = useRef(navigate)
  const session = useRef(exhibit)
  const guideHit = useRef(contextHit)
  const tapRef = useRef(tap)
  useLayoutEffect(() => {
    session.current = exhibit
    guideHit.current = contextHit
    navigateRef.current = navigate
    tapRef.current = (point) => {
      if (trip?.compass || trip?.year) return
      if (!trip?.interior) return tap(point)
      const mesh = earth.current!
      const eye = new Vector3(0, 0, 1).applyQuaternion(
        mesh.quaternion.clone().invert(),
      )
      const hit = probe(point, eye, opening * progress.current)
      if (hit) pickLayer(hit)
    }
  }, [tap, trip, pickLayer, navigate, exhibit, contextHit])
  const earth = useRef<Mesh<BufferGeometry, ShaderMaterial>>(null)
  const [base, relief, edges, water, detail] = useLoader(
    AtlasLoader,
    ['earth.webp', 'relief.webp', 'edges.png', 'water.webp', 'detail.jpg'].map(
      (s) => import.meta.env.BASE_URL + s,
    ),
    (loader) => {
      const memory = (navigator as Navigator & { deviceMemory?: number })
        .deviceMemory
      const width =
        memory && memory <= 4
          ? 4096
          : matchMedia('(pointer: coarse)').matches
            ? 6144
            : 8192
      loader.limit = Math.min(width, gl.capabilities.maxTextureSize)
    },
  )
  // Upload only the channels sampled by the shader. Three caps image size
  // to MAX_TEXTURE_SIZE on smaller WebGL 2 devices.
  edges.format = RedFormat
  // ImageBitmap ignores WebGL unpack flip. Use top-origin UVs for both paths.
  water.flipY = detail.flipY = false
  water.format = RGFormat
  detail.format = RedFormat
  detail.generateMipmaps = false
  detail.minFilter = LinearFilter
  for (const texture of [base, relief, edges, water, detail])
    texture.wrapS = RepeatWrapping
  const geometry = useMemo(
    () => new SphereGeometry(1, 256, 160).rotateY(-Math.PI / 2),
    [],
  )
  const appearance = useMemo(() => new Appearance(geometry), [geometry])
  const failure = useRef(failed)
  useLayoutEffect(() => {
    failure.current = failed
  }, [failed])
  useEffect(() => () => appearance.dispose(), [appearance])
  useEffect(() => {
    void appearance.switchTo(prefs.style, invalidate, (id) =>
      failure.current(id),
    )
  }, [appearance, prefs.style, invalidate])
  const uniforms = useMemo(
    () => ({
      baseMap: { value: base },
      relief: { value: relief },
      edges: { value: edges },
      hydro: { value: water },
      fine: { value: detail },
      magnification: { value: 1 },
      kind: { value: 0 },
      oldKind: { value: 0 },
      blend: { value: 1 },
      atlas: { value: base },
      oldAtlas: { value: base },
      plateMap: { value: base },
      plateFocus: { value: 0 },
      boundaries: { value: 0 },
      cut: { value: 0 },
      sectionFrame: { value: new Matrix3() },
      diagram: { value: 0 },
      hemisphereSign: { value: 0 },
      outlines: { value: 0 },
    }),
    [base, relief, edges, water, detail],
  )
  useEffect(() => {
    const el = host.current!,
      canvas = gl.domElement
    const engine = controls(
      el,
      earth.current!,
      camera,
      invalidate,
      (reset) => navigateRef.current(reset),
      (p) => tapRef.current(p),
      (x, y, p) => {
        if (guideHit.current) return guideHit.current(x, y, p)
        const s = session.current
        const i = s.hit.current?.(x, y, p)
        if (i !== undefined) return () => session.current.choose(i)
      },
      () => session.current.selected !== undefined,
    )
    input.current = engine
    const ready = () => {
      status('')
      invalidate()
    }
    const lost = (event: Event) => {
      event.preventDefault()
      status('Restoring the globe…')
    }
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', ready)
    ready()
    return () => {
      engine.dispose()
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', ready)
    }
  }, [camera, gl, host, input, invalidate, status])
  useEffect(
    () => invalidate(),
    [
      prefs,
      active,
      selectedCategories,
      selected,
      selectedPoint,
      revealed,
      invalidate,
      exhibit,
    ],
  )
  useEffect(() => {
    const controls = input.current
    if (!controls) return
    const place = trip?.destination ?? trip?.focus
    controls.visit(trip, place ? () => arrive(place) : undefined)
    return () => controls.cancelVisit()
  }, [trip, input, arrive])
  const guides = guidesFor(prefs, trip)
  const destination = useMemo(
    () => (trip?.name ? position(trip.lat, trip.lon) : null),
    [trip],
  )
  const order = useMemo(() => {
    if (trip?.context) {
      const context = trip.context
      const ids = world.flatMap((e, i) =>
        includesEntry(context, e) ? [i] : [],
      )
      return ids.sort((a, b) => Number(b === selected) - Number(a === selected))
    }
    const priority = [...revealed.keys()].reverse()
    if (selected !== undefined && !revealed.has(selected))
      priority.unshift(selected)
    const entries = prefs.style === 'countries' ? countryLabels : labels
    return prefs.mode === 'always'
      ? [
          ...priority,
          ...[...entries.keys()].filter((i) => !priority.includes(i)),
        ]
      : priority
  }, [revealed, prefs.style, prefs.mode, selected, trip])
  useFrame(({ size }, delta) => {
    const mesh = earth.current,
      el = host.current
    if (!active || !mesh || !el || !input.current) return
    const dt = Math.min(delta, 0.045),
      reduced = !!prefs.reduced
    const zoom = input.current.step(dt, reduced, prefs.auto)
    // Leave the marker above the portrait sheet throughout the visit.
    const side =
      size.width >= 960 || (size.height <= 540 && size.width > size.height)
    const target =
      (trip?.destination || discoveryCard) && !side
        ? Math.max(0, size.height * (discoveryCard ? 0.23 : 0.2) - framing.y)
        : 0
    const diff = target - lift.current
    if (reduced || Math.abs(diff) < 0.1) lift.current = target
    else {
      lift.current += diff * (1 - Math.exp(-dt * 10))
      invalidate()
    }
    const layout = { ...framing, y: framing.y + lift.current }
    if (year && !(size.height <= 540 && size.width > size.height)) {
      // Reserve the timeline's extra height without sizing the canvas to it.
      const extra = Math.max(0, Math.min(size.height * 0.42, 340) - 145)
      layout.r = Math.max(
        82,
        Math.min(
          layout.r,
          size.height / 2 - 94 - Math.min(size.height * 0.42, 340) / 2,
        ),
      )
      layout.y += extra / 2
    }
    const radius = layout.r * zoom * (trip?.mode === 'field' ? 0.29 : 1)
    mesh.position.set(
      layout.x - (trip?.mode === 'field' ? layout.r * 0.19 : 0),
      layout.y,
      0,
    )
    if (year || trip?.mode === 'solar' || trip?.mode === 'volcano') {
      const view = input.current.solar
      view.frame(layout.x, layout.y, layout.r)
      mesh.position.x += view.offset.x * layout.r
      mesh.position.y += view.offset.y * layout.r
    }
    mesh.scale.setScalar(radius)
    mesh.updateMatrixWorld()
    if (appearance.update(mesh, dt, reduced)) invalidate()
    mesh.material.uniforms.hemisphereSign.value =
      trip?.hemisphere === undefined ? 0 : hemispheres[trip.hemisphere].sign
    mesh.material.uniforms.diagram.value = overlayIds.indexOf(prefs.overlay)
    mesh.material.uniforms.magnification.value = zoom
    mesh.material.uniforms.outlines.value = +prefs.outlines
    const compass = el.parentElement!.querySelector<HTMLElement>('.dial')
    if (compass) {
      const angle = northAngle(mesh.quaternion)
      compass.style.transform = 'rotate(' + (angle ?? 0) + 'rad)'
      compass.style.visibility = angle === null ? 'hidden' : ''
      compass.parentElement!.toggleAttribute('disabled', angle === null)
    }
    mesh.visible = true
    mesh.material.uniforms.boundaries.value = 0
    if (trip?.mode !== 'plates') mesh.material.uniforms.plateMap.value = base
    mesh.material.uniforms.plateFocus.value = 0
    if (year || trip?.mode || trip?.compass) {
      mesh.material.uniforms.cut.value = 0
      progress.current = 0
      return
    }
    const section = cutaway.current
    if (section) {
      progress.current = reduced ? 1 : Math.min(1, progress.current + dt / 0.72)
      if (progress.current < 1) invalidate()
      const angle = opening * progress.current
      mesh.material.uniforms.cut.value = Math.tan(angle)
      unfold(section, angle, sample?.index ?? -1)
      const label = el.querySelector<HTMLElement>('.rock-label')
      if (label && sample) {
        const eye = new Vector3(0, 0, 1).applyQuaternion(
          mesh.quaternion.clone().invert(),
        )
        const p = mesh.localToWorld(sample.point.clone())
        label.hidden =
          !exposed(sample, eye, angle) ||
          Math.abs(p.x) > size.width / 2 ||
          Math.abs(p.y) > size.height / 2
        // Shift only the text near the screen edge. Keep the dot on the rock.
        const limit = size.width / 2 - 64
        const center = Math.max(-limit, Math.min(limit, p.x))
        label.style.setProperty('--dot', p.x - center + 'px')
        label.style.transform = 'translate(' + center + 'px,' + -p.y + 'px)'
      }
      return
    }
    progress.current = 0
    mesh.material.uniforms.cut.value = 0
    const more = el.parentElement!.querySelector<HTMLElement>('.more')
    let hasInfo = false
    if (prefs.mode === 'off') return
    const occupied: number[][] = []
    const pin = el.parentElement!.querySelector<HTMLElement>('.pin')
    const projected = new Vector3()
    const project = (node: HTMLElement, point: Vector3) => {
      const local = projected.copy(point).applyQuaternion(mesh.quaternion)
      if (local.z < 0.04) {
        node.hidden = true
        return
      }
      const r = radius * appearance.distance(point, mesh)
      const x = layout.x + local.x * r,
        y = -layout.y - local.y * r
      node.hidden =
        Math.abs(x) > size.width / 2 || Math.abs(y) > size.height / 2
      if (!node.hidden) {
        node.style.transform = 'translate(' + x + 'px,' + y + 'px)'
        return { x, y }
      }
    }
    if (trip?.context === 'discovery') {
      el.querySelectorAll<HTMLElement>('.discovery-dot').forEach((node) =>
        project(node, destinations[Number(node.dataset.index)]),
      )
      return
    }
    if (pin && destination) {
      const center = project(pin, destination)
      if (center) occupied.push([center.x, center.y - 21, 94])
    }
    const guideNodes = el.querySelectorAll<HTMLElement>('.guide-label')
    guideNodes.forEach((node, i) => {
      const { point } = guides[i]
      const local = point.clone().applyQuaternion(mesh.quaternion)
      if (local.z < 0.27) {
        node.hidden = true
        return
      }
      const r = radius * appearance.distance(point, mesh)
      const x = layout.x + local.x * r,
        y = -layout.y - local.y * r
      node.hidden =
        Math.abs(x) > size.width / 2 - 48 ||
        Math.abs(y) > size.height / 2 - 24 ||
        occupied.some(([a, b]) => Math.abs(x - a) < 105 && Math.abs(y - b) < 42)
      if (!node.hidden) {
        node.style.transform = 'translate(' + x + 'px,' + y + 'px)'
        occupied.push([x, y, 48])
      }
    })
    const font = Math.max(10, Math.min(16, 10 + radius * 0.012))
    const nodes = el.querySelectorAll<HTMLElement>('.place')
    // Newest selection gets first choice of space. Hidden anchors stay selected.
    const automatic = prefs.mode === 'always'
    const political = prefs.style === 'countries'
    if (political !== appearance.political) {
      // A requested map may still be loading over a sculpted globe.
      nodes.forEach((node) => {
        node.hidden = true
      })
      return
    }
    const entries = political ? countryLabels : labels
    // Catalog is ordered by estimated land area. Use a fixed pool of DOM
    // nodes, even at regional zoom when every island is a candidate.
    const limit = political
      ? Math.min(entries.length, Math.floor(16 * zoom ** 1.65))
      : entries.length
    let used = 0
    for (const i of order) {
      if (i >= limit && i !== selected && !revealed.has(i)) break
      const node = nodes[used]
      if (!node) break
      const { point: anchor, name, text, width } = entries[i]
      const chosen = i === selected
      const point =
        chosen && selectedPoint ? selectedPoint : (revealed.get(i) ?? anchor)
      const p = point.clone().applyQuaternion(mesh.quaternion)
      const surfaceRadius = radius * appearance.distance(point, mesh)
      const px = layout.x + p.x * surfaceRadius,
        py = -layout.y - p.y * surfaceRadius
      if (political && p.z <= (automatic && !chosen ? 0.4 : 0)) continue
      const labelFont = political
        ? Math.min(font, (size.width - 16) / (2 * width))
        : font
      const halfWidth = political ? width * labelFont + 5 : font * 3.5
      const limitX = size.width / 2 - halfWidth
      const limitY = size.height / 2 - font * 1.4
      const x = Math.max(-limitX, Math.min(limitX, px))
      let y = Math.max(-limitY, Math.min(limitY, py))
      if (
        chosen &&
        occupied.some(
          ([a, b, w]) =>
            Math.abs(x - a) < w + halfWidth && Math.abs(y - b) < font * 2.8,
        )
      ) {
        y = Math.min(limitY, y + font * 3.4)
      }
      const behindRail =
        automatic &&
        !chosen &&
        political &&
        x + halfWidth > size.width / 2 - 85 &&
        y < size.height * -0.5 + 350
      const show =
        !behindRail &&
        (political ||
          visible(point, mesh, camera, automatic && !chosen ? 0.4 : 0)) &&
        Math.abs(px) < (automatic && !chosen ? limitX : size.width / 2) &&
        Math.abs(py) < (automatic && !chosen ? limitY : size.height / 2) &&
        (chosen ||
          !occupied.some(
            ([a, b, w]) =>
              Math.abs(x - a) < halfWidth + w && Math.abs(y - b) < font * 2.8,
          ))
      if (show) {
        if (more && selected === i) {
          hasInfo = true
          const offset = x + halfWidth + 50 < size.width / 2 ? 1 : -1
          const outside =
            Math.abs(x + offset * (halfWidth + 24)) > size.width / 2 - 24
          const bx = outside ? x : x + offset * (halfWidth + 24)
          const by = outside ? y + (y < 0 ? 48 : -48) : y
          more.style.transform = 'translate(' + bx + 'px,' + by + 'px)'
          occupied.push([bx, by, 24])
        }
        used++
        node.hidden = false
        if (node.textContent !== text) node.textContent = text
        if (trip?.context) {
          node.dataset.index = String(i)
          if (trip.context === 'land')
            node.dataset.surface =
              world[i].category === 'Ocean' ? 'Water' : 'Land'
          else delete node.dataset.surface
        }
        node.classList.toggle('ocean', !political && name.includes('Ocean'))
        occupied.push([x, y, halfWidth])
        node.style.fontSize = labelFont + 'px'
        node.style.transform =
          'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px)'
      }
    }
    if (more) more.hidden = !hasInfo
    for (; used < nodes.length; used++) nodes[used].hidden = true
  }, -1)
  return (
    <>
      <mesh ref={earth} geometry={geometry}>
        {(trip?.interior || trip?.mode === 'volcano') && (
          <Cutaway
            key={trip.mode ?? 'inside'}
            group={cutaway}
            selected={sample?.index ?? -1}
          />
        )}
        {prefs.overlay === 'axis' && (
          <mesh>
            <cylinderGeometry args={[0.008, 0.008, 2.39, 12]} />
            <meshBasicMaterial color="#ffcd6b" />
          </mesh>
        )}
        <shaderMaterial {...{ uniforms, fragmentShader, vertexShader }} />
      </mesh>
      {year && (
        <Suspense fallback={null}>
          <YearScene
            clock={year}
            earth={earth}
            labels={yearLabels}
            active={active}
            reduced={!!prefs.reduced}
            base={base}
            geometry={geometry}
          />
        </Suspense>
      )}
      {exhibit.mode && (
        <Suspense fallback={null}>
          <ScienceScene key={exhibit.mode} earth={earth} state={exhibit} />
        </Suspense>
      )}
    </>
  )
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <p className="status">
        We couldn’t load Earth. Check your connection and try a browser with
        WebGL 2 enabled.
      </p>
    ) : (
      this.props.children
    )
  }
}
function View({
  discover,
  switchGuide,
  exit,
  trip,
  prefs,
  active,
  paused,
  navigate,
  choose,
}: Props) {
  const host = useRef<HTMLDivElement>(null),
    input = useRef<ReturnType<typeof controls> | null>(null)
  const [problem, report] = useState(false)
  useEffect(() => {
    if (problem) {
      const timeout = setTimeout(() => report(false), 3500)
      return () => clearTimeout(timeout)
    }
  }, [problem])
  function failed(previous: StyleId) {
    choose(previous)
    report(true)
  }
  const [message, status] = useState('Loading Earth…')
  const [banks, update] = useState(selections)
  const group = groupFor(prefs.style)
  const revealed = banks[group]
  useEffect(() => {
    input.current?.cancelTap()
  }, [group])
  const [card, open] = useState<Entry | Destination>()
  const [sample, setSample] = useState<Sample>()
  const [collapsed, setCollapsed] = useState(false)
  const modelCard = { collapsed, setCollapsed }
  const exhibit = useExhibit(trip?.mode, active, prefs, exit, modelCard)
  const inside = !!trip?.interior
  const year = useMemo(() => (trip?.year ? new YearClock() : undefined), [trip])
  const yearLabels = useRef<HTMLDivElement>(null)
  const guided = !!year || inside || !!trip?.mode || !!trip?.compass
  const context = trip?.context
  const [selectedCategories, setSelectedCategories] =
    useState<readonly string[]>(categories)
  const filteredMarkers = useMemo(
    () => markersFor(selectedCategories),
    [selectedCategories],
  )
  const [nearby, setNearby] = useState(noChoices)
  const [started, begin] = useState(false)
  function pickLayer(next: Sample) {
    setCollapsed(false)
    if (collapsed && sample?.index === next.index) return
    setSample((previous) => toggleLayer(previous, next))
  }
  useEffect(() => {
    if (!sample || !inside || !active) return
    if (prefs.speak && prefs.mode !== 'off')
      void narrator.identify(modelId('layer', sample.index))
    return () => narrator.stop()
  }, [active, inside, sample, prefs.speak, prefs.mode])
  const onNavigate = useCallback(
    (reset: boolean) => {
      if (reset) narrator.stop()
      if (context === 'discovery' && !reset) {
        // Leave any arrival mounted so its reading and camera framing survive.
        setCollapsed(true)
        setNearby(noChoices)
        return
      }
      open(undefined)
      if (context) {
        if (context === 'discovery') setCollapsed(false)
        begin(true)
        setNearby(noChoices)
        return
      }
      if (guided) {
        if (exhibit.mode === 'volcano') exhibit.setArrived(true)
        setCollapsed(!reset)
        if (reset) exhibit.choose()
        if (reset) setSample(undefined)
        return
      }
      navigate(reset)
    },
    [navigate, guided, exhibit, context],
  )
  const arrive = useCallback((place: Destination | Entry) => {
    begin(true)
    setNearby(noChoices)
    narrator.stop()
    open(place)
  }, [])
  useLayoutEffect(() => {
    narrator.stop()
    open(undefined)
    setSample(undefined)
    setCollapsed(false)
    setSelectedCategories(categories)
    begin(false)
    setNearby(noChoices)
    input.current?.cancelTap()
    input.current?.cancelVisit()
  }, [active, trip])
  const [focus, mark] = useState<{
    group: string
    id: number
    point: Vector3
  }>()
  const selected =
    focus?.group === group &&
    (prefs.mode === 'always' || revealed.has(focus.id))
      ? focus.id
      : undefined
  useEffect(() => {
    if (prefs.mode === 'off') {
      update(selections())
      mark(undefined)
    }
  }, [active, prefs.mode])
  function chooseFeature(entry: Entry) {
    arrive(entry)
    if (prefs.speak) void narrator.identify(geography(entry.id))
  }
  function selectMarker(place: Destination) {
    setCollapsed(false)
    input.current?.focusMarker(place)
    arrive(place)
  }
  function contextHit(x: number, y: number, point?: Vector3) {
    const surface = host.current
    if (!surface || !context || context === 'halves') return
    const rect = surface.getBoundingClientRect()
    const px = rect.left + rect.width / 2 + x,
      py = rect.top + rect.height / 2 - y
    // Read projected bounds only on a classified tap. Gestures stay on
    // the shared surface, including when they start directly on a dot.
    if (context === 'discovery') {
      const points = Array.from(
        surface.querySelectorAll<HTMLElement>('.discovery-dot'),
      ).flatMap((node) => {
        if (node.hidden) return []
        const box = node.getBoundingClientRect()
        return [
          {
            index: Number(node.dataset.index),
            x: box.left + box.width / 2,
            y: box.top + box.height / 2,
          },
        ]
      })
      const hits = markerHits(points, px, py)
      if (hits.length === 1) return () => selectMarker(hits[0])
      if (hits.length)
        return () => {
          narrator.stop()
          open(undefined)
          setCollapsed(false)
          setNearby(hits)
        }
      return
    }
    for (const node of surface.querySelectorAll<HTMLElement>(
      '.place:not([hidden])',
    )) {
      const box = node.getBoundingClientRect()
      if (
        px >= box.left &&
        px <= box.right &&
        py >= box.top &&
        py <= box.bottom
      ) {
        const entry = world[Number(node.dataset.index)]
        return () => chooseFeature(entry)
      }
    }
    if (!point) return
    const { lat, lon } = coordinates(point)
    const i = featureAt(prefs.style, regions, polygons, lat, lon)
    if (i !== undefined && includesEntry(context, world[i]))
      return () => chooseFeature(world[i])
  }
  function tap(point: Vector3) {
    open(undefined)
    if (!active || prefs.mode === 'off') return
    const { lat, lon } = coordinates(point)
    const id = featureAt(prefs.style, regions, polygons, lat, lon)
    if (id === undefined) return
    const country = group === 'countries' ? countryLabels[id] : undefined
    const { next, announce } = select(
      revealed,
      id,
      !country && id >= 12 ? labels[id].point : point.normalize(),
      prefs,
      country?.name,
    )
    mark({ group, id, point: point.normalize() })
    if (prefs.mode === 'tap') update({ ...banks, [group]: next })
    if (announce)
      void narrator.identify(geography(entryFor(group === 'countries', id).id))
    else narrator.stop()
  }
  useEffect(() => {
    exhibit.aim.current = (lat, lon, zoom) => input.current?.aim(lat, lon, zoom)
  }, [exhibit.aim])
  const send = (key: string) => input.current?.command(key, true)
  return (
    <div className="scene" inert={!active} aria-hidden={!active}>
      <div
        ref={host}
        onPointerUp={() => {
          if (active && prefs.speak && prefs.mode !== 'off') narrator.prepare()
        }}
        className="surface"
        tabIndex={0}
        role="application"
        aria-label={
          year
            ? 'Earth and Sun. Swipe or use arrow keys to rotate the view. Pinch or use plus and minus to zoom.'
            : trip?.compass
              ? 'Compass over Earth. Drag or use arrows to turn Earth independently. Pinch or use plus and minus to zoom.'
              : trip?.mode === 'solar'
                ? 'Solar system. Drag to rotate. Pinch or scroll to zoom. Drag with two fingers or Shift to pan. Tap a world or its name. Home resets the view.'
                : trip?.mode === 'volcano'
                  ? 'Volcano cutaway. Drag to rotate, pinch or scroll to zoom, drag with two fingers or Shift to pan. Tap a part or use Find a feature. Home resets the view.'
                  : trip?.mode
                    ? 'Interactive model. Drag or use arrows to rotate, pinch or use plus and minus to zoom. Tap a feature or use the selector. Home resets the view.'
                    : inside
                      ? 'Earth’s Interior. Tap a cut face to learn about a layer. Rotate with the arrow keys, zoom with plus and minus, or press Home to reset.'
                      : 'Interactive Earth. Tap to identify a place when labels are enabled. Drag or use arrow keys to rotate. Pinch, scroll or press plus and minus to zoom. Home resets the view.'
        }
      >
        <Canvas
          orthographic
          camera={{
            position: [0, 0, cameraDepth],
            near: 1,
            far: cameraDepth * 2,
          }}
          gl={{ antialias: true, alpha: true }}
          frameloop="demand"
          dpr={[1, 1.75]}
        >
          <Suspense fallback={null}>
            <Earth
              {...{
                trip,
                year,
                yearLabels,
                exhibit,
                sample,
                pickLayer,
                prefs: card ? { ...prefs, auto: false } : prefs,
                selectedCategories,
                discoveryCard: context === 'discovery' && !!card,
                arrive,
                host,
                input,
                status,
                active: active && !paused,
                navigate: onNavigate,
                tap,
                contextHit: context ? contextHit : undefined,
                selected: context
                  ? trip.focus
                    ? world.indexOf(trip.focus)
                    : undefined
                  : selected,
                selectedPoint:
                  !context && prefs.mode === 'always' && selected !== undefined
                    ? focus?.point
                    : undefined,
                revealed: context ? emptySelection : revealed,
                failed,
              }}
            />
          </Suspense>
        </Canvas>
        {year && (
          <div className="year-labels" ref={yearLabels}>
            <span hidden>North Pole</span>
            <span hidden>South Pole</span>
            <span hidden>23.4°</span>
          </div>
        )}
        {exhibit.mode && <ExhibitLabels state={exhibit} />}
        {inside && sample && prefs.mode !== 'off' && (
          <span hidden className="pin rock-label">
            {layers[sample.index].name}
          </span>
        )}
        {active &&
          context === 'discovery' &&
          filteredMarkers.map(({ place: p, index }) => (
            <button
              key={p.id}
              type="button"
              hidden
              data-index={index}
              className="discovery-dot"
              data-human={p.category === humanCategory}
              aria-label={p.name + ', ' + p.category}
              aria-pressed={card === p}
              onClick={(e) => {
                if (e.detail === 0) selectMarker(p)
              }}
            />
          ))}
        {!guided &&
          context !== 'discovery' &&
          context !== 'halves' &&
          prefs.mode !== 'off' &&
          Array.from(
            { length: prefs.style === 'countries' ? 42 : labels.length },
            (_, i) =>
              context ? (
                <button
                  hidden
                  key={i}
                  className="place"
                  onClick={(e) => {
                    if (e.detail === 0)
                      chooseFeature(
                        world[Number(e.currentTarget.dataset.index)],
                      )
                  }}
                />
              ) : (
                <span hidden key={i} className="place" />
              ),
          )}
        {prefs.mode !== 'off' &&
          guidesFor(prefs, trip).map(({ name }) => (
            <span className="guide-label" key={name} hidden>
              {name}
            </span>
          ))}
        {message && (
          <p role="status" className="status">
            {message}
          </p>
        )}
      </div>
      {trip?.name &&
        prefs.mode !== 'off' &&
        (trip.destination ? (
          <button
            hidden
            className="pin"
            aria-label={'Show photos of ' + trip.name}
            onClick={() => {
              input.current?.cancelVisit()
              arrive(trip.destination!)
            }}
          >
            {trip.name}
          </button>
        ) : (
          <span hidden className="pin">
            {trip.name}
          </span>
        ))}
      {active && trip?.context && (
        <Guide
          trip={trip}
          exit={exit}
          change={switchGuide}
          started={started}
          nearby={nearby}
          card={modelCard}
          selectedCategories={selectedCategories}
          reading={!!card && !collapsed}
          filter={(next) => {
            input.current?.cancelTap()
            setNearby(noChoices)
            setSelectedCategories(next)
            if (card && !next.includes(card.category)) {
              input.current?.cancelVisit()
              narrator.stop()
              open(undefined)
              setCollapsed(false)
            }
          }}
          choose={selectMarker}
        />
      )}
      {active && year && (
        <YearPanel
          clock={year}
          reduced={!!prefs.reduced}
          exit={exit}
          card={modelCard}
        />
      )}
      {active && exhibit.mode && (
        <ExhibitPanel state={exhibit} discover={discover} />
      )}
      {active && !message && trip?.compass && (
        <LiveCompass model={{ card: modelCard, exit }} />
      )}
      {active && inside && (
        <LayerPanel
          card={modelCard}
          sample={sample}
          select={pickLayer}
          close={() => setSample(undefined)}
          exit={exit}
        />
      )}
      {active &&
        !guided &&
        !context &&
        !card &&
        selected !== undefined &&
        prefs.mode !== 'off' && (
          <button
            hidden
            className="more"
            aria-label={
              'Learn about ' + entryFor(group === 'countries', selected).name
            }
            onClick={() => {
              narrator.stop()
              open(entryFor(group === 'countries', selected))
            }}
          >
            <Info />
          </button>
        )}
      {active &&
        card &&
        ('gallery' in card ? (
          <Arrival
            key={card.id}
            collapsed={context === 'discovery' && collapsed}
            place={card}
            exit={trip?.destination ? exit : undefined}
            close={() => {
              if (context === 'discovery') input.current?.cancelVisit()
              open(undefined)
            }}
          />
        ) : (
          <InfoCard entry={card} close={() => open(undefined)} />
        ))}
      <div className="rail">
        {!guided && !context && (
          <StylePicker value={prefs.style} choose={choose} />
        )}
        {problem && (
          <p role="status" className="style-error">
            Couldn't load that style. Please try again.
          </p>
        )}
        {prefs.compass &&
          !year &&
          trip?.mode !== 'solar' &&
          trip?.mode !== 'volcano' && (
            <button
              className="north round"
              aria-label="Face north"
              onClick={() => send('north')}
            >
              <span className="dial">
                N
                <svg viewBox="0 0 24 38">
                  <path fill="#ff866a" d="M12 0 3 22 12 17 21 22Z" />
                  <path fill="white" d="M12 38 3 22 12 17 21 22Z" />
                </svg>
              </span>
            </button>
          )}
        <button
          className="round"
          aria-label="Reset globe"
          title="Reset globe"
          onClick={() => send('Home')}
        >
          <RotateCcw size={21} />
        </button>
        <div className="tools">
          <div>
            <button aria-label="Zoom in" onClick={() => send('+')}>
              <Plus />
            </button>
            <button aria-label="Zoom out" onClick={() => send('-')}>
              <Minus />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
// Renderer creation is asynchronous in Fiber, outside React's error boundary.
function supportsWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}
const supported = supportsWebGL()

export function Globe(props: Props) {
  if (!supported && !props.active) return null
  if (!supported)
    return (
      <p className="status" role="status">
        This device can’t draw the 3D globe. Try a browser with WebGL 2 enabled.
      </p>
    )
  return (
    <Boundary>
      <View {...props} />
    </Boundary>
  )
}

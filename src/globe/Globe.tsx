import { Appearance } from './appearance'
import { StylePicker } from './StylePicker'
import type { StyleId } from './styles'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import {
  Component,
  Suspense,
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
  Mesh,
  ShaderMaterial,
  SphereGeometry,
} from 'three'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import { controls, northAngle } from './controls'
import { visible, coordinates } from './math'
import { labels } from './labels'
import { fragmentShader, vertexShader } from './paint'
import type { Preferences } from '../preferences'

import { cameraDepth } from './zoom'
import { AtlasLoader } from './AtlasLoader'
import { frame } from './framing'
import { identify, select, type Revealed } from './regions'
import { Narrator } from './speech'
import type { Vector3 } from 'three'

let regions: DataView | undefined
fetch(import.meta.env.BASE_URL + 'regions.bin')
  .then(async (response) => {
    if (response.ok) regions = new DataView(await response.arrayBuffer())
  })
  .catch(() => {
    /* Globe navigation still works if the dataset cannot be loaded. */
  })

type Props = {
  prefs: Preferences
  active: boolean
  navigate: (reset: boolean) => void
  choose: (id: StyleId) => void
}
type Engine = Omit<Props, 'choose'> & {
  failed: (previous: StyleId) => void
  revealed: Revealed
  tap: (point: Vector3) => void
  host: RefObject<HTMLDivElement | null>
  input: RefObject<ReturnType<typeof controls> | null>
  status: (s: string) => void
}
function Earth({
  failed,
  prefs,
  host,
  input,
  status,
  active,
  navigate,
  tap,
  revealed,
}: Engine) {
  const { camera, gl, invalidate } = useThree()
  const size = useThree((state) => state.size)
  const layout = useMemo(() => {
    const style = getComputedStyle(document.documentElement)
    return frame(
      size.width,
      size.height,
      parseFloat(style.getPropertyValue('--top')) || 0,
      parseFloat(style.getPropertyValue('--safe')) || 0,
    )
  }, [size])
  const tapRef = useRef(tap)
  useLayoutEffect(() => {
    tapRef.current = tap
  }, [tap])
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
      navigate,
      (p) => tapRef.current(p),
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
  }, [camera, gl, host, input, invalidate, status, navigate])
  useEffect(() => invalidate(), [prefs, active, revealed, invalidate])
  useFrame(({ size }, delta) => {
    const mesh = earth.current,
      el = host.current
    if (!active || !mesh || !el || !input.current) return
    const dt = Math.min(delta, 0.045),
      reduced = !!prefs.reduced
    const zoom = input.current.step(dt, reduced, prefs.auto)
    const radius = layout.r * zoom
    mesh.position.set(layout.x, layout.y, 0)
    mesh.scale.setScalar(radius)
    mesh.updateMatrixWorld()
    if (appearance.update(mesh, dt, reduced)) invalidate()
    mesh.material.uniforms.magnification.value = zoom
    mesh.material.uniforms.outlines.value = +prefs.outlines
    const compass = el.parentElement!.querySelector<HTMLElement>('.dial')
    if (compass) {
      const angle = northAngle(mesh.quaternion)
      compass.style.transform = 'rotate(' + (angle ?? 0) + 'rad)'
      compass.style.visibility = angle === null ? 'hidden' : 'visible'
      compass.parentElement!.toggleAttribute('disabled', angle === null)
    }
    if (prefs.mode === 'off') return
    const occupied: number[][] = []
    const font = Math.max(10, Math.min(16, 10 + radius * 0.012))
    const nodes = el.querySelectorAll<HTMLElement>('.place')
    // Newest selection gets first choice of space. Hidden anchors stay selected.
    const automatic = prefs.mode === 'always'
    const order = automatic ? labels.keys() : [...revealed.keys()].reverse()
    if (!automatic)
      nodes.forEach((node, id) => {
        if (!revealed.has(id)) node.hidden = true
      })
    for (const i of order) {
      const node = nodes[i]
      if (!node) continue
      const { point: anchor, name } = labels[i]
      const point = prefs.mode === 'always' ? anchor : revealed.get(i)
      if (!point) continue
      const p = point.clone().applyQuaternion(mesh.quaternion)
      const surfaceRadius = radius * appearance.distance(point, mesh)
      const px = layout.x + p.x * surfaceRadius,
        py = -layout.y - p.y * surfaceRadius
      const limitX = size.width / 2 - font * (name.includes(' ') ? 3 : 4)
      const limitY = size.height / 2 - font * 1.4
      const x = Math.max(-limitX, Math.min(limitX, px))
      const y = Math.max(-limitY, Math.min(limitY, py))
      const show =
        visible(point, mesh, camera, automatic ? 0.4 : 0) &&
        Math.abs(px) < (automatic ? limitX : size.width / 2) &&
        Math.abs(py) < (automatic ? limitY : size.height / 2) &&
        !occupied.some(
          ([a, b]) =>
            Math.abs(x - a) < font * 7 && Math.abs(y - b) < font * 2.8,
        )
      node.hidden = !show
      if (show) {
        occupied.push([x, y])
        node.style.fontSize = font + 'px'
        node.style.transform =
          'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px)'
      }
    }
  })
  return (
    <mesh ref={earth} geometry={geometry}>
      <shaderMaterial {...{ uniforms, fragmentShader, vertexShader }} />
    </mesh>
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
function View({ prefs, active, navigate, choose }: Props) {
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
  const [revealed, setRevealed] = useState<Revealed>(() => new Map())
  const last = useRef(revealed)
  const [narrator] = useState(() => new Narrator())
  useEffect(() => () => narrator.dispose(), [narrator])
  useEffect(() => {
    if (!active || !prefs.speak || prefs.mode === 'off') narrator.stop()
    if (!active) input.current?.cancelTap()
    if (prefs.mode === 'off' && last.current.size) {
      last.current = new Map()
      setRevealed(last.current)
    }
  }, [active, prefs.mode, prefs.speak, narrator])
  function tap(point: Vector3) {
    if (!active || !regions || prefs.mode === 'off') return
    const { lat, lon } = coordinates(point)
    const id = identify(regions, lat, lon)
    const { next, announce } = select(
      last.current,
      id,
      id >= 12 ? labels[id].point : point,
      prefs,
    )
    if (prefs.mode === 'tap') {
      last.current = next
      setRevealed(next)
    }
    if (announce) void narrator.play(id, announce, import.meta.env.BASE_URL)
    else narrator.stop()
  }
  const send = (key: string) => input.current?.command(key)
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
        aria-label="Interactive Earth. Tap to identify a place when labels are enabled. Drag or use arrow keys to rotate. Pinch, scroll or press plus and minus to zoom. Home resets the view."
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
                prefs,
                host,
                input,
                status,
                active,
                navigate,
                tap,
                revealed,
                failed,
              }}
            />
          </Suspense>
        </Canvas>
        {prefs.mode !== 'off' &&
          labels.map(({ name }) => (
            <span
              hidden
              key={name}
              className={'place ' + (name.includes('Ocean') ? 'ocean' : '')}
            >
              {name.replace(' ', '\n')}
            </span>
          ))}
        {message && (
          <p role="status" className="status">
            {message}
          </p>
        )}
      </div>
      <div className="rail">
        <StylePicker value={prefs.style} choose={choose} />
        {problem && (
          <p role="status" className="style-error">
            Couldn't load that style. Please try again.
          </p>
        )}
        {prefs.compass && (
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

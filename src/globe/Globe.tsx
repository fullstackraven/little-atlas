import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { Mesh, ShaderMaterial, SphereGeometry, TextureLoader } from 'three'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import { controls, northAngle } from './controls'
import { visible } from './math'
import { labels } from './labels'
import { fragmentShader, vertexShader } from './paint'
import type { Preferences } from '../preferences'

type Props = { prefs: Preferences }
type Engine = Props & {
  host: RefObject<HTMLDivElement | null>
  input: RefObject<ReturnType<typeof controls> | null>
  status: (s: string) => void
}
function Earth({ prefs, host, input, status }: Engine) {
  const { camera, gl, invalidate } = useThree()
  const earth = useRef<Mesh<SphereGeometry, ShaderMaterial>>(null)
  const [base, relief, edges] = useLoader(
    TextureLoader,
    ['earth.webp', 'relief.webp', 'edges.png'].map(
      (s) => import.meta.env.BASE_URL + s,
    ),
  )
  const geometry = useMemo(
    () => new SphereGeometry(1, 128, 80).rotateY(-Math.PI / 2),
    [],
  )
  const uniforms = useMemo(
    () => ({
      baseMap: { value: base },
      relief: { value: relief },
      edges: { value: edges },
      amount: { value: 0 },
      outlines: { value: 0 },
    }),
    [base, relief, edges],
  )
  useEffect(() => {
    const el = host.current!,
      canvas = gl.domElement
    const engine = controls(el, earth.current!, camera, invalidate)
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
  useEffect(() => invalidate(), [prefs, invalidate])
  useFrame(({ size }, delta) => {
    const mesh = earth.current,
      el = host.current
    if (!mesh || !el || !input.current) return
    const dt = Math.min(delta, 0.045),
      reduced = !!prefs.reduced
    const zoom = input.current.step(dt, reduced, prefs.auto)
    const radius = Math.min(size.width, size.height) * 0.465 * zoom
    mesh.scale.setScalar(radius)
    mesh.updateMatrixWorld()
    const a = mesh.material.uniforms.amount,
      diff = Number(prefs.terrain) - a.value
    if (Math.abs(diff) < 0.002 || reduced) a.value = Number(prefs.terrain)
    else {
      a.value += diff * (1 - Math.exp(-10 * dt))
      invalidate()
    }
    mesh.material.uniforms.outlines.value = +prefs.outlines
    const compass = el.parentElement!.querySelector<HTMLElement>('.dial')
    if (compass) {
      const angle = northAngle(mesh.quaternion)
      compass.style.transform = 'rotate(' + (angle ?? 0) + 'rad)'
      compass.style.visibility = angle === null ? 'hidden' : 'visible'
      compass.parentElement!.toggleAttribute('disabled', angle === null)
    }
    if (!prefs.labels) return
    const occupied: number[][] = []
    const font = Math.max(10, Math.min(16, 10 + radius * 0.012))
    el.querySelectorAll<HTMLElement>('.place').forEach((node, i) => {
      const { point, name } = labels[i],
        p = point.clone().applyQuaternion(mesh.quaternion)
      const x = p.x * radius,
        y = -p.y * radius
      const w = font * (name.includes(' ') ? 3 : 4)
      const show =
        visible(point, mesh, camera, 0.4) &&
        Math.abs(x) + w < size.width / 2 &&
        Math.abs(y) + font * 1.4 < size.height / 2 &&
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
    })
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
function View({ prefs }: Props) {
  const host = useRef<HTMLDivElement>(null),
    input = useRef<ReturnType<typeof controls> | null>(null)
  const [message, status] = useState('Loading Earth…')
  const send = (key: string) => input.current?.command(key)
  return (
    <div className="scene">
      <div
        ref={host}
        className="surface"
        tabIndex={0}
        role="application"
        aria-label="Interactive Earth. Drag or use arrow keys to rotate. Pinch, scroll or press plus and minus to zoom. Home resets the view."
      >
        <Canvas
          orthographic
          camera={{ position: [0, 0, 3000], near: 1, far: 6000 }}
          gl={{ antialias: true, alpha: true }}
          frameloop="demand"
          dpr={[1, 1.75]}
        >
          <Suspense fallback={null}>
            <Earth {...{ prefs, host, input, status }} />
          </Suspense>
        </Canvas>
        {prefs.labels &&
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
      <div className="tools">
        <div>
          <button aria-label="Zoom in" onClick={() => send('+')}>
            <Plus />
          </button>
          <button aria-label="Zoom out" onClick={() => send('-')}>
            <Minus />
          </button>
        </div>
        <button
          aria-label="Reset globe"
          title="Reset globe"
          onClick={() => send('Home')}
        >
          <RotateCcw size={20} />
        </button>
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

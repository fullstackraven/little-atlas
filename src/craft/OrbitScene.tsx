import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  useMemo,
  useEffect,
  useLayoutEffect,
  useRef,
  type RefObject,
} from 'react'
import {
  Group,
  Mesh,
  Vector3,
  Vector2,
  Quaternion,
  type LineSegments,
  type LineBasicMaterial,
} from 'three'
import { Body, OrbitPaths } from '../globe/Solar'
import { controls } from '../globe/controls'
import { tags } from '../globe/ScienceScene'
import { orbit, paths } from '../globe/scienceMath'
import { cameraDepth } from '../globe/zoom'
import { ease } from '../globe/journey'
import { models } from '../atlas/science'
import { visibleWorlds, pickWorld, type Tag } from '../globe/solarView'
import { orbitMeshes } from './orbitMesh'
import type { World } from './storage'

export type View = {
  rotation: Quaternion
  offset: Vector2
  zoom: number
  time: number
  count: number
}
type Props = {
  planets: World[]
  reduced: boolean
  paused: boolean
  guide: RefObject<HTMLDivElement | null>
  labels: RefObject<HTMLDivElement | null>
  memory: View
  from?: string
  minimize: () => void
  visit: (planet: World) => void
}
// Keep the editor's indexed relief and colors. Only the spherical ocean is
// shared. No editor, undo buffers, cutaway shells or brush shaders in orbit.
function Surface({
  world,
  model,
}: {
  world: World
  model: ReturnType<typeof orbitMeshes>
}) {
  const geometry = useMemo(() => model.land(world), [world, model])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors />
      </mesh>
      <mesh geometry={model.water}>
        <meshStandardMaterial color={world.colors[4]} roughness={0.38} />
      </mesh>
    </group>
  )
}
function Orrery({
  planets,
  paused,
  reduced,
  guide,
  labels,
  memory,
  from,
  minimize,
  visit,
}: Props) {
  const { gl, camera, invalidate, size } = useThree()
  const model = useMemo(orbitMeshes, [])
  useEffect(() => () => model.water.dispose(), [model])

  const root = useRef<Group>(null),
    pivot = useRef<Mesh>(null)
  const input = useRef<ReturnType<typeof controls>>(null)
  const pick = useRef<(x: number, y: number) => number | undefined>(
    () => undefined,
  )
  const flight = useRef({
    id: from,
    focus: from && !reduced ? 1 : 0,
    approaching: false,
  })
  useEffect(() => {
    if (paused) {
      input.current?.cancelTap()
      flight.current.approaching = false
    }
    invalidate()
  }, [paused, invalidate])
  const onVisit = useRef(visit)
  const layout = useRef({ x: 0, y: 0, span: 1 })
  useLayoutEffect(() => {
    onVisit.current = visit
  }, [visit])
  useLayoutEffect(() => {
    const el = guide.current!
    function measure() {
      layout.current = {
        x: el.offsetLeft + el.offsetWidth / 2 - size.width / 2,
        y: size.height / 2 - el.offsetTop - el.offsetHeight / 2,
        span: Math.max(1, Math.min(el.offsetWidth, el.offsetHeight)),
      }
      invalidate()
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    measure()
    return () => observer.disconnect()
  }, [guide, size.width, size.height, invalidate])
  useEffect(() => {
    const el = gl.domElement
    el.tabIndex = 0
    el.setAttribute(
      'aria-label',
      'My solar system. Drag to turn, pinch or scroll to zoom. Choose a planet or use Manage worlds.',
    )
    const engine = controls(
      el,
      pivot.current!,
      camera,
      invalidate,
      () => {
        flight.current.approaching = false
        minimize()
      },
      () => {},
      (x, y) => {
        const i = pick.current(x, y)
        const planet = i && planets[i - 1]
        if (!planet) return
        return () => {
          if (flight.current.approaching) return
          flight.current = { id: planet.id, focus: 0, approaching: true }
          invalidate()
        }
      },
    )
    if (memory.count !== planets.length) {
      memory.zoom = 1
      memory.offset.set(0, 0)
      memory.count = planets.length
    }
    engine.resumeSolar(
      models.solar,
      memory.rotation,
      memory.zoom,
      memory.offset,
    )
    const restore = () => invalidate()
    el.addEventListener('webglcontextrestored', restore)
    input.current = engine
    return () => {
      el.removeEventListener('webglcontextrestored', restore)
      engine.dispose()
      input.current = null
    }
  }, [gl, camera, invalidate, planets, memory, minimize])
  useFrame((_, delta) => {
    const scene = root.current,
      center = pivot.current,
      engine = input.current
    if (
      !scene ||
      !center ||
      !engine ||
      document.hidden ||
      gl.getContext().isContextLost()
    )
      return
    const { x, y, span } = layout.current
    const dt = Math.min(0.055, delta)
    const f = flight.current
    const base = (span * 0.445) / ((paths[planets.length] || 0.18) + 0.065)
    const view = engine.solar
    view.frame(x, y, span * 0.445)
    memory.zoom = engine.step(dt, reduced, false)
    memory.rotation.copy(center.quaternion)
    memory.offset.copy(view.offset)
    const unit = base * memory.zoom
    center.position.set(
      x + view.offset.x * view.radius,
      y + view.offset.y * view.radius,
      0,
    )
    if (!paused && !reduced && !f.approaching)
      memory.time += Math.min(delta, 0.25) * 0.48
    if (!paused && (!reduced || f.approaching || f.focus > 0)) invalidate()
    f.focus = reduced
      ? Number(f.approaching)
      : Math.min(1, Math.max(0, f.focus + (f.approaching ? 1 : -1) * dt * 2.1))
    const focus = ease(f.focus)
    const lines = scene.children[0] as LineSegments
    lines.position.copy(center.position)
    lines.quaternion.copy(center.quaternion)
    lines.scale.setScalar(unit)
    lines.visible = planets.length > 0 && focus < 1
    ;(lines.material as LineBasicMaterial).opacity = 0.32 * (1 - focus)
    const spots = []
    const destination = new Vector3(x, y, 0)
    for (let i = 0; i <= planets.length; i++) {
      const body = scene.children[i + 1]
      const chosen = i > 0 && planets[i - 1].id === f.id
      const radius = i === 0 ? 0.119 : planets.length === 1 ? 0.072 : 0.048
      const r =
        unit * radius * (1 - focus) + (chosen ? span * 0.435 * focus : 0)
      body.visible = r > 0.1
      body.position
        .copy(orbit(i, memory.time))
        .applyQuaternion(center.quaternion)
        .multiplyScalar(unit)
        .add(center.position)
      if (chosen) body.position.lerp(destination, focus)
      body.scale.setScalar(r)
      body.quaternion.copy(center.quaternion)
      body.rotateY((memory.time * 0.105) / 0.48)
      spots.push({ i, p: body.position, r })
    }
    const visible = visibleWorlds(spots)
    const names: Tag[] = []
    const show = tags({ labels, mode: 'solar', selected: undefined })
    if (focus < 0.15)
      for (const { i, p, r } of visible) {
        if (!i) continue
        const half = Math.min(
          59,
          Math.max(20, planets[i - 1].name.length * 4 + 9),
        )
        const dy = (r + 16) * (p.y > y ? 1 : -1)
        for (const [dx, off] of [
          [0, dy],
          [0, -dy],
          [half + r + 5, 0],
          [-half - r - 5, 0],
          [0, dy * 2],
          [0, -dy * 2],
        ]) {
          const pos = new Vector3(p.x + dx, p.y + off, 0)
          const limit = size.width / 2 - half - 4
          if (Math.abs(p.x) > size.width / 2 + r) continue
          pos.x = Math.max(-limit, Math.min(limit, pos.x))
          if (
            names.some(
              (a) =>
                Math.abs(a.x - pos.x) < half + a.half &&
                Math.abs(a.y - pos.y) < 24,
            ) ||
            visible.some(
              (b) =>
                Math.abs(b.p.x - pos.x) < half + b.r &&
                Math.abs(b.p.y - pos.y) < 11 + b.r,
            )
          )
            continue
          const point = show(i - 1, pos)
          if (point) {
            names.push({ ...point, i, half })
            break
          }
        }
      }
    pick.current = (x, y) => pickWorld(visible, names, x, y)
    if (!paused && f.approaching && f.focus === 1) {
      const world = planets.find((w) => w.id === f.id)
      f.approaching = false
      if (world) onVisit.current(world)
    }
  })
  return (
    <>
      <mesh ref={pivot} visible={false} />
      <directionalLight
        position={[-3, 5, 4]}
        intensity={2.15}
        color="#fff6e2"
      />
      <directionalLight position={[2, 2, -4]} intensity={3} color="#b0e9ff" />
      <hemisphereLight args={[0xfffcfa, 0xc8d5ff, 1.28]} />
      <group ref={root}>
        <OrbitPaths count={planets.length} />
        <Body index={0} />
        {planets.map((w) => (
          <Surface key={w.id} world={w} model={model} />
        ))}
      </group>
    </>
  )
}
export function OrbitScene(props: Props) {
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, cameraDepth], near: 1, far: cameraDepth * 2 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      frameloop="demand"
    >
      <Orrery {...props} />
    </Canvas>
  )
}

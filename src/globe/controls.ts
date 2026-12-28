import { Flight, orientation } from './travel.ts'
import type { Trip } from '../atlas/topics'
import { Euler, Mesh, Quaternion, Vector2, Vector3, type Camera } from 'three'
import { pick, isTap, rad } from './math.ts'
import { maxZoom, surfaceDirection, dragRate } from './zoom.ts'
const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  Z = new Vector3(0, 0, 1)
const modelZoom = 2.6
const initial = new Quaternion().setFromEuler(new Euler(13 * rad, 8 * rad, 0))
export function northAngle(q: Quaternion) {
  const p = Y.clone().applyQuaternion(q)
  return Math.hypot(p.x, p.y) < 0.015 ? null : Math.atan2(p.x, p.y)
}
export function controls(
  el: HTMLElement,
  earth: Mesh,
  camera: Camera,
  draw: () => void,
  navigate: (reset: boolean) => void,
  tap: (point: Vector3) => void,
  special?: (x: number, y: number, p?: Vector3) => (() => void) | undefined,
) {
  const pointers = new Map<number, Vector2>(),
    speed = new Vector2()
  let zoom = 1,
    target = 1,
    goal: Quaternion | null = null,
    began = 0,
    prev = 0,
    pinch = false,
    drag = false,
    suppressTap = false,
    pending: ReturnType<typeof setTimeout> | undefined,
    lastHit: (() => void) | undefined,
    lastPoint = new Vector2()
  const start = new Vector2()
  const q = earth.quaternion.copy(initial)
  function cancelTap() {
    clearTimeout(pending)
    pending = undefined
    lastHit = undefined
  }
  function commitTap() {
    lastHit?.()
    cancelTap()
  }
  let pivot: Vector2 | undefined
  function focus(clientX: number, clientY: number) {
    if (current?.mode === 'solar' || current?.mode === 'field') return
    const rect = el.getBoundingClientRect()
    const offset = new Vector2(
      clientX - rect.left - rect.width / 2 - earth.position.x,
      rect.top + rect.height / 2 - clientY - earth.position.y,
    )
    pivot = offset.length() < earth.scale.x ? offset : undefined
  }
  let current: Trip | undefined
  let saved: { rotation: Quaternion; zoom: number; trip?: Trip } | undefined
  let flight: Flight | undefined
  function stop() {
    if (flight) {
      flight.cancel()
      flight = undefined
      target = saved ? Math.min(modelZoom, zoom) : zoom
    }
    pivot = undefined
    goal = null
    speed.set(0, 0)
    draw()
  }
  function scale(value: number) {
    target = Math.min(
      saved && current?.mode !== 'plates' ? modelZoom : maxZoom,
      Math.max(1, value),
    )
    draw()
  }
  function rotate(x: number, y: number) {
    q.premultiply(new Quaternion().setFromAxisAngle(X, y))
      .premultiply(new Quaternion().setFromAxisAngle(Y, x))
      .normalize()
    draw()
  }
  function command(key: string) {
    if (
      ![
        'Home',
        'north',
        '+',
        '=',
        '-',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
      ].includes(key)
    )
      return false
    cancelTap()
    stop()
    navigate(key === 'Home')
    switch (key) {
      case 'north':
        goal = q
          .clone()
          .premultiply(new Quaternion().setFromAxisAngle(Z, northAngle(q) ?? 0))
        break
      case 'Home':
        goal =
          current?.interior || current?.mode ? orientation(current) : initial
        scale(1)
        break
      case '+':
      case '=':
        scale(target * 1.3)
        break
      case '-':
        scale(target / 1.3)
        break
      case 'ArrowLeft':
        rotate(-0.15 / zoom, 0)
        break
      case 'ArrowRight':
        rotate(0.15 / zoom, 0)
        break
      case 'ArrowUp':
        rotate(0, -0.15 / zoom)
        break
      case 'ArrowDown':
        rotate(0, 0.15 / zoom)
        break
      default:
        return false
    }
    return true
  }
  const abort = new AbortController(),
    opts = { signal: abort.signal }
  el.addEventListener(
    'keydown',
    (e) => {
      if (e.target === el && command(e.key)) e.preventDefault()
    },
    opts,
  )
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      if (!e.deltaY) return
      cancelTap()
      navigate(false)
      stop()
      focus(e.clientX, e.clientY)
      scale(
        target *
          Math.exp(
            -Math.sign(e.deltaY) * Math.min(0.25, Math.abs(e.deltaY) * 0.002),
          ),
      )
    },
    { ...opts, passive: false },
  )
  el.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return
      suppressTap =
        !!flight ||
        speed.length() > 0.02 ||
        !!goal ||
        Math.abs(target - zoom) > 0.01
      // Delay commitment until a possible second tap has finished.
      clearTimeout(pending)
      stop()
      el.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, new Vector2(e.clientX, e.clientY))
      start.set(e.clientX, e.clientY)
      began = prev = e.timeStamp
      pinch = pointers.size > 1
      drag = false
      if (pinch) {
        cancelTap()
        const [a, b] = pointers.values()
        focus((a.x + b.x) / 2, (a.y + b.y) / 2)
      }
    },
    opts,
  )
  const distance = () => {
    const [a, b] = pointers.values()
    return a.distanceTo(b)
  }
  el.addEventListener(
    'pointermove',
    (e) => {
      const p = pointers.get(e.pointerId)
      if (!p) return
      const next = new Vector2(e.clientX, e.clientY)
      if (pinch) {
        if (pointers.size === 2) {
          const old = distance()
          p.copy(next)
          if (old > 1 && Math.abs(distance() - old) > 0.1) {
            if (!drag) navigate(false)
            drag = true
            scale((target * distance()) / old)
          }
        }
        return
      }
      if (!drag && start.distanceTo(next) < 7) return
      if (!drag) {
        cancelTap()
        navigate(false)
      }
      drag = true
      const d = next
        .clone()
        .sub(p)
        .multiplyScalar(dragRate(earth.scale.x, zoom))
      rotate(d.x, d.y)
      speed
        .lerp(d.multiplyScalar(1000 / Math.max(8, e.timeStamp - prev)), 0.55)
        .clampLength(0, 4)
      prev = e.timeStamp
      p.copy(next)
    },
    opts,
  )
  function up(e: PointerEvent) {
    if (!pointers.delete(e.pointerId)) return
    const end = new Vector2(e.clientX, e.clientY)
    if (e.timeStamp - prev > 75 || e.type !== 'pointerup') speed.set(0, 0)
    if (
      e.type === 'pointerup' &&
      !drag &&
      !suppressTap &&
      isTap(start.distanceTo(end), pinch, e.timeStamp - began)
    ) {
      const p = pick(end.x, end.y, el.getBoundingClientRect(), camera, earth)
      if (pending && end.distanceTo(lastPoint) < 30) {
        cancelTap()
        if (current?.mode === 'solar' || current?.mode === 'field') {
          scale(target * 1.4)
        } else if (p) {
          goal = q
            .clone()
            .premultiply(
              new Quaternion().setFromUnitVectors(
                p.normalize().applyQuaternion(q),
                Z,
              ),
            )
          navigate(false)
          scale(target * 1.65)
        }
      } else {
        if (pending) commitTap()
        const rect = el.getBoundingClientRect()
        lastHit = current?.mode
          ? special?.(
              end.x - rect.left - rect.width / 2,
              rect.top + rect.height / 2 - end.y,
              p?.normalize(),
            )
          : p
            ? () => tap(p.normalize())
            : undefined
        if (!lastHit) return
        lastPoint = end
        pending = setTimeout(commitTap, 350)
      }
    } else cancelTap()
    draw()
  }
  for (const event of [
    'pointerup',
    'pointercancel',
    'lostpointercapture',
  ] as const)
    el.addEventListener(event, up, opts)
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) cancelTap()
      draw()
    },
    opts,
  )
  return {
    aim(lat: number, lon: number, z: number) {
      stop()
      cancelTap()
      goal = orientation({ lat, lon, zoom: z })
      scale(z)
    },
    cancelVisit() {
      if (flight) stop()
    },
    visit(destination?: Trip, arrive?: () => void) {
      cancelTap()
      if (destination?.interior || destination?.mode) {
        saved ??= { rotation: q.clone(), zoom, trip: current }
      } else if (saved) {
        stop()
        q.copy(saved.rotation)
        zoom = target = saved.zoom
        const resume = saved.trip === destination
        saved = undefined
        current = destination
        if (resume) return
      }
      current = destination
      if (destination) {
        stop()
        flight = new Flight(q, zoom, destination, arrive)
      } else if (flight) stop()
    },
    command,
    cancelTap,
    dispose: () => {
      cancelTap()
      abort.abort()
    },
    step(dt: number, reduced: boolean, auto: boolean) {
      if (flight) {
        zoom = target = flight.step(q, dt, reduced) ?? zoom
        if (flight.done) flight = undefined
        else draw()
        return zoom
      }
      const t = reduced ? 1 : 1 - Math.exp(-dt * 13)
      if (reduced) speed.set(0, 0)
      if (goal) {
        q.slerp(goal, t)
        if (q.angleTo(goal) < 0.001) {
          q.copy(goal)
          goal = null
        } else draw()
      }
      const previous = zoom
      if (Math.abs(target - zoom) > 0.001) {
        zoom += (target - zoom) * t
        draw()
      } else zoom = target
      if (pivot && previous !== zoom) {
        const { x, y } = pivot
        const before = surfaceDirection(x, y, earth.scale.x)
        const after = surfaceDirection(x, y, (earth.scale.x * zoom) / previous)
        q.premultiply(
          new Quaternion().setFromUnitVectors(before, after),
        ).normalize()
        if (target === zoom) pivot = undefined
      }
      if (!pointers.size && !goal && !reduced && !document.hidden) {
        if (speed.length() > 0.01) {
          rotate(speed.x * dt, speed.y * dt)
          speed.multiplyScalar(Math.exp(-dt * 5))
        } else if (auto) {
          q.multiply(new Quaternion().setFromAxisAngle(Y, dt * 0.04))
          draw()
        }
      }
      return zoom
    },
  }
}

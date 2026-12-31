import { isTemporary } from '../atlas/context.ts'
import { turnVolcano } from './volcanoFlight.ts'
import { SolarView, overviewLimit, focusLimit } from './solarView.ts'
import { Flight, orientation } from './travel.ts'
import type { Target } from '../atlas/knowledge.ts'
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
  focused = () => false,
) {
  const volcano = () => current?.mode === 'volcano'
  const solar = new SolarView(() => !volcano() && focused())
  const space = () => !!current?.year || current?.mode === 'solar' || volcano()
  function screen(x: number, y: number) {
    const rect = el.getBoundingClientRect()
    return new Vector2(
      x - rect.left - rect.width / 2,
      rect.top + rect.height / 2 - y,
    )
  }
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
    if (space() || current?.mode === 'field') return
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
      if (volcano() && current) {
        q.copy(orientation(current))
        zoom = target = 1
      } else
        target = saved && !current?.context ? Math.min(modelZoom, zoom) : zoom
    }
    pivot = undefined
    goal = null
    speed.set(0, 0)
    draw()
  }
  function scale(value: number, point = solar.center) {
    const from = target
    target = Math.min(
      space()
        ? volcano()
          ? 6
          : focused()
            ? focusLimit
            : overviewLimit
        : saved && !current?.context && current?.mode !== 'plates'
          ? modelZoom
          : maxZoom,
      Math.max(1, value),
    )
    if (space()) solar.zoomAt(point, from, target)
    draw()
  }
  function rotate(x: number, y: number) {
    if (volcano()) {
      turnVolcano(q, x, y)
      draw()
      return
    }
    const before = space() ? q.clone() : undefined
    q.premultiply(new Quaternion().setFromAxisAngle(X, y))
      .premultiply(new Quaternion().setFromAxisAngle(Y, x))
      .normalize()
    if (before) solar.rotate(before, q, target)
    draw()
  }
  function command(key: string, fromButton = false) {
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
    if (!fromButton || current?.context !== 'discovery' || key === 'Home')
      navigate(key === 'Home')
    switch (key) {
      case 'north':
        goal = q
          .clone()
          .premultiply(new Quaternion().setFromAxisAngle(Z, northAngle(q) ?? 0))
        break
      case 'Home':
        solar.reset()
        goal = current && isTemporary(current) ? orientation(current) : initial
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
  let panning = false,
    wheelTravel = 0,
    lastWheel = -Infinity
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
      // Ignore isolated sub-pixel trackpad noise without dropping a slow scroll.
      if (isTemporary(current) && !e.deltaMode) {
        if (e.timeStamp - lastWheel > 140) wheelTravel = 0
        lastWheel = e.timeStamp
        wheelTravel += Math.hypot(e.deltaX || 0, e.deltaY)
        if (wheelTravel < 3) return
      }
      if (
        space() &&
        (e.shiftKey || (Math.abs(e.deltaX) > Math.abs(e.deltaY) && !e.ctrlKey))
      ) {
        cancelTap()
        stop()
        navigate(false)
        solar.pan(-(e.deltaX || e.deltaY), e.shiftKey ? 0 : e.deltaY, target)
        return
      }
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
        space() ? screen(e.clientX, e.clientY) : undefined,
      )
    },
    { ...opts, passive: false },
  )
  el.addEventListener(
    'contextmenu',
    (e) => {
      if (space()) e.preventDefault()
    },
    opts,
  )
  el.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 && !space()) return
      panning = space() && (e.button !== 0 || e.shiftKey)
      suppressTap =
        panning ||
        (!!flight && current?.context !== 'discovery') ||
        !!goal ||
        (!space() && (speed.length() > 0.02 || Math.abs(target - zoom) > 0.01))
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
          if (isTemporary(current) && !drag && next.distanceTo(p) < 4) return
          const old = distance()
          const [a, b] = pointers.values()
          const mid = a.clone().lerp(b, 0.5)
          p.copy(next)
          if (space()) {
            if (!drag) navigate(false)
            drag = true
            if (old > 1 && distance() > 1)
              scale((target * distance()) / old, screen(mid.x, mid.y))
            const delta = a.clone().lerp(b, 0.5).sub(mid)
            solar.pan(delta.x, -delta.y, target)
            draw()
          } else if (old > 1 && Math.abs(distance() - old) > 0.1) {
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
      if (panning) {
        solar.pan(next.x - p.x, p.y - next.y, target)
        p.copy(next)
        draw()
        return
      }
      const d = next
        .clone()
        .sub(p)
        .multiplyScalar(
          space()
            ? 1 / (solar.radius * Math.sqrt(zoom))
            : dragRate(earth.scale.x, zoom),
        )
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
      const rect = el.getBoundingClientRect()
      const p = space() ? undefined : pick(end.x, end.y, rect, camera, earth)
      const hit =
        current?.mode || current?.context
          ? special?.(
              end.x - rect.left - rect.width / 2,
              rect.top + rect.height / 2 - end.y,
              p?.normalize(),
            )
          : undefined
      if (current?.context === 'discovery' && hit) {
        cancelTap()
        hit()
      } else if (pending && end.distanceTo(lastPoint) < 30) {
        cancelTap()
        if (space() || current?.mode === 'field') {
          navigate(false)
          scale(target * 1.4, screen(end.x, end.y))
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
        lastHit =
          current?.mode || current?.context
            ? hit
            : p
              ? () => tap(p.normalize())
              : undefined
        // An empty part of a guide can still be double-tapped to zoom.
        if (!lastHit && !(current?.context && p)) return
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
    solar,
    // Re-enter a personal system without playing the educational Earth flight.
    resumeSolar(
      trip: Trip,
      rotation: Quaternion,
      magnification: number,
      offset: Vector2,
    ) {
      current = trip
      q.copy(rotation)
      zoom = target = magnification
      solar.reset(true)
      solar.pan(offset.x, offset.y, target)
      solar.step(1)
      draw()
    },
    aim(lat: number, lon: number, z: number) {
      stop()
      cancelTap()
      solar.reset()
      goal = orientation({ lat, lon, zoom: z })
      scale(z)
    },
    focusMarker(place: Target) {
      if (current?.context !== 'discovery') return
      cancelTap()
      stop()
      flight = Flight.toMarker(q, zoom, place)
    },
    cancelVisit() {
      if (flight) stop()
    },
    visit(destination?: Trip, arrive?: () => void) {
      cancelTap()
      solar.reset(true)
      if (isTemporary(destination)) {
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
        zoom = target = flight.step(q, dt, reduced || !!current?.year) ?? zoom
        if (flight.done) flight = undefined
        else draw()
        return zoom
      }
      const t = reduced ? 1 : 1 - Math.exp(-dt * 13)
      if (space() && solar.step(t)) draw()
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

import { Euler, Mesh, Quaternion, Vector2, Vector3, type Camera } from 'three'
import { pick, isTap, rad } from './math'
const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  Z = new Vector3(0, 0, 1)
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
    lastTap = 0,
    lastPoint = new Vector2()
  const start = new Vector2()
  const q = earth.quaternion.copy(initial)
  function stop() {
    goal = null
    speed.set(0, 0)
    draw()
  }
  function scale(value: number) {
    target = Math.min(3.6, Math.max(1, value))
    draw()
  }
  function rotate(x: number, y: number) {
    q.premultiply(new Quaternion().setFromAxisAngle(X, y))
      .premultiply(new Quaternion().setFromAxisAngle(Y, x))
      .normalize()
    draw()
  }
  function command(key: string) {
    stop()
    switch (key) {
      case 'north':
        goal = q
          .clone()
          .premultiply(new Quaternion().setFromAxisAngle(Z, northAngle(q) ?? 0))
        break
      case 'Home':
        goal = initial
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
        rotate(-0.15, 0)
        break
      case 'ArrowRight':
        rotate(0.15, 0)
        break
      case 'ArrowUp':
        rotate(0, -0.15)
        break
      case 'ArrowDown':
        rotate(0, 0.15)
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
      stop()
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
      stop()
      el.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, new Vector2(e.clientX, e.clientY))
      start.set(e.clientX, e.clientY)
      began = prev = e.timeStamp
      pinch = pointers.size > 1
      drag = false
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
          if (old > 1) scale((target * distance()) / old)
        }
        return
      }
      if (!drag && start.distanceTo(next) < 7) return
      drag = true
      const d = next
        .clone()
        .sub(p)
        .multiplyScalar(
          2.5 / (Math.min(el.clientHeight, el.clientWidth) * zoom),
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
      isTap(start.distanceTo(end), pinch, e.timeStamp - began)
    ) {
      if (
        lastTap &&
        e.timeStamp - lastTap < 350 &&
        end.distanceTo(lastPoint) < 30
      ) {
        const p = pick(end.x, end.y, el.getBoundingClientRect(), camera, earth)
        if (p) {
          goal = q
            .clone()
            .premultiply(
              new Quaternion().setFromUnitVectors(
                p.normalize().applyQuaternion(q),
                Z,
              ),
            )
          scale(target * 1.65)
        }
        lastTap = 0
      } else {
        lastTap = e.timeStamp
        lastPoint = end
      }
    } else lastTap = 0
    draw()
  }
  for (const event of [
    'pointerup',
    'pointercancel',
    'lostpointercapture',
  ] as const)
    el.addEventListener(event, up, opts)
  document.addEventListener('visibilitychange', draw, opts)
  return {
    command,
    dispose: () => abort.abort(),
    step(dt: number, reduced: boolean, auto: boolean) {
      const t = reduced ? 1 : 1 - Math.exp(-dt * 13)
      if (reduced) speed.set(0, 0)
      if (goal) {
        q.slerp(goal, t)
        if (q.angleTo(goal) < 0.001) {
          q.copy(goal)
          goal = null
        } else draw()
      }
      if (Math.abs(target - zoom) > 0.001) {
        zoom += (target - zoom) * t
        draw()
      } else zoom = target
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

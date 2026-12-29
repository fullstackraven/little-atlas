// Headings are clockwise from north. Keep the displayed angle unbounded so
// the SVG follows the short arc even after several complete turns.
export const wrap = (a: number) => ((a % 360) + 360) % 360
export const delta = (from: number, to: number) => wrap(to - from + 180) - 180
export const points = [
  'north',
  'northeast',
  'east',
  'southeast',
  'south',
  'southwest',
  'west',
  'northwest',
]
export function sector(angle: number, previous?: number) {
  if (previous !== undefined && Math.abs(delta(previous * 45, angle)) < 25)
    return previous
  return Math.round(wrap(angle) / 45) % 8
}
type Sample = Pick<DeviceOrientationEvent, 'alpha' | 'absolute'> & {
  webkitCompassHeading?: number
  webkitCompassAccuracy?: number
}
export function bearing(e: Sample, screenAngle: number) {
  const h = e.webkitCompassHeading
  // Only flat-device bearings. Relative alpha has an arbitrary starting point.
  if (h !== undefined && Number.isFinite(h)) {
    const accuracy = e.webkitCompassAccuracy
    if (
      h < 0 ||
      h > 360 ||
      (accuracy !== undefined &&
        (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 35))
    )
      return null
    return wrap(h + screenAngle)
  }
  if (e.absolute === true && e.alpha !== null && Number.isFinite(e.alpha))
    return wrap(screenAngle - e.alpha)
}
type Status =
  'live' | 'enable' | 'waiting' | 'denied' | 'unavailable' | 'unreliable'
export type Reading = { status: Status; angle: number }
type Listener = (value: Reading) => void
const listeners = new Set<Listener>()
let permission: 'granted' | 'denied' | 'pending' | undefined
let reading: Reading = { status: 'waiting', angle: 0 }
let timeout: number | undefined
let target = 0
let last = 0
let animation: number | undefined
function settle(time: number) {
  const distance = delta(reading.angle, target)
  const step = 1 - Math.exp(-Math.max(0, time - last) / 75)
  last = time
  if (Math.abs(distance) < 0.15) {
    animation = undefined
    publish('live', reading.angle + distance)
    return
  }
  publish('live', reading.angle + distance * step)
  animation = window.requestAnimationFrame(settle)
}
function clearSample() {
  window.clearTimeout(timeout)
  if (animation !== undefined) window.cancelAnimationFrame(animation)
  animation = undefined
}
function publish(status: Status, angle = 0) {
  if (status === reading.status && angle === reading.angle) return
  reading = { status, angle }
  listeners.forEach((send) => send(reading))
}
function requestAPI() {
  return window.DeviceOrientationEvent as
    | (typeof DeviceOrientationEvent & {
        requestPermission?: (absolute: boolean) => Promise<PermissionState>
      })
    | undefined
}
function timeoutAfter(ms: number) {
  window.clearTimeout(timeout)
  timeout = window.setTimeout(() => {
    clearSample()
    publish('unavailable')
  }, ms)
}
function sample(event: Event) {
  const h = bearing(
    event as DeviceOrientationEvent,
    window.screen.orientation?.angle ?? window.orientation ?? 0,
  )
  if (h === undefined) return
  if (h === null) {
    clearSample()
    publish('unreliable')
    return
  }
  timeoutAfter(5000)
  target = h
  if (reading.status !== 'live') publish('live', h)
  else if (
    animation === undefined &&
    Math.abs(delta(reading.angle, h)) >= 0.15
  ) {
    last = performance.now()
    animation = window.requestAnimationFrame(settle)
  }
}
function stop() {
  clearSample()
  window.removeEventListener('deviceorientation', sample)
  window.removeEventListener('deviceorientationabsolute', sample)
}
function start() {
  stop()
  if (!listeners.size || document.hidden) return
  if (permission === 'denied') return publish('denied')
  if (!window.isSecureContext || !requestAPI()) return publish('unavailable')
  // Listen first in case Safari already has access. Only a button can prompt.
  window.addEventListener('deviceorientation', sample)
  window.addEventListener('deviceorientationabsolute', sample)
  if (requestAPI()?.requestPermission && !permission) publish('enable')
  else {
    publish('waiting')
    timeoutAfter(3000)
  }
}
export async function enableCompass() {
  const api = requestAPI()
  if (
    !api?.requestPermission ||
    permission === 'pending' ||
    permission === 'denied'
  )
    return
  permission = 'pending'
  publish('waiting')
  try {
    permission =
      (await api.requestPermission(true)) === 'granted' ? 'granted' : 'denied'
  } catch {
    permission = 'denied'
  }
  start()
}
let attached = false
export function subscribeHeading(send: Listener) {
  listeners.add(send)
  if (listeners.size === 1 && !attached) {
    attached = true
    document.addEventListener('visibilitychange', start)
    window.addEventListener('pagehide', stop)
    window.addEventListener('pageshow', start)
    start()
  }
  send(reading)
  return () => {
    listeners.delete(send)
    // React can switch from book to model in the same commit. Keep the
    // heading and active hardware subscription through that handoff.
    queueMicrotask(() => {
      if (!listeners.size && attached) {
        attached = false
        stop()
        document.removeEventListener('visibilitychange', start)
        window.removeEventListener('pagehide', stop)
        window.removeEventListener('pageshow', start)
      }
    })
  }
}

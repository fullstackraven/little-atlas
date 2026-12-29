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
  | 'live'
  | 'required'
  | 'waiting'
  | 'denied'
  | 'unavailable'
  | 'unreliable'
  | 'unsupported'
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
// A remembered choice can suppress prompts. Only the browser or a fresh
// absolute sample establishes access for this document.
export function restoreCompass(preference: boolean | null) {
  if (preference === false && permission === undefined) permission = 'denied'
}
export function compassStatus(): Status {
  if (!window.isSecureContext || !requestAPI()) return 'unsupported'
  if (permission === 'denied') return 'denied'
  if (requestAPI()?.requestPermission && !permission) return 'required'
  return 'waiting'
}
function timeoutAfter(ms: number) {
  window.clearTimeout(timeout)
  timeout = window.setTimeout(() => {
    clearSample()
    // A quiet sensor does not prove the browser revoked permission.
    // Leave listeners ready for recovery. Settings can explicitly retry.
    publish(compassStatus() === 'required' ? 'required' : 'unavailable')
  }, ms)
}
function sample(event: Event) {
  const h = bearing(
    event as DeviceOrientationEvent,
    window.screen.orientation?.angle ?? window.orientation ?? 0,
  )
  if (h === undefined) return
  if (permission !== 'pending') permission = 'granted'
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
function suspend() {
  stop()
  publish('waiting')
}
function start() {
  if (!listeners.size) return
  if (document.hidden) return suspend()
  stop()
  if (permission === 'denied') return publish('denied')
  if (!window.isSecureContext || !requestAPI()) return publish('unsupported')
  // Listen first in case Safari already has access. Only a button can prompt.
  window.addEventListener('deviceorientation', sample)
  window.addEventListener('deviceorientationabsolute', sample)
  publish('waiting')
  if (permission !== 'pending') timeoutAfter(3000)
}

// Call synchronously in the trusted click, before changing routes. Never
// prompt from a lifecycle event, sensor timeout or React effect.
export async function activateCompass(
  retry = false,
): Promise<boolean | undefined> {
  const api = requestAPI()
  if (!window.isSecureContext || !api || permission === 'pending') return
  if (!retry && permission === 'denied') return
  if (retry && permission === 'denied') permission = undefined
  if (
    !api.requestPermission ||
    (permission === 'granted' && (!retry || reading.status === 'live'))
  ) {
    if (retry) start()
    return true
  }
  permission = 'pending'
  clearSample()
  publish('waiting')
  try {
    const result = await api.requestPermission(true)
    permission = result === 'prompt' ? undefined : result
  } catch (error) {
    // Some browsers reject rather than resolving with 'denied'.
    permission =
      error instanceof DOMException && error.name === 'NotAllowedError'
        ? 'denied'
        : undefined
  }
  start()
  return permission === undefined ? undefined : permission === 'granted'
}
let attached = false
export function subscribeHeading(send: Listener) {
  listeners.add(send)
  if (listeners.size === 1 && !attached) {
    attached = true
    document.addEventListener('visibilitychange', start)
    window.addEventListener('pagehide', suspend)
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
        window.removeEventListener('pagehide', suspend)
        window.removeEventListener('pageshow', start)
      }
    })
  }
}

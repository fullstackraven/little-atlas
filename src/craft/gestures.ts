import { Group, Vector2, Vector3 } from 'three'
import type { Terrain } from './terrain'
export type Tool = 'Raise' | 'Lower' | 'Rotate'
export function gestures(
  canvas: HTMLCanvasElement,
  planet: Group,
  terrain: Terrain,
  hit: (p: Vector2) => Vector3 | undefined,
  scale: (ratio: number) => void,
  draw: () => void,
  changed: (undo: boolean) => void,
  interact?: (held: boolean) => void,
  navigate?: () => void,
  outline?: (point?: Vector3, radius?: number) => void,
  framing = () => ({
    x: canvas.clientWidth / 2,
    y: canvas.clientHeight / 2,
    span: Math.min(canvas.clientWidth, canvas.clientHeight),
  }),
  tap?: (position: Vector2) => void,
) {
  const pointers = new Map<number, Vector2>(),
    history: Float32Array[] = []
  const abort = new AbortController(),
    opts = { signal: abort.signal }
  let tool: Tool = 'Rotate',
    radius = 0.25,
    navigation = false
  let before: Float32Array | undefined, last: Vector3 | undefined
  let time = 0,
    started = 0,
    movement = 0
  let moved = false,
    single = false
  let timer: ReturnType<typeof setTimeout> | undefined
  function hide() {
    clearTimeout(timer)
    outline?.()
  }
  function center() {
    const rect = canvas.getBoundingClientRect()
    const { x, y } = framing()
    return hit(new Vector2(rect.left + x, rect.top + y))
  }
  function finish(cancel = false) {
    hide()
    if (before) {
      if (cancel) {
        terrain.heights.set(before)
        terrain.refresh()
        draw()
      } else {
        history.push(before)
        if (history.length > 20) history.shift()
        changed(true)
      }
    }
    last = before = undefined
  }
  function apply(now: number, tap = false) {
    if (navigation || tool === 'Rotate' || pointers.size !== 1) return
    if (!tap && movement < 4 && now - started < 110) return
    const pos = pointers.values().next().value!
    const point = hit(pos)
    const dt = Math.min(0.08, Math.max(0, now - time) / 1000)
    time = now
    outline?.(point, radius)
    if (!point) {
      last = undefined
      return
    }
    const distance = last?.angleTo(point) ?? 0
    const depth = Math.max(
      before ? 0 : 0.032,
      dt * 0.205,
      (distance / radius) * 0.045,
    )
    before ??= terrain.heights.slice()
    terrain.stroke(
      last ?? point,
      point,
      radius,
      tool === 'Raise' ? depth : -depth,
    )
    last = point
    draw()
  }
  function tick() {
    if (!navigation && pointers.size === 1 && tool !== 'Rotate') {
      apply(performance.now())
      draw()
    }
  }
  function rotate(dx: number, dy: number) {
    const k = 3 / framing().span
    planet.rotateOnWorldAxis(new Vector3(0, 1, 0), dx * k)
    planet.rotateOnWorldAxis(new Vector3(1, 0, 0), dy * k)
    draw()
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return
      canvas.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, new Vector2(e.clientX, e.clientY))
      interact?.(true)
      single = pointers.size === 1
      if (!single) {
        finish(true)
        navigation = true
      } else {
        navigation = tool === 'Rotate'
        moved = false
        if (!navigation) {
          clearTimeout(timer)
          last = hit(pointers.get(e.pointerId)!)
          outline?.(last, radius)
        }
        movement = 0
        time = started = performance.now()
        draw()
      }
    },
    opts,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      const p = pointers.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y
      movement += Math.hypot(dx, dy)
      const other = [...pointers.values()].find((v) => v !== p)
      const dist = other?.distanceTo(p)
      p.set(e.clientX, e.clientY)
      if (other && dist && dist > 3) scale(other.distanceTo(p) / dist)
      if (navigation && !moved && movement >= 4) {
        moved = true
        navigate?.()
      }
      if (navigation) rotate(dx / pointers.size, dy / pointers.size)
    },
    opts,
  )
  function end(e: PointerEvent) {
    const p = pointers.get(e.pointerId)
    if (!p) return
    if (e.type === 'pointerup') {
      movement += Math.hypot(e.clientX - p.x, e.clientY - p.y)
      p.set(e.clientX, e.clientY)
      if (single && navigation && movement < 4) tap?.(p)
      apply(performance.now(), true)
    }
    finish(e.type !== 'pointerup')
    pointers.delete(e.pointerId)
    if (!pointers.size) interact?.(false)
  }
  for (const type of [
    'pointerup',
    'pointercancel',
    'lostpointercapture',
  ] as const)
    canvas.addEventListener(type, end, opts)
  function stop() {
    // Only pointerup commits. Interrupted strokes never enter history.
    finish(true)
    for (const id of pointers.keys())
      if (canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id)
    if (pointers.size) interact?.(false)
    pointers.clear()
  }
  window.addEventListener('blur', stop, opts)
  document.addEventListener('visibilitychange', stop, opts)
  canvas.addEventListener('webglcontextlost', stop, opts)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      interact?.(pointers.size > 0)
      if (e.deltaY) {
        single = false
        navigate?.()
      }
      scale(Math.exp(-Math.sign(e.deltaY) * 0.1))
    },
    { ...opts, passive: false },
  )
  canvas.addEventListener(
    'keydown',
    (e) => {
      if (
        (e.key === ' ' || e.key === 'Enter') &&
        tool !== 'Rotate' &&
        !pointers.size
      ) {
        e.preventDefault()
        if (!e.repeat) {
          const point = center()
          if (point) {
            before = terrain.heights.slice()
            terrain.stroke(
              point,
              point,
              radius,
              tool === 'Raise' ? 0.032 : -0.032,
            )
            finish()
            draw()
          }
        }
        return
      }
      const i = [
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        '+',
        '-',
        '=',
      ].indexOf(e.key)
      if (i < 0) return
      e.preventDefault()
      interact?.(pointers.size > 0)
      navigate?.()
      if (i >= 4) scale(i === 5 ? 0.9 : 1.1)
      else rotate([-20, 20, 0, 0][i], [0, 0, -20, 20][i])
    },
    opts,
  )
  return {
    tick,
    stop,
    dispose() {
      stop()
      abort.abort()
    },
    configure(next: Tool, size: number) {
      if (tool !== next) stop()
      else if (
        outline &&
        size !== radius &&
        next !== 'Rotate' &&
        !pointers.size
      ) {
        clearTimeout(timer)
        outline(center(), size)
        timer = setTimeout(hide, 800)
      }
      tool = next
      radius = size
    },
    undo() {
      stop()
      const snapshot = history.pop()
      if (snapshot) {
        terrain.heights.set(snapshot)
        terrain.refresh()
        draw()
        changed(history.length > 0)
      }
    },
  }
}

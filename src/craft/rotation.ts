// The scene owns the frame loop. During the idle delay only a wake-up is needed.
export function rotation(draw: () => void) {
  let enabled = false
  let held = false
  let wake: ReturnType<typeof setTimeout> | undefined
  let previous: number | undefined

  function reset() {
    clearTimeout(wake)
    wake = previous = undefined
  }
  function enable(value: boolean) {
    if (value === enabled) return
    enabled = value
    reset()
  }
  function interact(active: boolean) {
    held = active
    reset()
    if (enabled && !held)
      wake = setTimeout(() => {
        wake = undefined
        draw()
      }, 3000)
  }
  function step(now: number) {
    if (!enabled || held || wake !== undefined) return
    const elapsed = previous === undefined ? 0 : now - previous
    previous = now
    return elapsed * ((2 * Math.PI) / 90000)
  }
  return { enable, interact, step }
}

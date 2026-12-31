import { ease } from './journey.ts'

export const months =
  'January February March April May June July August September October November December'.split(
    ' ',
  )
const starts = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]
// Day zero is Jan 1 in a representative non-leap year. Use quarter turns
// between events so a simplified circular orbit meets each boundary exactly.
export const events = [
  { day: 78, label: 'March equinox' },
  { day: 171, label: 'June solstice' },
  { day: 265, label: 'September equinox' },
  { day: 354, label: 'December solstice' },
]
export const tilt = (23.4 * Math.PI) / 180
const seasons = ['Spring', 'Summer', 'Autumn', 'Winter']
export function calendar(day: number) {
  const m = starts.filter((d) => d <= day).length - 1
  const index = events.filter((e) => e.day <= day).length - 1
  const start = events[index]?.day ?? events[3].day - 365
  const end = events[index + 1]?.day ?? events[0].day + 365
  const angle = ((index - 1 + (day - start) / (end - start)) * Math.PI) / 2
  const begins = Math.floor(day) === start ? ' begins' : ''
  return {
    month: months[m],
    date: months[m] + ' ' + (Math.min(364, Math.floor(day)) - starts[m] + 1),
    north: seasons[(index + 4) % 4] + begins,
    south: seasons[(index + 2) % 4] + begins,
    x: Math.cos(angle),
    z: -Math.sin(angle),
  }
}

export class YearClock {
  day = 0
  elapsed = 0
  spin = 0
  playing = false
  wake = () => {}
  private move?: { from: number; to: number; t: number }
  private listeners = new Set<() => void>()
  snapshot = () =>
    [
      this.elapsed >= 6,
      this.playing ? Math.floor(this.day) : this.day,
      this.playing,
    ].join('/')
  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }
  private notify() {
    this.listeners.forEach((fn) => fn())
  }
  seek(day: number, glide = false) {
    this.playing = false
    this.move = glide ? { from: this.day, to: day, t: 0 } : undefined
    if (!glide) this.day = day
    this.notify()
    this.wake()
  }
  toggle() {
    this.move = undefined
    if (this.day >= 365) this.day = 0
    this.playing = !this.playing
    this.notify()
    this.wake()
  }
  step(delta: number, reduced: boolean) {
    const before = this.snapshot()
    this.elapsed = reduced ? 6 : Math.min(6, this.elapsed + delta)
    if (!reduced) this.spin = (this.spin + delta * 1.04) % (2 * Math.PI)
    if (this.playing) {
      this.day = Math.min(365, this.day + (delta * 365) / 30)
      if (this.day === 365) this.playing = false
    }
    if (this.move) {
      const m = this.move
      m.t = Math.min(1, m.t + delta * 1.7)
      this.day = m.from + (m.to - m.from) * ease(m.t)
      if (m.t === 1) this.move = undefined
    }
    if (this.snapshot() !== before) this.notify()
    return !reduced || this.playing || !!this.move
  }
}

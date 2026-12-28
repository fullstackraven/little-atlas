export const worlds = [
  'sun',
  'mercury',
  'venus',
  null,
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'pluto',
  'moon',
]
export const duration = 10
export function ease(x: number) {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}
export function journey(seconds: number) {
  const leave = ease(seconds / 4.2)
  const pair = ease((seconds - 1.5) / 2.2)
  const reveal = ease((seconds - 5.5) / 4.5)
  return {
    leave,
    pair,
    reveal,
    earth: 1 - 0.08 * ease(seconds / 1.5) - 0.48 * leave,
    moon: 0.145 * ease((seconds - 2.35) / 1.3),
    paths: ease((seconds - 6.6) / 3.4),
  }
}
// Entry may finish early through accessibility, Skip or direct selection.
export function journeyTime(
  elapsed: number,
  delta: number,
  skip: boolean,
  reduced: boolean,
  leaving: boolean,
) {
  if (leaving) return Math.max(0, elapsed - Math.min(0.055, delta) * 11)
  if (reduced || skip) return duration
  return Math.min(duration, elapsed + Math.min(delta, 0.35))
}
export function playing(
  wanted: boolean,
  elapsed: number,
  focused: boolean,
  leaving: boolean,
  hidden: boolean,
) {
  return wanted && elapsed >= duration && !focused && !leaving && !hidden
}

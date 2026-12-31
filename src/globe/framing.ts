// The orthographic scene uses CSS pixels. Only viewport changes affect framing.
export function frame(
  w: number,
  h: number,
  top: number,
  bottom: number,
  annual = false,
) {
  const landscape = h <= 540 && w > h
  if (landscape) {
    const x = Math.min(w * 0.16, 125)
    if (annual)
      return {
        x: w * 0.19,
        y: 10,
        r: Math.min(w * 0.28, (h - bottom - 50) * 0.55),
      }
    return { x, y: 30, r: Math.min((h - bottom - 88) * 0.5, w * 0.21) }
  }
  const narrow = w <= 600
  const high = w < 1000 ? top + (narrow ? 86 : 94) : top + 28
  if (annual) {
    // Reserve the floating card and dock. The inclined orbit and Earth
    // reach about 0.76 radii vertically and 0.98 horizontally.
    const low = h - bottom - 322
    const r = Math.min(w * 0.487, Math.max(82, (low - high) / 1.6))
    return { x: 0, y: (h - high - low) / 2, r }
  }
  const low = h - bottom - (narrow ? 245 : 260)
  const r = Math.min(w * 0.46, Math.max(90, (low - high) / 2))
  return { x: 0, y: (h - high - low) / 2, r }
}

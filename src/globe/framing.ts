// The orthographic scene uses CSS pixels. Only viewport changes affect framing.
export function frame(w: number, h: number, top: number, bottom: number) {
  const landscape = h <= 540 && w > h
  if (landscape) {
    const x = Math.min(w * 0.16, 125)
    return { x, y: 30, r: Math.min((h - bottom - 88) * 0.5, w * 0.21) }
  }
  const narrow = w <= 600
  const high = w < 1000 ? top + (narrow ? 86 : 94) : top + 28
  const low = h - bottom - (narrow ? 245 : 260)
  const r = Math.min(w * 0.46, Math.max(90, (low - high) / 2))
  return { x: 0, y: (h - high - low) / 2, r }
}

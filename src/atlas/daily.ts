import type { Destination } from './destinations.ts'

// Encode local calendar fields on a uniform timeline, even on 23/25-hour days.
export function localDay(date = new Date()) {
  return (
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  )
}

// Sort by a stable category-salted FNV-1a rank. Break ties by ID, never locale.
function rank(key: string) {
  let value = 2166136261
  for (const letter of key)
    value = Math.imul(value ^ letter.charCodeAt(0), 16777619)
  return value >>> 0
}

export function rotation(category: string, inventory: readonly Destination[]) {
  const members = inventory.filter((p) => p.category === category)
  const order = members
    .map((place) => ({
      place,
      rank: rank(category + '/' + place.id),
    }))
    .sort((a, b) => a.rank - b.rank || (a.place.id < b.place.id ? -1 : 1))
  return (day: number) => {
    if (!order.length) return
    const { place: featured } =
      order[((day % order.length) + order.length) % order.length]
    return {
      category,
      featured,
      remaining: members.filter((p) => p.id !== featured.id),
    }
  }
}

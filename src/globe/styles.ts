export const styles = [
  {
    id: 'basic',
    name: 'Basic Earth',
    description: 'Land, ice and oceans',
    shader: 0,
    texture: null,
    shape: 'sphere',
  },
  {
    id: 'physical',
    name: 'Physical Earth',
    description: 'Mountains, plateaus and valleys',
    shader: 1,
    texture: null,
    shape: 'sphere',
  },
  {
    id: 'countries',
    name: 'Countries',
    description: 'Pastel countries and their borders',
    shader: 2,
    texture: 'countries.webp',
    shape: 'sphere',
  },
  {
    id: 'clay',
    name: 'Clay Earth',
    description: 'Soft sculpted landscapes',
    shader: 3,
    texture: 'sculpt.webp',
    shape: 'rounded',
  },
  {
    id: 'geometric',
    name: 'Geometric Earth',
    description: 'Folded triangular landscapes',
    shader: 4,
    texture: 'sculpt.webp',
    shape: 'facets',
  },
  {
    id: 'night',
    name: 'Earth After Dark',
    description: 'See where lights shine at night',
    shader: 5,
    texture: 'night.webp',
    shape: 'sphere',
  },
] as const
export type Style = (typeof styles)[number]
export type StyleId = Style['id']
export const styleFor = (id: unknown) =>
  styles.find((style) => style.id === id) ?? styles[0]
export const preview = (id: StyleId) => 'styles/' + id + '-preview.webp'

// Only the most recent request may replace the active material.
export async function resolveStyle<T>(
  id: StyleId,
  load: (style: Style) => Promise<T>,
  current: () => boolean,
  release: (value: T) => void,
) {
  try {
    const asset = await load(styleFor(id))
    if (current()) return { status: 'ready', asset } as const
    release(asset)
  } catch {
    if (current()) return { status: 'failed' } as const
  }
  return { status: 'stale' } as const
}

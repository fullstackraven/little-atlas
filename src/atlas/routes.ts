export const pages = [
  'Explore',
  'Learn',
  'Discover',
  'Settings',
  'About',
] as const
export type Page = (typeof pages)[number]
export function route(hash: string) {
  const [tab, id] = hash.slice(1).split('/')
  const page = pages.find((p) => p === tab) ?? 'Explore'
  return { page, id }
}

// Only visits launched from a book should pop back to the reading position.
// Dock navigation can have the same parent hash without being a visit.
export function bookVisit(page: Page, viaLesson: boolean) {
  return viaLesson && (page === 'Learn' || page === 'Discover')
}

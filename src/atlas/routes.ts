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

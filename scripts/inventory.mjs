import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import clips from '../src/narration/manifest.json' with { type: 'json' }
import { places } from '../src/atlas/destinations.ts'

// Workbox injects both layers into the same versioned worker. Only core
// entries go to precache(). A recording ID hashes the script, not the MP3.
export async function inventory(files, directory = 'dist') {
  const paths = new Set(files.map((f) => f.url))
  const requirePath = (path) => {
    if (!paths.has(path)) throw Error('Missing offline asset: ' + path)
  }
  const essential = new Set()
  for (const [id, hashes] of Object.entries(clips)) {
    for (const hash of [hashes].flat()) {
      const path = 'narration/' + hash + '.mp3'
      requirePath(path)
      if (/^geo\.[a-z-]+$/.test(id) || id === 'atlas.welcome')
        essential.add(path)
    }
  }
  for (const place of places) {
    requirePath('locators/' + place.id + '.webp')
    if (place.postcard) requirePath(place.postcard)
    for (const photo of place.gallery) requirePath(photo.file)
  }
  const manifest = files.map((file) => {
    const { url, size } = file
    const deferred =
      url.startsWith('photography/field/') ||
      (url.startsWith('narration/') && !essential.has(url))
    const digest = createHash('sha256')
      .update(readFileSync(directory + '/' + url))
      .digest('base64')
    return { ...file, bytes: size, digest, deferred }
  })
  return { manifest, warnings: [] }
}

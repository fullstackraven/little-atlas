import { cacheNames, clientsClaim } from 'workbox-core'
import {
  addRoute,
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  getCacheKeyForURL,
  precache,
} from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { audioResponse, verified } from './media.mjs'

const entries = self.__WB_MANIFEST
const scope = self.registration.scope
const library = 'little-atlas-library-v1-' + scope
const legacy = ['little-atlas-narration-v1', 'little-atlas-field-photos-v1']
self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precache(entries.filter((item) => !item.deferred))

const assets = new Map()
for (const item of entries) {
  const url = new URL(item.url, scope).href
  const key = item.deferred
    ? url + '?atlas=' + encodeURIComponent(item.digest)
    : getCacheKeyForURL(url)
  assets.set(url, {
    ...item,
    url,
    key,
    cache: item.deferred ? library : cacheNames.precache,
  })
}
const inventory = [...assets.values()].filter((a) => a.digest)
const total = inventory.reduce((n, a) => n + a.bytes, 0)
const active = new Map()

async function restore(asset) {
  if (asset.deferred) {
    const previous = legacy[asset.url.endsWith('.mp3') ? 0 : 1]
    const old = await caches.match(asset.url, { cacheName: previous })
    if (old && (await verified(old.clone(), asset))) return old
  }
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), 20000)
  try {
    const response = await fetch(asset.url, {
      cache: 'no-store',
      signal: abort.signal,
    })
    if (!(await verified(response.clone(), asset)))
      throw Error('Incomplete resource')
    return response
  } finally {
    clearTimeout(timer)
  }
}

// A foreground reading and background preparation share one full transfer.
async function retrieve(asset) {
  const cache = await caches.open(asset.cache)
  const hit = await cache.match(asset.key)
  if (hit && (await verified(hit.clone(), asset))) return hit
  if (hit) await cache.delete(asset.key)
  if (!active.has(asset.key)) {
    const task = restore(asset)
      .then(async (response) => {
        await cache.put(asset.key, response.clone())
        const stored = await cache.match(asset.key)
        if (!stored || stored.status !== 200) throw Error('Storage unavailable')
        return stored
      })
      .finally(() => active.delete(asset.key))
    active.set(asset.key, task)
  }
  return (await active.get(asset.key)).clone()
}

// This route must precede Workbox's general precache route, including for
// the welcome and short geographic identifications installed with the shell.
registerRoute(
  ({ url }) =>
    url.href.startsWith(scope) &&
    /\/(narration\/[^/]+\.mp3|photography\/field\/[^/]+\.webp)$/.test(
      url.pathname,
    ),
  async ({ url, request }) => {
    try {
      const asset = assets.get(url.href)
      const full = asset
        ? await retrieve(asset)
        : await caches.match(url.href, {
            cacheName: library,
            ignoreSearch: true,
          })
      if (!full) return fetch(request)
      return url.pathname.endsWith('.mp3')
        ? audioResponse(full, request.headers.get('range'))
        : full
    } catch {
      // Quota or private browsing restrictions must not prevent online use.
      return fetch(request)
    }
  },
)
addRoute()
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

async function available() {
  const keys = new Set()
  for (const cache of [library, cacheNames.precache]) {
    for (const request of await (await caches.open(cache)).keys())
      keys.add(request.url)
  }
  return keys
}

async function prune(client, script) {
  // An older tab may still request its own media URLs after clientsClaim.
  const windows = await self.clients.matchAll({ includeUncontrolled: true })
  if (
    !assets.has(script) ||
    windows.some((w) => w.id !== client.id && w.url.startsWith(scope))
  )
    return
  const wanted = new Set(inventory.map((a) => a.key))
  const cache = await caches.open(library)
  for (const request of await cache.keys())
    if (!wanted.has(request.url)) await cache.delete(request)
  for (const name of legacy) {
    if (!(await caches.has(name))) continue
    const previous = await caches.open(name)
    for (const request of await previous.keys())
      if (request.url.startsWith(scope)) await previous.delete(request)
  }
}

let deferred = false
const listeners = new Set()
function report(state, bytes) {
  for (const client of listeners)
    client.postMessage({
      type: 'atlas-progress',
      state,
      progress: bytes / total,
    })
}

async function prepare(client, script) {
  const keys = await available()
  const queue = inventory.filter((a) => !keys.has(a.key))
  const missing = queue.reduce((n, a) => n + a.bytes, 0)
  let bytes = total - missing
  if (missing) {
    report('working', bytes)
    const storage = await navigator.storage?.estimate?.().catch(() => undefined)
    if (storage?.quota && storage.quota - storage.usage < missing)
      return report('later', bytes)
    let failures = 0,
      last = 0
    async function next() {
      while (!deferred && queue.length && failures < 4) {
        const asset = queue.pop()
        try {
          await retrieve(asset)
          bytes += asset.bytes
          if (performance.now() - last > 150) {
            last = performance.now()
            report('working', bytes)
          }
        } catch (error) {
          failures += error.name === 'QuotaExceededError' ? 4 : 1
        }
      }
    }
    await Promise.all(Array.from({ length: 4 }, next))
  }
  const final = missing ? await available() : keys
  const retained = inventory.reduce(
    (n, a) => n + (final.has(a.key) ? a.bytes : 0),
    0,
  )
  if (retained !== total) return report('later', retained)
  await prune(client, script).catch(() => {})
  report('ready', total)
}

// The active worker coordinates all tabs. A terminated worker needs no
// checkpoint beyond the verified entries already committed to Cache Storage.
let preparing
self.addEventListener('message', (event) => {
  if (event.data?.type === 'atlas-defer') deferred = true
  if (event.data?.type !== 'atlas-prepare' || !event.source) return
  deferred = false
  listeners.add(event.source)
  preparing ??= prepare(event.source, event.data.script)
    .catch(() => report('later', 0))
    .finally(() => {
      preparing = undefined
      listeners.clear()
    })
  event.waitUntil(preparing)
})

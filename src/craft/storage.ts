import { count, floor, peak } from './terrain.ts'

export const MAX_SAVED_PLANETS = 8
export type World = {
  id: string
  // Absent on a new draft. Edits carry the revision they started from.
  revision?: number
  version: 1
  topology: 'octa-6'
  created: number
  modified: number
  stage: number
  colors: string[]
  heights: Float32Array
  name: string
  preview?: string
}
export function fresh(): World {
  return {
    id: crypto.randomUUID(),
    version: 1,
    topology: 'octa-6',
    created: Date.now(),
    modified: Date.now(),
    stage: 0,
    name: '',
    colors: ['#ffcf54', '#f68539', '#e44d46', '#91bf65', '#518fda', '#b29061'],
    heights: new Float32Array(count),
  }
}
export function valid(w: World) {
  return (
    w?.version === 1 &&
    w.topology === 'octa-6' &&
    w.heights instanceof Float32Array &&
    w.heights.length === count &&
    w.heights.every((h) => h >= Math.fround(floor) && h <= Math.fround(peak)) &&
    Array.isArray(w.colors) &&
    w.colors.length === 6 &&
    w.colors.every((c) => typeof c === 'string' && /^#[\da-f]{6}$/i.test(c)) &&
    typeof w.name === 'string' &&
    (w.preview === undefined || typeof w.preview === 'string') &&
    Number.isInteger(w.stage) &&
    w.stage >= 0 &&
    w.stage <= 6 &&
    Number.isFinite(w.created) &&
    Number.isFinite(w.modified)
  )
}
let connection: Promise<IDBDatabase> | undefined
function database() {
  if (connection) return connection
  const attempt = new Promise<IDBDatabase>((resolve, reject) => {
    let blocked = false
    const req = indexedDB.open('little-atlas-planetcraft', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('worlds')
    req.onerror = () => reject(req.error)
    req.onblocked = () => {
      blocked = true
      reject(new Error('Planet storage blocked'))
    }
    req.onsuccess = () => {
      const db = req.result
      // A blocked request can still succeed after a later retry.
      if (blocked) {
        db.close()
        return
      }
      db.onversionchange = db.onclose = () => {
        db.close()
        if (connection === attempt) connection = undefined
      }
      resolve(db)
    }
  })
  connection = attempt
  void attempt.catch(() => {
    if (connection === attempt) connection = undefined
  })
  return attempt
}
async function transaction(mode: IDBTransactionMode) {
  const current = database()
  const db = await current
  try {
    return db.transaction('worlds', mode)
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'InvalidStateError'))
      throw error
    if (connection === current) connection = undefined
    return (await database()).transaction('worlds', mode)
  }
}
// The index owns orbital order. Moving a planet never rewrites its terrain.
type Index = { order: string[]; name: string }
export type Collection = { planets: World[]; draft?: World; name: string }
export class SystemFull extends Error {}
const legacy = 'saved'
export function migrate(saved?: World, draft?: World) {
  if (saved && (!valid(saved) || saved.stage !== 6))
    throw Error('Unreadable planet')
  if (draft && (!valid(draft) || draft.stage === 6))
    throw Error('Unreadable draft')
  // The old editor retained created when editing and reset it on replacement.
  const editing = saved && draft?.created === saved.created
  return {
    planets: saved ? [{ ...saved, id: legacy, revision: 1 }] : [],
    draft: draft && {
      ...draft,
      id: editing ? legacy : crypto.randomUUID(),
      revision: editing ? 1 : undefined,
    },
    name: '',
  }
}
function request<T>(req: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
async function readIndex(store: IDBObjectStore): Promise<Index> {
  const index = await request(store.get('system'))
  if (index !== undefined) {
    if (
      !Array.isArray(index.order) ||
      index.order.some(
        (id: unknown) =>
          typeof id !== 'string' || !id || id === 'system' || id === 'draft',
      ) ||
      new Set(index.order).size !== index.order.length ||
      index.order.length > MAX_SAVED_PLANETS ||
      typeof index.name !== 'string'
    )
      throw Error('Unreadable system')
    return index
  }
  const old = migrate(
    await request(store.get(legacy)),
    await request(store.get('draft')),
  )
  // Upgrade at the original key. Either all records and the marker commit
  // together, or the old database remains exactly as it was.
  if (old.planets.length) store.put(old.planets[0], legacy)
  if (old.draft) store.put(old.draft, 'draft')
  const next = { order: old.planets.map((w) => w.id), name: '' }
  store.add(next, 'system')
  return next
}
let settled = Promise.resolve()
function ordered<T>(fn: (store: IDBObjectStore, index: Index) => Promise<T>) {
  const op = settled.then(async () => {
    const tx = await transaction('readwrite')
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
    try {
      const store = tx.objectStore('worlds')
      const result = await fn(store, await readIndex(store))
      await done
      return result
    } catch (error) {
      try {
        tx.abort()
      } catch {
        /* Already aborted by IndexedDB. */
      }
      await done.catch(() => {})
      throw error
    }
  })
  settled = op.then(
    () => {},
    () => {},
  )
  return op
}
async function snapshot(
  store: IDBObjectStore,
  index: Index,
): Promise<Collection> {
  const planets: World[] = await Promise.all(
    index.order.map((id) => request(store.get(id))),
  )
  if (
    planets.some(
      (w, i) =>
        !valid(w) || w.stage !== 6 || w.id !== index.order[i] || !w.revision,
    )
  )
    throw Error('Unreadable planet')
  const draft: World | undefined = await request(store.get('draft'))
  if (draft && (!valid(draft) || !draft.id || draft.stage === 6))
    throw Error('Unreadable draft')
  return { planets, draft, name: index.name }
}
export function load() {
  return ordered(snapshot)
}
// Check capacity and acquire the single draft in one transaction.
export function beginWorld() {
  return ordered(async (store, index) => {
    const data = await snapshot(store, index)
    if (!data.draft && data.planets.length < MAX_SAVED_PLANETS) {
      data.draft = fresh()
      store.add(data.draft, 'draft')
    }
    return data
  })
}
export function checkSave(order: string[], world: World, current?: World) {
  if (!valid(world) || !world.id || ['system', 'draft'].includes(world.id))
    throw Error('Invalid planet')
  if (world.revision !== undefined) {
    if (!order.includes(world.id) || current?.revision !== world.revision)
      throw Error('Planet changed')
  } else {
    if (order.includes(world.id) || current) throw Error('Duplicate planet')
    if (order.length >= MAX_SAVED_PLANETS) throw new SystemFull()
  }
}
function sameDraft(a: World, b: World) {
  return a.id === b.id && a.revision === b.revision
}
export function write(world: World) {
  // Snapshot mutable terrain before queueing, even when the database is busy.
  const data = structuredClone(world)
  return ordered(async (store, index) => {
    const draft: World | undefined = await request(store.get('draft'))
    if (draft && !sameDraft(data, draft)) throw Error('Another draft is open')
    const current = await request(store.get(data.id))
    // A different tab can fill the final orbit. Let the active editor
    // checkpoint its unsaved work, but never commit a ninth world.
    try {
      checkSave(index.order, data, current)
    } catch (error) {
      if (!(error instanceof SystemFull) || data.stage === 6) throw error
    }
    data.modified = Date.now()
    if (data.stage !== 6) {
      store.put(data, 'draft')
      return data
    }
    if (!current) {
      index.order.push(data.id)
      store.put(index, 'system')
    }
    data.revision = (data.revision ?? 0) + 1
    store.put(data, data.id)
    store.delete('draft')
    return data
  })
}
export function discardDraft(world: World) {
  return ordered(async (store, index) => {
    const draft = await request(store.get('draft'))
    if (draft && !sameDraft(world, draft)) throw Error('Another draft is open')
    store.delete('draft')
    return snapshot(store, index)
  })
}
export function removePlanet(world: World) {
  return ordered(async (store, index) => {
    checkSave(index.order, world, await request(store.get(world.id)))
    const draft = await request(store.get('draft'))
    if (draft?.id === world.id) throw Error('Finish editing this planet first')
    index.order = index.order.filter((id) => id !== world.id)
    store.put(index, 'system')
    store.delete(world.id)
    return snapshot(store, index)
  })
}
export function renameSystem(name: string) {
  return ordered(async (store, index) => {
    index.name = name.trim().slice(0, 40)
    store.put(index, 'system')
    return index.name
  })
}

import { count, floor, peak } from './terrain.ts'

export type World = {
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
// One ordered stream across editor mounts. Capture mutable heights on enqueue.
let settled = Promise.resolve()
export async function load() {
  await settled
  const tx = await transaction('readonly')
  return new Promise<{
    world: World
    saved?: World
    damaged: boolean
    empty: boolean
  }>((resolve, reject) => {
    const store = tx.objectStore('worlds')
    const a = store.get('draft'),
      b = store.get('saved')
    tx.onabort = () => reject()
    tx.oncomplete = () => {
      const draft = valid(a.result) && a.result.stage < 6 ? a.result : undefined
      const saved: World | undefined =
        valid(b.result) && b.result.stage === 6 ? b.result : undefined
      resolve({
        empty: !draft && !saved,
        world: draft ?? (saved ? structuredClone(saved) : fresh()),
        saved,
        damaged: !!((a.result && !draft) || (b.result && !saved)),
      })
    }
  })
}
// A completed save exchanges both keys in a single transaction.
export async function write(world?: World) {
  const data = world && {
    ...world,
    modified: Date.now(),
    heights: world.heights.slice(),
  }
  const operation = settled.then(() => commit(data))
  settled = operation.catch(() => {})
  return operation
}
async function commit(data?: World) {
  const tx = await transaction('readwrite')
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject()
    const store = tx.objectStore('worlds')
    if (data) store.put(data, data.stage === 6 ? 'saved' : 'draft')
    if (!data || data.stage === 6) store.delete('draft')
  })
}

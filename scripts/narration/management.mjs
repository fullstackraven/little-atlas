import { createHash } from 'node:crypto'
import { entries, clips, hints, config } from './catalog.mjs'

// Same Git blob identifier reported by the recursive tree API. No second
// copy of any audio, and no import from the browser application.
export function blob(bytes) {
  return createHash('sha1')
    .update('blob ' + bytes.length + '\0')
    .update(bytes)
    .digest('hex')
}
export function owner(id) {
  const [group, key] = id.split('.')
  if (group === 'discover' || group === 'learn') return group + ':' + key
  if (group === 'geo') return 'geography:' + key
  if (group === 'planet') return 'learn:planet'
  if (group === 'layer') return 'learn:inside'
  if (group === 'hemisphere') return 'learn:halves'
  if (group === 'compass') return 'learn:directions'
  if (['plates', 'solar', 'field', 'volcano', 'motion'].includes(group))
    return 'learn:' + group
  return 'feature:' + id
}
export function contract(files) {
  return (
    JSON.stringify(
      {
        version: 1,
        config,
        entries,
        owners: Object.fromEntries(
          Object.keys(entries).map((id) => [id, owner(id)]),
        ),
        clips,
        hints,
        files,
      },
      null,
      2,
    ) + '\n'
  )
}
export function obsolete(previous, expected) {
  const needed = new Set(Object.values(expected).flat())
  return [...new Set(Object.values(previous).flat())].filter(
    (id) => /^[a-f0-9]{20}$/.test(id) && !needed.has(id),
  )
}

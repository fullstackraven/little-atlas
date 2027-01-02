import { blob, contract } from './management.mjs'
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { entries, clips, config, hints } from './catalog.mjs'
const folder = 'public/narration/'
let bytes = 0,
  available = 0
const files = {}
const valid = new Set()
for (const key of Object.keys(clips)) {
  const file = folder + key + '.mp3'
  if (!existsSync(file)) continue
  const mp3 = readFileSync(file)
  if (mp3.length < 1300 || mp3.toString('ascii', 0, 3) !== 'ID3') continue
  // FFmpeg embeds an Info header in each constant-rate MP3. Its stream
  // length excludes the ID3 tag. A truncated file must fail coverage.
  // MPEG-2 mono frames carry 4 header bytes and 9 side-information bytes.
  const info = mp3.indexOf('Info')
  if (
    info < 13 ||
    info + 16 > mp3.length ||
    mp3.readUInt32BE(info + 12) !== mp3.length - (info - 13)
  )
    continue
  files[key] = { bytes: mp3.length, blob: blob(mp3) }
  valid.add(key)
  bytes += mp3.length
}
// Give the offline renderer only clips which need to be created or repaired.
if (process.argv.includes('--pending')) {
  // A damaged stream can retain a plausible Info header and length.
  const registry = 'scripts/narration/studio.json'
  const known = existsSync(registry)
    ? JSON.parse(readFileSync(registry)).files
    : {}
  const pending = Object.fromEntries(
    Object.entries(clips).filter(
      ([key]) =>
        !valid.has(key) || (known[key] && known[key].blob !== files[key].blob),
    ),
  )
  console.log(JSON.stringify({ config, clips: pending, hints }))
  process.exitCode = 0
} else {
  const manifest = 'src/narration/manifest.json'
  const json = JSON.stringify(entries, null, 2) + '\n'
  const update = process.argv.includes('--write')
  const path = 'scripts/narration/studio.json'
  const output = contract(files)
  if (
    bytes > 96 * 1024 * 1024 ||
    Object.values(files).some((f) => f.bytes > 1800000)
  )
    throw Error('Narration budget exceeded')
  if (update && valid.size === Object.keys(clips).length) {
    writeFileSync(manifest, json)
    writeFileSync(path, output)
  }
  if (!existsSync(path) || readFileSync(path, 'utf8') !== output) {
    console.error(
      'Stale Studio narration catalog. Verify assets and run check.mjs --write.',
    )
    process.exitCode = 1
  }
  if (!existsSync(manifest) || readFileSync(manifest, 'utf8') !== json) {
    console.error(
      'Outdated narration manifest. Run npm run narration:generate.',
    )
    process.exitCode = 1
  }
  for (const [id, hash] of Object.entries(entries)) {
    const missing = [hash].flat().filter((h) => !valid.has(h))
    if (missing.length)
      console.error('Missing or invalid', id, missing.join(', '))
    else available++
  }
  const obsolete = (existsSync(folder) ? readdirSync(folder) : []).filter(
    (f) => f.endsWith('.mp3') && !clips[f.slice(0, -4)],
  )
  const total = Object.keys(entries).length
  if (obsolete.length)
    console.error('Obsolete files to review:', obsolete.join(', '))
  console.log(
    config.voice,
    available + '/' + total,
    'entries',
    valid.size + '/' + Object.keys(clips).length,
    'clips',
    bytes,
    'bytes',
  )
  if (available !== total || obsolete.length) process.exitCode = 1
}

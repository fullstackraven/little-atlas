import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

export function verifyPhoto(file, bytes) {
  const hash = createHash('sha256').update(bytes).digest('hex')
  assert.equal(file, 'photography/field/studio-' + hash + '.webp')
  assert.ok(bytes.length <= 524288 && bytes.length >= 32)
  assert.equal(bytes.toString('latin1', 0, 4), 'RIFF')
  assert.equal(bytes.readUInt32LE(4), bytes.length - 8)
  assert.equal(bytes.toString('latin1', 8, 16), 'WEBPVP8 ')
  const length = bytes.readUInt32LE(16)
  assert.equal(length + (length % 2) + 20, bytes.length)
  assert.equal(bytes.readUIntLE(23, 3), 0x2a019d)
  const w = bytes.readUInt16LE(26),
    h = bytes.readUInt16LE(28)
  assert.ok(w > 0 && w <= 1100 && h > 0 && h <= 1550)
  execFileSync(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-xerror',
      '-f',
      'webp_pipe',
      '-i',
      'pipe:0',
      '-frames:v',
      '1',
      '-f',
      'null',
      '-',
    ],
    { input: bytes, timeout: 10000 },
  )
}
export function photography(photos) {
  const seen = new Set()
  let active = 0
  for (const gallery of Object.values(photos)) {
    assert.ok(gallery.length >= 1 && gallery.length <= 10)
    assert.equal(gallery.length, new Set(gallery.map((p) => p.file)).size)
    for (const { file, credit, licenseUrl, source, alt } of gallery) {
      if (!file.startsWith('photography/')) continue
      for (const url of [source, licenseUrl]) {
        const parsed = new URL(url)
        assert.ok(
          parsed.protocol === 'https:' && !parsed.username && !parsed.password,
        )
      }
      if (seen.has(file)) continue
      seen.add(file)
      const size = statSync('public/' + file).size
      active += size
      if (file.startsWith('photography/field/studio-')) {
        assert.ok(size <= 524288 && alt.trim().length >= 8 && credit.trim())
        verifyPhoto(file, readFileSync('public/' + file))
      }
    }
  }
  const stored = readdirSync('public/photography', { recursive: true })
    .filter((f) => f.endsWith('.webp'))
    .reduce((n, f) => n + statSync('public/photography/' + f).size, 0)
  assert.ok(
    active <= 36 * 1024 * 1024 && stored <= 48 * 1024 * 1024,
    'Review the photography budget',
  )
}

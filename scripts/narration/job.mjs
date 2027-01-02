// Always run from the dispatch SHA on main. Never check out the proposed ref.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  appendFileSync,
  copyFileSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { repository, permitted, verify } from './guard.mjs'
const {
  PR,
  EXPECTED,
  GITHUB_SHA: base,
  STUDIO_BOT,
  RUNNER_TEMP,
  GH_TOKEN,
} = process.env
const step = process.argv[2]
const run = (cmd, ...args) =>
  execFileSync(cmd, args, {
    encoding: 'utf8',
    timeout: 60000,
    maxBuffer: 4 * 1024 * 1024,
  }).trim()
const git = (...args) => run('git', ...args)
const temp = RUNNER_TEMP + '/recordings'
const plan = RUNNER_TEMP + '/plan.json'
const audio = 'public/narration/'
const output = (name, value) =>
  appendFileSync(process.env.GITHUB_OUTPUT, name + '=' + value + '\n')
function current() {
  assert.equal(process.env.GITHUB_REPOSITORY, repository)
  assert.equal(process.env.GITHUB_REF, 'refs/heads/main')
  assert.equal(git('rev-parse', 'HEAD'), base)
  assert.match(PR, /^[1-9]\d{0,8}$/)
  const pr = JSON.parse(
    run('gh', 'api', 'repos/' + repository + '/pulls/' + PR),
  )
  return verify(pr, PR, EXPECTED, base, STUDIO_BOT)
}
if (step === 'stage') {
  current()
  git('fetch', '--no-tags', '--depth=2', 'origin', EXPECTED)
  assert.equal(git('show', '-s', '--format=%P', EXPECTED), base)
  const diff = git('diff', '--no-renames', '--raw', '-z', base, EXPECTED).split(
    '\0',
  )
  if (!diff.at(-1)) diff.pop()
  assert.ok(diff.length > 0 && diff.length <= 32 && diff.length % 2 === 0)
  const images = []
  for (let i = 0; i < diff.length; i += 2) {
    const [old, mode, , , status] = diff[i].split(' ')
    const path = diff[i + 1]
    assert.ok(permitted(path) && mode === '100644')
    const image = path.endsWith('.webp')
    assert.ok(
      image
        ? old === ':000000' && status === 'A'
        : old === ':100644' && status === 'M',
    )
    const ref = EXPECTED + ':' + path
    assert.ok(Number(git('cat-file', '-s', ref)) <= (image ? 524288 : 1048576))
    if (image) images.push(path.slice(7))
    writeFileSync(
      path,
      execFileSync('git', ['cat-file', 'blob', ref], { maxBuffer: 1048576 }),
    )
  }
  const referenced = new Set(
    Object.values(JSON.parse(readFileSync('src/atlas/photos.json')))
      .flat()
      .map((p) => p.file),
  )
  assert.ok(images.every((path) => referenced.has(path)))
} else if (step === 'plan') {
  const { entries } = await import('./catalog.mjs')
  const { obsolete } = await import('./management.mjs')
  const { clips } = JSON.parse(
    run('node', 'scripts/narration/check.mjs', '--pending'),
  )
  const pending = Object.keys(clips)
  const remove = obsolete(
    JSON.parse(readFileSync('src/narration/manifest.json')),
    entries,
  )
  assert.ok(
    pending.length <= 32 &&
      remove.length <= 32 &&
      Object.values(clips).join('').length <= 32000,
    'Split this edit before rendering',
  )
  writeFileSync(plan, JSON.stringify({ pending, remove }))
  for (const key of remove) {
    const path = audio + key + '.mp3'
    if (lstatSync(path, { throwIfNoEntry: false })) unlinkSync(path)
  }
  output('count', pending.length)
} else if (step === 'collect' || step === 'restore') {
  const { pending } = JSON.parse(readFileSync(plan))
  mkdirSync(temp, { recursive: true })
  if (step === 'restore')
    assert.deepEqual(
      readdirSync(temp).sort(),
      ['batch.txt', ...pending.map((k) => k + '.mp3')].sort(),
    )
  if (step === 'collect') writeFileSync(temp + '/batch.txt', EXPECTED)
  else assert.equal(readFileSync(temp + '/batch.txt', 'utf8'), EXPECTED)
  for (const key of pending) {
    assert.match(key, /^[a-f0-9]{20}$/)
    const name = key + '.mp3'
    const file = (step === 'collect' ? audio : temp + '/') + name
    const stat = lstatSync(file)
    assert.ok(stat.isFile() && stat.size <= 1800000)
    const info = JSON.parse(
      run(
        'ffprobe',
        '-v',
        'error',
        '-f',
        'mp3',
        '-show_streams',
        '-of',
        'json',
        file,
      ),
    )
    const [s] = info.streams
    assert.ok(
      info.streams.length === 1 &&
        s.codec_name === 'mp3' &&
        s.channels === 1 &&
        s.sample_rate === '24000' &&
        s.bit_rate === '56000' &&
        Number(s.duration) >= 0.18 &&
        Number(s.duration) < 260,
    )
    run(
      'ffmpeg',
      '-v',
      'error',
      '-xerror',
      '-f',
      'mp3',
      '-i',
      file,
      '-f',
      'null',
      '-',
    )
    copyFileSync(file, (step === 'collect' ? temp + '/' : audio) + name)
  }
  run('node', 'scripts/narration/check.mjs', '--write')
} else if (step === 'commit') {
  const branch = current()
  const { pending, remove } = JSON.parse(readFileSync(plan))
  const allowed = [
    'scripts/narration/studio.json',
    'src/narration/manifest.json',
    ...[...pending, ...remove].map((k) => audio + k + '.mp3'),
  ]
  git('read-tree', EXPECTED)
  git('add', '--', ...allowed)
  const changed = git('diff', '--cached', '--name-only', EXPECTED).split('\n')
  assert.ok(
    changed.every((p) => allowed.includes(p)),
    'No recording work left or unexpected output',
  )
  const sha = git(
    '-c',
    'user.name=github-actions[bot]',
    '-c',
    'user.email=41898282+github-actions[bot]@users.noreply.github.com',
    'commit-tree',
    git('write-tree'),
    '-p',
    EXPECTED,
    '-m',
    'Prepare narration for #' + PR + ' at ' + EXPECTED,
  )
  current()
  const auth = Buffer.from('x-access-token:' + GH_TOKEN).toString('base64')
  execFileSync('git', ['push', 'origin', sha + ':refs/heads/' + branch], {
    stdio: 'ignore',
    env: {
      ...process.env,
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
      GIT_CONFIG_VALUE_0: 'AUTHORIZATION: basic ' + auth,
    },
  })
  output('revision', sha)
  output('branch', branch)
} else throw Error('Unknown step')

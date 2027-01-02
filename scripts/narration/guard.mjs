import assert from 'node:assert/strict'
export const repository = 'fullstackraven/little-atlas'
export function verify(pr, number, head, base, bot) {
  const branch = pr.head.ref
  assert.match(head, /^[a-f0-9]{40}$/)
  assert.match(base, /^[a-f0-9]{40}$/)
  assert.match(branch, /^studio\/content\/[a-f0-9]{64}$/)
  assert.ok(bot && pr.user.login === bot && pr.user.type === 'Bot')
  assert.ok(pr.state === 'open' && pr.number === Number(number) && !pr.merged)
  for (const side of [pr.head, pr.base])
    assert.ok(side.repo.id === 1513323737 && side.repo.full_name === repository)
  assert.ok(
    pr.head.sha === head && pr.base.ref === 'main' && pr.base.sha === base,
  )
  assert.ok(
    pr.body.includes('<!-- studio:' + branch.slice(15) + ' -->') &&
      pr.body.includes('Base: ' + base),
  )
  return branch
}
export function permitted(path) {
  return /^(content\/(learn\/(lessons|earth|concepts|layers|world|narration|models|highlights|sources)|discover\/(natural|profiles))\.json|src\/atlas\/photos\.json|public\/photography\/field\/studio-[a-f0-9]{64}\.webp)$/.test(
    path,
  )
}

import assert from 'node:assert/strict'
import test from 'node:test'
import { inspectPublishing, recentCompletedDays } from '../scripts/check-publishing-freshness.mjs'

function posts(date, pakistan = 3, global = 3) {
  return Object.entries({ Pakistan: pakistan, Global: global }).flatMap(([scope, count]) =>
    Array.from({ length: count }, (_, index) => ({ id: `${date}-${scope}-${index}`, scope, publishedAt: `${date}T12:00:00+05:00` })))
}

test('the monitoring window rolls over at Pakistan midnight and spans calendar month boundaries', () => {
  assert.deepEqual(recentCompletedDays(new Date('2026-11-30T18:59:59Z'), 2), ['2026-11-28', '2026-11-29'])
  assert.deepEqual(recentCompletedDays(new Date('2026-11-30T19:00:00Z'), 2), ['2026-11-29', '2026-11-30'])
})

test('a latest edition cannot hide a missing day or an incomplete Vistagram batch', () => {
  const expectedDays = ['2026-11-24', '2026-11-25']
  const currentAffairs = { ok: true, days: [{ publication_date: '2026-11-25', story_count: 3 }] }
  const vistagram = { posts: [...posts('2026-11-24', 4, 2), ...posts('2026-11-25')] }
  assert.deepEqual(inspectPublishing(currentAffairs, vistagram, expectedDays), {
    currentAffairsMissing: ['2026-11-24'],
    vistagramIncomplete: [{ date: '2026-11-24', Pakistan: 4, Global: 2 }],
    passed: false,
  })
  assert.equal(inspectPublishing(currentAffairs, vistagram, [expectedDays[1]]).passed, true)
})

test('repeated post identities cannot count toward publication coverage', () => {
  const duplicate = posts('2026-11-24')[0]
  assert.throws(() => inspectPublishing({ ok: true, days: [] }, { posts: [duplicate, duplicate] }, []), /duplicate post/)
})

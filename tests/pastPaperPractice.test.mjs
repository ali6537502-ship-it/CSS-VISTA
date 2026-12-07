import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { test } from 'node:test'

const folder = new URL('../src/features/past-paper-practice/', import.meta.url)
const read = name => JSON.parse(readFileSync(new URL(name, folder), 'utf8'))
const subjects = read('catalogue.json')
const publisherKeys = read('../../../scripts/past-paper-reviews/publisher-keys.json')
const pack = subject => read('packs/' + subject + '.json')

test('only referenced, answerable MCQs reach a published pack', () => {
  assert.deepEqual(readdirSync(new URL('packs/', folder)).sort(), subjects.map(s => s.id + '.json').sort())
  for (const subject of subjects) {
    const papers = pack(subject.id)
    assert.ok(subject.papers.length > 0)
    assert.deepEqual(Object.keys(papers).sort(), subject.papers.map(p => p.id).sort())
    for (const entry of subject.papers) {
      const { questions, extracts } = papers[entry.id]
      assert.ok(questions.length > 0)
      assert.equal(entry.count, questions.length)
      assert.equal(new Set(questions.map(q => q.id)).size, questions.length)
      assert.deepEqual(new Set(extracts.map(e => e.id)), new Set(questions.map(q => q.extract)))
      for (const source of extracts) {
        assert.ok(source.source.trim())
        assert.equal(new URL(source.url).protocol, 'https:')
        assert.equal(source.lines, undefined)
      }
      const editorialPath = '../../../scripts/past-paper-reviews/' + subject.id + '-' + entry.id + '.json'
      const reviews = existsSync(new URL(editorialPath, folder)) ? read(editorialPath) : []
      const keyed = new Map(reviews.filter(r => r.answer).map(r => [r.id, r.answer]))
      const publisherIds = new Set()
      for (const [url, group] of Object.entries(publisherKeys[subject.id]?.[entry.id] || {})) {
        for (const [id, [answer, number]] of Object.entries(group)) {
          assert.ok(!keyed.has(id))
          keyed.set(id, answer)
          publisherIds.add(id)
          const q = questions.find(q => q.id === id)
          assert.deepEqual(q?.review.references, [{label: 'CSSPrep · Q' + number, url}])
        }
      }
      assert.deepEqual(new Set(questions.map(q => q.id)), new Set(keyed.keys()))
      for (const q of questions) {
        assert.ok(q.stem.trim() && q.choices.length >= 3 && q.choices.every(c => c.trim()))
        assert.equal(new Set(q.choices).size, q.choices.length)
        assert.ok(Number.isInteger(q.key.choice))
        assert.equal(q.choices[q.key.choice], keyed.get(q.id))
        assert.equal(Boolean(q.review.publisher), publisherIds.has(q.id))
        if (!q.review.publisher) assert.ok(q.review.explanation.trim().length > 20)
        assert.ok(q.review.references.length > 0)
        for (const ref of q.review.references) {
          assert.ok(ref.label.trim())
          assert.equal(new URL(ref.url).protocol, 'https:')
        }
      }
    }
  }
})

test('Sociology keeps its 17 sourced answers and original question numbers', () => {
  const qs = pack('sociology')['2001'].questions
  assert.deepEqual(qs.map(q => Number(q.number)), [1,2,3,4,5,6,7,9,11,12,13,14,15,16,17,18,20])
  assert.equal(qs.map(q => 'ABCD'[q.key.choice]).join(''), 'BACABBAABBAABAABB')
})

test('English keeps the original vocabulary directions and the reviewed answers', () => {
  const qs = pack('english-precis-and-composition')['2026'].questions
  assert.deepEqual(qs.map(q => Number(q.number)), [1,2,3,4,5,6,7,8,10,11,13,15,16,17,18,19])
  for (const q of qs) assert.match(q.instruction, Number(q.number) <= 10 ? /similar/ : /opposite/)
  assert.deepEqual(qs.map(q => q.choices[q.key.choice]), ['Conundrum','Clichéd','Elixir','Lure','Mysterious','Daydream','Luxurious','Dismay','Tailored','Evasiveness','Melancholy','Conscious','Impair','Malicious','Stillness','Vivacious'])
})

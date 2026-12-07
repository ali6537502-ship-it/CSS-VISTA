import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const folder = new URL('../src/features/past-paper-practice/', import.meta.url)
const read = name => JSON.parse(readFileSync(new URL(name, folder), 'utf8'))
const subjects = read('catalogue.json')
const pack = subject => read('packs/' + subject + '.json')

test('every catalogue entry opens a source-linked transcript and counts only usable choices', () => {
  for (const subject of subjects) {
    const papers = pack(subject.id)
    assert.equal(Object.keys(papers).length, subject.papers.length)
    for (const entry of subject.papers) {
      const { questions, extracts } = papers[entry.id]
      assert.ok(extracts.length)
      assert.equal(entry.count, questions.length)
      assert.equal(new Set(questions.map(q => q.id)).size, questions.length)
      for (const extract of extracts) {
        assert.match(extract.url, /^https?:\/\//)
        assert.ok(extract.lines.length)
      }
      for (const q of questions) {
        assert.ok(extracts.some(e => e.id === q.extract && !e.review))
        assert.ok(q.choices.length >= 3 && q.choices.every(c => c.trim()))
        if (q.key) assert.ok(q.choices[q.key.choice] && new URL(q.key.url).protocol === 'https:')
      }
    }
  }
})

test('recovered papers keep the printed numbering and references inside choices', () => {
  const numbers = Array.from({ length: 20 }, (_, i) => String(i + 1))
  for (const [subject, id] of [['sociology','2001'], ['mercantile-law','2002'], ['physics','2026-paper-ii']]) {
    assert.deepEqual(pack(subject)[id].questions.map(q => q.number), numbers)
  }
  assert.equal(pack('sociology')['2001'].questions[4].choices.length, 3)
  assert.equal(pack('physics')['2026-paper-ii'].questions[8].choices[3], 'Both (B) & (C)')
  const broken = pack('international-relations')['2002']
  assert.equal(broken.questions.at(-1).number, '5')
  assert.doesNotMatch(broken.questions.at(-1).choices.at(-1), /available original/)
  assert.ok(broken.extracts.some(e => e.lines.some(l => l.includes('after question 5'))))
})

test('vocabulary directions and reference answers stay with the right question', () => {
  const qs = pack('english-precis-and-composition')['2026'].questions
  assert.match(qs[9].instruction, /similar/)
  assert.match(qs[10].instruction, /opposite/)
  assert.equal(qs[0].choices[qs[0].key.choice], 'Conundrum')
  assert.equal(qs[10].choices[qs[10].key.choice], 'Evasiveness')
  assert.equal(qs[11].key, undefined)
})

test('Sociology 2001 keys match the independent review and expose the three uncertain items', () => {
  const paper = pack('sociology')['2001']
  assert.equal(paper.questions.map(q => q.key ? 'ABCD'[q.key.choice] : '-').join(''), 'BACABBA-A-BBAABAAB-B')
  assert.deepEqual(paper.questions.filter(q => !q.key).map(q => q.number), ['8','10','19'])
  for (const q of paper.questions) {
    assert.ok(q.review.explanation.length > 40)
    assert.ok(q.review.references.every(ref => ref.label && new URL(ref.url).protocol === 'https:'))
    if (q.key) assert.equal(q.key.url, q.review.references[0].url)
  }
  assert.match(paper.questions[18].review.explanation, /levirate/)
})

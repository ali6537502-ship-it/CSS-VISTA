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

test('coverage refers to printed question numbers on the 2026 papers', () => {
  for (const subject of subjects) {
    const papers = pack(subject.id)
    for (const paper of subject.papers.filter(p => p.year === 2026)) {
      const numbers = papers[paper.id].questions.map(q => Number(q.number))
      assert.equal(paper.printedCount, 20)
      assert.equal(new Set(numbers).size, paper.count)
      assert.ok(numbers.every(n => Number.isInteger(n) && n >= 1 && n <= paper.printedCount))
    }
  }
  const religion = pack('comparative-study-of-major-religions')['2026'].questions
  assert.equal(religion.length, 18)
  assert.ok(religion.every(q => !['3','6'].includes(q.number)))
  assert.ok(religion.every(q => q.choices.length === 4 && q.choices[3] === 'None of these'))
  const geography = pack('geography')['2026'].questions
  assert.equal(geography.length, 20)
  assert.ok(geography.every(q => !/None of these \d+$/.test(q.choices.at(-1))))
})

test('the 1983 vocabulary section includes the fourth archived option for item vi', () => {
  const qs = pack('english-precis-and-composition')['1983-vocabulary'].questions
  assert.equal(qs.length, 16)
  const item = qs.find(q => q.number === 'vi')
  assert.deepEqual(item.choices, ['expedient', 'nominal', 'provisional', 'sensitive'])
  assert.equal(item.choices[item.key.choice], 'provisional')
  assert.ok(item.review.references.some(r => r.url.includes('english-css-paper-1983')))
})

test('the 1989 vocabulary section keeps its three printed choices and direction', () => {
  const item = pack('english-precis-and-composition')['1989-vocabulary'].questions.find(q => q.number === 'i')
  assert.deepEqual(item.choices, ['Witty retort', 'Petty lie', 'Personal weakness.'])
  assert.equal(item.choices[item.key.choice], 'Personal weakness.')
  assert.match(item.instruction, /nearest in meaning/)
})

test('Everyday Science preserves the lettered items and year-specific answers', () => {
  const papers = pack('general-science-and-ability')
  const early = papers['1981-everyday-science']
  const item = early.questions.find(q => q.number === 'f')
  assert.deepEqual(item.choices, ['Convex', 'Concave', 'Cylindrical'])
  assert.equal(item.choices[item.key.choice], 'Concave')
  assert.equal(item.instruction, 'Fill in the blanks:')
  assert.deepEqual(early.extracts.map(e => e.url), ['https://vshyne.org/everyday-science-css-paper-1981/'])
  const planets = papers['1992-everyday-science'].questions.find(q => q.number === 'a')
  assert.match(planets.review.explanation, /1992.*Pluto.*2006/)
})

test('the separate Agriculture and Forestry papers retain their original sources', () => {
  const papers = pack('agriculture-and-forestry')
  for (const subject of ['agriculture', 'forestry']) {
    const {extracts, questions} = papers['2004-' + subject]
    assert.deepEqual(extracts.map(e => e.url), ['https://vshyne.org/' + subject + '-css-paper-2004/'])
    assert.ok(questions.every(q => q.review.publisher))
  }
})

test('the 2026 Statistics scan preserves mathematical choices and excludes ambiguous items', () => {
  const section = pack('statistics')['2026']
  const item = number => section.questions.find(q => q.number === number)
  assert.deepEqual(item('6').choices, ['((n+1)(2n+1))/6', '(n(n+1)(2n+1))/6', '(2n+1)/3', '(2n+1)/6'])
  assert.equal(item('6').key.choice, 2)
  assert.match(item('9').stem, /D⁻¹/)
  assert.match(item('10').stem, /e⁻²ˣ/)
  assert.deepEqual(item('15').choices, ['No solution', 'Infinite solution', 'Unique solution', 'All of these'])
  for (const n of ['5', '14', '19']) assert.equal(item(n), undefined)
})

test('regional papers preserve the exam numbering independently of the publisher', () => {
  for (const [subject, number, publisherNumber] of [['pashto','19','11'], ['balochi','19','8'], ['sindhi','20','10']]) {
    const section = pack(subject)['2026']
    const q = section.questions.find(item => item.number === number)
    assert.match(q.stem, /[\u0600-\u06ff]/u)
    assert.equal(q.review.references[0].label, 'CSSPrep · Q' + publisherNumber)
    assert.equal(section.extracts.find(e => e.id === q.extract).source, 'FPSC')
  }
})

test('embedded alternatives in the 1988 paper are preserved verbatim', () => {
  const item = pack('islamic-history-and-culture')['1988-paper-ii'].questions.find(q => q.number === 'a')
  assert.ok(item.stem.includes(item.choices.join('/')))
  assert.equal(item.choices[item.key.choice], 'Damascus')
  assert.match(item.instruction, /write the correct answer/)
})

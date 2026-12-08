import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const origin = process.env.CSSV_PRACTICE_ORIGIN || 'http://127.0.0.1:4318'
const catalogue = JSON.parse(readFileSync(new URL('../../src/features/past-paper-practice/catalogue.json', import.meta.url), 'utf8'))
const papers = catalogue.flatMap(s => s.papers)
const allPapers = papers.length + ' papers · ' + papers.reduce((sum, p) => sum + p.count, 0) + ' questions'
const base = origin + '/css-past-paper-mcqs'
const browser = await chromium.launch({ executablePath: process.env.CSSV_BROWSER_EXECUTABLE, headless: true })
try {
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const page = await phone.newPage()
  page.setDefaultTimeout(30000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const visit = url => page.goto(url, { waitUntil: 'domcontentloaded' })
  const check = value => page.getByText(value, { exact: true }).waitFor()
  const view = name => page.getByRole('navigation', { name: 'Paper views' }).getByRole('button', { name, exact: true })
  const region = page.getByRole('region', { name: 'Current question' })
  for (const width of [390, 1440]) {
    await page.setViewportSize({width, height: 844})
    await visit(origin)
    const entry = page.getByRole('navigation', {name: 'Past-paper practice'}).getByRole('link', {name:'CSS Past Paper MCQs', exact:true})
    assert.equal(await entry.getAttribute('href'), '/css-past-paper-mcqs')
    await entry.click()
    await page.getByRole('heading', {name:'CSS Past Paper MCQs', exact:true}).waitFor()
    await check(allPapers)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.setViewportSize({width:390, height:844})
  await visit(origin + '/css-mcqs/past-papers?subject=english-precis-and-composition&paper=2026')
  await region.waitFor()
  await page.getByRole('link', {name:'Browse papers'}).click()
  await check(allPapers)
  await page.getByRole('navigation', {name:'Paper list pages'}).getByRole('button', {name:'Next'}).click()
  await check('Page 2 of ' + Math.ceil(papers.length / 12))
  await page.getByLabel('Subject', {exact:true}).selectOption('pakistan-affairs')
  await page.getByLabel('Exam year', {exact:true}).selectOption('2024')
  await check('1 paper · 16 questions')
  await visit(base + '?subject=physics&paper=missing')
  await check('This selection has no published answer set. Choose an available paper below.')
  await check(allPapers)

  for (const [subject, year] of [['sociology','2001'], ['english-precis-and-composition','2026'], ['pakistan-affairs','2024']]) {
    const packUrl = new URL('../../src/features/past-paper-practice/packs/' + subject + '.json', import.meta.url)
    const { questions: qs } = JSON.parse(readFileSync(packUrl, 'utf8'))[year]
    const n = qs.length
    const key = 'cssv:paper-practice:v1:' + subject + ':' + year
    await visit(base + '?subject=' + subject + '&year=' + year)
    await check('1 paper · ' + n + ' questions')
    await page.evaluate(({key, id, choice}) => {
      sessionStorage.setItem(key, JSON.stringify({ answers: { [id]: choice, obsolete: 2 }, current: 'obsolete', view: 'transcript' }))
    }, {key, id:qs[0].id, choice:qs[0].key.choice})
    await page.getByRole('link', {name: new RegExp(n + ' (?:practice questions|of [0-9]+ questions available)')}).click()
    await region.getByRole('heading', {name:qs[0].stem, exact:true}).waitFor()
    assert.ok(await region.getByRole('radio').nth(qs[0].key.choice).isChecked())
    assert.equal(await page.getByRole('button', { name: 'Full transcript' }).count(), 0)
    assert.equal(await page.getByRole('complementary', {name:'Question navigator'}).getByRole('button').count(), n)
    assert.deepEqual(await page.evaluate(key => JSON.parse(sessionStorage.getItem(key)).answers, key), {[qs[0].id]:qs[0].key.choice})

    for (const [i,q] of qs.entries()) {
      await region.getByRole('heading', {name:q.stem, exact:true}).waitFor()
      await check('Question ' + (i+1) + ' of ' + n + ' · Paper Q' + q.number)
      if (q.instruction) await region.getByText(q.instruction, {exact:true}).waitFor()
      assert.ok(await region.getByRole('link').count() > 0)
      if (i === 1) {
        await region.getByRole('button', {name:'Skip question'}).click()
        continue
      }
      const choice = i === 2 ? (q.key.choice + 1) % q.choices.length : q.key.choice
      await region.getByRole('radio').nth(choice).check()
      await region.getByRole('button', {name:i === n-1 ? 'Review answers' : 'Next question'}).click()
    }
    await check('Score: ' + (n-2) + ' / ' + n)
    await check((n-1) + ' answered · ' + (n-2) + ' correct · 1 incorrect · 1 skipped')
    await page.reload({waitUntil:'domcontentloaded'})
    await check('Score: ' + (n-2) + ' / ' + n)
    const list = page.getByRole('list').filter({has:page.getByRole('button', {name:'Q' + qs[0].number + '. ' + qs[0].stem, exact:true})})
    for (const [i,q] of qs.entries()) {
      const row = list.getByRole('listitem').nth(i)
      await row.getByText('Answer · ' + String.fromCharCode(65 + q.key.choice) + '. ' + q.choices[q.key.choice], {exact:true}).waitFor()
      await row.getByText(q.review.publisher ? 'Third-party answer key' : 'Independently checked', {exact:true}).waitFor()
      if (q.review.explanation) await row.getByText(q.review.explanation, {exact:true}).waitFor()
      for (const ref of q.review.references) assert.equal(await row.getByRole('link', {name:ref.label, exact:true}).getAttribute('href'), ref.url)
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.getByRole('button', {name:'Go to first unanswered'}).click()
    await region.getByRole('radio').nth(qs[1].key.choice).check()
    await region.getByRole('button', {name:'Next question'}).click()
    await region.getByRole('radio').nth(qs[2].key.choice).check()
    await view('Review answers').click()
    await check('Score: ' + n + ' / ' + n)
    page.once('dialog', d => d.accept())
    await page.getByRole('button', {name:'Start again'}).click()
    await check('0 of ' + n + ' answered')
    assert.equal(await region.locator('input:checked').count(), 0)
    await page.getByRole('link', {name:'Browse papers'}).click()
    await check(allPapers)
    console.log(subject + ' ' + year + ': checked all ' + n + ' answer choices and source labels, scoring, saved progress, and restart.')
  }
  assert.deepEqual(errors,[])
  console.log('Mobile practice checks passed on ' + origin)
} finally {
  await browser.close()
}

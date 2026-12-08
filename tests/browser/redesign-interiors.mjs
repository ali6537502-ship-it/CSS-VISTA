// The fixture supplies an empty learner and blocks external services. Native
// persistence and owner authority are exercised by the separate native suites.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { fixture, settled } from './redesign-fixture.mjs'

const folder = 'docs/redesign/images'
const routes = [
  ['papers', '/past-papers'], ['books', '/books'], ['questions', '/css-mcqs'],
  ['grammar', '/grammar-course?day=1'], ['syllabus', '/css-vista'],
  ['writing', '/answer-writing'], ['signin', '/account'], ['science', '/gsa-tutor'],
  ['workspace', '/account/dashboard'], ['planner', '/account/tasks'], ['partner', '/100-million-trees'],
]
const results = []
const findings = []
const errors = []
const axe = readFileSync('tests/browser/node_modules/axe-core/axe.min.js', 'utf8')
for (const mobile of [false, true]) {
  const f = await fixture({ mobile })
  try {
    for (const [name, path] of routes) {
      const { page } = f
      f.state.owner = path.startsWith('/account/') ? 'redesign-learner-a' : null
      await settled(page, path)
      if (name === 'writing') {
        await page.getByLabel('Main answer', {exact:true}).fill('Parliamentary oversight supports accountability.')
        await page.getByRole('button', {name:'Save in browser'}).click()
        await page.getByRole('button', {name:/^Saved/}).waitFor()
      }
      if (name === 'science') await page.frameLocator('iframe').locator('.hero').first().waitFor()
      if (name === 'books') await page.locator('.book-stage img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
      if (name === 'signin') await page.getByLabel('Email address', {exact:true}).waitFor()
      await page.evaluate(() => window.scrollTo({top:0, behavior:'instant'}))
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const width = page.viewportSize().width
      const overflowing = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
      const file = 'interior-' + name + '-' + (mobile ? 'mobile' : 'desktop') + '.png'
      await page.screenshot({ path: folder + '/' + file })
      results.push({ path, width, file, overflowing })
      if (['papers','books','questions','workspace','writing','signin'].includes(name)) {
        await page.addScriptTag({ content: axe })
        const issues = await page.evaluate(async () => (await window.axe.run({runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']})).violations.map(v => ({id:v.id, nodes:v.nodes.map(n => ({target:n.target, detail:n.failureSummary}))})))
        findings.push({ path, width, issues })
      }
      if (name === 'papers') {
        const input = page.getByRole('textbox', { name: 'Search past papers' })
        await input.fill('zzzznonexistentpaper')
        await page.getByText('No papers match your filters').waitFor()
        await input.fill('')
        await page.getByRole('navigation', {name:'Past paper archive pages'}).first().waitFor()
        if (mobile) {
          const jump = page.locator('.interior-jump > summary')
          await jump.focus()
          await page.keyboard.press('Enter')
          await page.locator('.interior-jump').getByRole('link', {name:'Books by Sir Ali'}).click()
          await page.getByRole('heading', {name:'Books by Sir Ali', exact:true}).waitFor()
          assert.equal(await page.locator('.interior-jump[open]').count(), 0)
        } else {
          await page.locator('.interior-index').getByRole('button', {name:'Search all resources'}).click()
          await page.getByRole('dialog', {name:'Search CSS Vista'}).waitFor()
          await page.keyboard.press('Escape')
          assert.equal(await page.locator('dialog[open]').count(), 0)
        }
      }
    }
    errors.push(...f.errors)
  } finally { await f.browser.close() }
}
writeFileSync('docs/redesign/checks/interiors.json', JSON.stringify({ results, findings, errors }, null, 2))
assert.deepEqual(errors, [])
assert.deepEqual(results.filter(r => r.overflowing), [])
assert.deepEqual(findings.filter(r => r.issues.length).map(r => [r.path,r.width,r.issues.map(i=>i.id)]), [])
console.log(results.length + ' desktop and mobile surfaces, archive filtering, section navigation and search passed')

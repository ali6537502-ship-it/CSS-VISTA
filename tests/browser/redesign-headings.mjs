import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const origin = process.env.CSSV_TEST_BROWSER_ORIGIN || 'https://127.0.0.1:3446'
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname) ||
    process.env.CI !== 'true' || process.env.CSSV_DB_NAME !== 'cssvista_briefing_test') {
  throw Error('A loopback disposable database is required')
}

const email = `headings-${Date.now()}@example.invalid`
execFileSync('php', ['tests/current-affairs/setup.php', 'user', email], { stdio: 'pipe' })
const browser = await chromium.launch({ executablePath: process.env.CSSV_BROWSER_EXECUTABLE, headless: true })
const context = await browser.newContext({ ignoreHTTPSErrors: true, reducedMotion: 'reduce' })
await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
const page = await context.newPage()
const axe = readFileSync('tests/browser/node_modules/axe-core/axe.min.js', 'utf8')
const checks = [], errors = []
page.on('pageerror', e => errors.push(e.message))
const cases = [
  ['/resources', '.vista-title-block', 'resources'],
  ['/journal', '.vista-title-block', 'journal'],
  ['/journal/opinion-machines-at-war', '.journal-byline'],
  ['/vistagram', '.vista-title-block'],
  ['/vistagram/vaccines-immune-memory-gsa', '.article-masthead'],
  ['/study-material/islamic-studies/islam-and-the-world', '.reading-masthead'],
  ['/study-material/islamic-studies/sirah-of-the-prophet/diplomat', '.reading-masthead', 'reference'],
  ['/study-material/optional/law', '.reading-masthead'],
  ['/study-material/essay-themes/extremism-intolerance-and-social-cohesion', '.reading-masthead'],
  ['/five-minute', '.quiz-console', 'quiz'],
  ['/gk/quiz', '.quiz-console'],
  ['/study-planner', '.pl-page-header'],
  ['/account/dashboard', '.ws-page-heading', 'workspace'],
  ['/account/progress', '.ws-page-heading'],
  ['/account/english', '.ws-page-heading', 'daily-english'],
  ['/account/practice', '.ws-page-heading', 'science'],
  ['/account/subjects', '.ws-page-heading'],
  ['/sadiaali/login', '.owner-access-heading'],
  ['/account/settings', '.account-settings-heading'],
  ['/account/current-affairs/archive', '.ca-heading'],
]
try {
  const login = await context.request.post(origin + '/api/auth/login.php', { data: {email, password: 'TEST ONLY native fixture password'} })
  assert.equal(login.status(), 200)
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width > 400 ? 1000 : 844 })
    for (const [path, selector, image] of cases) {
      const documentResponse = await page.goto(origin + path)
      assert.equal(documentResponse.status(), 200, path + ' document status')
      const heading = page.locator(selector + ' h1:visible').first()
      try {
        await heading.waitFor({timeout: 15000})
      } catch (error) {
        throw new Error(path + ' opened ' + page.url() + ' with headings ' + (await page.locator('h1:visible').allInnerTexts()).join(', '), {cause:error})
      }
      if (image === 'journal') await page.locator('[data-cssv-ad-state="loading"]').waitFor({state:'hidden'})
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}))
      const size = await heading.evaluate(el => parseFloat(getComputedStyle(el).fontSize))
      assert.ok(size >= (selector === '.quiz-console' ? 20 : 26), path + ' heading is ' + size + 'px')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), path + ' overflows')
      await page.addScriptTag({content: axe})
      const issues = await page.evaluate(async selector => (await window.axe.run(selector, {runOnly:['color-contrast','button-name','link-name','heading-order']})).violations.map(v => ({rule:v.id, targets:v.nodes.map(n=>n.target)})), selector)
      checks.push({path, width, heading:await heading.innerText(), size, issues})
      if (image) {
        if (image === 'daily-english') await page.getByRole('heading', {name:'20 Vocabulary Words', exact:true}).waitFor()
        if (image === 'workspace') await page.getByRole('link',{name:/Start grammar day 1|Resume this activity/}).waitFor()
        await page.screenshot({path:`docs/redesign/images/recheck-${image}-${width === 390 ? 'mobile':'desktop'}.png`})
      }
      if (image === 'reference') {
        const language = page.getByRole('group',{name:'Reading language'})
        await language.getByRole('button',{name:'English',exact:true}).focus()
        await page.keyboard.press('Enter')
        assert.equal(await language.getByRole('button',{name:'English',exact:true}).getAttribute('aria-pressed'), 'true')
      }
    }
  }
  await page.goto(origin+'/account/dashboard')
  const start = page.locator('.desk-start')
  await start.waitFor()
  await start.focus()
  const reduced = await start.evaluate(el => parseFloat(getComputedStyle(el).transitionDuration))
  await page.emulateMedia({reducedMotion:'no-preference'})
  const normal = await start.evaluate(el => parseFloat(getComputedStyle(el).transitionDuration))
  assert.ok(reduced < .001 && normal > .05, 'short transitions respect system motion preference')
  assert.deepEqual(checks.filter(c => c.issues.length), [])
  assert.deepEqual(errors, [])
  console.log(checks.length + ' rendered mastheads checked, keyboard language selection and motion preferences passed')
} finally {
  writeFileSync('docs/redesign/checks/headings.json', JSON.stringify({checks, errors}, null, 2))
  await browser.close()
}

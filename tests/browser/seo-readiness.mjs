/** Read-only, public-page browser regression checks against a Hostinger artifact.
 * Run: npm ci --prefix tests/browser --ignore-scripts
 *      CSSV_BROWSER_EXECUTABLE=/usr/bin/chromium node tests/browser/seo-readiness.mjs
 * No PHP, account login, saved progress or backend mutation is used.
 */
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { startArtifactPreview } from './artifact-preview.mjs'
import journalTranscripts from '../../src/data/journalTranscripts.generated.json' with { type: 'json' }

const root = fileURLToPath(new URL('../../', import.meta.url))
const docRoot = resolve(root, process.env.CSSV_SEO_ARTIFACT || 'dist')
const { server, origin } = await startArtifactPreview(docRoot)
const browser = await chromium.launch({ executablePath: process.env.CSSV_BROWSER_EXECUTABLE || '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] })
const report = { observedAt: new Date().toISOString(), artifact: docRoot, method: 'Loopback resolver preview; desktop/mobile lab browser checks, no account data or backend writes.', pages: [] }
const paths = [
  '/',
  '/study-material/optional/accounting-and-auditing/paper-i-financial-accounting-50-marks',
  '/study-material/optional/business-administration/management', '/fpsc-updates',
  '/study-material/islamic-studies/introduction-to-islam/01-concept-of-islam-submission-faith-and-excellence',


  '/journal',
  ...journalTranscripts.articles.map(article => `/journal/${article.slug}`),
  '/journal/seo-audit-deliberately-missing-20261018',






  '/study-material/optional/constitutional-law/constitutional-history-of-pakistan',
  '/study-material/optional/constitutional-law/judiciary-judicial-independence-and-judicial-review',
  '/css-2026-written-result',
  '/past-papers/ppsc/2024', '/past-papers/css/2025',
  '/subjects/compulsory/current-affairs', '/subjects/selector', '/css-eligibility-calculator', '/grammar-course',
  '/vistagram/pakistan-financial-inclusion-digital-finance',
  '/vistagram/seo-audit-deliberately-missing-20261014',
  '/seo-audit-deliberately-missing-20261014',
]
function schemaTypes(schemas) {
  return schemas.flatMap(schema => [...(Array.isArray(schema['@type']) ? schema['@type'] : [schema['@type']]), ...schemaTypes(schema['@graph'] || [])]).filter(Boolean)
}
try {
  for (const path of paths) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    // All dependencies in this smoke test must come from the local artifact.
    await context.route('**/*', route => {
      const request = route.request(), url = new URL(request.url())
      if (request.method() !== 'GET' || url.origin !== origin || url.pathname.startsWith('/api/')) return route.abort('blockedbyclient')
      return route.continue()
    })
    const page = await context.newPage(), errors = [], studyMetadataRequests = []
    // The static foundation preview is readable before client activation. Wait
    // for the real catalogue request before exercising its lesson button.
    const grammarReady = path === '/grammar-course'
      ? page.waitForResponse(response => new URL(response.url()).pathname === '/grammar/v5/index.json')
      : undefined
    page.on('request', (request) => { if (/\/studyMaterialMeta-[^/]+\.js/.test(request.url())) studyMetadataRequests.push(new URL(request.url()).pathname) })
    page.on('pageerror', error => errors.push(error.message))
    const response = await page.goto(origin + path, { waitUntil: 'networkidle' })
    const rawHTML = await response.text()
    await page.locator('main').first().waitFor()
    // Lazy route chunks can settle after network-idle while React transitions.
    await page.locator('h1').first().waitFor({ timeout: 15000 })
    if (/^\/past-papers\/(?:css|ppsc)\/\d{4}$/.test(path)) {
      await page.getByRole('textbox', { name: 'Search past papers', exact: true }).waitFor()
    }
    await page.evaluate(() => document.fonts.ready)
    const state = await page.evaluate(() => ({
      title: document.title,
      canonical: [...document.querySelectorAll('link[rel=canonical]')].map(node => node.href),
      robots: [...document.querySelectorAll('meta[name=robots]')].map(node => node.content),
      h1: [...document.querySelectorAll('h1')].map(node => node.textContent.trim()),
      mainCharacters: document.querySelector('main').innerText.length,
      schemas: [...document.querySelectorAll('script[type="application/ld+json"]')].map(node => JSON.parse(node.textContent)),
      adLoaders: [...document.scripts].filter(node => /adsbygoogle/.test(node.src)).length,
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
    }))
    const record = { path, status: response.status(), rawHTMLCharacters: rawHTML.length, ...state, errors }
    report.pages.push(record)
    assert.deepEqual(errors, [], `${path}: JavaScript errors`)
    const missing = path.includes('deliberately-missing')
    assert.equal(record.status, missing ? 404 : 200, `${path}: HTTP status`)
    assert.equal(state.overflow, false, `${path}: mobile overflow`)
    if (missing) {
      assert.ok(state.robots.some(value => value.includes('noindex')), 'Missing route must stay noindex')
      assert.equal(state.adLoaders, 0, 'Missing route must not load ads')
      assert.deepEqual(state.canonical, [], 'Missing route must not claim an article canonical after rendering')
    } else {
      assert.deepEqual(state.canonical, [`https://www.css-vista.com${path === '/' ? '/' : path}`], `${path}: canonical after rendering`)
      assert.ok(state.h1.length, `${path}: meaningful heading`)
    }
    if (path === '/subjects/compulsory/current-affairs') {
      assert.ok(rawHTML.includes('Topic-wise syllabus breakdown'), 'Initial HTML contains the free subject guide')
      assert.ok(state.h1.includes('Current Affairs'), 'Browser opens the free subject guide')
      assert.ok(!rawHTML.includes('CSS Vista Pro is temporarily unavailable'), 'Retired Pro notice is absent')
      assert.ok(state.robots.every(value => /noindex/.test(value)), 'Subject retains its noindex policy')
      assert.equal(state.adLoaders, 0, 'Subject retains its ad-free policy')
    }
    if (/^\/past-papers\/(?:css|ppsc)\/\d{4}$/.test(path)) {
      assert.equal(new URL(page.url()).search, '', `${path}: defaults stay in the pathname`)
      assert.ok(state.robots.every(value => !/noindex/i.test(value)), `${path}: canonical collection stays indexable after rendering`)
      await page.setViewportSize({ width: 320, height: 844 })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${path}: archive filters fit a 320px viewport`)
      await page.setViewportSize({ width: 390, height: 844 })
      await page.getByRole('textbox', { name: 'Search past papers', exact: true }).fill('english')
      await page.waitForURL('**/*search=english*')
      await page.waitForFunction(() => document.querySelector('meta[name="robots"]')?.content.includes('noindex'))
      assert.equal(new URL(page.url()).searchParams.get('exam'), null)
      assert.equal(new URL(page.url()).searchParams.get('year'), null)
      const yearFilter = page.getByRole('combobox', { name: 'Year', exact: true })
      await yearFilter.selectOption('All')
      await page.waitForURL('**/*year=All*')
      await page.reload()
      await page.getByRole('combobox', { name: 'Year', exact: true }).waitFor()
      assert.equal(await page.getByRole('combobox', { name: 'Year', exact: true }).inputValue(), 'All', 'Explicit all-years filter survives refresh')
      await page.getByRole('textbox', { name: 'Search past papers', exact: true }).fill('')
      await page.waitForURL(url => !url.searchParams.has('search') && url.searchParams.get('year') === 'All')
      await page.waitForFunction(() => document.querySelector('meta[name="robots"]')?.content.includes('noindex'))
      await page.getByRole('combobox', { name: 'Year', exact: true }).selectOption(path.split('/').at(-1))
      await page.waitForURL(url => !url.search)
      await page.waitForFunction(() => !document.querySelector('meta[name="robots"]')?.content.includes('noindex'))
    }
    if (path.includes('/study-material/') && path.split('/').length > 4) {
      const types = schemaTypes(state.schemas)
      assert.ok(types.includes('Article') && types.includes('BreadcrumbList'), `${path}: preserve substantive article/breadcrumb schema after rendering`)
    }
    if (path.startsWith('/study-material/optional/') && path.split('/').length > 4) {
      await page.locator('main article h2').first().waitFor()
      assert.equal(await page.locator('[data-cssv-ad-state="error"]').count(), 0, 'Actual optional notes load beyond the heading and skeleton')
      const payload = await (await context.request.get(origin + path + '.json')).json()
      const headings = payload.blocks.filter(block => block.kind === 'heading')
      const firstLevel = Math.min(...headings.map(block => block.level))
      const expected = headings.map((block, index) => ({ id: `section-${index}`, tag: `H${Math.min(6, block.level - firstLevel + 2)}` }))
      const rendered = await page.locator('main article [id^="section-"]').evaluateAll(nodes => nodes.map(node => ({ id: node.id, tag: node.tagName })))
      assert.deepEqual(rendered, expected, 'Note headings retain the source hierarchy below the page title')
      const staticHeadings = await page.evaluate(html => [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('article [id^="section-"]')].map(node => ({ id: node.id, tag: node.tagName })), rawHTML)
      assert.deepEqual(staticHeadings, expected, 'Initial HTML and reader have the same note hierarchy')
      const contents = page.getByRole('navigation', { name: 'On this page', exact: true })
      if (await contents.count()) {
        const link = contents.getByRole('link').last()
        const target = await link.getAttribute('href')
        await link.click()
        assert.ok(await page.locator(target).isVisible(), 'The contents link reaches the actual section')
      }
    }
    if (['/subjects/selector', '/css-eligibility-calculator', '/grammar-course'].includes(path)) {
      assert.equal(state.adLoaders, 0, `${path}: focused learning remains ad-free`)
    }
    if (path === '/vistagram/pakistan-financial-inclusion-digital-finance') {
      assert.ok(state.robots.some(value => value.includes('noindex')), 'Vistagram publication/indexing hold remains in effect')
      assert.equal(state.adLoaders, 0, 'Vistagram remains ad-free')
      assert.ok(schemaTypes(state.schemas).includes('Article'), 'Vistagram preserves article schema')
      assert.ok(await page.getByRole('heading', { name: 'What financial inclusion means', exact: true }).count(), 'Full Vistagram article body is present')
    }
    if (path === '/journal') {
      assert.equal(await page.locator('#archive-text details').count(), 6, 'All six archive entry points remain available')
      await page.locator('#opinion-ali-hassan-text > summary').click()
      assert.ok(await page.locator('#opinion-ali-hassan-text a[href="/journal/opinion-ali-hassan"]').isVisible(), 'The archive links to the complete text')
      for (const article of journalTranscripts.articles) assert.ok(rawHTML.includes(`href="/journal/${article.slug}"`), 'Every article is discoverable without JavaScript')
    }
    if (path.startsWith('/journal/') && !missing) {
      const article = journalTranscripts.articles.find(article => path === `/journal/${article.slug}`)
      const copy = page.locator('.journal-archive-copy')
      await copy.waitFor()
      assert.equal(state.adLoaders, 0, 'Archive text pages remain ad-free during editorial review')
      assert.ok(state.robots.every(value => !value.includes('noindex')), 'A valid archive article stays indexable')
      assert.deepEqual(state.h1, [article.title], 'The article has its own exact title')
      assert.ok(rawHTML.includes(article.title.replaceAll('&', '&amp;')), 'Article title is present before JavaScript')
      const text = await copy.innerText()
      // The existing production plugin converts em dashes to hyphens; Markdown headings render without their markers.
      const opening = article.body.split('\n\n')[0].replace(/^#{1,3}\s+/, '').replaceAll('—', '-')
      assert.ok(text.includes(opening), 'The original opening is preserved through production typography')
      for (const note of article.editorialNotes) {
        assert.ok(text.includes(note.body.replaceAll('—', '-')), 'Dated clarification remains visible')
        for (const source of note.sources) assert.ok(await copy.locator(`a[href="${source.url}"]`).count(), 'Existing primary source links remain usable')
      }
      assert.equal(await copy.locator('footer a').count(), article.imageSources.length, 'Every original page image remains accessible')
      await page.setViewportSize({ width: 320, height: 844 })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Article fits a 320px viewport')
      await page.setViewportSize({ width: 390, height: 844 })
      record.editorialClarifications = article.editorialNotes.length
    }
    if (path.includes('/constitutional-law/')) {
      const main = page.locator('main').first()
      await main.locator('a[href="https://na.gov.pk/uploads/documents/691ec19a6a212_270.pdf"]').first().waitFor()
      assert.ok(rawHTML.includes('691ec19a6a212_270.pdf'), 'Official constitutional source is present before JavaScript')
      assert.ok((await main.innerText()).includes('Twenty-seventh'), 'Real notes include the later enacted amendment')
    }
    if (path === '/css-2026-written-result') {
      assert.ok(rawHTML.includes('476-candidates-clear-css-written-examination'), 'Static result context includes the inspected APP report')
      assert.ok(await page.locator('a[href*="app.com.pk/national/476-candidates"]').count(), 'Result context source remains accessible after rendering')
    }
    if (path === '/subjects/selector') {
      await page.getByLabel('Your academic background').selectOption('Social Sciences / Arts')
      for (let step = 0; step < 3; step++) await page.getByRole('button', { name: 'Next', exact: true }).click()
      await page.getByRole('button', { name: 'Generate suggestions', exact: true }).click()
      record.result = await page.locator('main').first().innerText()
      assert.equal(await page.getByText(/Valid - 600\/600 marks/).count(), 2, 'Both suggested combinations must satisfy 600 marks')
      assert.ok(!record.result.includes('Total is 900'), 'Never generate invalid 900-mark combinations')
    }
    if (path === '/css-eligibility-calculator') {
      const birthYear = new Date().getFullYear() - 25
      await page.getByPlaceholder('15 / 06 / 1998').fill(`15 / 06 / ${birthYear}`)
      await page.getByRole('button', { name: 'Calculate My CSS Eligibility' }).click()
      assert.ok(await page.getByText('Eligible', { exact: true }).count(), 'Calculator produces an age-eligible result')
      record.result = await page.locator('main').first().innerText()
    }
    if (path === '/') {
      assert.deepEqual(studyMetadataRequests, [], 'Ordinary homepage does not fetch subject/topic metadata indexes')
      record.earlyStudyMetadataRequests = studyMetadataRequests
      const entry = page.getByRole('link', { name: 'All CSS Vista features', exact: true })
      const target = await entry.boundingBox()
      assert.ok(target.height >= 44, 'The mobile feature directory has a usable tap target')
      assert.ok(await entry.evaluate(element => {
        const rect = element.getBoundingClientRect()
        return element.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
      }), 'Artwork and navigation leave the feature directory reachable')
      assert.equal(await page.locator('.cssv-countdown-card').count(), 0)
      const menu = page.locator('button.vista-menu-toggle')
      const drawer = page.locator('dialog.vista-mobile-drawer')
      await menu.click()
      assert.equal(await drawer.evaluate(el => getComputedStyle(el).animationName), 'none')
      await page.keyboard.press('Escape')
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await menu.click()
      assert.equal(await drawer.evaluate(el => getComputedStyle(el).animationName), 'vista-drawer-in')
      await page.keyboard.press('Escape')
      await page.emulateMedia({ reducedMotion: 'reduce' })

      const shortcut = page.getByRole('button', { name: 'Vista Shortcut', exact: true })
      const shortcutMenu = page.getByRole('region', { name: 'VISTA SHORTCUT menu' })
      const whatsApp = page.getByRole('link', { name: 'Join the CSS Vista WhatsApp Group', exact: true })
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 844 })
        await shortcut.click()
        assert.equal(await shortcut.getAttribute('aria-expanded'), 'true')
        await shortcutMenu.getByRole('button', { name: 'My Tasks', exact: true }).click()
        const tasks = page.getByRole('region', { name: 'My Tasks shortcut tool' })
        await tasks.getByRole('button', { name: 'Open full My Tasks', exact: true }).waitFor()
        await page.keyboard.press('Escape')
        await tasks.waitFor({ state: 'hidden' })
        assert.equal(await shortcut.getAttribute('aria-expanded'), 'false')
        await whatsApp.click({ trial: true })
        const invite = new URL(await whatsApp.getAttribute('href'))
        assert.equal(invite.origin, 'https://chat.whatsapp.com', 'The group link points to a WhatsApp invite')
        assert.equal(invite.pathname, '/KkmMs8KS4wZ7Z39grDLZwT', 'The published CSS Vista invite is preserved')
        assert.equal(await whatsApp.getAttribute('target'), '_blank')
      }
      record.vistaShortcutAndWhatsApp = 'Passed at 390px and 1440px'
    }
    if (path === '/grammar-course') {
      assert.ok(rawHTML.includes('Grammar describes the patterns by which words and larger units combine and change form.'), 'Raw grammar page includes actual authored lesson explanation')
      assert.ok(state.robots.every(value => !value.includes('noindex')), 'Public grammar lesson remains intentionally indexable')
      await (await grammarReady).finished()
      await page.getByRole('button', { name: 'Start with Day 1', exact: true }).click()
      await page.waitForURL(url => url.searchParams.get('day') === '1' && url.searchParams.get('section') === 'gv5-d01-m01')
      const lesson = page.getByRole('region', { name: 'Day 1 lesson', exact: true })
      await lesson.getByRole('heading', { name: 'Grammar, meaning and units of structure', exact: true }).waitFor()
      record.fullLessonCharacters = (await lesson.innerText()).length
      assert.ok((await lesson.innerText()).includes('Foundation'), 'Guest can access the actual authored lesson beyond the dashboard preview')
    }
    if (path === '/fpsc-updates') {
      const currency = page.getByRole('complementary', { name: 'Schedule source and currency', exact: true })
      assert.ok(await currency.isVisible(), 'The recorded check date is visible on the default notices view')
      assert.ok((await currency.innerText()).includes('20 August 2026'), 'The existing check date is preserved, not refreshed')
      assert.ok(rawHTML.includes('later announcements or changes may not be included'), 'Archive currency is clear before JavaScript')
      await page.getByRole('button', { name: 'MPT Result', exact: true }).click()
      assert.ok(await page.getByText('No notices are recorded in this category.', { exact: false }).isVisible())
      assert.equal(await page.locator('[data-cssv-ad-state="empty"]').count(), 1, 'An empty notice filter suppresses managed ads')
      await page.getByRole('button', { name: 'All', exact: true }).click()
      assert.equal(await page.locator('[data-cssv-ad-state="empty"]').count(), 0)
      await page.getByRole('button', { name: 'CSS 2027 Important Dates', exact: true }).click()
      await page.getByRole('cell', { name: 'No date recorded here.', exact: true }).first().waitFor()
      assert.ok(await page.getByRole('cell', { name: 'No date recorded here.', exact: true }).count(), 'Missing dates describe the archive rather than unverified current official status')
      assert.equal(await page.getByText('Not officially announced yet.', { exact: true }).count(), 0)
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${path}: no mobile overflow after interaction`)
    await context.close()
  }
  // A failed notes request must settle on its error screen, rather than
  // automatically retrying and moving adjacent-topic links on every render.
  for (const fixture of [
    { family: 'optional-notes', path: '/study-material/optional/accounting-and-auditing/paper-i-financial-accounting-50-marks', error: 'These notes could not be downloaded.' },
    { family: 'islamic-references', path: '/study-material/islamic-studies/introduction-to-islam/01-concept-of-islam-submission-faith-and-excellence', error: 'These references could not be downloaded.' },
  ]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    const failedPath = fixture.path
    let failedRequests = 0
    await context.route('**/*', (route) => {
      const request = route.request(), url = new URL(request.url())
      if (request.method() !== 'GET' || url.origin !== origin || url.pathname.startsWith('/api/')) return route.abort('blockedbyclient')
      if (url.pathname === failedPath + '.json') {
        failedRequests++
        return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"fixture-unavailable"}' })
      }
      return route.continue()
    })
    try {
      const page = await context.newPage()
      const jsonResponses = []
      page.on('response', (response) => {
        const path = new URL(response.url()).pathname
        if (path.startsWith('/study-material/') && path.endsWith('.json')) jsonResponses.push({ path, status: response.status() })
      })
      await page.goto(origin + failedPath, { waitUntil: 'networkidle' })
      const alert = page.getByRole('alert').filter({ hasText: fixture.error })
      await alert.waitFor()
      const requestsWhenSettled = failedRequests
      const positionWhenSettled = await page.getByRole('navigation', { name: 'Adjacent topics', exact: true }).boundingBox()
      await page.waitForTimeout(1000)
      assert.equal(failedRequests, requestsWhenSettled, 'A failed notes download does not retry without user navigation or reload')
      assert.ok(failedRequests >= 1 && failedRequests <= 2, 'Only the initial mount request is allowed (including Strict Mode setup)')
      assert.equal(await alert.isVisible(), true, 'Download failure remains a stable, visible message')
      assert.deepEqual(await page.getByRole('navigation', { name: 'Adjacent topics', exact: true }).boundingBox(), positionWhenSettled, 'Adjacent-topic links stay in place after the failure settles')
      assert.equal(await page.locator('[data-cssv-ad-state="loading"]').count(), 0, 'Failure does not oscillate back to a loading screen')
      const nextLink = page.getByRole('navigation', { name: 'Adjacent topics', exact: true }).getByRole('link').first()
      const nextPath = await nextLink.getAttribute('href')
      await nextLink.click()
      await page.waitForURL(origin + nextPath)
      await page.locator('main article h2').first().waitFor()
      assert.equal(await alert.count(), 0, 'Navigating to another real topic clears the previous download failure')
      assert.ok(jsonResponses.some((response) => response.path === nextPath + '.json' && response.status === 200), 'Navigation fetches the next topic public JSON successfully')
      report.contentDownloadFailures ??= []
      report.contentDownloadFailures.push({ family: fixture.family, failedPath, fixtureStatus: 503, passed: true, failedRequests, stableError: true, adjacentLinksStable: true, nextPath, nextTopicLoaded: true, jsonResponses })
    } finally {
      await context.close()
    }
  }
  // A slow study-data chunk must not overwrite a later route's head. No API
  // or external connection is allowed, and no protected account is used.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
    let releaseMetadata, signalMetadata
    const held = new Promise((resolve) => { releaseMetadata = resolve })
    const requested = new Promise((resolve) => { signalMetadata = resolve })
    await context.route('**/*', (route) => {
      const request = route.request(), url = new URL(request.url())
      if (request.method() !== 'GET' || url.origin !== origin || url.pathname.startsWith('/api/')) return route.abort('blockedbyclient')
      return route.continue()
    })
    await context.route(/\/studyMaterialMeta-[^/]+\.js/, async (route) => {
      signalMetadata()
      await held
      await route.continue().catch(() => {})
    })
    try {
      const page = await context.newPage()
      const initialPath = '/study-material/optional/accounting-and-auditing/paper-i-financial-accounting-50-marks'
      const response = await page.goto(origin + initialPath, { waitUntil: 'domcontentloaded' })
      const raw = await response.text()
      await Promise.race([requested, new Promise((_, reject) => setTimeout(() => reject(new Error('Study metadata request was not observed')), 10000))])
      const initialCanonical = await page.locator('link[rel="canonical"]').getAttribute('href')
      assert.equal(initialCanonical, 'https://www.css-vista.com' + initialPath, 'Prerender canonical remains accurate while metadata is pending')
      assert.ok(raw.includes(initialCanonical), 'The pending head is the actual route-specific static head')
      const documentIdentity = await page.evaluate(() => performance.timeOrigin)
      await page.locator('header a[href="/"]').first().click()
      await page.waitForURL(origin + '/')
      await page.locator('h1').first().waitFor()
      assert.equal(await page.evaluate(() => performance.timeOrigin), documentIdentity, 'The race is actual SPA navigation, not a fresh document')
      releaseMetadata()
      await page.waitForLoadState('networkidle')
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://www.css-vista.com/')
      assert.ok(!(await page.title()).includes('Financial Accounting'), 'Late study import cannot replace the home title')
      const schemas = await page.locator('script[type="application/ld+json"]').allTextContents()
      assert.ok(!schemas.some((schema) => schema.includes(initialPath)), 'Late study schema does not remain on the home route')
      report.deferredMetadataNavigation = { passed: true, preservedPendingCanonical: initialCanonical, destination: '/', actualSpaNavigation: true }
    } finally {
      releaseMetadata()
      await context.close()
    }
  }
  report.passed = true
  console.log(`PASS: ${paths.length} public artifact routes; canonical/schema hydration, genuine 404, ad exclusions, mobile reflow, learning tools, sourced quotations/notes, result citation and six accessible Journal texts with clarifications.`)
} catch (error) {
  report.passed = false
  report.failure = error.message
  throw error
} finally {
  await mkdir(`${root}/test-artifacts`, { recursive: true })
  await writeFile(`${root}/test-artifacts/seo-browser.json`, JSON.stringify(report, null, 2))
  await browser.close()
  server.close()
}

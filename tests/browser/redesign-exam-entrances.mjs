import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const origin = process.env.CSSV_TEST_BROWSER_ORIGIN || 'https://127.0.0.1:3446'
if (!['127.0.0.1','localhost'].includes(new URL(origin).hostname) ||
    process.env.CI !== 'true' || process.env.CSSV_DB_NAME !== 'cssvista_briefing_test') {
  throw Error('Use the disposable native database and a loopback preview.')
}
const email = 'exam-entrances-' + Date.now() + '@example.invalid'
execFileSync('php', ['tests/current-affairs/setup.php', 'user', email], { stdio: 'pipe' })
const tracks = [
  { exam: 'css', name: 'CSS Vista' },
  { exam: 'pms-punjab', name: 'PMS Vista' },
]
const url = track => '/account/tasks?exam=' + track.exam + '&view=syllabus'
const browser = await chromium.launch({ executablePath: process.env.CSSV_BROWSER_EXECUTABLE })
const context = await browser.newContext({
  ignoreHTTPSErrors: true, reducedMotion: 'reduce', viewport: { width: 1440, height: 1000 },
})
await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
const page = await context.newPage()
const errors = [], checks = []
page.on('pageerror', e => errors.push(e.message))
const sidebar = page.getByRole('navigation', { name: 'Student workspace', exact: true })
const drawer = page.getByRole('dialog', { name: 'My CSS Vista account menu' })
async function expectTrack(track) {
  await page.getByRole('heading', { level: 1, name: track.name, exact: true }).waitFor()
  await page.getByRole('heading', { level: 2, name: 'My subjects and timetable', exact: true }).waitFor()
  assert.equal(new URL(page.url()).searchParams.get('exam'), track.exam)
  assert.equal(new URL(page.url()).searchParams.get('view'), 'syllabus')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
}
async function capture(slug) {
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'docs/redesign/images/preparation-' + slug + '.png' })
}
try {
  const [css, pms] = tracks
  await page.goto(origin + url(pms))
  await page.getByLabel('Email address', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill('TEST ONLY native fixture password')
  await page.getByRole('button', { name: 'Sign in securely', exact: true }).click()
  await expectTrack(pms)
  checks.push('A signed-out PMS syllabus link returns to the same exam and view after native sign-in.')

  for (const track of tracks) {
    await sidebar.getByRole('link', { name: 'Study home' }).click()
    const home = page.getByRole('region', { name: 'My exam preparation' })
    await home.getByRole('link', { name: new RegExp(track.name) }).click()
    await expectTrack(track)
    assert.equal(await sidebar.locator('[aria-current=page]').count(), 1)
    assert.equal(await sidebar.getByRole('link', { name: track.name, exact: true }).getAttribute('aria-current'), 'page')
    await capture(track.exam + '-desktop')
  }
  await sidebar.getByRole('link', { name: css.name, exact: true }).click()
  await expectTrack(css)
  const perDay = page.locator('.vg-metrics strong').nth(1)
  const original = await perDay.textContent()
  await sidebar.getByRole('link', { name: pms.name, exact: true }).click()
  await expectTrack(pms)
  const selected = original === '3' ? '1' : '3'
  await page.getByRole('button', { name: 'Subjects and routine' }).click()
  await page.getByRole('radio', { name: new RegExp('^' + selected + ' subject') }).check()
  await page.getByRole('button', { name: 'Save my preparation choices' }).click()
  await page.getByText('Your preparation choices have been saved.', { exact: false }).waitFor()
  await page.reload()
  await expectTrack(pms)
  assert.equal(await perDay.textContent(), selected)
  await sidebar.getByRole('link', { name: css.name, exact: true }).click()
  await expectTrack(css)
  assert.equal(await perDay.textContent(), original)
  checks.push('Both dashboard entrances and both sidebar entries open the correct guide. A changed PMS routine survives reload and leaves the CSS routine intact.')

  await page.setViewportSize({ width: 390, height: 844 })
  for (const track of tracks) {
    await page.getByRole('button', { name: 'Open account menu', exact: true }).click()
    await drawer.waitFor()
    for (const item of tracks) assert.ok(await drawer.getByRole('link', { name: new RegExp('^' + item.name) }).isVisible())
    if (track === css) await capture('mobile-menu')
    await drawer.getByRole('link', { name: new RegExp('^' + track.name) }).click()
    await expectTrack(track)
    assert.equal(await drawer.count(), 0)
    await capture(track.exam + '-mobile')
  }
  checks.push('Both named preparation links open from the mobile drawer, close it, and fit a 390 px screen.')
  await page.getByRole('button', { name: 'View all subjects' }).click()
  await page.locator('.vg-subjects button').filter({ hasText: 'Punjabi' }).click()
  const chapter = page.locator('.vg-unit').first()
  await chapter.getByRole('button', { name: 'Mark complete', exact: true }).click()
  await chapter.getByRole('button', { name: 'Schedule revision', exact: true }).click()
  await page.getByText(/Revision scheduled for/).first().waitFor()
  await chapter.evaluate(el => el.scrollIntoView({ block: 'start' }))
  await capture('pms-chapter-revision-mobile')
  await page.goto(origin + '/account/settings')
  await page.getByRole('button', { name: 'Sync progress now' }).click()
  await page.getByText('Last sync completed', { exact: true }).waitFor({ state: 'attached' })
  await page.getByRole('button', { name: 'Sign out', exact: true }).first().click()
  await page.getByLabel('Email address', { exact: true }).waitFor()
  // A new browser context has no local progress, cookies or prior exam selection.
  const fresh = await browser.newContext({ ignoreHTTPSErrors: true })
  try {
    await fresh.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
    const cleanPage = await fresh.newPage()
    await cleanPage.goto(origin + url(pms))
    await cleanPage.getByLabel('Email address', { exact: true }).fill(email)
    await cleanPage.getByLabel('Password', { exact: true }).fill('TEST ONLY native fixture password')
    await cleanPage.getByRole('button', { name: 'Sign in securely', exact: true }).click()
    await cleanPage.getByRole('heading', { level: 1, name: pms.name, exact: true }).waitFor()
    await cleanPage.getByRole('button', { name: 'View all subjects' }).click()
    await cleanPage.locator('.vg-subjects button').filter({ hasText: 'Punjabi' }).click()
    await cleanPage.locator('.vg-unit').first().getByRole('button', { name: 'Completed', exact: true }).waitFor()
    assert.equal(await cleanPage.locator('.vg-metrics strong').nth(1).textContent(), selected)
  } finally {
    await fresh.close()
  }
  checks.push('A Punjabi chapter was completed and scheduled for revision. After native sync and sign-out, a fresh browser restored the chapter completion and PMS routine.')
  assert.deepEqual(errors, [])
  writeFileSync('docs/redesign/checks/exam-entrances.json', JSON.stringify({ checks, errors }, null, 2))
  console.log(checks.join('\n'))
} finally {
  await browser.close()
}

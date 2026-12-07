import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const origin = process.env.CSSV_PRACTICE_ORIGIN || 'http://127.0.0.1:4318'
const browser = await chromium.launch({ executablePath: process.env.CSSV_BROWSER_EXECUTABLE, headless: true })
try {
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const page = await phone.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  // This practice exercise uses an anonymous tab and never submits answers to a service.
  await page.goto(origin + '/css-mcqs/past-papers?subject=sociology&year=2001', { waitUntil: 'domcontentloaded' })
  await page.getByRole('link', { name: /Sociology.*20 practice questions/ }).click({ timeout: 45000 })
  const options = [1,0,2,0,1,1,0,0,0,1,1,1,0,0,1,0,0,1,0,1]
  const review = () => page.getByRole('button', { name: 'Review answers', exact: true }).first()
  const region = page.getByRole('region', { name: 'Current question' })
  for (let i = 0; i < options.length; i++) {
    await region.getByRole('heading', { name: new RegExp('^' + (i+1) + '\\.') }).waitFor()
    if (i === 1) {
      await region.getByRole('button', {name: 'Skip question'}).click()
      continue
    }
    await region.getByRole('radio').nth(options[i]).check()
    await region.getByRole('button', {name: i === 19 ? 'Review answers' : 'Next question'}).click()
  }
  const check = async (s) => page.getByText(s, {exact:true}).waitFor()
  await check('19 answered · 1 unanswered')
  await check('16 correct out of 16 answers with a reference key.')
  const list = page.locator('ol').filter({ has: page.getByRole('button',{name:/Affinal Kin/}) })
  for (const i of [7,9,18]) await list.locator(':scope > li').nth(i).getByText('Ungraded', {exact:true}).waitFor()
  assert.match(await list.locator(':scope > li').nth(18).innerText(), /young hare[\s\S]*levirate/)
  await page.getByRole('button', {name: 'Go to first unanswered'}).click()
  await region.getByRole('radio').nth(1).check()
  await review().click()
  await check('20 answered · 0 unanswered')
  await check('16 correct out of 17 answers with a reference key.')
  await page.reload({waitUntil:'domcontentloaded'})
  await check('16 correct out of 17 answers with a reference key.')
  await list.getByRole('button', {name:/2\. Culture Complex/}).click()
  await region.getByRole('radio').first().check()
  await review().click()
  await check('17 correct out of 17 answers with a reference key.')
  for (const row of await list.locator(':scope > li').all()) assert.ok(await row.getByRole('link').count() >= 1)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await page.getByRole('button',{name:'Full transcript'}).click()
  await page.getByRole('region',{name:'Paper transcript'}).getByText('19. Leveret means',{exact:true}).waitFor()
  assert.deepEqual(errors,[])
  console.log('Verified 20 Sociology responses, skip and revisit, an incorrect answer, 3 ungraded items, all references, refresh, original transcript, and 17/17 final score at 390px on ' + origin)
} finally {
  await browser.close()
}

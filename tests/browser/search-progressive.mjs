import assert from 'node:assert/strict'
import { fixture, settled } from './redesign-fixture.mjs'

const { page, browser } = await fixture({ signedIn: false })
let release
const gate = new Promise(resolve => { release = resolve })
try {
  await settled(page, '/')
  await page.route('**/one-liner-gk/index.json', async route => {
    await gate
    await route.continue()
  })
  const bankRequest = page.waitForRequest('**/one-liner-gk/index.json')
  const open = page.getByRole('button', { name: 'Search CSS Vista', exact: true }).first()
  await open.click()
  const field = page.getByRole('searchbox')
  await field.fill('grammar')
  await bankRequest
  const results = page.locator('.vista-search-results')
  await results.getByRole('link', { name: /grammar/i }).first().waitFor()
  await page.getByText('Searching the library…').waitFor()
  await field.fill('sociology')
  await results.getByRole('link', { name: /sociology/i }).first().waitFor()
  release()
  await page.getByText(/^[0-9]+ matching resources$/).waitFor()
  assert.match(await results.getByRole('link').first().innerText(), /sociology/i)
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  assert.ok(await open.evaluate(button => document.activeElement === button))
  console.log('Local matches arrive while the remote bank is pending, the latest query wins and Escape restores focus.')
} finally {
  release()
  await browser.close()
}

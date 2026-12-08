import { chromium } from 'playwright-core'
const browser=await chromium.launch({executablePath:process.env.CSSV_BROWSER_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'})
try { for(const name of ['account','learning']) { await page.goto('http://127.0.0.1:3017/docs/redesign/mockups.html#'+name);await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:`docs/redesign/images/mockup-${name}-desktop.png`});console.log('Rendered mockup:',name) } } finally { await browser.close() }

import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
if(process.env.CI!=='true'||process.env.CSSV_DB_NAME!=='cssvista_briefing_test')throw Error('Disposable database required')
const base=process.env.CSSV_TEST_BROWSER_ORIGIN||'https://127.0.0.1:3445'
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Loopback required')
const browser=await chromium.launch({executablePath:process.env.CSSV_BROWSER_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--ignore-certificate-errors']})
const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1440,height:1000},reducedMotion:'reduce',acceptDownloads:true})
await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort())
const admin=JSON.parse(readFileSync('test-artifacts/admin-session.json','utf8'))
await context.addCookies([{name:'cssv_owner_session',value:admin.token,url:base,httpOnly:true,secure:true},{name:'cssv_owner_csrf',value:admin.csrf,url:base,secure:true}])
const page=await context.newPage(),checks=[],errors=[],panels=[];page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message))
try{
 await page.goto(base+'/sadiaali');await page.getByRole('heading',{name:'Student Management',exact:true}).waitFor();await page.getByLabel('Search students',{exact:true}).fill('redesign-a@example.invalid');await page.getByText('redesign-a@example.invalid',{exact:true}).waitFor();checks.push('Native admin session opens and filters the isolated student directory')
 await page.screenshot({path:'docs/redesign/images/after-admin-desktop.png',fullPage:false})
 const exportButton=page.getByRole('button',{name:/Export.*CSV|Download.*CSV/i});if(await exportButton.count()){const download=page.waitForEvent('download');await exportButton.first().click();const file=await download;assert.match(file.suggestedFilename(),/\.csv$/);checks.push('Filtered learner CSV downloads successfully')}
 for(const name of ['Website content','Daily briefing','Subject learning','Account emails','Lucky draw','MPT records','Usage records']){
  await page.getByRole('navigation',{name:'Administration sections'}).getByRole('button',{name,exact:true}).click();await page.waitForTimeout(400);panels.push({name,heading:await page.locator('h1,h2').allTextContents(),alerts:await page.locator('[role=alert]').allTextContents(),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)})
 }
 await page.getByRole('button',{name:'Daily briefing',exact:true}).click();await page.getByLabel('Edition JSON',{exact:true}).fill('{');await page.getByRole('button',{name:/Validate/i}).click();await page.getByRole('alert').waitFor();checks.push('Briefing editor validates an invalid local draft; no publication occurs')
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:'docs/redesign/images/after-admin-mobile.png',fullPage:false});assert.deepEqual(errors,[])
}catch(error){await page.screenshot({path:'docs/redesign/images/admin-debug.png',fullPage:false});throw error}
finally{writeFileSync('docs/redesign/checks/native-admin.json',JSON.stringify({checks,panels,errors},null,2));await browser.close()}
console.log(checks.join('\n'))

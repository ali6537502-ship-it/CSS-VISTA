import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
if(process.env.CI!=='true'||process.env.CSSV_DB_NAME!=='cssvista_briefing_test')throw Error('Disposable database required')
const base=process.env.CSSV_TEST_BROWSER_ORIGIN||'https://127.0.0.1:3446'
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Loopback required')
const email=`readers-${Date.now()}@example.invalid`;execFileSync('php',['tests/current-affairs/setup.php','user',email],{stdio:'pipe'})
const browser=await chromium.launch({executablePath:process.env.CSSV_BROWSER_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--ignore-certificate-errors']})
const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
const page=await context.newPage(),checks=[],errors=[];page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message))
try{
 assert.equal((await context.request.post(base+'/api/auth/login.php',{data:{email,password:'TEST ONLY native fixture password'}})).status(),200)
 await page.goto(base+'/account/notes');await page.getByRole('button',{name:'New note',exact:true}).click();const editor=page.getByRole('textbox',{name:'Write your note',exact:true});await page.locator('.notes-rich-editor[contenteditable="true"]').waitFor();await editor.fill('TEST ONLY: compare checks and balances with the separation of powers.');await page.getByText('Saved to account',{exact:true}).waitFor();const saved=page.url();await page.reload();await page.locator('.notes-select-note').first().click();await page.locator('.notes-rich-editor[contenteditable="true"]').waitFor();assert.match(await editor.innerText(),/checks and balances/);checks.push('Native notes: create, autosave and refresh retain the exact text')
 await page.screenshot({path:'docs/redesign/images/after-notes-mobile.png'})
 const feed=await (await context.request.get(base+'/api/current-affairs.php?view=feed')).json()
 assert.ok(feed.items?.length,'Run the disposable briefing seeder before this test'); if(feed.items.length){const story=feed.items[0];await page.goto(base+'/account/current-affairs/'+story.id);await page.getByRole('heading',{name:story.headline,exact:true}).waitFor();await page.getByRole('button',{name:'Save '+story.headline,exact:true}).first().click();await page.getByRole('button',{name:'Unsave '+story.headline,exact:true}).first().waitFor();await page.reload();await page.getByRole('button',{name:'Unsave '+story.headline,exact:true}).first().waitFor();await page.goto(base+'/account/saved');await page.getByRole('link',{name:story.headline,exact:true}).first().click();await page.getByRole('heading',{name:story.headline,exact:true}).waitFor();await page.getByRole('button',{name:'Unsave '+story.headline,exact:true}).first().click();checks.push('Published Current Affairs: direct reader, native save, refresh, reopen and removal')}
 const publicStory=feed.items[0]
 const documentResponse=await page.goto(base+'/daily-briefing/'+encodeURIComponent(publicStory.id))
 assert.equal(documentResponse.status(),200)
 await page.getByRole('heading',{name:publicStory.headline,exact:true}).waitFor()
 assert.equal((await page.reload()).status(),200)
 await page.getByRole('heading',{name:publicStory.headline,exact:true}).waitFor()
 checks.push('Published public briefing deep link opens and refreshes with HTTP 200')
 await page.goto(base+'/account/revision');await page.getByRole('button',{name:'Reveal answer'}).click();await page.getByRole('link',{name:'Read in context'}).click();await page.waitForURL(/account\/current-affairs\//);await page.getByRole('button',{name:/^(Unsave|Save) /}).first().waitFor();checks.push('Revision flashcard reveals a published fact and opens its source story')
 await page.goto(saved);await page.locator('.notes-select-note').first().click();await page.locator('.notes-rich-editor[contenteditable="true"]').waitFor();await page.waitForFunction(()=>document.querySelector('.notes-rich-editor')?.textContent.includes('checks and balances'));assert.match(await editor.innerText(),/checks and balances/);assert.deepEqual(errors,[])
}catch(e){await page.screenshot({path:'test-artifacts/redesign-readers-failure.png',fullPage:true});console.error(page.url(),await page.locator('body').innerText());throw e}
finally{writeFileSync('docs/redesign/checks/native-readers.json',JSON.stringify({checks,errors},null,2));await browser.close()}
console.log(checks.join('\n'))

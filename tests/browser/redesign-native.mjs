import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
if(process.env.CI!=='true'||process.env.CSSV_DB_NAME!=='cssvista_briefing_test')throw Error('Disposable database required')
const base=process.env.CSSV_TEST_BROWSER_ORIGIN||'http://127.0.0.1:3019'
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Loopback required')
const browser=await chromium.launch({executablePath:process.env.CSSV_BROWSER_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--ignore-certificate-errors']})
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce',ignoreHTTPSErrors:true})
await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort())
const page=await context.newPage();page.setDefaultTimeout(20000)
const errors=[],checks=[],scans=[];page.on('pageerror',e=>errors.push(e.message))
const folder='docs/redesign/images/', index=JSON.parse(readFileSync('src/data/bundled/optional-notes-index.json','utf8'))
const subject=(index.subjects||index.groups.flatMap(g=>g.subjects)).find(s=>s.slug==='political-science'),topic=subject.topics[0],learning=`/study-material/optional/${subject.slug}/${topic.slug}`
async function settle(){for(let attempt=0;attempt<4;attempt++){try{await page.waitForLoadState('load');await page.locator('h1:visible').first().waitFor();await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,250)));return}catch(error){if(attempt===3||!/context was destroyed/.test(error.message))throw error}}}
async function shot(name){await settle();await page.screenshot({path:folder+name+'.png',fullPage:false})}
async function login(email){await page.goto(base+'/account');await page.getByLabel('Email address',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill('TEST ONLY native fixture password');await page.getByRole('button',{name:'Sign in securely',exact:true}).click();await page.waitForURL('**/account/dashboard');await page.getByRole('link',{name:/Start grammar day 1|Resume this activity/}).first().waitFor();await settle()}
async function sync(){await page.goto(base+'/account/settings');await page.getByRole('button',{name:'Sync progress now',exact:true}).click();await page.getByText('Last sync completed',{exact:true}).waitFor({state:'attached'})}
async function logout(){await page.goto(base+'/account/settings');await page.getByRole('button',{name:'Sign out',exact:true}).first().click();await page.waitForURL(/\/account\?/);await settle()}
async function scan(name){await page.addScriptTag({content:readFileSync('tests/browser/node_modules/axe-core/axe.min.js','utf8')});const violations=await page.evaluate(async()=>(await window.axe.run({runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']})).violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));scans.push({name,violations})}
try{
  await login('redesign-a@example.invalid');checks.push('Native sign-in and account hydration')
  const fresh=await page.getByRole('link',{name:'Start grammar day 1',exact:false}).count();await shot(fresh?'after-account-new-desktop':'after-account-returning-initial-desktop')
  await page.getByRole('link',{name:/Start grammar day 1|Resume this activity/}).first().click();await settle();checks.push('Account home opens an existing lesson')
  await page.goto(base+learning);await page.getByRole('heading',{name:topic.title,exact:true}).waitFor();await settle()
  const revisionToggle=page.getByRole('button',{name:/^(Save|Saved) for revision$/})
  await revisionToggle.waitFor()
  if(await revisionToggle.getAttribute('aria-pressed')==='false') await revisionToggle.click()
  await page.getByRole('button',{name:/Saved for revision|Remove from revision/}).waitFor();await shot('after-learning-desktop');await scan('learning desktop')
  await page.goto(base+'/account/revision');await page.getByRole('link',{name:new RegExp(topic.title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))}).first().waitFor();await shot('after-revision-desktop');checks.push('Reader saves into the single revision destination')
  await page.getByRole('link',{name:/Open learning material/}).first().click();await page.waitForURL(base+learning)
  await page.reload();await page.getByRole('button',{name:/Saved for revision|Remove from revision/}).waitFor();checks.push('Saved material and resume survive refresh')
  await sync();await logout();await login('redesign-b@example.invalid');await page.goto(base+'/account/revision');assert.equal(await page.getByRole('link',{name:/Open learning material/}).count(),0);checks.push('Second native learner cannot see the first learner’s revision')
  await logout();await login('redesign-a@example.invalid');await page.getByRole('link',{name:'Resume this activity',exact:false}).click();await page.waitForURL(base+learning);checks.push('Native sign-out/sign-in retains the exact resume link')
  await page.goto(base+'/account/dashboard');await shot('after-account-returning-desktop');await scan('returning account desktop')
  await page.setViewportSize({width:390,height:844});await shot('after-account-returning-mobile');await scan('returning account mobile')
  await page.getByRole('button',{name:'Open account menu',exact:true}).click();await page.getByRole('dialog',{name:'My CSS Vista account menu'}).waitFor();await page.keyboard.press('Escape');assert.equal(await page.getByRole('dialog',{name:'My CSS Vista account menu'}).count(),0);checks.push('Mobile account menu closes with Escape')
  await page.goto(base+learning);await shot('after-learning-mobile');await scan('learning mobile');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await page.goto(base+'/account/revision');await page.getByRole('button',{name:/Remove .* from revision/}).first().click();await page.getByRole('heading',{name:'Your revision list is empty'}).waitFor();await sync();await logout();await login('redesign-a@example.invalid');await page.goto(base+'/account/revision');await page.getByRole('heading',{name:'Your revision list is empty'}).waitFor();checks.push('Removing a saved item remains removed after native reauthentication')
  await page.goto(base+'/grammar-course?day=1&section=questions');await page.getByRole('group',{name:'Answer options'}).waitFor();const options=page.getByRole('group',{name:'Answer options'}).getByRole('button');if(await options.first().isDisabled())await page.getByRole('button',{name:'Try this item again'}).click();await options.first().click();await page.getByText(/Correct on this response\.|Review the distinction\./).waitFor();await page.getByRole('group',{name:'Answer options'}).evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY-120));await shot('after-selfcheck-mobile');await page.setViewportSize({width:1440,height:1000});await page.getByRole('group',{name:'Answer options'}).evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY-150));await shot('after-selfcheck-desktop');checks.push('An authored grammar self-check records a response and explains the answer')
  assert.deepEqual(errors,[])
}catch(error){await page.screenshot({path:folder+'native-debug.png',fullPage:false});throw error}
finally{writeFileSync('docs/redesign/checks/native-journeys.json',JSON.stringify({base,checks,errors,scans},null,2));await browser.close()}
console.log(checks.join('\n'))

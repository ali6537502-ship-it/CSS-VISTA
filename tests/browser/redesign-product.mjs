/** Real public and native account surfaces. No external messages or services. */
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {defaultHomeCards} from '../../src/data/homeCards.ts'
if(process.env.CI!=='true'||process.env.CSSV_DB_NAME!=='cssvista_briefing_test')throw Error('Disposable database required')
const base=process.env.CSSV_TEST_BROWSER_ORIGIN||'https://127.0.0.1:3446'
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Loopback required')
const browser=await chromium.launch({executablePath:process.env.CSSV_BROWSER_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--ignore-certificate-errors']})
const checks=[],screens=[],errors=[],scans=[]
async function openSession(width,height) {
 const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height},reducedMotion:'reduce'})
 await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
 const page=await context.newPage()
 page.setDefaultTimeout(20000)
 page.on('pageerror',e=>errors.push(e.message))
 return {context,page}
}
let {context,page}=await openSession(1440,1000)
async function settle() {
 for (let attempt=0; attempt<3; attempt++) {
  try {
   await page.waitForLoadState('load')
   await page.locator('h1:visible,h2:visible').first().waitFor()
   await page.waitForFunction(()=>!Array.from(document.querySelectorAll('[role=status]')).some(e=>e.getBoundingClientRect().height>0&&/^(Loading|Opening|Checking)/.test(e.textContent.trim())))
   await page.evaluate(()=>document.fonts.ready)
   return
  } catch(error) {
   if(attempt===2 || !/execution context was destroyed/i.test(error.message)) throw error
  }
 }
}
async function scan(name){await page.addScriptTag({content:readFileSync('tests/browser/node_modules/axe-core/axe.min.js','utf8')});const v=await page.evaluate(async()=>(await window.axe.run({runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']})).violations.map(x=>({id:x.id,nodes:x.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));scans.push({name,violations:v})}
try{
 await page.goto(base+'/');await settle();await scan('public home')
 const announcements=page.getByRole('button',{name:'Mentor announcements',exact:true})
 await announcements.click();await page.getByRole('region',{name:'Updates and announcements'}).waitFor()
 await page.keyboard.press('Escape');assert.equal(await announcements.getAttribute('aria-expanded'),'false')
 await page.evaluate(()=>scrollTo(0,0));checks.push('Published mentor announcements panel opens and closes with Escape')
 const primary=page.getByRole('navigation',{name:'Primary navigation'})
 const groups=[['Subjects & courses','English Grammar course','/grammar-course'],['MCQs & writing','Subject MCQs','/css-mcqs'],['Papers & books','Past papers','/past-papers'],['Exam guidance','Subject selection','/subjects/selector']]
 for(const [label,feature,path] of groups){
   const menu=primary.locator('details').filter({has:page.locator('summary',{hasText:label})})
   await menu.locator('summary').click()
   const link=menu.getByRole('link',{name:feature,exact:true});assert.equal(await link.getAttribute('href'),path);assert.ok(await link.isVisible())
   if(label==='Subjects & courses') {
     assert.equal(await menu.locator('.vista-resource-panel').evaluate(e=>getComputedStyle(e).animationName),'none')
     await page.screenshot({path:'docs/redesign/images/after-navigation-desktop.png'})
   }
   await page.keyboard.press('Escape')
 }
 const firstMenu = primary.locator('details').first()
 const firstSummary = firstMenu.locator('summary')
 await firstSummary.focus()
 await page.keyboard.press('ArrowDown')
 assert.ok(await firstMenu.locator('a').first().evaluate(e=>e===document.activeElement))
 await page.keyboard.press('Escape')
 assert.ok(await firstSummary.evaluate(e=>e===document.activeElement))
 await firstSummary.focus()
 await page.keyboard.press('Enter')
 await page.keyboard.press('Tab')
 assert.ok(await firstMenu.locator('a').first().evaluate(e=>e===document.activeElement))
 await page.keyboard.press('Shift+Tab')
 assert.ok(await firstSummary.evaluate(e=>e===document.activeElement))
 await page.keyboard.press('Tab')
 await firstMenu.locator('a').last().focus()
 await page.keyboard.press('Tab')
 assert.equal(await primary.locator('details[open]').count(),0)
 await firstSummary.click()
 await primary.locator('summary').nth(1).click()
 assert.equal(await primary.locator('details[open]').count(),1)
 await page.locator('.catalogue-kicker').click()
 assert.equal(await primary.locator('details[open]').count(),0)
 for(const width of [320,390,768,1023,1024,1080,1081,1249,1250,1440,1920]){
  await page.setViewportSize({width,height:900})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Header overflow at '+width)
  const hasDesktop=await primary.isVisible()
  if (hasDesktop) {
    for (const summary of await primary.locator('summary').all()) {
      await summary.click()
      const bounds = await primary.locator('details[open] .vista-resource-panel').boundingBox()
      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width + 1, 'Clipped menu at ' + width)
      await page.keyboard.press('Escape')
    }
  }
  assert.ok(hasDesktop || await page.getByRole('button',{name:'Open navigation menu'}).isVisible(),'Missing navigation at '+width)
 }
 await page.setViewportSize({width:1440,height:1000})
 checks.push('Four named menus expose the grammar course, subject MCQs, past papers and subject selection')

 const oldBrowse = 'a[href="/study-material/optional"],a[href="/study-material"]'
 assert.equal(await page.locator(oldBrowse).count(),0,'Public home or navigation contains a subject-notes browse shortcut')
 const home=page.locator('.catalogue-home')
 const index=home.getByRole('navigation',{name:'Homepage sections'})
 const rail=home.getByRole('complementary',{name:'Study resources'})
 const spotlight=rail.getByRole('region',{name:'Book spotlight'})
 await page.setViewportSize({width:1920,height:1080})
 await page.evaluate(()=>scrollTo(0,0))
 await spotlight.locator('img').evaluate(img=>img.decode())
 await page.screenshot({path:'docs/redesign/images/homepage-wide-desktop.png'})
 const left=await index.boundingBox(),right=await rail.boundingBox()
 assert.ok(left.x<40 && right.x+right.width>=1919)
 const catalogueJump=index.getByRole('link',{name:'Feature catalogue'})
 await catalogueJump.click()
 await page.waitForFunction(()=>document.querySelector('.home-index [aria-current=location]')?.textContent==='Feature catalogue')
 assert.ok((await index.boundingBox()).y>=0,'Section index should stay visible while scrolling')
 await index.getByRole('link',{name:'Book library',exact:true}).click()
 await page.waitForFunction(()=>document.querySelector('.home-index [aria-current=location]')?.textContent==='Book library')
 await index.getByRole('link',{name:'Overview',exact:true}).click()
 await spotlight.getByRole('button',{name:'Next spotlight book'}).click()
 await spotlight.getByRole('heading',{name:'Master Grammar - 30-Day Course'}).waitFor()
 const pdf=await context.request.get(base+await spotlight.getByRole('link',{name:'Read the PDF'}).getAttribute('href'))
 assert.equal((await pdf.body()).subarray(0,5).toString(),'%PDF-')
 await spotlight.getByRole('button',{name:'Next spotlight book'}).click()
 assert.match(await spotlight.getByRole('link',{name:'Access with a free account'}).getAttribute('href'),/^\/account\?returnTo=/)
 await spotlight.getByRole('button',{name:'Previous spotlight book'}).click()
 await spotlight.getByRole('heading',{name:'Master Grammar - 30-Day Course'}).waitFor()
 await rail.getByRole('link',{name:/Five-minute challenge/i}).click()
 await page.waitForURL(base+'/five-minute');await settle()
 await page.locator('header .vista-brand').first().click();await home.waitFor()
 await page.setViewportSize({width:390,height:844})
 assert.ok(await rail.isHidden() && await index.isHidden())
 await page.setViewportSize({width:1440,height:1000})
 checks.push('Wide-screen section index follows scroll, challenge opens its quiz, and book spotlight cycles through public PDFs and free account access')
 const directory=home.getByRole('region',{name:'All CSS Vista features',exact:true})
 const expected=defaultHomeCards.filter(card=>card.visible && !card.to.startsWith('/mpt'))
 const paths=await directory.locator('li a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')).sort())
 assert.deepEqual(paths,expected.map(card=>card.to).sort())
 const picker = directory.getByRole('combobox',{name:'Choose a feature'})
 const openFeature = directory.getByRole('button',{name:'Open selected feature'})
 assert.ok(await openFeature.isDisabled())
 assert.equal(await picker.locator('optgroup option').count(),expected.length)
 await picker.selectOption('past-papers')
 assert.equal(new URL(page.url()).pathname,'/')
 await openFeature.click()
 await page.waitForURL(base+'/past-papers')
 await page.locator('header .vista-brand').first().click()
 await home.waitFor()
 checks.push('Feature dropdown mirrors every published card and opens the chosen destination on explicit activation')
 await home.getByRole('link',{name:'All CSS Vista features',exact:true}).click()
 assert.equal(new URL(page.url()).hash,'#all-css-vista-features')
 await directory.getByRole('link',{name:'Written papers and MCQs',exact:true}).click()
 assert.equal(new URL(page.url()).hash,'#features-written')
 checks.push(paths.length+' published feature cards present, with each source destination represented and four linked groups')
 await home.getByRole('button',{name:/^Search notes, MCQs/}).click()
 await page.getByRole('dialog',{name:'Search CSS Vista'}).waitFor();await page.keyboard.press('Escape')
 await page.waitForFunction(()=>document.activeElement?.classList.contains('cssv-home-search'))
 const services=home.getByRole('region',{name:'Mentor notes and written tests'})
 assert.deepEqual(await services.locator('a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),['/test-series','/handwritten-notes','/notes'])
 await home.locator('#home-vistagram').scrollIntoViewIfNeeded()
 const preview=home.getByRole('region',{name:'Read something worth remembering'})
 await preview.locator('a[href^="/vistagram/"]').first().waitFor()
 assert.equal(await preview.locator('a[href^="/vistagram/"]').count(),3)
 await home.getByRole('button',{name:'Open video player here',exact:true}).click()
 await page.getByRole('dialog',{name:'Learn how to use CSS VISTA easily'}).waitFor();await page.keyboard.press('Escape')
 checks.push('Original homepage search, mentor services, three published Vistagram previews and on-demand tutorial player')
 const overridePage=await context.newPage()
 await overridePage.goto(base+'/')
 await overridePage.evaluate(()=>{
   const template={icon:'BookOpen',visible:true,order:1}
   localStorage.setItem('cssvista:admin:content',JSON.stringify({homeCards:[
     {...template,id:'old-link',to:'/study-material/optional/?from=home',title:'Browse subject notes',desc:'Old index'},
     {...template,id:'optional-notes',to:'/study-material/optional',title:'Retired shortcut',desc:'Old index'},
     {...template,id:'photo-compressor',to:'/photo-compressor',visible:false,title:'Hidden',desc:''},
     {...template,id:'five-minute',to:'/five-minute',visible:false,title:'Hidden quiz',desc:''},
     {...template,id:'books',to:'/books',visible:false,title:'Hidden shelf',desc:''},
     {...template,id:'extra-guide',to:'/start-css',title:'Mentor’s exam guide',desc:'Local test only'},
     {...template,id:'consultation',to:'/consultation',title:'Paid consultation',desc:'Old fee'},
   ]}))
 })
 await overridePage.reload();await overridePage.locator('.catalogue-directory li strong').filter({hasText:'Mentor’s exam guide'}).waitFor()
 assert.equal(await overridePage.locator('.catalogue-directory a[href*="/study-material/optional"],.catalogue-directory a[href="/photo-compressor"]').count(),0)
 assert.equal(await overridePage.locator('.home-resource-rail').count(),0)
 assert.equal(await overridePage.getByText('Paid consultation',{exact:true}).count(),0)
 await overridePage.evaluate(()=>{
   localStorage.removeItem('cssvista:admin:content')
   window.dispatchEvent(new Event('cssvista:admin-content'))
 })
 await overridePage.locator('.catalogue-directory a[href="/photo-compressor"]').waitFor()
 assert.equal(await overridePage.locator('.catalogue-directory li strong').filter({hasText:'Mentor’s exam guide'}).count(),0)
 await overridePage.close()
 checks.push('Catalogue respects a hidden card and a custom card, and suppresses historical notes shortcuts and obsolete consultation pricing')
 const finder=home.getByRole('region',{name:'Past paper finder'})
 for(const exam of ['CSS','PMS']){
  await finder.getByRole('button',{name:exam+' papers',exact:true}).click()
  const links=finder.locator('.desk-paper-list a');assert.equal(await links.count(),3)
  for(const href of await links.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')))){
   const response=await context.request.get(base+href);assert.equal(response.status(),200);assert.ok((await response.text()).includes('rel="canonical"'))
  }
 }
 await finder.getByRole('link',{name:/English Essay/}).click();await page.waitForURL('**/past-papers/view/pms-2023-english-essay');await settle()
 await page.locator('header .vista-brand').first().click();await home.waitFor()
 const shelf=home.getByRole('region',{name:'Books by Ali Hassan Sargana'})
 assert.equal(await shelf.getByRole('article').count(),3)
 for(const href of await shelf.getByRole('link',{name:'Read the PDF'}).evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')))){
  const response=await context.request.get(base+href);assert.equal(response.status(),200);assert.equal((await response.body()).subarray(0,5).toString(),'%PDF-')
 }
 assert.match(await shelf.getByRole('link',{name:'Access with a free account'}).getAttribute('href'),/^\/account\?returnTo=/)
 const quiz=home.getByRole('region',{name:'Try three exam questions'})
 for(const [i,label] of ['1951','38','Newton'].entries()){
  await quiz.getByRole('button',{name:new RegExp(label+'$')}).click()
  assert.ok((await quiz.getByRole('status').innerText()).includes(i===0?'1960':'Correct.'))
  await quiz.getByRole('button',{name:i===2?'See my score':'Next question'}).click()
 }
 assert.ok((await quiz.getByRole('status').innerText()).includes('2 of 3 correct'));await quiz.getByRole('button',{name:'Try again'}).click()
 for(const path of ['/grammar-course?day=1&section=orientation','/past-papers','/gk','/daily-briefing','/handwritten-notes','/one-liner-gk','/photo-compressor']){
  const target=path.includes('orientation') ? home.locator('.desk-courses') : directory
  await target.locator('a[href="'+path+'"]').click();await page.waitForURL(base+path);await settle()
  if(path.startsWith('/grammar-course')) await page.getByRole('heading',{name:'English Grammar Master Course',exact:true}).waitFor()
  if(path==='/daily-briefing') await page.getByRole('combobox',{name:'Choose an edition'}).waitFor()
  await page.locator('header .vista-brand').first().click();await home.waitFor()
 }
 checks.push('Public paper filters, canonical paper reader, three-question sampler, score and retry, grammar, quizzes and briefing links')
 await page.keyboard.press('Control+k');await page.getByRole('dialog',{name:'Search CSS Vista'}).waitFor();await page.getByLabel('Search lessons, subjects and tools',{exact:true}).fill('political');await page.locator('.vista-search-results a').first().waitFor();await page.locator('.vista-search-results a').first().click();await settle();checks.push('Keyboard search finds and opens an indexed resource')
 await page.setViewportSize({width:390,height:844})
 const toggle=page.getByRole('button',{name:'Open navigation menu',exact:true})
 await toggle.click()
 const drawer=page.getByRole('dialog',{name:'Explore CSS Vista'})
 await drawer.waitFor()
 assert.equal(await drawer.locator(oldBrowse).count(),0)
 assert.equal(await drawer.locator('details[open]').count(),1)
 const papers=drawer.locator('details').filter({has:page.locator('summary',{hasText:'Papers & books'})})
 const writing=drawer.locator('details').filter({has:page.locator('summary',{hasText:'MCQs & writing'})})
 await writing.locator('summary').focus()
 await page.keyboard.press('ArrowDown')
 assert.ok(await writing.locator('a').first().evaluate(e=>e===document.activeElement))
 await papers.locator('summary').click()
 assert.ok(await writing.locator('a').first().isHidden())
 assert.equal(await drawer.locator('details[open]').count(),1)
 await scan('mobile resource dropdown')
 await page.screenshot({path:'docs/redesign/images/after-navigation-mobile.png'})
 await page.keyboard.press('Escape')
 assert.ok(await drawer.isHidden())
 assert.ok(await toggle.evaluate(e=>e===document.activeElement))
 await toggle.click()
 const paperLink=papers.getByRole('link',{name:'Past papers',exact:true})
 if (await paperLink.isHidden()) await papers.locator('summary').click()
 await paperLink.click()
 await page.waitForURL(base+'/past-papers')
 assert.ok(await drawer.isHidden())
 await toggle.click()
 await paperLink.waitFor({state:'visible'})
 await paperLink.click()
 await drawer.waitFor({state:'hidden'})
 assert.equal(new URL(page.url()).pathname,'/past-papers')
 await toggle.click()
 await page.setViewportSize({width:1280,height:900})
 await drawer.waitFor({state:'hidden'})
 checks.push('Mobile resource dropdowns switch by touch or keyboard, restore focus on Escape, reopen on the current section and close on desktop resize')
 // This learner starts on a fresh browser profile. The public visitor above already studied grammar.
 await context.close()
 ;({context,page}=await openSession(390,844))
 const email=`redesign-fresh-${Date.now()}@example.invalid`;execFileSync('php',['tests/current-affairs/setup.php','user',email],{stdio:'pipe'})
 assert.equal((await context.request.post(base+'/api/auth/login.php',{data:{email,password:'TEST ONLY native fixture password'}})).status(),200)
 await page.goto(base+'/account/dashboard');await page.getByRole('link',{name:'Start grammar day 1',exact:false}).waitFor();await settle();await page.screenshot({path:'docs/redesign/images/after-account-new-mobile.png'});await scan('new account mobile')
 await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:'docs/redesign/images/after-account-new-desktop.png'});await page.getByRole('link',{name:'Start grammar day 1',exact:false}).click();await page.waitForURL(/grammar-course/);await page.getByRole('heading',{name:'English Grammar Master Course',exact:true}).waitFor();await settle();checks.push('Empty native learner has a clear first action opening an existing grammar lesson')
 for(const route of ['/account/dashboard','/account/subjects','/account/practice','/account/progress','/account/revision','/account/notes','/account/tasks','/account/preparation','/account/gsa-tutor','/account/expression','/account/precis','/account/argumentation','/account/analytical-skills','/account/essay-builder','/account/handwriting','/account/ask-vista','/account/answer-performance','/account/resources','/account/current-affairs','/account/current-affairs/archive','/account/factbook','/account/saved','/account/search','/account/settings']){
  await page.goto(base+route);await settle();if(['/account/dashboard','/account/revision'].includes(route))assert.equal(await page.locator(oldBrowse).count(),0,route);const alerts=await page.locator('[role=alert]:visible').allTextContents();const title=await page.locator('h1:visible,h2:visible').first().textContent();screens.push({route,title,alerts,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)});assert.ok(!screens.at(-1).overflow,route+' overflow');console.log(route,title,alerts.join(' | '))
 }
 checks.push('24 native learner destinations render with their actual API responses')
 await page.goto(base+'/account/directory')
 await page.locator('#feature-search').waitFor();assert.equal(await page.locator(oldBrowse).count(),0);await page.locator('#feature-search').fill('precis')
 const pin=page.getByRole('button',{name:/^(Unpin|Pin) CSS Vista Preci Mentor$/})
 await pin.waitFor()
 if(await pin.getAttribute('aria-pressed')==='true') await pin.click()
 await page.getByRole('button',{name:'Pin CSS Vista Preci Mentor',exact:true}).click()
 await page.goto(base+'/account/dashboard')
 const pinned=page.locator('section').filter({has:page.getByRole('heading',{name:'My pinned study tools',exact:true})})
 await pinned.getByRole('link',{name:/CSS Vista Preci Mentor/}).click()
 await page.waitForURL('**/account/precis');await page.getByRole('heading',{name:'CSS Vista Preci Mentor',exact:true}).waitFor();await settle()
 checks.push('Pin a writing tool in the feature directory and open it from study home')

 await page.goto(base+'/test-series');await settle();await page.getByLabel('Student name',{exact:true}).fill('TEST ONLY free learner');await page.getByRole('button',{name:'Save schedule draft',exact:true}).click();await page.getByRole('status').filter({hasText:/^Draft .* saved with/}).waitFor();await page.reload();await settle();await page.getByRole('button',{name:'Use this plan',exact:true}).first().click();assert.equal(await page.getByLabel('Student name',{exact:true}).inputValue(),'TEST ONLY free learner');await page.evaluate(()=>{window.__printed=false;window.print=()=>{window.__printed=true}});await page.getByRole('button',{name:'Print or save as PDF',exact:true}).click();await page.waitForFunction(()=>window.__printed===true);checks.push('Free test-series draft survives refresh and opens print action; no mentor message sent')
 assert.deepEqual(errors,[])
 assert.deepEqual(scans.flatMap(scan=>scan.violations),[])
}catch(e){await page.screenshot({path:'test-artifacts/redesign-product-failure.png',fullPage:true});console.error('FAILED',page.url(),await page.locator('body').innerText());throw e}
finally{writeFileSync('docs/redesign/checks/native-product.json',JSON.stringify({checks,screens,errors,scans},null,2));await browser.close()}

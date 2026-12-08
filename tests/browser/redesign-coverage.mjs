/** Route-template sweep. This checks rendering/overflow/errors, not every control. */
import { chromium } from 'playwright-core'
import { readFileSync,writeFileSync,readdirSync,mkdirSync } from 'node:fs'
import path from 'node:path'
import { fixture } from './redesign-fixture.mjs'
const base=process.env.CSSV_TEST_BROWSER_ORIGIN||'http://127.0.0.1:3017'
const out='test-artifacts/redesign-routes';mkdirSync(out,{recursive:true})
const routes=JSON.parse(readFileSync('docs/redesign/routes.json','utf8'))
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)])}
const urls=[...new Set(files('dist').filter(f=>f.endsWith('.html')).flatMap(f=>{const canonical=readFileSync(f,'utf8').match(/rel="canonical" href="([^"]+)"/)?.[1];return canonical?[new URL(canonical).pathname]:[]}))]
const samples={ '/past-papers/:exam/:year':'/past-papers/css/2025','/notes/view/:productId/:documentId':'/notes/view/european-history/french-revolution','/gk/cat/:slug':'/gk/cat/science','/past-papers/view/:id':'/past-papers/view/css-2025-english-essay','/account/current-affairs/:storyId':'/account/current-affairs/00000000-0000-4000-8000-000000000001','/daily-briefing/:storyId':'/daily-briefing/00000000-0000-4000-8000-000000000001'}
const themes=JSON.parse(readFileSync('src/data/bundled/essay-themes-index.json','utf8')).themes
urls.push(...themes.map(t=>'/study-material/essay-themes/'+t.slug))
const result=[]
const f=await fixture({signedIn:true}),page=f.page;page.setDefaultTimeout(30000)
try{for(const route of routes){
 const pattern=new RegExp('^'+route.route.replace(/:[^/]+/g,'[^/]+').replace(/\*/g,'.*')+'/?$')
 const matches=urls.filter(v=>pattern.test(v)).sort((a,b)=>a.length-b.length)
 const tests=route.route.includes(':')?[matches[0]||samples[route.route]||route.route.replace(/:[^/]+/g,'test-unavailable'),...(matches.length>1?[matches.at(-1)]:[])]:[route.route==='*'?'/unavailable':route.route.replace('*','unavailable')]
 for(const target of [...new Set(tests)]){
  const row={family:route.route,template:route.component,route:target,errors:[],views:[]};const start=f.errors.length
  try{
   const response=await page.goto(base+target,{waitUntil:'domcontentloaded'});row.status=response.status();await page.locator('h1:visible,h2:visible,[role=alert]:visible').first().waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(250)
   row.landed=new URL(page.url()).pathname;row.title=await page.locator('h1:visible').first().textContent().catch(()=>'No h1');
   row.feedback=await page.locator('[role=alert]:visible').allTextContents();
   for(const width of [1440,390]){await page.setViewportSize({width,height:width===1440?1000:844});await page.waitForTimeout(60);const file=String(result.length).padStart(3,'0')+'-'+width+'.png';await page.screenshot({path:out+'/'+file,fullPage:false});row.views.push({width,file,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)})}
  }catch(error){row.failure=error.message.split('\n')[0]}
  row.errors=f.errors.slice(start);result.push(row);console.log(result.length,target,row.failure||row.title)
  writeFileSync('docs/redesign/checks/route-sweep.json',JSON.stringify({conditions:'Local loopback preview; synthetic account API fixture; unknown API requests explicitly return 503. Rendering and errors are separate from native functional verification.',result},null,2));await page.setViewportSize({width:1440,height:1000})
 }
}}finally{await f.browser.close()}
// Contact sheets show real route captures, with labels, for visual inspection.
const browser=await chromium.launch({executablePath:process.env.CSSV_BROWSER_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
try{const p=await browser.newPage({viewport:{width:1500,height:1100}});for(let offset=0;offset<result.length;offset+=12){const cards=result.slice(offset,offset+12).map(r=>{const v=r.views[0];return v?`<figure><figcaption>${r.route}</figcaption><img src="data:image/png;base64,${readFileSync(out+'/'+v.file).toString('base64')}"></figure>`:''}).join('');await p.setContent('<style>body{font:12px Arial;margin:10px;background:#ddd;display:grid;grid-template-columns:repeat(4,1fr);gap:12px}figure{margin:0;background:white}img{width:100%;display:block}figcaption{height:35px;overflow:hidden;padding:6px}</style>'+cards);await p.screenshot({path:out+'/sheet-'+Math.floor(offset/12)+'.png',fullPage:true})}}finally{await browser.close()}

const failed = result.filter(row => row.failure || (row.status >= 400 && !['*','/account/*'].includes(row.family)) || row.errors.length || row.views.length !== 2 || row.views.some(view => view.overflow))
if (failed.length) throw Error('Route sweep found incomplete or overflowing views or page errors on ' + failed.map(row => row.route).join(', '))

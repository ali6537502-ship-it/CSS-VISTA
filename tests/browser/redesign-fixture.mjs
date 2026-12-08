// Development/test-only API fixture. Never imported by the application.
// Native API journeys are reported separately; this is not authorization evidence.
import { chromium } from 'playwright-core'
export const origin = process.env.CSSV_TEST_BROWSER_ORIGIN || 'http://127.0.0.1:3017'
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname)) throw Error('Loopback required')
export async function fixture({ signedIn = true, preview = true, mobile = false } = {}) {
  const browser = await chromium.launch({ executablePath: process.env.CSSV_BROWSER_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })
  const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
  const state = { owner: signedIn ? 'redesign-learner-a' : null, preview, snapshots: {}, requests: [] }
  await context.addCookies([{name:'cssv_csrf', value:'local-fixture-only', url:origin}])
  await context.route('**/*', async route => {
    const url = new URL(route.request().url()), method = route.request().method()
    if (url.origin !== origin) return route.abort()
    if (!url.pathname.startsWith('/api/')) return route.continue()
    state.requests.push({ path: url.pathname, method })
    const user = state.owner ? {id:state.owner, email:state.owner+'@example.invalid', display_name:'Ayesha Khan', profile_complete:true, user_metadata:{full_name:'Ayesha Khan'}} : undefined
    let data
    if (url.pathname === '/api/auth/session.php') data={ok:true,authenticated:!!user,provider:'hostinger',user}
    else if (url.pathname === '/api/auth/workspace-preview.php') data={enabled:state.preview,user_id:state.owner}
    else if (url.pathname === '/api/workspace-release.php') data={enabled:state.preview}
    else if (url.pathname === '/api/pro-release.php') data={paused:true}
    else if (url.pathname === '/api/student/progress.php') {
      if (method === 'PUT') { state.snapshots[state.owner]=route.request().postDataJSON().payload; data={ok:true,updated_at:new Date().toISOString()} }
      else data={payload:state.snapshots[state.owner] || {}}
    } else if (url.pathname === '/api/auth/logout.php') { state.owner=null;data={ok:true} }
    else if (url.pathname === '/api/auth/login.php') { state.owner='redesign-learner-a';data={ok:true,authenticated:true,provider:'hostinger',user:{...user,id:state.owner,email:state.owner+'@example.invalid',display_name:'Ayesha Khan',profile_complete:true}} }
    else return route.fulfill({status:503,json:{error:'fixture_unavailable',message:'This service is unavailable in the local presentation fixture.'}})
    return route.fulfill({json:data})
  })
  const page=await context.newPage(), errors=[]
  page.on('pageerror', error=>errors.push(error.message))
  await page.addInitScript(()=>{
    window.__vistaMetrics={lcp:0,cls:0}
    new PerformanceObserver(list=>{for(const e of list.getEntries())window.__vistaMetrics.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})
    new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__vistaMetrics.cls+=e.value}).observe({type:'layout-shift',buffered:true})
  })
  return { browser,context,page,state,errors }
}
export async function settled(page, path) {
  await page.goto(origin+path)
  await page.locator('h1:visible').first().waitFor({timeout:30000})
  await page.waitForLoadState('networkidle')
  // Baseline DEV StrictMode aborts the initial session request. A real window
  // focus rechecks it; retain this observed bug in the baseline report.
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await page.waitForLoadState('networkidle')
  await page.evaluate(()=>document.fonts.ready)
}

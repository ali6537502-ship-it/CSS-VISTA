import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fixture, settled } from './redesign-fixture.mjs'
const folder='docs/redesign/images';mkdirSync(folder,{recursive:true})
const index=JSON.parse(readFileSync('src/data/bundled/optional-notes-index.json','utf8'))
const subjects=index.subjects || index.groups?.flatMap(g=>g.subjects) || []
const subject=subjects.find(s=>s.slug==='political-science') || subjects[0]
const topic=subject.topics[0], learning=`/study-material/optional/${subject.slug}/${topic.slug}`
const results=[]
for (const mobile of [false,true]) {
  for (const item of [{name:'public',path:'/',signedIn:false},{name:'account',path:'/account/dashboard',preview:true},{name:'learning',path:learning,signedIn:false}]) {
    const f=await fixture({...item,mobile})
    try {
      const measures=[]
      for(let i=0;i<3;i++) {
        await settled(f.page,item.path)
        measures.push(await f.page.evaluate(()=>({...window.__vistaMetrics,dom:document.querySelectorAll('*').length,bytes:performance.getEntriesByType('resource').reduce((s,e)=>s+e.transferSize,0)})))
      }
      const file=`after-${item.name}-${mobile?'mobile':'desktop'}.png`
      await f.page.screenshot({path:folder+'/'+file,fullPage:false})
      if (item.name==='public') {
        for(const selector of ['.catalogue-mentors', '.catalogue-directory', '#home-vistagram', '.desk-library', '[aria-label="How to use CSS Vista tutorial"]']) {
          await f.page.locator(selector).first().scrollIntoViewIfNeeded()
        }
        // Full-page captures include assets outside the normal lazy-load viewport.
        // The performance samples above use the application's normal loading.
        await f.page.evaluate(async()=>{
          const visibleImages=[...document.images].filter(img=>img.getBoundingClientRect().height>0)
          for(const img of visibleImages) img.loading='eager'
          await Promise.all(visibleImages.map(img=>img.decode().catch(()=>{})))
        })
        await f.page.locator('#home-vistagram a[href^="/vistagram/"]').first().waitFor()
        await f.page.evaluate(()=>scrollTo(0,0))
        await f.page.screenshot({path:folder+'/homepage-full-'+(mobile?'mobile':'desktop')+'.png',fullPage:true})
        await f.page.locator('.catalogue-directory').scrollIntoViewIfNeeded()
        await f.page.locator('#all-css-vista-features').evaluate(e=>e.scrollIntoView({block:'start'}))
        await f.page.screenshot({path:folder+'/homepage-features-'+(mobile?'mobile':'desktop')+'.png'})
      }
      results.push({name:item.name,route:item.path,width:mobile?390:1440,file,measures,errors:f.errors,overflow:await f.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)})
      console.log('Captured',file)
    } finally { await f.browser.close() }
  }
}
writeFileSync('docs/redesign/checks/visual-after.json',JSON.stringify({conditions:'Chrome headless; production build local preview; loopback; reduced motion; external requests blocked; API presentation fixtures; 3 same-context navigations; no CPU/network throttle. Not production Web Vitals.',results},null,2))

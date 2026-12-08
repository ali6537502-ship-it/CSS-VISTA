import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fixture, settled } from './redesign-fixture.mjs'
const folder='docs/redesign/images';mkdirSync(folder,{recursive:true})
const index=JSON.parse(readFileSync('src/data/bundled/optional-notes-index.json','utf8'))
const subjects=index.subjects || index.groups?.flatMap(g=>g.subjects) || []
const subject=subjects.find(s=>s.slug==='political-science') || subjects[0]
const topic=subject.topics[0], learning=`/study-material/optional/${subject.slug}/${topic.slug}`
const results=[]
for (const mobile of [false,true]) {
  for (const item of [{name:'public',path:'/',signedIn:false},{name:'account-classic',path:'/account/dashboard',preview:false},{name:'account-preview',path:'/account/dashboard',preview:true},{name:'learning',path:learning,signedIn:false}]) {
    const f=await fixture({...item,mobile})
    try {
      const measures=[]
      for(let i=0;i<3;i++) {
        await settled(f.page,item.path)
        measures.push(await f.page.evaluate(()=>({...window.__vistaMetrics,dom:document.querySelectorAll('*').length,bytes:performance.getEntriesByType('resource').reduce((s,e)=>s+e.transferSize,0)})))
      }
      const file=`before-${item.name}-${mobile?'mobile':'desktop'}.png`
      await f.page.screenshot({path:folder+'/'+file,fullPage:false})
      results.push({name:item.name,route:item.path,width:mobile?390:1440,file,measures,errors:f.errors,overflow:await f.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)})
      console.log('Captured',file)
    } finally { await f.browser.close() }
  }
}
writeFileSync('docs/redesign/checks/visual-before.json',JSON.stringify({conditions:'Chrome headless; production build local preview; loopback; reduced motion; external requests blocked; API presentation fixtures; 3 same-context navigations; no CPU/network throttle. Not production Web Vitals.',results},null,2))

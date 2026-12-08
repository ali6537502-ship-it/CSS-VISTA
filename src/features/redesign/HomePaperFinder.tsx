import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight, Files } from 'lucide-react'

const collections = {
  CSS: { year: 2026, papers: [
    ['English Essay', 'css-2026-essay'],
    ['Pakistan Affairs', 'css-2026-pakistan-affairs'],
    ['Current Affairs', 'css-2026-current-affairs'],
  ] },
  PMS: { year: 2023, papers: [
    ['English Essay', 'pms-2023-english-essay'],
    ['Geography', 'pms-2023-geography'],
    ['Political Science', 'pms-2023-political-science'],
  ] },
} as const

export default function HomePaperFinder() {
  const [exam, setExam] = useState<keyof typeof collections>('CSS')
  const collection = collections[exam]
  return <section className="desk-papers" aria-labelledby="desk-papers-title">
    <div className="desk-panel-head"><Files size={21}/><h2 id="desk-papers-title">Past paper finder</h2></div>
    <div className="desk-exam-switch" role="group" aria-label="Choose an exam">
      {(['CSS', 'PMS'] as const).map(item => <button key={item} type="button" aria-pressed={item === exam} onClick={() => setExam(item)}>{item} papers</button>)}
    </div>
    <div className="desk-paper-list" aria-live="polite">
      {collection.papers.map(([title, id]) => <Link key={id} to={'/past-papers/view/' + id}>
        <span className="desk-paper-year">{collection.year}</span><strong>{title}</strong><ArrowUpRight size={16}/>
      </Link>)}
    </div>
    <nav aria-label="Past-paper practice"><Link className="desk-more" to="/css-past-paper-mcqs">CSS Past Paper MCQs <ArrowRight size={15}/></Link></nav>
    <Link className="desk-more" to="/past-papers">Search the full paper archive <ArrowRight size={15}/></Link>
  </section>
}

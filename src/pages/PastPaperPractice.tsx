import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowLeft, ArrowRight, BookOpen, LibraryBig } from 'lucide-react'
import PaperSession from '@/features/past-paper-practice/PaperSession'
import { subjects, loadPaper, button, type Paper, type Subject, type PaperContent } from '@/features/past-paper-practice/data'

const path = '/css-mcqs/past-papers'
const papers = subjects.flatMap(subject => subject.papers.map(paper => ({ subject, paper })))
  .sort((a, b) => b.paper.year - a.paper.year || a.subject.name.localeCompare(b.subject.name) || a.paper.name.localeCompare(b.paper.name))
const years = [...new Set(papers.map(p => p.paper.year))]
const select = 'mt-1 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-pine'
const pageSize = 12

function Reader({ subject, paper }: { subject: Subject; paper: Paper }) {
  const [content, setContent] = useState<PaperContent | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    loadPaper(subject, paper).then(value => { if (active) setContent(value) })
      .catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [subject, paper, attempt])
  if (error) return <div role="alert">The paper could not be opened. <button className={button} onClick={() => { setError(false); setAttempt(n => n + 1) }}>Retry</button></div>
  if (!content) return <p role="status">Loading paper…</p>
  return <PaperSession content={content} storageKey={`cssv:paper-practice:v1:${subject.id}:${paper.id}`}/>
}

export default function PastPaperPractice() {
  const [params, setParams] = useSearchParams()
  const filterSubject = params.get('subject') || ''
  const filterYear = params.get('year') || ''
  const kind = params.get('kind') || ''
  const paperId = params.get('paper')
  const subject = subjects.find(s => s.id === filterSubject)
  const paper = subject?.papers.find(p => p.id === paperId)
  const filtered = papers.filter(({ subject, paper }) => (!kind || subject.kind === kind) && (!filterSubject || subject.id === filterSubject) && (!filterYear || String(paper.year) === filterYear))
  const last = Math.max(1, Math.ceil(filtered.length / pageSize))
  const page = Math.max(1, Math.min(last, Number.parseInt(params.get('page') || '1', 10) || 1))
  function filter(field: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(field, value); else next.delete(field)
    next.delete('paper')
    if (field !== 'page') next.delete('page')
    if (field === 'kind') next.delete('subject')
    setParams(next)
  }
  function openLink(s: Subject, p: Paper) {
    const next = new URLSearchParams(params)
    if (filterSubject) next.set('fromSubject', filterSubject)
    next.set('subject', s.id)
    next.set('paper', p.id)
    return path + '?' + next
  }
  const back = new URLSearchParams(params)
  back.delete('paper')
  back.delete('subject')
  if (back.has('fromSubject')) back.set('subject', back.get('fromSubject')!)
  back.delete('fromSubject')
  const listLink = path + (back.size ? '?' + back : '')
  return <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
    {!paperId && <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
      <Link to="/css-mcqs" className="hover:underline">CSS subject MCQs</Link><span aria-hidden="true">/</span>
      <span>Past-paper practice</span>
    </nav>}
    {paperId ? subject && paper ? <>
      <Link to={listLink} className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800"><ArrowLeft size={16}/>Browse papers</Link>
      <header className="my-5"><p className="text-sm font-semibold text-emerald-800">{paper.year} · {subject.kind}{paper.name && ' · ' + paper.name}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-pine sm:text-4xl">{subject.name}</h1></header>
      <Reader key={subject.id + '/' + paper.id} subject={subject} paper={paper}/>
    </> : <section><h1 className="text-2xl font-bold">Paper unavailable</h1><Link to={path} className={button}>Browse papers</Link></section> : <>
      <header className="rounded-2xl bg-pine px-5 py-7 text-white sm:p-8">
        <LibraryBig className="mb-3 text-emerald-200" aria-hidden="true"/>
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">Past-paper MCQ practice</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-50">Choose a written CSS paper to attempt its questions and review your answers alongside the source.</p>
      </header>
      <section aria-label="Find a paper" className="my-5 rounded-xl border bg-white p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_2fr_1fr]">
          <label className="text-sm font-semibold">Subject type<select className={select} value={kind} onChange={e => filter('kind', e.target.value)}><option value="">All subjects</option><option>Compulsory</option><option>Optional</option></select></label>
          <label className="text-sm font-semibold">Subject<select className={select} value={filterSubject} onChange={e => filter('subject', e.target.value)}><option value="">Any subject</option>{subjects.filter(s => !kind || s.kind === kind).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <label className="text-sm font-semibold">Exam year<select className={select} value={filterYear} onChange={e => filter('year', e.target.value)}><option value="">All years</option>{years.map(y => <option key={y}>{y}</option>)}</select></label>
        </div>
      </section>
      <div className="mb-3 flex items-baseline justify-between gap-3"><h2 className="font-serif text-xl font-semibold text-pine">Available papers</h2><p role="status" className="text-sm text-slate-600">{filtered.length} papers</p></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{filtered.slice((page-1)*pageSize, page*pageSize).map(({ subject:s, paper:p }) => <Link key={s.id+p.id} to={openLink(s,p)} className="flex flex-col rounded-xl border bg-white p-4 hover:border-emerald-700 focus-visible:outline-emerald-700">
        <span className="text-xs font-semibold text-emerald-800">{p.year} · {s.kind}{p.name && ' · ' + p.name}</span>
        <span className="my-2 font-serif text-lg font-semibold text-pine">{s.name}</span>
        <span className="mt-auto flex items-center justify-between text-sm text-slate-600">{p.count ? p.count + ' practice questions' : 'Read transcript'}{p.count ? <ArrowRight size={15}/> : <BookOpen size={15}/>}</span>
      </Link>)}</div>
      {!filtered.length && <div className="rounded-xl border bg-white p-5"><p>No paper matches these filters.</p><Link to={path} className="mt-3 inline-block text-emerald-800 underline">Clear filters</Link></div>}
      {last > 1 && <nav aria-label="Paper list pages" className="mt-5 flex items-center gap-3"><button className={button} disabled={page===1} onClick={() => filter('page',String(page-1))}>Previous</button><span className="text-sm">{page} / {last}</span><button className={button} disabled={page===last} onClick={() => filter('page',String(page+1))}>Next</button></nav>}
    </>}
  </div>
}

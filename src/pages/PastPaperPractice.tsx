import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import PaperSession from '@/features/past-paper-practice/PaperSession'
import { subjects, loadPaper, coverageLabel, button, type Paper, type Subject, type PaperContent } from '@/features/past-paper-practice/data'

const path = '/css-past-paper-mcqs'
const papers = subjects.flatMap(subject => subject.papers.map(paper => ({ subject, paper })))
  .sort((a, b) => b.paper.year - a.paper.year || a.subject.name.localeCompare(b.subject.name) || a.paper.name.localeCompare(b.paper.name))
const years = [...new Set(papers.map(({ paper }) => paper.year))]
const pageSize = 12
const selectClass = 'mt-1 block min-h-11 w-full rounded-lg border bg-white px-3 text-sm text-pine'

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
  const subjectId = params.get('subject')
  const year = params.get('year')
  const kind = params.get('kind')
  const paperId = params.get('paper')
  const selected = papers.find(({ subject, paper }) => subject.id === subjectId && paper.id === paperId)
  const matches = papers.filter(({ subject, paper }) =>
    (!subjectId || subjectId === subject.id) && (!year || year === String(paper.year)) && (!kind || kind === subject.kind))
  const unavailable = Boolean(paperId && !selected)
  const visible = unavailable ? papers : matches
  const total = visible.reduce((sum, { paper }) => sum + paper.count, 0)
  const lastPage = Math.max(1, Math.ceil(visible.length / pageSize))
  const page = Math.min(lastPage, Math.max(1, parseInt(params.get('page') || '1', 10) || 1))
  function filter(field: string, value: string) {
    const next = unavailable ? new URLSearchParams() : new URLSearchParams(params)
    if (field !== 'page') next.delete('page')
    if (field === 'kind') next.delete('subject')
    if (value) next.set(field, value)
    else next.delete(field)
    setParams(next)
  }
  if (selected) {
    const { subject, paper } = selected
    return <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      <Link to={path} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-800"><ArrowLeft size={16}/>Browse papers</Link>
      <header className="mb-6 mt-2"><p className="text-sm font-semibold text-emerald-800">{paper.year} · {subject.kind}{paper.name && ' · ' + paper.name}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-pine sm:text-4xl">{subject.name}</h1>
        <p className="mt-2 text-sm text-slate-600">{coverageLabel(paper)}</p></header>
      <Reader key={subject.id + '/' + paper.id} subject={subject} paper={paper}/>
    </div>
  }
  return <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
    <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
      <Link to="/" className="hover:underline">Home</Link><span aria-hidden="true">/</span>
      <span>CSS Past Paper MCQs</span>
    </nav>
    <header className="rounded-2xl bg-pine px-5 py-7 text-white sm:p-8">
      <h1 className="font-serif text-3xl font-semibold sm:text-4xl">CSS Past Paper MCQs</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-50">Practise free by subject and year, with no account required. Each question links to its paper and each answer to its source. Some papers have only part of their MCQ section available.</p>
    </header>
    {unavailable && <p role="status" className="mt-5 rounded-lg border bg-white p-4 text-sm">This selection has no published answer set. Choose an available paper below.</p>}
    <section aria-label="Find a paper" className="my-5 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-[1fr_2fr_1fr]">
      <label className="text-sm font-semibold">Subject type<select aria-label="Subject type" className={selectClass} value={unavailable ? '' : kind || ''} onChange={e => filter('kind', e.target.value)}><option value="">All types</option><option>Compulsory</option><option>Optional</option></select></label>
      <label className="text-sm font-semibold">Subject<select aria-label="Subject" className={selectClass} value={unavailable ? '' : subjectId || ''} onChange={e => filter('subject', e.target.value)}><option value="">All subjects</option>{subjects.filter(s => unavailable || !kind || s.kind === kind).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label className="text-sm font-semibold">Exam year<select aria-label="Exam year" className={selectClass} value={unavailable ? '' : year || ''} onChange={e => filter('year', e.target.value)}><option value="">All years</option>{years.map(y => <option key={y}>{y}</option>)}</select></label>
    </section>
    <div className="mb-3 mt-6 flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="font-serif text-xl font-semibold text-pine">Available papers</h2>
      <span className="text-sm text-slate-600">{visible.length} {visible.length === 1 ? 'paper' : 'papers'} · {total} questions</span>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">{visible.slice((page - 1) * pageSize, page * pageSize).map(({ subject, paper }) =>
      <Link key={subject.id + paper.id} to={path + '?' + new URLSearchParams({ subject: subject.id, paper: paper.id })} className="flex flex-col rounded-xl border bg-white p-5 hover:border-emerald-700 focus-visible:outline-emerald-700">
        <span className="text-xs font-semibold text-emerald-800">{paper.year} · {subject.kind}{paper.name && ' · ' + paper.name}</span>
        <span className="my-2 font-serif text-xl font-semibold text-pine">{subject.name}</span>
        <span className="mt-auto flex items-center justify-between text-sm text-slate-600">{coverageLabel(paper)}<ArrowRight size={16}/></span>
      </Link>)}</div>
    {lastPage > 1 && <nav aria-label="Paper list pages" className="mt-5 flex items-center gap-3">
      <button className={button} disabled={page === 1} onClick={() => filter('page', String(page - 1))}>Previous</button>
      <span className="text-sm">Page {page} of {lastPage}</span>
      <button className={button} disabled={page === lastPage} onClick={() => filter('page', String(page + 1))}>Next</button>
    </nav>}
    {!visible.length && <p className="mt-3 text-sm">No paper matches these filters.</p>}
    {visible.length < papers.length && <Link to={path} className="mt-4 inline-block text-sm font-semibold text-emerald-800 underline">Show all papers</Link>}
  </div>
}

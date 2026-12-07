import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import PaperSession from '@/features/past-paper-practice/PaperSession'
import { subjects, loadPaper, button, type Paper, type Subject, type PaperContent } from '@/features/past-paper-practice/data'

const path = '/css-mcqs/past-papers'
const papers = subjects.flatMap(subject => subject.papers.map(paper => ({ subject, paper })))
  .sort((a, b) => b.paper.year - a.paper.year || a.subject.name.localeCompare(b.subject.name) || a.paper.name.localeCompare(b.paper.name))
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
  const [params] = useSearchParams()
  const subjectId = params.get('subject')
  const year = params.get('year')
  const kind = params.get('kind')
  const paperId = params.get('paper')
  const selected = papers.find(({ subject, paper }) => subject.id === subjectId && paper.id === paperId)
  const matches = papers.filter(({ subject, paper }) =>
    (!subjectId || subjectId === subject.id) && (!year || year === String(paper.year)) && (!kind || kind === subject.kind))
  const unavailable = Boolean(paperId || subjectId || year || kind) && (!matches.length || (paperId && !selected))
  const visible = unavailable ? papers : matches
  const total = visible.reduce((sum, { paper }) => sum + paper.count, 0)
  if (selected) {
    const { subject, paper } = selected
    return <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      <Link to={path} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-800"><ArrowLeft size={16}/>Browse papers</Link>
      <header className="mb-6 mt-2"><p className="text-sm font-semibold text-emerald-800">{paper.year} · {subject.kind}{paper.name && ' · ' + paper.name}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-pine sm:text-4xl">{subject.name}</h1></header>
      <Reader key={subject.id + '/' + paper.id} subject={subject} paper={paper}/>
    </div>
  }
  return <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
    <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
      <Link to="/css-mcqs" className="hover:underline">CSS subject MCQs</Link><span aria-hidden="true">/</span>
      <span>Past-paper practice</span>
    </nav>
    <header className="rounded-2xl bg-pine px-5 py-7 text-white sm:p-8">
      <h1 className="font-serif text-3xl font-semibold sm:text-4xl">Past-paper MCQ practice</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-50">Practise questions from CSS written papers. Review your score, see why each answer fits, and follow the reference.</p>
    </header>
    {unavailable && <p role="status" className="mt-5 rounded-lg border bg-white p-4 text-sm">This selection has no published answer set. Choose an available paper below.</p>}
    <div className="mb-3 mt-6 flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="font-serif text-xl font-semibold text-pine">Available papers</h2>
      <span className="text-sm text-slate-600">{visible.length} {visible.length === 1 ? 'paper' : 'papers'} · {total} questions</span>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">{visible.map(({ subject, paper }) =>
      <Link key={subject.id + paper.id} to={path + '?' + new URLSearchParams({ subject: subject.id, paper: paper.id })} className="flex flex-col rounded-xl border bg-white p-5 hover:border-emerald-700 focus-visible:outline-emerald-700">
        <span className="text-xs font-semibold text-emerald-800">{paper.year} · {subject.kind}{paper.name && ' · ' + paper.name}</span>
        <span className="my-2 font-serif text-xl font-semibold text-pine">{subject.name}</span>
        <span className="mt-auto flex items-center justify-between text-sm text-slate-600">{paper.count} practice questions<ArrowRight size={16}/></span>
      </Link>)}</div>
    {visible.length < papers.length && <Link to={path} className="mt-4 inline-block text-sm font-semibold text-emerald-800 underline">Show all papers</Link>}
  </div>
}

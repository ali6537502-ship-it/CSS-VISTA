import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, ExternalLink } from 'lucide-react'
import { button, primary, type Extract, type PaperContent, type Question } from './data'

type View = 'practice' | 'review' | 'transcript'
type Progress = { answers: Record<string, number>; position: number; view: View }

function restore(storageKey: string, questions: Question[]): Progress {
  const initial: Progress = { answers: {}, position: 0, view: questions.length ? 'practice' : 'transcript' }
  try {
    const previous = JSON.parse(sessionStorage.getItem(storageKey) || 'null')
    if (!previous) return initial
    questions.forEach(q => {
      const value = previous.answers?.[q.id]
      if (Number.isInteger(value) && value >= 0 && value < q.choices.length) initial.answers[q.id] = value
    })
    const position = questions.findIndex(q => q.id === previous.current)
    if (position >= 0) initial.position = position
    if (questions.length && ['review', 'transcript'].includes(previous.view)) initial.view = previous.view
  } catch { /* This tab can still be used without browser storage. */ }
  return initial
}

function Sources({ extract }: { extract: Extract }) {
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
    <a href={extract.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-800 underline">{extract.source}{extract.page ? ' · p. ' + extract.page : ''}<ExternalLink size={12}/></a>
    {extract.second && <a href={extract.second} target="_blank" rel="noreferrer" className="text-emerald-800 underline">Second copy</a>}
    {extract.review && <span className="text-amber-800">Check wording against scan</span>}
  </div>
}

function Transcript({ extracts }: { extracts: Extract[] }) {
  return <section aria-label="Paper transcript" className="space-y-4">
    {extracts.map((e, i) => <article key={e.id} className="rounded-xl border bg-white p-5 sm:p-7">
      <h3 className="mb-2 text-sm font-bold text-pine">{e.part ? e.part + ' · ' : ''}Extract {i + 1}</h3>
      <Sources extract={e}/>
      <div className="mt-5 space-y-1 break-words font-serif leading-relaxed">{e.lines.map((line, n) => <p key={n} dir="auto">{line}</p>)}</div>
    </article>)}
  </section>
}

export default function PaperSession({ content, storageKey }: { content: PaperContent; storageKey: string }) {
  const { questions, extracts } = content
  const [progress, setProgress] = useState(() => restore(storageKey, questions))
  const { answers, position, view } = progress
  const current = questions[position]
  const source = current && extracts.find(e => e.id === current.extract)
  const firstUnanswered = questions.findIndex(q => answers[q.id] === undefined)
  const answered = questions.filter(q => answers[q.id] !== undefined)
  const keyedCount = questions.filter(q => q.key).length
  const marked = answered.filter(q => q.key)
  const correct = marked.filter(q => answers[q.id] === q.key?.choice)
  const heading = useRef<HTMLHeadingElement>(null)
  const focusNext = useRef(false)
  useEffect(() => {
    try { sessionStorage.setItem(storageKey, JSON.stringify({ answers, current: current?.id, view })) } catch { /* Storage is optional. */ }
  }, [answers, current, storageKey, view])
  useEffect(() => {
    if (focusNext.current) { heading.current?.focus(); focusNext.current = false }
  }, [position, view])
  function move(next: number) {
    focusNext.current = true
    setProgress(p => ({ ...p, view: 'practice', position: next }))
  }
  function show(next: View) {
    focusNext.current = true
    setProgress(p => ({ ...p, view: next }))
  }
  return <>
    <nav aria-label="Paper views" className="mb-5 flex flex-wrap gap-2">
      {questions.length > 0 && <><button type="button" aria-pressed={view === 'practice'} className={view === 'practice' ? primary : button} onClick={() => show('practice')}>Practice</button>
      <button type="button" aria-pressed={view === 'review'} className={view === 'review' ? primary : button} onClick={() => show('review')}>Review answers</button></>}
      <button type="button" aria-pressed={view === 'transcript'} className={view === 'transcript' ? primary : button} onClick={() => show('transcript')}><BookOpen size={16}/>Full transcript</button>
    </nav>
    {view === 'transcript' && <><h2 ref={heading} tabIndex={-1} className="sr-only">Full transcript</h2>{!questions.length && <p className="mb-4 text-sm text-slate-600">This paper is available to read. Its question and choice boundaries still need checking for practice.</p>}<Transcript extracts={extracts}/></>}
    {view === 'practice' && current && <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <section className="min-w-0 rounded-2xl border bg-white p-5 sm:p-7" aria-label="Current question">
        <p className="text-sm font-semibold text-emerald-800">Question {position + 1} of {questions.length}{source?.part && ' · ' + source.part}</p>
        {current.instruction && <p dir="auto" className="mt-4 text-sm text-slate-600">{current.instruction}</p>}
        <h2 ref={heading} tabIndex={-1} id="practice-stem" dir="auto" className="my-4 break-words font-serif text-xl font-semibold leading-snug text-pine sm:text-2xl">{current.number}. {current.stem}</h2>
        {current.review && !current.key && <p className="mb-3 text-sm text-amber-800">Ungraded · The source wording is ambiguous. You can still choose an answer.</p>}
        <fieldset aria-labelledby="practice-stem" className="space-y-2">
          {current.choices.map((choice, i) => <label key={current.id + i} className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-sm leading-relaxed focus-within:ring-2 focus-within:ring-emerald-700 ${answers[current.id] === i ? 'border-emerald-700 bg-emerald-50' : 'border-slate-200 hover:border-emerald-600'}`}>
            <input type="radio" name={'choice-' + current.id} className="mt-1 accent-emerald-800" checked={answers[current.id] === i} onChange={() => setProgress(p => ({ ...p, answers: { ...p.answers, [current.id]: i } }))}/>
            <span className="font-bold text-emerald-800">{String.fromCharCode(65+i)}</span><span dir="auto" className="min-w-0 break-words">{choice}</span>
          </label>)}
        </fieldset>
        <div className="my-5 flex flex-wrap justify-between gap-2">
          <button className={button} disabled={position === 0} onClick={() => move(position - 1)}><ArrowLeft size={15}/>Previous</button>
          <button className={primary} onClick={() => position + 1 < questions.length ? move(position + 1) : show('review')}>{position + 1 === questions.length ? 'Review answers' : answers[current.id] === undefined ? 'Skip question' : 'Next question'}<ArrowRight size={15}/></button>
        </div>
        {source && <Sources extract={source}/>}
      </section>
      <aside aria-label="Question navigator" className="rounded-xl border bg-white p-4">
        <h3 className="font-semibold text-pine">Answer sheet</h3>
        <p role="status" className="my-2 text-sm text-slate-600">{answered.length} of {questions.length} answered</p>
        <progress className="mb-3 h-2 w-full accent-emerald-700" max={questions.length} value={answered.length}/>
        <div className="grid grid-cols-5 gap-1.5">{questions.map((q,i) => <button key={q.id} onClick={() => move(i)} aria-label={`Question ${i+1}, ${answers[q.id] === undefined ? 'unanswered' : 'answered'}`} aria-current={i === position ? 'step' : undefined} className={`min-h-9 rounded border text-xs font-semibold ${i === position ? 'ring-2 ring-emerald-700' : ''} ${answers[q.id] === undefined ? 'bg-white' : 'bg-emerald-100'}`}>{i+1}{answers[q.id] !== undefined && <Check size={10} className="inline"/>}</button>)}</div>
        <p className="mt-3 text-xs text-slate-600">Choices stay in this browser tab.</p>
      </aside>
    </div>}
    {view === 'review' && <section className="rounded-2xl border bg-white p-5 sm:p-7">
      <h2 ref={heading} tabIndex={-1} className="font-serif text-2xl font-semibold text-pine">Answer review</h2>
      <p className="my-2 text-sm">{answered.length} answered · {questions.length - answered.length} unanswered</p>
      {marked.length > 0 && <p className="text-sm font-semibold text-emerald-800">{correct.length} correct out of {marked.length} answers with a reference key.</p>}
      <p className="mb-4 text-sm text-slate-600">{keyedCount} of {questions.length} questions have a reference key. Skipped and ungraded questions are excluded from your score.</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {firstUnanswered >= 0 && <button type="button" className={button} onClick={() => move(firstUnanswered)}>Go to first unanswered</button>}
        {answered.length > 0 && <button type="button" className={button} onClick={() => {
          if (window.confirm('Start this paper again and clear your choices in this tab?')) {
            focusNext.current = true
            setProgress({ answers: {}, position: 0, view: 'practice' })
          }
        }}>Start again</button>}
      </div>
      <ol className="divide-y">{questions.map((q,i) => <li key={q.id} className="py-3">
        <button onClick={() => move(i)} className="text-start font-semibold text-pine underline decoration-emerald-800/40 underline-offset-2"><span dir="auto">{q.number}. {q.stem}</span></button>
        <p className="mt-1 text-sm">{answers[q.id] === undefined ? 'Unanswered' : 'Your choice · ' + q.choices[answers[q.id]]}</p>
        {q.key && answers[q.id] !== undefined && <p className="mt-1 text-sm">{answers[q.id] === q.key.choice ? 'Correct' : 'Correct choice · ' + q.choices[q.key.choice]}{!q.review && <> · <a href={q.key.url} target="_blank" rel="noreferrer" className="text-emerald-800 underline">Dictionary reference</a></>}</p>}
        {!q.key && <p className="mt-1 text-sm font-semibold text-amber-800">Ungraded</p>}
        {q.review && (!q.key || answers[q.id] !== undefined) && <div className="mt-2 text-sm text-slate-700">
          <p>{q.review.explanation}</p>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">{q.review.references.map(ref => <a key={ref.url} href={ref.url} target="_blank" rel="noreferrer" className="text-emerald-800 underline">{ref.label}</a>)}</div>
        </div>}
      </li>)}</ol>
    </section>}
  </>
}

import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ExternalLink } from 'lucide-react'
import { button, primary, type Extract, type PaperContent, type Question } from './data'

type View = 'practice' | 'review'
type Progress = { answers: Record<string, number>; position: number; view: View }

function restore(storageKey: string, questions: Question[]): Progress {
  const initial: Progress = { answers: {}, position: 0, view: 'practice' }
  try {
    const previous = JSON.parse(sessionStorage.getItem(storageKey) || 'null')
    if (!previous) return initial
    questions.forEach(q => {
      const value = previous.answers?.[q.id]
      if (Number.isInteger(value) && value >= 0 && value < q.choices.length) initial.answers[q.id] = value
    })
    const position = questions.findIndex(q => q.id === previous.current)
    if (position >= 0) initial.position = position
    if (previous.view === 'review') initial.view = 'review'
  } catch { /* This tab can still be used without browser storage. */ }
  return initial
}

function Sources({ extract }: { extract: Extract }) {
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
    <a href={extract.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-800 underline">{extract.source}{extract.page ? ' · p. ' + extract.page : ''}<ExternalLink size={12}/></a>
    {extract.second && <a href={extract.second} target="_blank" rel="noreferrer" className="text-emerald-800 underline">Second copy</a>}
  </div>
}

export default function PaperSession({ content, storageKey }: { content: PaperContent; storageKey: string }) {
  const { questions, extracts } = content
  const [progress, setProgress] = useState(() => restore(storageKey, questions))
  const { answers, position, view } = progress
  const current = questions[position]
  const source = extracts.find(e => e.id === current.extract)
  const firstUnanswered = questions.findIndex(q => answers[q.id] === undefined)
  const publisherCount = questions.filter(q => q.review.publisher).length
  const repeatedNumbers = new Set(questions.map(q => q.number)).size < questions.length
  const answered = questions.filter(q => answers[q.id] !== undefined)
  const correct = answered.filter(q => answers[q.id] === q.key.choice).length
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
    <p className="mb-4 text-sm text-slate-600">Answer sources · {questions.length - publisherCount} independently checked · {publisherCount} from a third-party key</p>
    <nav aria-label="Paper views" className="mb-5 flex flex-wrap gap-2">
      <button type="button" aria-pressed={view === 'practice'} className={view === 'practice' ? primary : button} onClick={() => show('practice')}>Practice</button>
      <button type="button" aria-pressed={view === 'review'} className={view === 'review' ? primary : button} onClick={() => show('review')}>Review answers</button>
    </nav>
    {view === 'practice' && current && <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <section className="min-w-0 rounded-2xl border bg-white p-5 sm:p-7" aria-label="Current question">
        <p className="text-sm font-semibold text-emerald-800">Question {position + 1} of {questions.length} · Paper Q{current.number}{repeatedNumbers && source?.page && ` · Source p. ${source.page}`}</p>
        {current.instruction && <p dir="auto" className="mt-4 text-sm text-slate-600">{current.instruction}</p>}
        <h2 ref={heading} tabIndex={-1} id="practice-stem" dir="auto" className="my-4 break-words font-serif text-xl font-semibold leading-snug text-pine sm:text-2xl">{current.stem}</h2>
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
        <h3 className="font-semibold text-pine">{repeatedNumbers ? 'Quiz question numbers' : 'Paper question numbers'}</h3>
        <p role="status" className="my-2 text-sm text-slate-600">{answered.length} of {questions.length} answered</p>
        <progress aria-label="Questions answered" className="mb-3 h-2 w-full accent-emerald-700" max={questions.length} value={answered.length}/>
        <div className="grid grid-cols-5 gap-1.5">{questions.map((q,i) => <button key={q.id} onClick={() => move(i)} aria-label={`${repeatedNumbers ? 'Quiz question ' + (i + 1) : 'Paper question ' + q.number}, ${answers[q.id] === undefined ? 'unanswered' : 'answered'}`} aria-current={i === position ? 'step' : undefined} className={`min-h-9 rounded border text-xs font-semibold ${i === position ? 'ring-2 ring-emerald-700' : ''} ${answers[q.id] === undefined ? 'bg-white' : 'bg-emerald-100'}`}>{repeatedNumbers ? i + 1 : q.number}{answers[q.id] !== undefined && <Check size={10} className="inline"/>}</button>)}</div>
        <p className="mt-3 text-xs text-slate-600">Choices stay in this browser tab.</p>
      </aside>
    </div>}
    {view === 'review' && <section className="rounded-2xl border bg-white p-5 sm:p-7">
      <h2 ref={heading} tabIndex={-1} className="font-serif text-2xl font-semibold text-pine">Answer review</h2>
      <p className="mt-3 text-lg font-semibold text-pine">Score: {correct} / {questions.length}</p>
      <p className="mb-4 mt-1 text-sm text-slate-600">{answered.length} answered · {correct} correct · {answered.length - correct} incorrect · {questions.length - answered.length} skipped</p>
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
        {q.instruction && <p dir="auto" className="mb-1 text-xs text-slate-600">{q.instruction}</p>}
        <button onClick={() => move(i)} className="text-start font-semibold text-pine underline decoration-emerald-800/40 underline-offset-2">Q{q.number}. <bdi>{q.stem}</bdi></button>
        <p className="mt-1 text-sm text-slate-600">{answers[q.id] === undefined ? 'Skipped' : <>{answers[q.id] === q.key.choice ? 'Correct' : 'Incorrect'} · You chose <bdi>{q.choices[answers[q.id]]}</bdi></>}</p>
        <p className="mt-2 text-sm font-semibold text-emerald-800">Answer · {String.fromCharCode(65 + q.key.choice)}. <bdi>{q.choices[q.key.choice]}</bdi></p>
        <p className="mt-1 text-xs font-semibold text-slate-600">{q.review.publisher ? 'Third-party answer key' : 'Independently checked'}</p>
        {q.review.explanation && <p className="mt-1 text-sm leading-relaxed text-slate-700">{q.review.explanation}</p>}
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">{q.review.references.map(ref => <a key={ref.url} href={ref.url} target="_blank" rel="noreferrer" className="text-emerald-800 underline">{ref.label}</a>)}</div>
      </li>)}</ol>
    </section>}
  </>
}
